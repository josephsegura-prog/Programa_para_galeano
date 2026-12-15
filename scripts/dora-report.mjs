import { appendFile, writeFile } from 'node:fs/promises';

const repository = process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;
const days = Number(process.env.DORA_LOOKBACK_DAYS || 30);

if (!repository || !token) {
  throw new Error('GITHUB_REPOSITORY and GITHUB_TOKEN are required.');
}
if (!Number.isInteger(days) || days < 7 || days > 365) {
  throw new Error('DORA_LOOKBACK_DAYS must be an integer from 7 to 365.');
}

const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
const [owner, repo] = repository.split('/');
const headers = {
  Accept: 'application/vnd.github+json',
  Authorization: `Bearer ${token}`,
  'X-GitHub-Api-Version': '2022-11-28',
};

async function github(path) {
  const response = await fetch(`https://api.github.com/repos/${owner}/${repo}${path}`, {
    headers,
  });
  if (!response.ok) {
    throw new Error(`GitHub API request failed with HTTP ${response.status}.`);
  }
  return response.json();
}

async function listDeployments() {
  const deployments = [];
  for (let page = 1; page <= 10; page += 1) {
    const items = await github(
      `/deployments?environment=production&per_page=100&page=${page}`
    );
    if (!items.length) break;
    for (const deployment of items) {
      if (Date.parse(deployment.created_at) < cutoff) return deployments;
      deployments.push(deployment);
    }
  }
  return deployments;
}

async function latestStatus(deployment) {
  const statuses = await github(
    `/deployments/${deployment.id}/statuses?per_page=100`
  );
  return statuses
    .filter((status) => ['success', 'failure', 'error'].includes(status.state))
    .sort(
      (left, right) =>
        Date.parse(right.created_at) - Date.parse(left.created_at)
    )[0];
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function formatDuration(minutes, divisor, unit) {
  return minutes === null
    ? 'N/D'
    : `${(minutes / divisor).toFixed(1)} ${unit}`;
}

const deployments = await listDeployments();
const events = (
  await Promise.all(
    deployments.map(async (deployment) => ({
      deployment,
      status: await latestStatus(deployment),
    }))
  )
)
  .filter(({ status }) => status)
  .map(({ deployment, status }) => ({
    sha: deployment.sha,
    state: status.state,
    time: Date.parse(status.created_at),
  }))
  .sort((left, right) => left.time - right.time);

const terminal = events.filter((event) =>
  ['success', 'failure', 'error'].includes(event.state)
);
const successful = terminal.filter((event) => event.state === 'success');
const failed = terminal.filter((event) =>
  ['failure', 'error'].includes(event.state)
);
const leadTimesMinutes = [];

for (let index = 1; index < successful.length; index += 1) {
  const previous = successful[index - 1];
  const current = successful[index];
  if (previous.sha === current.sha) continue;

  const comparison = await github(
    `/compare/${encodeURIComponent(previous.sha)}...${encodeURIComponent(current.sha)}`
  );
  if (comparison.total_commits > 250) continue;

  for (const commit of comparison.commits || []) {
    const committedAt = Date.parse(commit.commit?.committer?.date || '');
    if (Number.isFinite(committedAt) && committedAt <= current.time) {
      leadTimesMinutes.push((current.time - committedAt) / 60_000);
    }
  }
}

const recoveryTimesMinutes = [];
let failureStartedAt = null;
for (const event of events) {
  if (['failure', 'error'].includes(event.state) && failureStartedAt === null) {
    failureStartedAt = event.time;
  } else if (event.state === 'success' && failureStartedAt !== null) {
    recoveryTimesMinutes.push((event.time - failureStartedAt) / 60_000);
    failureStartedAt = null;
  }
}

const leadTime = median(leadTimesMinutes);
const meanTimeToRestore = recoveryTimesMinutes.length
  ? recoveryTimesMinutes.reduce((sum, value) => sum + value, 0) /
    recoveryTimesMinutes.length
  : null;
const changeFailureRate = terminal.length
  ? (failed.length / terminal.length) * 100
  : null;
const deploymentsPerWeek = successful.length / (days / 7);
const deploymentFrequencyLabel = terminal.length
  ? `${deploymentsPerWeek.toFixed(2)} successful deployments/week`
  : 'N/D';
const failureRateLabel =
  changeFailureRate === null ? 'N/D' : `${changeFailureRate.toFixed(1)}%`;
const report = [
  `# DORA delivery report`,
  '',
  `- Repository: ${repository}`,
  `- Source: GitHub Deployments for the \`production\` environment`,
  `- Window: ${days} days`,
  `- Successful production deployments: ${successful.length}`,
  `- Failed production deployments: ${failed.length}`,
  '',
  '| Metric | Result |',
  '|---|---:|',
  `| Deployment frequency | ${deploymentFrequencyLabel} |`,
  `| Lead time for changes (median) | ${formatDuration(leadTime, 60, 'hours')} |`,
  `| Change failure rate | ${failureRateLabel} |`,
  `| Time to restore service (mean) | ${formatDuration(meanTimeToRestore, 60, 'hours')} |`,
  '',
  'N/D means GitHub has no matching production deployment or status data for that metric. Lead time excludes the first deployment in the window and comparisons over 250 commits. The change failure rate uses failed/error deployment statuses as a proxy; recovery time measures the interval from a failed deployment to the next successful production deployment and is not an incident-linked MTTR.',
  '',
  'This report uses GitHub Actions `GITHUB_TOKEN` at runtime. It does not store a token in the repository.',
  '',
].join('\n');

await writeFile('dora-report.md', report, 'utf8');
if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, report, 'utf8');
}
console.log(report);
