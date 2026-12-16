import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupCycle, sameDayScheduledRun, findCompletedBackup, decideScheduledBackup } from '../scripts/backups/scheduled-backup-guard.mjs';

const now = new Date('2026-11-02T14:20:00Z');
const env = { GITHUB_EVENT_NAME: 'schedule', GITHUB_REPOSITORY: 'Schulzet3/The-Dial-In-Collective', GH_TOKEN: 'test-only', GITHUB_RUN_ID: '1003' };
const run = (overrides = {}) => ({ id: 1002, event: 'schedule', head_branch: 'main', conclusion: 'success', created_at: '2026-11-02T14:10:00Z', ...overrides });
const ciphertext = (id = 1002) => ({ name: `dic-encrypted-nightly-${id}`, id: 9002, size_in_bytes: 500, expired: false });
function api({ runs = [run()], artifacts = [ciphertext()], runCode = 200, artifactCode = 200, total = runs.length } = {}) {
  const calls = [];
  async function fetcher(url, { headers }) {
    calls.push(url);
    assert.match(headers.Authorization, /^Bearer /);
    const isRuns = url.includes('/workflows/');
    return {
      ok: (isRuns ? runCode : artifactCode) === 200,
      status: isRuns ? runCode : artifactCode,
      json: async () => isRuns ? { total_count: total, workflow_runs: runs } : { total_count: artifacts.length, artifacts },
    };
  }
  return { fetcher, calls };
}

test('only a successful schedule on main in the current continuous 08:00-to-08:00 UTC cycle qualifies', () => {
  assert.equal(sameDayScheduledRun(run(), '2026-11-02', 1003), true);
  for (const change of [{ event: 'push' }, { head_branch: 'release/production' }, { conclusion: 'failure' }, { id: 1003 }, { created_at: '2026-11-01T23:40:00Z' }, { created_at: '2026-11-02T07:59:59Z' }]) {
    assert.equal(sameDayScheduledRun(run(change), '2026-11-02', 1003), false);
  }
});
test('an existing successful scheduled ciphertext artifact skips a duplicate', async () => {
  const mock = api();
  const decision = await decideScheduledBackup(env, { now, fetcher: mock.fetcher });
  assert.equal(decision.runBackup, false);
  assert.equal(mock.calls.length, 2);
  assert.ok(mock.calls[0].includes('created=2026-11-02T08%3A00%3A00Z'));
});
test('empty successful fallback has no artifact and cannot suppress a real backup', async () => {
  const mock = api({ artifacts: [] });
  assert.equal((await decideScheduledBackup(env, { now, fetcher: mock.fetcher })).runBackup, true);
});
test('expired, empty, or wrongly named archive never suppresses a backup', async () => {
  for (const artifacts of [[{ ...ciphertext(), expired: true }], [{ ...ciphertext(), size_in_bytes: 0 }], [ciphertext(988)]]) {
    assert.equal((await decideScheduledBackup(env, { now, fetcher: api({ artifacts }).fetcher })).runBackup, true);
  }
});
test('a previous scheduled failed run does not suppress a fresh try', async () => {
  const mock = api({ runs: [run({ conclusion: 'failure' })] });
  assert.equal((await findCompletedBackup({ repository: env.GITHUB_REPOSITORY, token: env.GH_TOKEN, currentRunId: env.GITHUB_RUN_ID, now, fetcher: mock.fetcher })), null);
  assert.equal(mock.calls.length, 2);
});
test('push/manual always preserve the original backup regardless of API state', async () => {
  for (const trigger of ['push', 'workflow_dispatch']) {
    const decision = await decideScheduledBackup({ ...env, GITHUB_EVENT_NAME: trigger }, { now, fetcher: () => { throw new Error('Should not query GitHub'); } });
    assert.equal(decision.runBackup, true);
  }
});
test('API outage, absent token, and incomplete listing fail open to preserve backup availability', async () => {
  for (const config of [{ runCode: 403 }, { artifactCode: 500 }, { total: 101, artifacts: [] }]) {
    const mock = api(config);
    assert.equal((await decideScheduledBackup(env, { now, fetcher: mock.fetcher })).runBackup, true);
  }
  assert.equal((await decideScheduledBackup({ ...env, GH_TOKEN: '' }, { now })).runBackup, true);
});
test('a later backup succeeds if an earlier successful fallback had no ciphertext but another run did', async () => {
  const mock = api({ runs: [run({ id: 1001 }), run({ id: 1002 })], artifacts: [ciphertext(1002)] });
  const result = await findCompletedBackup({ repository: env.GITHUB_REPOSITORY, token: env.GH_TOKEN, currentRunId: env.GITHUB_RUN_ID, now, fetcher: mock.fetcher });
  assert.equal(result?.runId, 1002);
});

test('December 16 incident replay: unfiltered history finds a completed archive omitted by filtered lookup', async () => {
  const at = new Date('2026-12-16T18:58:32Z');
  const previous = run({ id: 49872516890, created_at: '2026-12-16T18:30:00Z' });
  const current = run({ id: 49878427425, created_at: '2026-12-16T18:58:18Z', conclusion: null });
  const archive = { ...ciphertext(previous.id), id: 17034921653, size_in_bytes: 43989986 };
  const calls = [];
  const fetcher = async url => {
    calls.push(url);
    const query = new URL(url).searchParams;
    const data = url.includes('/artifacts?') ? { total_count: 1, artifacts: [archive] }
      : query.has('created') ? { total_count: 0, workflow_runs: [] }
      : { total_count: 600, workflow_runs: [current, previous] };
    return { ok: true, json: async () => data };
  };
  const decision = await decideScheduledBackup({ ...env, GITHUB_RUN_ID: String(current.id) }, { now: at, fetcher });
  assert.equal(decision.runBackup, false);
  assert.match(decision.reason, /49872516890.*17034921653/);
  assert.equal(calls.length, 3);
  assert.equal(new URL(calls[1]).search, '?per_page=100');
});

test('unfiltered fallback never suppresses wrong-day, push, self, failed, or empty success', async () => {
  const candidates = [run({ created_at: '2026-11-01T18:30:00Z' }), run({ event: 'push' }),
    run({ id: 1003 }), run({ conclusion: 'failure' }), run({ head_branch: 'other' }), run()];
  const fetcher = async url => {
    const data = url.includes('/artifacts?') ? { total_count: 0, artifacts: [] }
      : new URL(url).searchParams.has('created') ? { total_count: 0, workflow_runs: [] }
      : { total_count: 600, workflow_runs: candidates };
    return { ok: true, json: async () => data };
  };
  assert.equal((await decideScheduledBackup(env, { now, fetcher })).runBackup, true);
});

test('filtered outage can be recovered only by exact unfiltered ciphertext proof', async () => {
  for (const proof of [true, false]) {
    const fetcher = async url => {
      if (new URL(url).searchParams.has('created')) return { ok: false, status: 503 };
      const data = url.includes('/artifacts?') ? { total_count: Number(proof), artifacts: proof ? [ciphertext()] : [] }
        : { total_count: 600, workflow_runs: [run()] };
      return { ok: true, json: async () => data };
    };
    const decision = await decideScheduledBackup(env, { now, fetcher });
    assert.equal(decision.runBackup, !proof);
    if (!proof) assert.match(decision.reason, /fail open/);
  }
});

test('unfiltered lookup failure after filtered omission fails open', async () => {
  const fetcher = async url => new URL(url).searchParams.has('created')
    ? { ok: true, json: async () => ({ total_count: 0, workflow_runs: [] }) }
    : { ok: false, status: 503 };
  const decision = await decideScheduledBackup(env, { now, fetcher });
  assert.equal(decision.runBackup, true);
  assert.match(decision.reason, /fail open/);
});

test('artifact listing omission is retried before declaring no prior archive', async () => {
  let artifactCalls = 0;
  const fetcher = async url => {
    const data = url.includes('/artifacts?')
      ? { total_count: Number(++artifactCalls > 1), artifacts: artifactCalls > 1 ? [ciphertext()] : [] }
      : { total_count: 1, workflow_runs: [run()] };
    return { ok: true, json: async () => data };
  };
  const diagnostics = [];
  const decision = await decideScheduledBackup(env, { now, fetcher, diagnostic: message => diagnostics.push(message) });
  assert.equal(decision.runBackup, false);
  assert.equal(artifactCalls, 2);
  assert.ok(diagnostics.some(message => message.includes('qualifying ciphertext false')));
  assert.ok(diagnostics.some(message => message.includes('qualifying ciphertext true')));
  assert.ok(diagnostics.every(message => !message.includes(env.GH_TOKEN)));
});

test('08:00 UTC anchors contiguous exactly 24-hour cycles across midnight, leap day, month and year boundaries', () => {
  for (const [instant, start, end] of [
    ['2026-12-16T07:59:59.999Z', '2026-12-15T08:00:00Z', '2026-12-16T08:00:00Z'],
    ['2026-12-16T08:00:00Z', '2026-12-16T08:00:00Z', '2026-12-17T08:00:00Z'],
    ['2026-12-16T00:00:00Z', '2026-12-15T08:00:00Z', '2026-12-16T08:00:00Z'],
    ['2027-01-01T02:00:00Z', '2026-12-31T08:00:00Z', '2027-01-01T08:00:00Z'],
    ['2024-03-01T02:00:00Z', '2024-02-29T08:00:00Z', '2024-03-01T08:00:00Z'],
  ]) {
    const cycle = backupCycle(new Date(instant));
    assert.equal(cycle.start, start);
    assert.equal(cycle.end, end);
    assert.equal(Date.parse(end) - Date.parse(start), 86400000);
  }
});

test('cycle uses inclusive start and exclusive end; invalid or old timestamps cannot suppress a backup', () => {
  for (const [created_at, eligible] of [
    ['2026-12-15T07:59:59.999Z', false], ['2026-12-15T08:00:00Z', true],
    ['2026-12-15T23:59:59.999Z', true], ['2026-12-16T00:00:00Z', true],
    ['2026-12-16T07:59:59.999Z', true], ['2026-12-16T08:00:00Z', false],
    ['not-a-timestamp', false],
  ]) {
    assert.equal(sameDayScheduledRun(run({ created_at }), '2026-12-15', 1003), eligible);
  }
});

test('December 16 pre-08:00 duplicates are suppressed by a valid prior-day or same-cycle overnight archive', async () => {
  const overnight = new Date('2026-12-16T05:53:55Z');
  for (const previous of [
    run({ id: 49513844572, created_at: '2026-12-15T10:00:48Z' }),
    run({ id: 49718701814, created_at: '2026-12-16T04:29:59Z' }),
  ]) {
    const mock = api({ runs: [previous], artifacts: [ciphertext(previous.id)] });
    const decision = await decideScheduledBackup(env, { now: overnight, fetcher: mock.fetcher });
    assert.equal(decision.runBackup, false);
    const query = new URL(mock.calls[0]).searchParams;
    assert.equal(query.get('created'), '2026-12-15T08:00:00Z..2026-12-16T08:00:00Z');
  }
});

test('new 08:00 cycle, missing overnight archive, or API error still permit an actual backup', async () => {
  const prior = run({ created_at: '2026-12-16T07:59:59Z' });
  const next = new Date('2026-12-16T08:00:00Z');
  assert.equal((await decideScheduledBackup(env, { now: next, fetcher: api({ runs: [prior] }).fetcher })).runBackup, true);
  const overnight = new Date('2026-12-16T05:53:55Z');
  const inCycle = run({ created_at: '2026-12-16T04:29:59Z' });
  for (const config of [{ runs: [inCycle], artifacts: [] }, { runs: [inCycle], runCode: 503 }, { runs: [inCycle], artifactCode: 503 }]) {
    assert.equal((await decideScheduledBackup(env, { now: overnight, fetcher: api(config).fetcher })).runBackup, true);
  }
  // A future timestamp cannot be positive evidence at the current decision instant.
  assert.equal((await decideScheduledBackup(env, { now: overnight, fetcher: api({ runs: [prior] }).fetcher })).runBackup, true);
});

test('cross-midnight unfiltered fallback still recovers omitted positive evidence', async () => {
  const previous = run({ created_at: '2026-12-15T23:58:00Z' });
  const overnight = new Date('2026-12-16T00:05:00Z');
  const fetcher = async url => {
    const data = url.includes('/artifacts?') ? { total_count: 1, artifacts: [ciphertext()] }
      : new URL(url).searchParams.has('created') ? { total_count: 0, workflow_runs: [] }
      : { total_count: 600, workflow_runs: [previous] };
    return { ok: true, json: async () => data };
  };
  assert.equal((await decideScheduledBackup(env, { now: overnight, fetcher })).runBackup, false);
});
