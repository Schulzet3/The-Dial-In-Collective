# Issue #4001 isolated exact-media transport — December 10, 2026 UTC

DIC_PREFLIGHT_VERIFIED development_sha=fccecda3b8a179a3438e5917a94ba7f870969b5f preflight_blob_sha=c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f

Owner explicitly approved V6 and instructed in-place Drive replacement and preparation for publication, not production deployment. Drive readback: original file ID 1RVbU6ZmpsFF-jb_7GldolRADf10nQJ8O, same filename/parent/sharing, 5,189,416 bytes, SHA-256 8fd97805543d28578ee7a0622c46b44fd3242b407745b6776d42dcec5126aec9. Direct connector binary blob transfer failed HTTP/2 body transport; exact expected Git blob absent on subsequent read; local git DNS unavailable. This isolated nonrelease branch uses a single push-triggered job to fetch only the already public owner-approved video, validate exact size and two digests, and create only an immutable Git blob. No branch/ref changes by workflow, no deploy, no production data, no Netlify actions, no new release grant or bypass. Workflow and this transfer-only journal must never enter the application or release candidate. After exact blob readback, normal app-source development and five-job frozen CI gate remain mandatory.

DIC_PREFLIGHT_VERIFIED development_sha=bffc6b2f9f1718d5fa56b81cb38b48eec91a904d preflight_blob_sha=c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f

Isolated read-only receipt workflow: exact provisional queue-only source ab3ac06614900667f2aba40843de14ec07e0ac63, canonical main 5e037c562d7c5c146b5872e84464d83ba5983e67. No production, no queue promotion, no provider writes, no ref pushes by Actions. Reuse immutable source receipt then connector checks tree hash before candidate CI. Exclude this transfer/audit branch and both temporary workflows from all app/candidate trees.
