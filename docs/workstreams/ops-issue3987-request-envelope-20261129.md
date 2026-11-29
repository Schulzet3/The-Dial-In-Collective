# #3987 request-object helper envelope forwarding correction

DIC_PREFLIGHT_VERIFIED development_sha=61ab521703fc08f77db7366bf985dc3211861717 preflight_blob_sha=c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f

Owner explicitly requests immediate repair and publication. Main7886554, productionef1843a9, frozen341c and grant remain unchanged. Helper46284713339 failed before creating request objects because its inert assertChatPushEnvelope call omitted eventBeforeSha while the preceding schema call supplied it. Forward the same already-verified expected main parent to that inert validator. Do not alter or weaken production validators. All ten current-development/frozen native checks and the unconsumed grant were verified before this failure; actual publication has NOT been requested and no production/provider write occurred.

Scope only this isolated helper workflow and this same-commit journal; request data/two-file main treef8b27f9b remain byte-identical. Acceptance: matching two-file tree and complete object receipt, then separate native one-parent nonforce main request and existing sole controller. No duplicate app test/build, runtime/frozen source change, provider write, alternative publisher or branch/ref write from helper. The synthetic head is for inert formatting only, never submitted as actual push evidence. Hosted helper validation pending; no new PASS or DEPLOYED claim.
