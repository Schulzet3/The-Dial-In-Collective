# Issue #3992 - manifest JSON Content-Type

DIC_PREFLIGHT_VERIFIED development_sha=61ab521703fc08f77db7366bf985dc3211861717 preflight_blob_sha=c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f

Authority: owner November29 "Finish everything please" authorizes completion of safe repair/testing/integration/readiness, not a second publication after the consumed3987 grant. Mandatory live preflight, current AGENTS, Master/Ledger, coverage, queue,3987/3992 and actual main/production/provider readbacks reviewed. No Locked product behavior changes.

Actual evidence: read-only capture46297433740/artifact15324428716, ZIP122191 bytes SHA25601b4d7c849cba0620a2dcd8986969572029351e18fedc805b1361dfec1785bf5. BOTH production and immutable deploy return manifest HTTP200, correct573-byte JSON SHA256c5aeae229eebad969c49e22bb8d4d97697dbd9090be9ef8a0fe4a77c1b930dfb, Content-Type application/octet-stream. Strict smoke46297116736 failed this route. Root/admin succeed; JavaScript and manifest source bytes match. No app runtime fault inferred.

Cause: static deployment configuration has no manifest JSON header, leaving this extension served as a binary download. Fix ONLY netlify.toml exact /manifest.webmanifest Content-Type application/manifest+json; charset=utf-8. Manifest body/build/app/strict smoke unchanged. Focused regression covers exact configuration, identity/launch settings, acceptance of correct MIME and rejection of binary MIME/HTML fallback even with correct JSON bytes. No wildcard/header-security weakening. Preserve release ignore guard, Auth/private/offline data/history, functions and backup schedules.

Acceptance: TOML parses with one exact-path JSON header; four focused plus four existing smoke assertions pass; actual applicable exact-source CI/nonforce integration; frozen candidate has five exact SUCCESS checks before READY. Production correction and strict smoke remain blocked until NEW owner Publish. Current implementation is TESTING, not READY or DEPLOYED. No new provider/grant/request/backup/deployment.

Same change reconciles actual3987 delivery and existing backup pin without claiming full smoke PASS. Source paths: netlify.toml; tests/pwa-manifest-mime.test.mjs. Records: coverage, status, queue, indexed3992 and3987 journals. All other queue rows/history prefix preserved. No duplicate full suite or local build. Next: hosted exact CI, repair actual failures, nonforce integration and source-bound candidate certification.

Local actual Node22.16 result:8 tests PASS/0 FAIL/0 SKIP; Python tomllib exact-path/header/unchanged guard validation PASS. A local documentation preparation KeyError on older coverage records missing issue was corrected with optional-key lookup before any remote source write. Coverage and queue schema validated after repair; hosted intake requires the exact current published Git objects.


## November 29 - exact source integration and provisional candidate selection [skip netlify]

DIC_PREFLIGHT_VERIFIED development_sha=d463457c44036ce44f9b037f868e98c957dad163 preflight_blob_sha=c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f

PR3993 native merge d463457c44036ce44f9b037f868e98c957dad163 treead21f1d783ca27fcd228b8ab6f1371d16d71a76f equals tested0493858b source. Five PR jobs SUCCESS: approval141456973252/run46298224493; validate141456973187/run46298224475; cloud141456973065 and mobile141456973300/run46298224462; sql141456973162/run46298224452. Actual merged push approval141457731520/run46298475142, validate141457731480/run46298475132, cloud141457732156 and mobile141457731765/run46298475138 SUCCESS; development SQL push NOT_APPLICABLE, not PASS. One app build/browser source proof already recorded, no local repeat.

This two-file proposal provisionally selects ONLY DIC-Q-3992-manifest-json-content-type for canonical nonpublishing isolation. It MUST NOT integrate or be called live READY until an independent exact candidate passes all five checks and a matching certificate passes approval. Link existing published frozen341c4eec as second parent of this docs-only commit, with d463 first parent, without changing runtime/workflow/test bytes; source merge3993 remains unmodified. Preserve all468 delivered and six unfinished records/history. No grant/request/provider/backup/data/production effects. Existing main assembler historical-delivery proof repair is separately tested126/126 and tracked PR3994; canonical candidate uses it only after main CI and nonforce integration. Next: exact frozen candidate, source/manifest/exclusion proof, five-job CI/certificate, nonforce docs integration; delivery still needs NEW owner Publish.
