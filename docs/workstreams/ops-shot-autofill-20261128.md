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
