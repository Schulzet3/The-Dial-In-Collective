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

## December 10 UTC — combined frozen evidence and integrated certificate (terminal readback pending)

DIC_PREFLIGHT_VERIFIED development_sha=62d118f65fd10d7939679581e240b1e7483d4d56 preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

Canonical current-main planner 48608698697/149374745756 SUCCESS, actual staging ancestor 9562d614c38c5434ef90673364a86e02b8ab2daf, exact frozen candidate 19136ac62de7f4ffadc33252679e7183845e3216, tree 64578e2e1a9885ede7898df4ba3b30b906a8e6ea, queue blob 1ca10445a3eb0fce3cd1a74a7ce7722c2f1e9d44. All 426 canonical deltas reconstructed exactly; three #33 runtime paths and 272 workflows restored to published bytes and 149 unready tests excluded. Five exact candidate jobs completed SUCCESS: validate 48608950827/149375666125, isolated SQL 48608950956/149375666366, approval 48608950945/149375666628, mobile-browser 48608951017/149375667436, cloud-tests 48608951017/149375668301. Actual 5410 Node PASS/0 FAIL/6 SKIP, 4 security PASS, lint PASS, one build, 390px/1100px signed-out Chromium setup guide/V6 and signup/back, 82 a11y assertions, existing synthetic Admin history, isolated SQL and 101 signed HTTP assertions PASS. Cloud-specific lane NOT_APPLICABLE (full Node validate), not a separate test PASS. Actual unchanged main publisher prepromotion parity 48609166920/149376434739 SUCCESS 17:53:20 UTC, exact selected #4008/#4010, exact source/test, imports/exports, baseline, exclusion bytes and queue, fingerprint 1ae7d8387a28c31c03ec12493208838ca45dc5d2488a86185ac046d9b0c1cda4.

Integrate actual staging ancestor and returned certificate together with exact candidate queue. #4008 and both excluded #33 records unchanged. Integrated exact approval and actual live publisher readback still required before final READY claim. Netlify 6b1a43a16e191273730d705a READY/current; production 573f0d60931b7adbf2c5851cc462925a1de1f12f unchanged. No grant, release request, publication, provider/data mutation, backup, or physical-device/production test claimed.

## December 10 UTC — VERIFIED READY, no publication

DIC_PREFLIGHT_VERIFIED development_sha=cc5983d77cea02a1c90aa53763a0151d74f6dfd8 preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

Integrated exact development cc5983d77cea02a1c90aa53763a0151d74f6dfd8 includes actual staging ancestor 9562d614c38c5434ef90673364a86e02b8ab2daf, exact frozen queue/certificate. Approval 48610110553/149379823188 completed SUCCESS (17:56:27 UTC FROZEN_CANDIDATE_VERIFIED 2 READY, five native completed successful jobs). Actual unchanged main final live read-only publisher parity 48610243116/149380303307 completed SUCCESS (17:57:05 UTC READ_ONLY_CERTIFIED_READY_EVIDENCE_SUCCESS, count 2, exact candidate 19136ac62de7f4ffadc33252679e7183845e3216, #4008 and #4010, baseline 30949164547eb746dd261bac7c352659e0d4af36). Initial prepromotion parity 48609166920/149376434739 SUCCESS 17:53:20 UTC. All frozen source/test/workflow bytes and certificate unchanged. Queue 474 DEPLOYED, 2 READY, 2 IN_PROGRESS; #4008 independently certified READY and excluded #33 unchanged. No Publish.

Owner acceptance verified: public signed-out home control before Create An Account opens existing setup guide/V6 video; no account/mutation; close and normal signup/back. Exact 390px/1100px Chromium, Node, lint and frozen five-job evidence above. Real production and physical-device sessions not tested; original603 SKIPPED, cloud-specific lane NOT_APPLICABLE (full Node validate). Preparation 17:48:21 staging anchor to 17:57:05 final parity UTC (8m44s); no publication timing applicable. Initial nullable-field schema HOLD repaired without weakening checks. No grant, release request, production staging, publication, data/provider changes or extra backup. Production ref 573f0d60931b7adbf2c5851cc462925a1de1f12f and main 81aaa92ae3b2ddc87b16edec0471eec89ff162d7 unchanged. Reconcile issue #4010 and verify exact docs-only closeout approval; retain exact queue/certificate.
