# Issue #3987 - owner-approved shot defaults

## November 28, 2026 - isolated source preparation

DIC_PREFLIGHT_VERIFIED development_sha=3de096042d1c3b027825d312c7181a3bfb27cd51 preflight_blob_sha=c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f

Authority: direct owner request to carry the last entered temperature across coffees, preserve a coffee's dialed-in grinder setting, implement/test, and then publish the verified queue. Issue #3987 contains acceptance and release boundaries. AGENTS, scoped #455 journal, CURRENT_STATUS, Master Spec, Decision Ledger, coverage, queue, concurrent drafts, exact approval CI and current Netlify deployment were read. No overlapping app-source PR was identified; audit drafts and old release candidate PRs are not integration authority.

This branch contains ONLY an isolated deterministic source-preparation worker, its bounded patch script and this journal. It is not an app change for integration, not a publisher, not a release candidate and must never merge. Local container network access was unavailable; the worker uses the existing GitHub checkout to apply a reviewed patch without replacing large authority/history files through lossy text copies. It checks the pinned development SHA and preflight blob, creates a separate one-parent source branch directly from development, preserves unrelated file bytes and runs focused Node regressions. No secrets other than the standard repository-scoped GITHUB_TOKEN, no provider access, no main/release changes, no force push, no spending/plan change, no database or private user records.

Tests/status: NOT_RUN at this worker commit; exact worker outcome, source branch and native source CI must be read before any verification claim. Source preparation records the narrow owner supersession in BOTH authority files, adds coverage/queue/journal, and preserves temperature opt-in, exact actual precision, equipment/calibration/style/feed/basket separation for grind, offline/history/notes, blank yield/time and account boundaries. The generated source commit excludes this worker and patch script completely. Next: inspect diff and focused results, repair failures, exact CI/integration, isolated frozen certification, then renewed publication preflight and the sole existing controller. No READY or DEPLOYED claim.

## November 28, 2026 - repair source-preparation path validation

DIC_PREFLIGHT_VERIFIED development_sha=3de096042d1c3b027825d312c7181a3bfb27cd51 preflight_blob_sha=c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f

Run 46227501724 / job 141235736952 failed before source commit/push: trim() removed the first git-status porcelain status column, so the allowlist saw ocs/APPROVAL_COVERAGE_MATRIX.json. All bounded patch anchors and JSON parsing had succeeded. Fix: replace that exact one call in the ephemeral script with raw execFileSync output and trimEnd(), retaining leading status bytes; do not weaken the allowed-path assertion. No app/source branch was published by the failed run and no tests ran. Live development still 3de096042d1c3b027825d312c7181a3bfb27cd51. This worker-only repair retains its original isolation/publication restrictions and must not merge. Next run is new exact source preparation, not an uncertain production retry.
