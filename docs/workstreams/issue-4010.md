# Issue #4010 — public setup guide before account creation

DIC_PREFLIGHT_VERIFIED development_sha=bbde6e8f934d3629ee70539b09667bd80e3ef59c preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

- Authority: Owner December 10, 2026: add a link to the setup guide on the website home screen before account creation so visitors can view the video and guide before deciding to sign up. No new Publish command. Reviewed AGENTS, Master Specification, Decision Ledger, approval matrix, live queue, #4001, #1596, relevant source, open PRs and exact existing CI. Current production 573f0d60931b7adbf2c5851cc462925a1de1f12f, Netlify 6b1a43a16e191273730d705a READY/current; no provider mutation. Existing #4008 READY preserved.
- Acceptance: public home/sign-in only, a secondary full-width View Setup Guide & Video control before Create An Account, existing fixed guide with V6 video, no account, no mutation, close and normal signup/back; desktop/mobile. Reuse exact public markup and click handler; do not change Auth, RLS, data, existing welcome/Settings help or media. Source and both test paths match published bytes before this change. Files: site/cloud/main.js, tests/issue37-in-app-help.test.mjs, tests/browser/cloud_owner_qa.py, docs/MASTER_SPECIFICATION.md, docs/DECISION_LEDGER.json, docs/APPROVAL_COVERAGE_MATRIX.json, docs/RELEASE_QUEUE.json, docs/workstreams/README.md, docs/CURRENT_STATUS.md; same-commit journal. Scope recorded in BOTH governing files.
- Tests: Node source contract and actual signed-out Chromium 390/1100px checks added; native CI pending. No physical device or live signed-in test claimed. Existing approved media hash unchanged. Queue TESTING until exact merged CI, isolated five-job candidate and actual main publisher parity; retain prior READY certificate.
- Next: verify exact CI, resolve failures, nonforce integrate, then certify combined batch without release/grant/provider write.

## Initial native fast gate repair

DIC_PREFLIGHT_VERIFIED development_sha=bbde6e8f934d3629ee70539b09667bd80e3ef59c preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

Initial 7ef9dc6e exact PR browser job 149353750725 / run 48602854031 cheap import/build graph PASS; queue schema HOLD because TESTING row omitted required nullable merged_source_sha. Correct to explicit null until actual integration; no source/test/check weakening, no READY. Repeat failed exact-head validation and verify actual browser. Container direct GitHub DNS unavailable; native Actions is available.

## December 10 UTC — exact PR checks and nonforce integration (TESTING)

DIC_PREFLIGHT_VERIFIED development_sha=42f61340d6a1451932360943fefa583bd64f1dbe preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

Exact corrected PR head 7d9eafc57757135117934a234471ac2ea071ab42: approval 48603190441/149354890468, validate 48603190553/149354890947, cloud 48603190708/149354892820, mobile-browser 48603190708/149354893572, isolated SQL 48603190624/149354891715 all completed SUCCESS. Three disjoint HIGH Node shards, lint, one packaged build/import graph, actual signed-out 390px/1100px Chromium public setup guide and V6 video before signup, no account or mutation, normal signup/back preserved; isolated schema, signed HTTP ownership and snapshot checks successful. Targeted cloud lane not applicable; original603 skipped, not PASS.

PR #4011 nonforce merge [skip netlify] 42f61340d6a1451932360943fefa583bd64f1dbe, first parent bbde6e8f934d3629ee70539b09667bd80e3ef59c, exact entire Git tree d5a0259b6d8bd1d75b17ed35c094ab685ac41d01 equals tested PR head. Exact merged PUSH approval 48607918525/149371922106, validate 48607920692/149371929993, cloud 48607918537/149371921025 and mobile 48607918537/149371921724 observed in progress, not PASS. No duplicate dispatch.

Initial schema HOLD preserved; corrected head passed. No production or provider changes. Prior #4008 READY and all unrelated queue rows unchanged. Next: read the actual merged jobs above, reconcile completed receipts, stage a provisional combined queue via canonical current-main read-only planner and require five frozen jobs, actual prepromotion parity, staging ancestry, integrated approval and final live parity before READY. No duplicate CI or release.

## December 10 UTC — exact merged native CI complete (TESTING)

DIC_PREFLIGHT_VERIFIED development_sha=182ef5f61b7a5798f006fb637ea76600099fbc15 preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

Exact merged PUSH 42f61340d6a1451932360943fefa583bd64f1dbe approval 48607918525/149371922106, validate 48607920692/149371929993, cloud 48607918537/149371921025, mobile-browser 48607918537/149371921724 completed SUCCESS. Three disjoint HIGH Node shards, one lint, one packaged build and import graph, actual Chromium signed-out 390px/1100px guide/V6 before signup, no account/mutation and normal signup/back preserved (browser log 17:45:59 UTC); 82 accessibility assertions and synthetic existing Admin acceptance. SQL exact PR head completed SUCCESS and complete merged tree identical; no duplicate SQL run. Unrelated #33 R171 and selected shared-dependency workflows completed SUCCESS, not #33 certification. No real production or physical-device testing.

All #4008 READY source/certificate and #33 queue records unchanged; main and release/production refs verified unchanged. Next canonical nonpublishing combined source plan; five frozen jobs and actual publisher parity required. No publication or production/provider writes.

## Provisional combined candidate staging anchor — not live READY

DIC_PREFLIGHT_VERIFIED development_sha=62d118f65fd10d7939679581e240b1e7483d4d56 preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

For canonical main read-only isolation, this work-branch-only queue selects the independently certified #4008 and exactly merged/tested #4010. Only #4010 state and blockers differ from live TESTING; #4008 and unrelated #33 records unchanged. This is a provisional candidate selection, not promotion or publication. Require exact canonical tree receipt, five successful candidate jobs and actual publisher prepromotion parity; integrate this actual staging ancestor and new certificate only after evidence.

## Isolated transfer-only canonical planner invocation

DIC_PREFLIGHT_VERIFIED development_sha=62d118f65fd10d7939679581e240b1e7483d4d56 preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

Pinned current main 81aaa92ae3b2ddc87b16edec0471eec89ff162d7; exact staging anchor 9562d614c38c5434ef90673364a86e02b8ab2daf; live TESTING source 62d118f65fd10d7939679581e240b1e7483d4d56; provisional queue 1ca10445a3eb0fce3cd1a74a7ce7722c2f1e9d44. One read-only canonical source receipt. No ref, release, grant, provider, data, or production effects; transfer workflow stays off development and main.

## Exact canonical combined candidate and prepromotion parity

DIC_PREFLIGHT_VERIFIED development_sha=62d118f65fd10d7939679581e240b1e7483d4d56 preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

Canonical current-main source receipt 48608698697/149374745756 SUCCESS, reconstructed all 426 deltas by SHA in six batches, exact tree 64578e2e1a9885ede7898df4ba3b30b906a8e6ea. Frozen 19136ac62de7f4ffadc33252679e7183845e3216, sole parent 9562d614c38c5434ef90673364a86e02b8ab2daf, release-candidates/ready3347-2490a61b463cbd06d06b, manifest e004972c8820b5a07676fc0d3a7549614b7c9b8d, queue 1ca10445a3eb0fce3cd1a74a7ce7722c2f1e9d44. Excluded three #33 runtime paths, restored 272 workflows, excluded 149 tests. Only #4008 and #4010 selected. Exact native candidate run IDs 48608950827, 48608950956, 48608950945, 48608951017 in progress, not PASS. Actual current-main publisher gate read-only prepromotion checks both rows, all five exact successful jobs, baseline consumption, source/test/manifest, import/export and untouched excluded paths. No production/provider/grant effects; live #4010 remains TESTING until complete evidence and integrated approval.

## Final integrated live read-only parity invocation

DIC_PREFLIGHT_VERIFIED development_sha=cc5983d77cea02a1c90aa53763a0151d74f6dfd8 preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

Actual staging ancestor and exact candidate queue/certificate integrated together at cc5983d77cea02a1c90aa53763a0151d74f6dfd8. Five exact native jobs SUCCESS, actual prepromotion 48609166920/149376434739 SUCCESS. Current main 81aaa92ae3b2ddc87b16edec0471eec89ff162d7, production 573f0d60931b7adbf2c5851cc462925a1de1f12f, exact queue 1ca10445a3eb0fce3cd1a74a7ce7722c2f1e9d44, certificate a0bb75ff2ee2b280a11efa42a09d575313b0ee29. Invoke unchanged actual main verify-certified-ready-evidence.mjs against integrated source; no release, grant, provider or production effects. Terminal readback pending.
