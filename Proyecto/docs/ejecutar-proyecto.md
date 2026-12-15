# Cómo ejecutar Camino Táctil

## Requisitos

- Node.js `20.19+` o `22.12+`.
- npm, incluido con Node.js.

## Instalación y arranque local

Desde PowerShell, abre la carpeta del proyecto y ejecuta:

```powershell
npm ci
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en el navegador. Para detener
el servidor, vuelve a la terminal y presiona `Ctrl+C`.

Sin la configuración de Supabase, la app funciona en modo local independiente
del navegador, pero esos datos no se sincronizan con la nube.

## Supabase en línea y trabajo offline

Configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en `.env.local` para
Vite o en `.env` para Docker con los valores del proyecto Supabase alojado. La
aplicación usa ese proyecto como fuente principal siempre que hay conexión.

Para habilitar el modo offline, inicia sesión y deja que carguen el perfil, el
aula y el currículo mientras hay Internet. Si se pierde la conexión, solo se
mantiene el acceso de una sesión que ya estaba guardada en ese navegador. El
progreso, las notas del docente y los cambios del currículo se guardan en una
cola local del navegador y se envían a Supabase al recuperar conexión. Los
cambios offline prevalecen en los campos que modificaron; los cambios remotos
no conflictivos se conservan. Cuentas, contraseñas, roles y vínculos de aulas
no se crean ni se sincronizan offline. La cola pertenece a ese navegador y
dispositivo; no depende del Supabase local de Docker.

## Ejecución con Docker Compose

Desde la raíz del repositorio, cambia a `Proyecto/` (donde están
`compose.yaml` y `Dockerfile`) y arranca el contenedor de la aplicación:

```powershell
Set-Location Proyecto
docker compose up --build -d
```

Abre [http://localhost:3000](http://localhost:3000). Para ver el estado y los
logs, ejecuta `docker compose ps` y `docker compose logs -f app`. Este Compose
inicia solo la aplicación web: no inicia PostgreSQL ni los servicios de
Supabase. Elige uno de los dos backends descritos abajo antes de construirla.

Compose lee el archivo `Proyecto/.env` o las variables del proceso; no carga
`.env.local` automáticamente. Los valores `VITE_` se incorporan al JavaScript
que recibe el navegador. La clave publicable es visible para el cliente y no es
un secreto; nunca pongas una clave `secret` o `service_role` en una variable
`VITE_`, Git o la imagen. Los archivos `.env*` están excluidos de Git y del
contexto Docker.

## Pruebas con Supabase local en Docker (opcional)

Supabase CLI inicia en Docker los servicios que usa la aplicación (Auth,
PostgREST, Realtime, Storage, Edge Runtime y PostgreSQL). Docker Compose se usa
solo para la aplicación; no conectes la app a un PostgreSQL independiente.
La analítica local está desactivada porque su contenedor Vector requiere acceso
a la API Docker del host y no es necesaria para ejecutar la aplicación.
La configuración usa el proyecto local aislado `PFC-demo`, por lo que sus
contenedores y volúmenes no reutilizan los datos de otro proyecto local.
Ejecuta estos comandos desde la carpeta `Proyecto/`, que contiene `compose.yaml`,
`Dockerfile` y `supabase/`:

1. Comprueba Docker y los recursos existentes sin detenerlos:

   ```powershell
   docker ps --all --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
   Get-NetTCPConnection -State Listen |
     Where-Object LocalPort -in @(3000, 3100, 54321, 54322, 54323, 54324, 54327)
   ```

   Si el puerto 3100 está ocupado, elige otro puerto libre y reemplázalo en los
   siguientes comandos y en `supabase/config.jsonc` (incluidos los redirects de
   Auth). No uses `docker compose down` ni `supabase stop --all`, porque podrían
   afectar servicios ajenos.

2. Crea un archivo de entorno exclusivo para la prueba local. Se conserva
   `.env` si ya existe. Configura la URL local antes de iniciar la app:

   ```powershell
   Copy-Item .env.example .env.demo
   $lines = Get-Content .env.demo |
     Where-Object { $_ -notmatch '^VITE_SUPABASE_URL=|^VITE_SUPABASE_ANON_KEY=' }
   $lines + "VITE_SUPABASE_URL=http://127.0.0.1:54321" +
     "VITE_SUPABASE_ANON_KEY=" | Set-Content .env.demo
   ```

3. Inicia Supabase. El primer arranque crea el volumen aislado
   `supabase_db_PFC-demo` y aplica automáticamente las migraciones de
   `supabase/migrations`:

   ```powershell
   npx supabase start
   ```

   Extrae únicamente la clave publicable/anon local a `.env.demo`, sin mostrar
   ninguna clave en la terminal:

   ```powershell
   $status = npx supabase status -o env
   $anonKey = ($status | Where-Object {
     $_ -match '^ANON_KEY='
   }) -replace '^ANON_KEY=', ''
   if (-not $anonKey) {
     $anonKey = ($status | Where-Object {
       $_ -match '^PUBLISHABLE_KEY='
     }) -replace '^PUBLISHABLE_KEY=', ''
   }
   if (-not $anonKey) {
     throw "No se encontró una clave local publicable/anon."
   }
   $lines = Get-Content .env.demo |
     Where-Object { $_ -notmatch '^VITE_SUPABASE_ANON_KEY=' }
   $lines + "VITE_SUPABASE_ANON_KEY=$anonKey" | Set-Content .env.demo
   ```

   No uses ni copies una clave `secret`/`service_role`. La URL de la API local
   que usa el navegador es `http://127.0.0.1:54321`.
   Esta configuración es una prueba aislada: no replica ni sincroniza los datos
   con el proyecto alojado.

4. Construye e inicia la aplicación con un proyecto Compose separado y el puerto
   alternativo 3100:

   ```powershell
   $env:APP_PORT = "3100"
   docker compose -p pfc-demo --env-file .env.demo up --build -d
   ```

   Abre [http://127.0.0.1:3100](http://127.0.0.1:3100). La app usa
   `127.0.0.1:54321` para llegar a Supabase publicado en el host.

   `VITE_SUPABASE_ANON_KEY` es una clave pública para el cliente. La imagen se
   construye sin claves; el contenedor genera `env-config.js` al iniciar con los
   valores runtime de Compose. No pongas secretos ni una clave `service_role`
   en variables `VITE_`, `.env.example`, Git o la imagen. `.env.demo` está
   excluido de Git y del contexto de construcción.

5. Verifica la configuración, los servicios, PostgreSQL, las migraciones y la
   respuesta HTTP:

   ```powershell
   docker compose -p pfc-demo --env-file .env.demo config --quiet
   docker compose -p pfc-demo --env-file .env.demo ps
   docker ps --filter "label=com.supabase.cli.project=PFC-demo" `
     --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

   docker exec supabase_db_PFC-demo pg_isready -U postgres

   npx supabase migration list
   $authStatus = (Invoke-WebRequest `
     -Uri "http://127.0.0.1:54321/auth/v1/health" `
     -UseBasicParsing).StatusCode
   if ($authStatus -ne 200) {
     throw "Supabase Auth respondió con HTTP $authStatus."
   }
   $runtimeConfig = (Invoke-WebRequest `
     -Uri "http://127.0.0.1:3100/env-config.js" `
     -UseBasicParsing).Content
   if ($runtimeConfig -notmatch '127\.0\.0\.1:54321') {
     throw "El contenedor no publicó la URL local de Supabase."
   }
   $statusCode = (Invoke-WebRequest -Uri "http://127.0.0.1:3100" `
     -UseBasicParsing).StatusCode
   if ($statusCode -ne 200) {
     throw "La aplicación respondió con HTTP $statusCode."
   }
   ```

   El resultado esperado es: Compose válido, contenedor `app` en ejecución,
   servicios Supabase con estado `Up`/`healthy`, PostgreSQL informa `accepting
   connections`, las cinco migraciones aparecen aplicadas, Auth responde `200`,
   el contenedor sirve la URL local de Supabase mediante `env-config.js` y la
   aplicación responde `200`. `npx supabase migration list` no debe imprimir
   claves.

6. Detén únicamente los servicios creados por esta demostración y conserva sus
   volúmenes:

   ```powershell
   docker compose -p pfc-demo --env-file .env.demo down
   npx supabase stop --project-id PFC-demo
   Remove-Item .env.demo
   ```

   No uses `docker compose down -v`, `npx supabase stop --no-backup` ni
   `npx supabase stop --all`: esos comandos pueden eliminar datos o detener
   recursos ajenos.

Si solo quieres ejecutar la app sin backend, `npm run dev` conserva el modo
local independiente que guarda el progreso en el navegador. Para probar
Supabase local con Vite, configura la URL y clave local en `.env.local`.

## Usar un proyecto Supabase en línea

Si la cuenta ya existe en un proyecto Supabase alojado, configura la app Docker
con ese proyecto. El Auth local y el remoto son independientes; para usar la
cuenta existente no uses la clave local de `npx supabase status`.

Desde `Proyecto/`, crea `.env` a partir de la plantilla si hace falta y edita
`VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con la URL HTTPS y la clave
publicable/anon del proyecto remoto (también puedes copiar esos dos valores de
un `.env.local` existente):

```powershell
Set-Location Proyecto
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Después reconstruye la app para que use esos valores:

```powershell
docker compose up --build -d
```

Esto configura únicamente la compilación local del cliente; no despliega ni
cambia el proyecto remoto. No incluyas una clave `secret` o `service_role` en
`.env`, en variables `VITE_` ni en el repositorio.

Para detener solo la aplicación, ejecuta `docker compose down` sin `-v`; esto
no detiene los servicios iniciados por Supabase CLI. No uses
`npx supabase stop --no-backup`, porque elimina los volúmenes de datos.

## Conectar con Supabase para desarrollo con Vite

Para que el servidor Vite use el proyecto elegido, copia `.env.example` como
`.env.local`, asigna a `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` los valores
locales o remotos correspondientes, y reinicia el servidor si ya estaba en
marcha. No pongas contraseñas, PIN, tokens ni la clave `service_role` en el
código o en variables `VITE_`. No subas `.env.local` a GitHub.

## Comprobar la compilación

Desde la raíz del repositorio, instala las dependencias de forma reproducible
y ejecuta todas las validaciones:

```powershell
Set-Location Proyecto
npm ci
npm run lint
npm run types
npm test
npm run build
```

`npm run lint` ejecuta ESLint, `npm run types` conserva la comprobación
`tsc --noEmit` y `npm test` ejecuta las pruebas con Vitest. GitHub Actions
ejecuta estos mismos comandos al abrir/actualizar Pull Requests hacia `main` y
al hacer push a `main`.

## Pruebas de integración y E2E con Supabase local

Estas pruebas requieren Docker y la instancia local aislada de Supabase descrita
arriba. Nunca apuntes `SUPABASE_URL` a un proyecto alojado: ambos comandos
rechazan URLs que no sean HTTP en localhost. Obtén los valores del stack local
sin imprimirlos en la terminal:

```powershell
$status = npx supabase status -o env
$env:SUPABASE_URL = ($status | Where-Object { $_ -match '^API_URL=' }) -replace '^API_URL=', '' -replace '"', ''
$env:SUPABASE_ANON_KEY = ($status | Where-Object { $_ -match '^ANON_KEY=' }) -replace '^ANON_KEY=', '' -replace '"', ''
$env:SUPABASE_SERVICE_ROLE_KEY = ($status | Where-Object { $_ -match '^SERVICE_ROLE_KEY=' }) -replace '^SERVICE_ROLE_KEY=', '' -replace '"', ''
npm run test:integration
npm run test:e2e
```

La clave `service_role` solo se usa desde Node para crear/eliminar fixtures en
esta instancia local; no es una variable `VITE_`, no se copia a archivos y no
debe ser una clave de producción. Las pruebas crean usuarios aleatorios,
comprueban autenticación, RLS y sincronización de progreso, y borran los
usuarios al terminar. E2E levanta Vite en el puerto 3100; si está ocupado,
define `$env:E2E_PORT = "3101"` antes de ejecutarlo.

Para previsualizar localmente la compilación:

```powershell
npm run preview
```

## Publicación de imagen en GHCR

El workflow de GitHub Actions publica
[`ghcr.io/josephsegura-prog/programa_para_galeano`](https://ghcr.io/josephsegura-prog/programa_para_galeano)
al hacer push a `main` o
al crear una etiqueta `v*` (por ejemplo, `v1.0.0`), y solo después de pasar
lint, tipos, pruebas y build. El job de publicación usa `GITHUB_TOKEN` con
permiso de escritura de paquetes; las ejecuciones de Pull Request validan el
código sin publicar imágenes.

## Despliegue en Render

La aplicación está disponible en
[camino-tactil.onrender.com](https://camino-tactil.onrender.com). El manifiesto
[`Proyecto/render.yaml`](../render.yaml) configura el servicio web Docker
`camino-tactil`, con el Dockerfile y el contexto de construcción en
`Proyecto/`, y despliegues automáticos por cada commit de `main`. El servicio
usa el plan gratuito de Render de forma predeterminada; puedes cambiarlo en el
panel si necesitas otro plan.

La creación y autorización externas siguen siendo manuales:

1. Inicia sesión en Render y conecta/autoriza la cuenta de GitHub que puede
   acceder a este repositorio.
2. En Render, crea un **Blueprint** y selecciona este repositorio, la rama
   `main` y el manifiesto `Proyecto/render.yaml`. Confirma la creación del
   servicio `camino-tactil` y el primer despliegue. El Blueprint no crea ni
   autoriza la integración de GitHub por ti.
3. Si la app debe usar Supabase, configura en el panel de Render las variables
   `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con los valores reales del
   proyecto y vuelve a desplegar. Son opcionales: sin ellas, la app arranca en
   modo local. La clave publicable se incrusta en el cliente durante la
   compilación y no es un secreto; nunca configures una clave `service_role`.
4. No configures `GEMINI_API_KEY` ni `APP_URL` en Render por esta
   infraestructura: aunque aparecen como ejemplos en `.env.example`, la
   aplicación actual no los lee.

Cuando Render solicite las variables `sync: false` durante la creación, puedes
dejarlas vacías si no vas a conectar Supabase y añadirlas después en
**Environment**.
