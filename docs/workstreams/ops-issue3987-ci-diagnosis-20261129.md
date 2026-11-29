# Issue3987 exact integration failure recovery

DIC_PREFLIGHT_VERIFIED development_sha=c85c35ec51dce4753b49582f205d5bc7e56c459b preflight_blob_sha=c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f

Authority: owner requests immediate repair and publication of the existing autofill scope. Continue docs/workstreams/ops-shot-autofill-20261128.md and PR3990, not an unrelated implementation. Acceptance: identify exact failure evidence, repair only actual defects, verify all applicable integration and frozen candidate checks, then sole authorized main publisher and provider readback.

Diagnostic46281879201 failed before running focused tests because gh refused ANSI escape sequences in the downloaded CI log. Correct that read transport with the error-prescribed --allow-escape-sequences flag; do not weaken tests. Preserve raw logs and concise failure excerpts plus an exact Git bundle for independent local reproduction of PR head1b9, main and production. All workflow permissions remain read-only; no secrets printed, provider writes, publisher calls or production effects. This helper remains isolated on its existing ops branch and is not app/release source.

Local exact c85 focused actual-engine checks: node --test tests/shot-sticky-autofill.test.mjs tests/shot-temperature-preservation.test.mjs tests/issue455-r270-temperature-context-provenance.test.mjs: 61 PASS, 0 failures/skips. This is not a claim that failed hosted integration is repaired. Workflow syntax and scope inspected; hosted diagnostic pending. No source/test change guessed from inconsistent prior log summaries. Frozen341c and all six exclusions remain unchanged. Next: download verified evidence, reproduce actual failed tests, fix and validate integration, then publish only the approved frozen autofill batch.
