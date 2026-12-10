# Issue #4010 — public setup guide before account creation

DIC_PREFLIGHT_VERIFIED development_sha=bbde6e8f934d3629ee70539b09667bd80e3ef59c preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

- Authority: Owner December 10, 2026: add a link to the setup guide on the website home screen before account creation so visitors can view the video and guide before deciding to sign up. No new Publish command. Reviewed AGENTS, Master Specification, Decision Ledger, approval matrix, live queue, #4001, #1596, relevant source, open PRs and exact existing CI. Current production 573f0d60931b7adbf2c5851cc462925a1de1f12f, Netlify 6b1a43a16e191273730d705a READY/current; no provider mutation. Existing #4008 READY preserved.
- Acceptance: public home/sign-in only, a secondary full-width View Setup Guide & Video control before Create An Account, existing fixed guide with V6 video, no account, no mutation, close and normal signup/back; desktop/mobile. Reuse exact public markup and click handler; do not change Auth, RLS, data, existing welcome/Settings help or media. Source and both test paths match published bytes before this change. Files: site/cloud/main.js, tests/issue37-in-app-help.test.mjs, tests/browser/cloud_owner_qa.py, docs/MASTER_SPECIFICATION.md, docs/DECISION_LEDGER.json, docs/APPROVAL_COVERAGE_MATRIX.json, docs/RELEASE_QUEUE.json, docs/workstreams/README.md, docs/CURRENT_STATUS.md; same-commit journal. Scope recorded in BOTH governing files.
- Tests: Node source contract and actual signed-out Chromium 390/1100px checks added; native CI pending. No physical device or live signed-in test claimed. Existing approved media hash unchanged. Queue TESTING until exact merged CI, isolated five-job candidate and actual main publisher parity; retain prior READY certificate.
- Next: verify exact CI, resolve failures, nonforce integrate, then certify combined batch without release/grant/provider write.

## Initial native fast gate repair

DIC_PREFLIGHT_VERIFIED development_sha=bbde6e8f934d3629ee70539b09667bd80e3ef59c preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

Initial 7ef9dc6e exact PR browser job 149353750725 / run 48602854031 cheap import/build graph PASS; queue schema HOLD because TESTING row omitted required nullable merged_source_sha. Correct to explicit null until actual integration; no source/test/check weakening, no READY. Repeat failed exact-head validation and verify actual browser. Container direct GitHub DNS unavailable; native Actions is available.
