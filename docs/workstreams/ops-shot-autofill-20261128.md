# Issue #3987 - persistent shot defaults

DIC_PREFLIGHT_VERIFIED development_sha=3de096042d1c3b027825d312c7181a3bfb27cd51 preflight_blob_sha=c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f

Owner November 28 directly approved both narrow default changes, testing and one eligible queue publication. Current step: nonpublishing source implementation only. Base source and all five pinned authority/source blobs verified before edits. Source changes: engine prefill, dedicated actual-engine regressions, paired Master/Ledger supersession, coverage, indexed journal, TESTING queue intake and status. No Auth/SQL/provider/member-data change. Prior 52/52 package checks were an isolated extracted harness, NOT app CI. Exact source tests are recorded below.

Acceptance: last valid saved actual temperature across coffees/styles on active setup, successful actual compatible same-coffee grind, manual editability and Make Current, missing/invalid/imported data guards, original records/units/offline/account isolation preserved. New yield/time/ratings/notes stay blank.

## Actual source verification

Node v22.23.5 against the real checked-out engine (no extracted-module override): `node --test tests/shot-sticky-autofill.test.mjs tests/shot-temperature-preservation.test.mjs`.

```text
# tests 55
# pass 55
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 119.497046
```

Approval coverage PASS; git diff whitespace PASS. No build repeated here. Hosted required CI, nonforce integration, source/queue reconciliation and five-job frozen candidate certification remain pending. This branch cannot publish. Next: native connector PR, repair any exact-source failures, integrate, certify, then existing one-use main controller under owner Publish.

## November 29, 2026 - recover exact source for existing chat-led publication

DIC_PREFLIGHT_VERIFIED development_sha=c85c35ec51dce4753b49582f205d5bc7e56c459b preflight_blob_sha=c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f

- Owner reiterates completion and one eligible queue publication. Recover PR #3988 rather than duplicate its merged code. Exact development c85c35ec51dce4753b49582f205d5bc7e56c459b has successful approval, validate, cloud-tests and mobile-browser-qa jobs; the separate exact-selected public-source audit failed because the official #241 source was unavailable. Five-job frozen release certification is not yet proved.
- Isolated helper path `.github/workflows/dic-issue3987-source-recovery.yml` runs ONLY on `ops/3987-source-recovery-20261129`, with contents:read, no persisted checkout credentials, exact pinned development/main/published refs and verified preflight blob. It bundles only existing Git objects plus repository queue/status into a one-day Actions artifact. Local-only recovery refs are not pushed. No secrets, provider data, grant, release request, main/development/release ref update, Netlify build or publication. Do not merge this helper into application or production.
- Reason: repository queue/status exceed the connected Contents API inline limit; the local terminal cannot resolve GitHub. Native GitHub artifact download is verified working. Existing native connector blob/tree/commit/ref writes remain available; prior chat claims that GitHub writes require another environment were incorrect.
- Verification before source commit: YAML parse, exact single-branch trigger, contents-read-only, no git push/deploy commands, pinned refs, no persistent credentials PASS. Application build/tests not repeated for this nonshipped isolated recovery helper; existing feature evidence retained. Hosted source-recovery execution and artifact Git hash/ref readback pending, not PASS.
- Next: download and verify pinned source artifact, reconcile already-published READY63 without replay, certify the genuinely unpublished compatible source, then use the existing sole owner-authorized main publisher and provider readback. Keep issue #3987 open until verified deployment.

## Source-recovery repair after actual runner evidence

DIC_PREFLIGHT_VERIFIED development_sha=c85c35ec51dce4753b49582f205d5bc7e56c459b preflight_blob_sha=c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f

Run 46278825038/job 141396120828 verified all three live refs and the preflight blob, then failed because the checkout lacked the non-ancestral main Git object fe4fd4cb2308b462a34979b827e65b0a7e7b8566. No artifact or production effect occurred. Repair explicitly fetches the two already-verified public main/release commit SHAs read-only, verifies all three objects, and then performs the original local bundle creation. No remote writes, persisted credentials or provider access added. YAML and bash syntax, contents-read-only/no-push checks PASS locally; hosted retry pending. Existing application tests are unchanged and not repeated. Helper branch remains isolated and must not merge into app/main/production. Next: verify artifact and continue existing source-isolated certification/publication route.

## Isolate proven development recovery from Git/REST transport mismatch

DIC_PREFLIGHT_VERIFIED development_sha=c85c35ec51dce4753b49582f205d5bc7e56c459b preflight_blob_sha=c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f

Run 46279171189/job 141397201317 again passed the REST live-ref and development preflight checks, but Git upload-pack rejected exact REST main SHA fe4fd4cb2308b462a34979b827e65b0a7e7b8566 as not our ref. No source artifact or production effect occurred. This repair exports the independently verified development Git bundle and full queue/status first, then records both Git-transport refs and exact REST ref/commit metadata. Main/release bundles are exported only if the exact objects actually exist; unavailable objects are explicitly UNAVAILABLE, never inferred or passed. Artifact upload preserves diagnostic evidence even on later read failures. YAML parse and bash syntax/read-only/no-push checks PASS locally. Hosted execution, source artifact readback, main/release transport reconciliation and frozen candidate certification still pending. No app tests repeated, no remote production refs or provider changes. Next: verify recovered app objects and full queue, resolve exact main source, then continue the sole guarded publication path.
