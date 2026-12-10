# #4012 — One-click signup approval

DIC_PREFLIGHT_VERIFIED development_sha=fcf6c88095abb57358dbe013f53f64031ac70b39 preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

Owner December 10, 2026 MST requested removal of the account-approval popup. Only verified pending signup Approve becomes direct; rejection and remove/restore/deletion confirmations, existing exact-member RPC, server authorization/admission, expected pending state, busy guard, audit, notifications, private history and notes unchanged. Locked authority recorded in Master Spec and Ledger and coverage. New assertions in existing VM and Chromium fixtures for one-click approval with false confirm, rejection cancellation and repeat/stale/unverified guard; no production identity used. Applicable CI pending. No provider changes, grants, spending or publication.

Concurrent owner-approved READY2-01 release completed controller 48623974289 SUCCESS and Netlify 6b1af81db060a22a10b0fd53 READY/current at 3d3d29af9de74bb958a3231f54be3e97c64a6e99. Verified comparison 4fde8eb1bee17325b1764abad0fd99c83637703f..fcf6c88095abb57358dbe013f53f64031ac70b39: only five release-closeout docs changed; prior prepared source/test/authority blobs unchanged. Rebuilt queue and status from settled live baseline 19136ac62de7f4ffadc33252679e7183845e3216; no stale queue overwrites. Prior attempt stopped at per-call tool limit before tree/commit; verified work branch absent, reused exact previously created blobs. Next: applicable CI, integrate nonforce, frozen candidate five actual jobs and actual publisher parity before READY. Preview is source-based synthetic demo, not a signed-in production session.

## December 10 UTC — exact failed-job diagnosis and repair

DIC_PREFLIGHT_VERIFIED development_sha=edd05fa3162fd2c22d05bbc98dfae2886ac98467 preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

Initial head 3c3ed6e207b31ad432e43b5673bb1e298fde4516: SQL 48624911924/149432881751 SUCCESS, source security 48624912069/149432882097 SUCCESS, cloud-tests 48624912001/149432881796 SUCCESS; approval 48624911918/149432880879, validate 48624911936/149432881517 and mobile-browser 48624912001/149432882689 FAIL for same defect: newly added owner-decision key was placed out of lexicographic order. All inventory keys present; sort only the new key into correct position (after one_click_resolution), verify exact sorted ledger inventory; no weakening of the coverage guard, no source/test edits. Browser stopped before build; no browser PASS asserted. Prior SQL/security/cloud evidence preserved, no manual retry of successful exact jobs. Nonforce reconcile concurrent terminal release docs at edd05fa3162fd2c22d05bbc98dfae2886ac98467, preserving settled #4008/#4010 queue and hosted postflight. Netlify 6b1af81db060a22a10b0fd53 remains current/READY; main e63b9622211b1051036773cd6c03a91c22f16b46, release 3d3d29af9de74bb958a3231f54be3e97c64a6e99 unchanged. Keep TESTING; verify applicable native repaired head, nonforce integrate then exact merged CI and frozen candidate/publisher parity. No publication or member/provider mutation.


## December 10 UTC — exact repaired and merged CI complete (TESTING)

DIC_PREFLIGHT_VERIFIED development_sha=63ac89be1e057eae0641030eab0358d4112f74c1 preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

Repaired PR head 41c780f97ba542fc35d3788d65a055c25ed71dcc: approval 48626501315/149438556646, validate 48626501354/149438556133, SQL 48626501358/149438556024, cloud 48626501306/149438560687 and mobile 48626501306/149438560035 all SUCCESS; source security 48626501412 SUCCESS. Node shards, lint, browser-owned single build and synthetic admin_invitation_qa.py PASS; 101 isolated signed HTTP assertions PASS. Frozen original603 SKIPPED; unrelated #33 R171 live source unavailable at PR, separate from popup scope, passed merged run 48628420322.

Nonforce PR #4013 merge 63ac89be1e057eae0641030eab0358d4112f74c1, entire Git tree 472bfb0047d6956d3bd81354755451c8f01b1580 identical to tested PR head. Exact merged PUSH approval 48628420507/149445408835, validate 48628420229/149445404380, cloud 48628420366/149445404808 and mobile 48628420366/149445405365 SUCCESS; merged Chromium admin_invitation_qa.py and admin_records_qa.py PASS. Reuse exact identical-tree isolated SQL PASS; no duplicate SQL dispatch. No production member or physical-device tests.

Owner requests completion and update. Live queue #4012 remains TESTING; prior release 3d3d29af9de74bb958a3231f54be3e97c64a6e99 / Netlify 6b1af81db060a22a10b0fd53 read back ready; no new provider writes, grants or publication. Remaining: canonical main read-only source plan, exact frozen five jobs, actual publisher prepromotion/live parity and integrated approval. Existing enabled Finish One-Click Approval automation owns continuation; no duplicate job or task. Preserve unrelated #33 and published #4008/#4010.

## Provisional single-item candidate staging anchor (NOT live READY)

DIC_PREFLIGHT_VERIFIED development_sha=1b57e497e915c8656c83fe8301bc42cabe6d1d5c preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

Work-branch-only queue selects independently tested exact #4012 source, after completed repaired and merged CI. Only this row's state/blockers differ from live TESTING; published base and other queue records unchanged. Canonical actual-main read-only source planner, five exact frozen jobs, actual publisher prepromotion and integrated parity required; no grant, publication or provider writes.


## Canonical read-only source planner (transfer branch only)

DIC_PREFLIGHT_VERIFIED development_sha=1b57e497e915c8656c83fe8301bc42cabe6d1d5c preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

Run the unchanged current main planner against exact provisional anchor 0068116310423059e7a6e9dce9a8a48fce59eaf1; no production changes, grants, deployment, provider writes or candidate ref writes by the workflow.


## Actual publisher prepromotion (transfer only)

DIC_PREFLIGHT_VERIFIED development_sha=1b57e497e915c8656c83fe8301bc42cabe6d1d5c preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

Canonical read-only planner 48629276238 SUCCESS, receipt tree bedfcb0581feb2bac08349083006306acf0cc973 exactly reconstructed (426 deltas, 3 restored unrelated runtime paths, 272 restored workflow paths, 149 excluded unready tests). Frozen candidate 8d9d91c3bfa81ee4c41317bb448561b2a98651c1, four native push workflows for five jobs running: 48629595356, 48629595327, 48629595284, 48629595197. Exact actual main read-only parity waits on their terminal success. No grants, release or provider writes.


## Final live READY readback (transfer only)

DIC_PREFLIGHT_VERIFIED development_sha=5d13dc3a38be6bd96738c6c2426787252ce71694 preflight_blob_sha=67e060f5f9542e4d786619ac700182ddc095e6d8

All five exact candidate jobs and actual main prepromotion 48629744068 SUCCESS. Integrated actual staging ancestor and exact queue/certificate at 5d13dc3a38be6bd96738c6c2426787252ce71694. Run unchanged current-main read-only verify-certified-ready-evidence.mjs on exact integrated SHA and assert refs/queue/certificate. No release grant, provider write or production mutation.
