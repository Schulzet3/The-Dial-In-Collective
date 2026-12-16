// Fail open on GitHub API uncertainty: a second encrypted snapshot is safer than a missed backup.
// This guard ONLY deduplicates scheduled 08:00-to-08:00 UTC backup cycles. Push/manual recovery stays unchanged.
import { appendFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const WORKFLOW = 'nightly-backup.yml';
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// Keep the existing 08:00 UTC anchor but cover every instant, including delayed
// scheduled runs after midnight. The start is inclusive and the end exclusive.
export function backupCycle(now) {
  const date = new Date(now.getTime() - 8 * HOUR_MS).toISOString().slice(0, 10);
  const start = `${date}T08:00:00Z`;
  const end = new Date(Date.parse(start) + DAY_MS).toISOString().replace('.000Z', 'Z');
  return { date, start, end };
}

export function sameDayScheduledRun(run, date, currentRunId) {
  // date is the UTC date on which this backup cycle starts.
  const start = Date.parse(`${date}T08:00:00Z`);
  const created = typeof run?.created_at === 'string' ? Date.parse(run.created_at) : NaN;
  return run && run.event === 'schedule' && run.head_branch === 'main' &&
    run.conclusion === 'success' && String(run.id) !== String(currentRunId) &&
    Number.isFinite(created) && created >= start && created < start + DAY_MS;
}

export async function findCompletedBackup({ repository, token, currentRunId, now = new Date(), fetcher = fetch, diagnostic = () => {} }) {
  if (!/^[-\w]+\/[-\w.]+$/.test(repository) || !token || !/^\d+$/.test(String(currentRunId))) {
    throw new Error('Missing or invalid GitHub schedule-guard inputs');
  }
  const { date, start, end } = backupCycle(now);
  diagnostic(`DIC backup guard UTC cycle: ${start} to ${end} (end exclusive)`);
  const search = new URLSearchParams({
    event: 'schedule', branch: 'main', status: 'success',
    created: `${start}..${end}`, per_page: '100',
  });
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Cache-Control': 'no-cache',
  };
  async function githubJson(path) {
    const response = await fetcher(`https://api.github.com/repos/${repository}/${path}`, { headers });
    if (!response.ok) throw new Error(`GitHub schedule-guard API returned HTTP ${response.status}`);
    return response.json();
  }
  async function inspectRuns(path, { filtered }) {
    const listing = await githubJson(path);
    if (!Array.isArray(listing.workflow_runs) || (filtered && listing.total_count > 100)) {
      throw new Error('GitHub backup run listing was incomplete');
    }
    // An unfiltered page can include older runs and more than 100 total results.
    // A positive match is sufficient; absence on that page never proves a backup exists.
    const candidates = listing.workflow_runs.filter(run => sameDayScheduledRun(run, date, currentRunId) && Date.parse(run.created_at) <= now.getTime());
    diagnostic(`DIC backup guard ${filtered ? 'filtered' : 'unfiltered'} lookup: ${listing.workflow_runs.length} runs, ${candidates.length} eligible`);
    for (const run of candidates) {
      // A skipped fallback has conclusion=success but NO ciphertext artifact.
      // Never let such an empty success suppress the next backup attempt.
      const artifactListing = await githubJson(`actions/runs/${run.id}/artifacts?per_page=100`);
      if (!Array.isArray(artifactListing.artifacts) || artifactListing.total_count > 100) {
        throw new Error('GitHub backup artifact listing was incomplete');
      }
      const artifact = artifactListing.artifacts.find(a => a.name === `dic-encrypted-nightly-${run.id}` && a.expired === false && a.size_in_bytes > 0);
      diagnostic(`DIC backup guard candidate ${run.id}: ${artifactListing.artifacts.length} artifacts, qualifying ciphertext ${Boolean(artifact)}`);
      if (artifact) return { runId: run.id, artifactId: artifact.id, date };
    }
    return null;
  }
  const workflowRuns = `actions/workflows/${WORKFLOW}/runs`;
  let primaryError;
  try {
    const existing = await inspectRuns(`${workflowRuns}?${search}`, { filtered: true });
    if (existing) return existing;
  } catch (error) {
    primaryError = error;
    diagnostic('DIC backup guard filtered lookup uncertain; checking unfiltered history');
  }
  // The #28 incident may reflect omission in a filtered run or artifact lookup.
  // Its actual runner API response was not captured. Check unfiltered workflow
  // history using the same strict local eligibility and artifact proof. Never suppress on absence or API error.
  const existing = await inspectRuns(`${workflowRuns}?per_page=100`, { filtered: false });
  if (existing) return existing;
  if (primaryError) throw primaryError;
  return null;
}

export async function decideScheduledBackup(env, { fetcher = fetch, now = new Date(), diagnostic = () => {} } = {}) {
  if (env.GITHUB_EVENT_NAME !== 'schedule') return { runBackup: true, reason: 'Non-scheduled trigger preserved' };
  try {
    const existing = await findCompletedBackup({
      repository: env.GITHUB_REPOSITORY, token: env.GH_TOKEN,
      currentRunId: env.GITHUB_RUN_ID, now, fetcher, diagnostic,
    });
    if (existing) return { runBackup: false, reason: `Already encrypted successfully in this UTC backup cycle: run ${existing.runId}, artifact ${existing.artifactId}` };
    return { runBackup: true, reason: 'No completed scheduled ciphertext artifact in this UTC backup window' };
  } catch (error) {
    return { runBackup: true, reason: `Cannot prove a prior completed backup; fail open (${error.message})` };
  }
}

export async function main() {
  const decision = await decideScheduledBackup(process.env, { diagnostic: console.log });
  console.log(`DIC backup guard: ${decision.reason}`);
  if (process.env.GITHUB_OUTPUT) {
    await appendFile(process.env.GITHUB_OUTPUT, `run_backup=${decision.runBackup}\n`, 'utf8');
  }
  if (!decision.runBackup) console.log('Backup safely skipped; the earlier verified ciphertext artifact remains available.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
