# #3987 request byte integrity diagnosis

DIC_PREFLIGHT_VERIFIED development_sha=61ab521703fc08f77db7366bf985dc3211861717 preflight_blob_sha=c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f

Current owner authorizes repairing and publishing only the certified #3987 batch. Helper46284956928 actually failed at Remote tree mismatch before any receipt/artifact, not bundle export. Native GET of expected f8b27f9b tree and claimed artifact15318910768 returned404; actual artifacts are empty. No main request or provider write occurred. Correct prior summary interpretation; do not treat nonexistent objects as evidence.

Independent local Git HEAD7886554 has tree1faa2d34f3e6fac4488cd9e995e787e0b24c2bd4, not the earlier summarized ca675dcb. Exact staged files are both100644, requestblob7feb411cce81446d4935b42f5e5910fbef81b47c and journalblobf776fb6982c01eeab399861c987ded6eabba376f, treef8b27f9b8281afb65c95d30152d0c55c3a6ce3d9. Native tree creation with these blobs returned422 because blob not found, confirming no usable receipt. Preserve original failed runs.

This isolated helper now records exact local/returned hashes and files BEFORE a possible failure, reads back each created blob byte-for-byte, and preserves remote tree JSON. Contents permission only materializes inert Git objects, never commits, refs, controller calls or provider operations. No production validator changed or bypassed. Previously verified five source and candidate checks remain required at actual publication; no duplicate tests/build. Same exact request transport hash13745753d51d040b3584fb8928cc77b7d94c5b5adedd2c56d5d0d57d44939bc3 retained. Acceptance remains matching local/remote tree, fresh exact checks and one-use native main request only. No DEPLOYED claim.
