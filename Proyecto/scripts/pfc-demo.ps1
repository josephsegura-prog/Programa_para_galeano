[CmdletBinding()]
param(
  [ValidateSet('Start', 'Verify', 'Stop', 'Clean')]
  [string]$Action = 'Start'
)

$ErrorActionPreference = 'Stop'
$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$ComposeFile = Join-Path $ProjectRoot 'compose.yaml'
$EnvironmentFile = Join-Path $ProjectRoot '.env.demo'
$SupabaseProjectId = 'PFC-demo'
$ComposeProjectName = 'pfc-demo'
$SupabaseUrl = 'http://127.0.0.1:54321'

function Assert-DockerAvailable {
  $null = & docker info --format '{{.ServerVersion}}' 2>&1
  if ($LASTEXITCODE -ne 0) {
    throw 'Docker Engine is unavailable. Start Docker Desktop and retry; no services were started.'
  }
}

function Invoke-Supabase {
  param([string[]]$Arguments)

  $output = & npx supabase @Arguments --workdir $ProjectRoot 2>&1
  if ($LASTEXITCODE -ne 0) {
    throw "Supabase CLI '$($Arguments[0])' failed. Its output was withheld because it may contain local credentials."
  }
  return $output
}

function Invoke-Docker {
  param(
    [string[]]$Arguments,
    [switch]$Capture
  )

  if ($Capture) {
    $output = & docker @Arguments 2>&1
    if ($LASTEXITCODE -ne 0) {
      throw "Docker command '$($Arguments[0])' failed with exit code $LASTEXITCODE."
    }
    return $output
  }

  & docker @Arguments
  if ($LASTEXITCODE -ne 0) {
    throw "Docker command '$($Arguments[0])' failed with exit code $LASTEXITCODE."
  }
}

function Get-LocalSupabaseStatus {
  $rawOutput = [string]::Join("`n", @(
    Invoke-Supabase -Arguments @('status', '-o', 'env')
  ))
  $jsonStart = $rawOutput.IndexOf('{')
  $jsonEnd = $rawOutput.LastIndexOf('}')
  if ($jsonStart -ge 0 -and $jsonEnd -gt $jsonStart) {
    try {
      return $rawOutput.Substring($jsonStart, $jsonEnd - $jsonStart + 1) |
        ConvertFrom-Json
    }
    catch {
      throw 'Supabase CLI returned invalid local status data.'
    }
  }

  $values = @{}
  foreach ($line in ($rawOutput -split "`r?`n")) {
    if ($line -match '^([A-Z_]+)=(.*)$') {
      $values[$matches[1]] = $matches[2].Trim('"').Trim("'")
    }
  }
  if (-not $values.API_URL) {
    throw 'Supabase CLI did not report a local API URL.'
  }
  return [pscustomobject]$values
}

function Get-ComposeArguments {
  return @(
    'compose',
    '--project-name', $ComposeProjectName,
    '--file', $ComposeFile,
    '--env-file', $EnvironmentFile
  )
}

function Write-LocalAppEnvironment {
  $status = Get-LocalSupabaseStatus
  $apiUrl = [string]$status.API_URL
  $anonKey = [string]$status.ANON_KEY
  if (-not $anonKey) {
    $anonKey = [string]$status.PUBLISHABLE_KEY
  }

  $parsedUrl = $null
  if (
    -not [Uri]::TryCreate($apiUrl, [UriKind]::Absolute, [ref]$parsedUrl) -or
    $parsedUrl.Scheme -ne 'http' -or
    $parsedUrl.Host -notin @('127.0.0.1', 'localhost')
  ) {
    throw 'Refusing to configure the app with a non-local Supabase URL.'
  }
  if (-not $anonKey -or $anonKey.StartsWith('sb_secret_')) {
    throw 'Supabase CLI did not provide a public anon/publishable key.'
  }

  $environment = @(
    'APP_PORT=3100',
    "VITE_SUPABASE_URL=$apiUrl",
    "VITE_SUPABASE_ANON_KEY=$anonKey"
  )
  [System.IO.File]::WriteAllLines(
    $EnvironmentFile,
    $environment,
    [System.Text.UTF8Encoding]::new($false)
  )
}

function Start-LocalEnvironment {
  Assert-DockerAvailable
  Write-Host "Starting Supabase CLI project $SupabaseProjectId..."
  $null = Invoke-Supabase -Arguments @('start')
  Write-LocalAppEnvironment

  $composeArguments = @(Get-ComposeArguments)
  Invoke-Docker -Arguments ($composeArguments + @('config', '--quiet'))
  Invoke-Docker -Arguments ($composeArguments + @('up', '--build', '-d'))
  Test-LocalEnvironment
}

function Get-ContainerState {
  param([string]$ContainerId)

  $rawState = Invoke-Docker -Arguments @(
    'inspect',
    '--format',
    '{{json .State}}',
    $ContainerId
  ) -Capture
  return ($rawState -join "`n") | ConvertFrom-Json
}

function Test-LocalEnvironment {
  Assert-DockerAvailable
  if (-not (Test-Path -LiteralPath $EnvironmentFile)) {
    throw 'Local app environment is missing. Run this script with -Action Start.'
  }

  $composeArguments = @(Get-ComposeArguments)
  Invoke-Docker -Arguments ($composeArguments + @('config', '--quiet'))

  $appIds = @(Invoke-Docker -Arguments ($composeArguments + @('ps', '-q', 'app')) -Capture)
  if (-not $appIds.Count -or -not $appIds[0].Trim()) {
    throw 'The PFC-demo app container is not running.'
  }
  $appId = $appIds[0].Trim()

  $containerNames = @(
    Invoke-Docker -Arguments @(
      'ps',
      '--filter', "label=com.supabase.cli.project=$SupabaseProjectId",
      '--format', '{{.Names}}'
    ) -Capture
  ) | ForEach-Object { $_.Trim() } | Where-Object { $_ }

  $requiredServices = @('db', 'auth', 'rest', 'kong')
  $requiredContainers = @{}
  foreach ($service in $requiredServices) {
    $matches = @($containerNames | Where-Object {
      $_ -match "(?i)^supabase_${service}_"
    })
    if ($matches.Count -ne 1) {
      throw "Expected one running Supabase $service container for $SupabaseProjectId."
    }
    $requiredContainers[$service] = $matches[0]
  }

  $deadline = (Get-Date).AddSeconds(120)
  do {
    $appState = Get-ContainerState -ContainerId $appId
    $stackReady = $appState.Status -eq 'running' -and
      $appState.Health.Status -eq 'healthy'

    foreach ($service in $requiredServices) {
      $containerId = (
        Invoke-Docker -Arguments @(
          'ps',
          '--filter', "label=com.supabase.cli.project=$SupabaseProjectId",
          '--filter', "name=$($requiredContainers[$service])",
          '--format', '{{.ID}}'
        ) -Capture | Select-Object -First 1
      )
      if (-not $containerId) {
        $stackReady = $false
        continue
      }

      $state = Get-ContainerState -ContainerId $containerId.Trim()
      if (
        $state.Status -ne 'running' -or
        ($state.Health -and $state.Health.Status -ne 'healthy') -or
        ($service -eq 'db' -and -not $state.Health)
      ) {
        $stackReady = $false
      }
    }

    if ($stackReady) { break }
    Start-Sleep -Seconds 3
  } while ((Get-Date) -lt $deadline)

  if (-not $stackReady) {
    throw 'The app and required local Supabase containers did not become healthy in time.'
  }

  $dbId = (
    Invoke-Docker -Arguments @(
      'ps',
      '--filter', "label=com.supabase.cli.project=$SupabaseProjectId",
      '--filter', "name=$($requiredContainers.db)",
      '--format', '{{.ID}}'
    ) -Capture | Select-Object -First 1
  ).Trim()

  $null = Invoke-Docker -Arguments @(
    'exec', $dbId, 'pg_isready', '-U', 'postgres', '-d', 'postgres'
  ) -Capture

  $appliedVersions = @(
    Invoke-Docker -Arguments @(
      'exec',
      $dbId,
      'psql',
      '-U', 'postgres',
      '-d', 'postgres',
      '-At',
      '-c', 'SELECT version FROM supabase_migrations.schema_migrations'
    ) -Capture
  ) | ForEach-Object { $_.Trim() } | Where-Object { $_ }

  $migrationFiles = Get-ChildItem -LiteralPath (Join-Path $ProjectRoot 'supabase\migrations') -Filter '*.sql'
  foreach ($migration in $migrationFiles) {
    if ($migration.BaseName -notmatch '^(\d{12})_') {
      throw "Migration filename is not in the expected format: $($migration.Name)"
    }
    if ($matches[1] -notin $appliedVersions) {
      throw "Local database is missing migration $($matches[1])."
    }
  }

  $environment = @{}
  foreach ($line in Get-Content -LiteralPath $EnvironmentFile) {
    if ($line -match '^([^=]+)=(.*)$') {
      $environment[$matches[1]] = $matches[2]
    }
  }
  foreach ($name in @('VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY')) {
    if (-not $environment[$name]) {
      throw "The local app environment is missing $name."
    }
  }

  $authResponse = Invoke-WebRequest `
    -Uri "$($environment.VITE_SUPABASE_URL)/auth/v1/health" `
    -UseBasicParsing
  if ($authResponse.StatusCode -ne 200) {
    throw "Supabase Auth returned HTTP $($authResponse.StatusCode)."
  }

  $restResponse = Invoke-WebRequest `
    -Uri "$($environment.VITE_SUPABASE_URL)/rest/v1/" `
    -Headers @{ apikey = $environment.VITE_SUPABASE_ANON_KEY } `
    -UseBasicParsing
  if ($restResponse.StatusCode -ne 200) {
    throw "Supabase PostgREST returned HTTP $($restResponse.StatusCode)."
  }

  $appResponse = Invoke-WebRequest -Uri 'http://127.0.0.1:3100/' -UseBasicParsing
  if ($appResponse.StatusCode -ne 200) {
    throw "The PFC-demo app returned HTTP $($appResponse.StatusCode)."
  }

  $runtimeResponse = Invoke-WebRequest `
    -Uri 'http://127.0.0.1:3100/env-config.js' `
    -UseBasicParsing
  if (
    $runtimeResponse.Content -notlike "*$($environment.VITE_SUPABASE_URL)*" -or
    $runtimeResponse.Content -notlike "*$($environment.VITE_SUPABASE_ANON_KEY)*"
  ) {
    throw 'The app did not publish the configured local Supabase URL and public key.'
  }

  Write-Host 'Verified: Compose config, healthy app and database, required Supabase services, PostgreSQL, migrations, Auth, PostgREST, and app runtime config.'
}

function Stop-LocalEnvironment {
  Assert-DockerAvailable
  Invoke-Docker -Arguments @(
    'compose',
    '--project-name', $ComposeProjectName,
    '--file', $ComposeFile,
    'down',
    '--remove-orphans'
  )

  $null = Invoke-Supabase -Arguments @(
    'stop',
    '--project-id', $SupabaseProjectId
  )
  if (Test-Path -LiteralPath $EnvironmentFile) {
    Remove-Item -LiteralPath $EnvironmentFile
  }
  Write-Host "Stopped only Compose project $ComposeProjectName and Supabase project $SupabaseProjectId; Supabase data was preserved."
}

function Clear-LocalEnvironment {
  Assert-DockerAvailable
  Invoke-Docker -Arguments @(
    'compose',
    '--project-name', $ComposeProjectName,
    '--file', $ComposeFile,
    'down',
    '--remove-orphans'
  )

  $null = Invoke-Supabase -Arguments @(
    'stop',
    '--project-id', $SupabaseProjectId,
    '--no-backup'
  )
  if (Test-Path -LiteralPath $EnvironmentFile) {
    Remove-Item -LiteralPath $EnvironmentFile
  }
  Write-Host "Removed only the Compose app and Supabase data volume for $ComposeProjectName/$SupabaseProjectId."
}

switch ($Action) {
  'Start' { Start-LocalEnvironment }
  'Verify' { Test-LocalEnvironment }
  'Stop' { Stop-LocalEnvironment }
  'Clean' { Clear-LocalEnvironment }
}
