# The Dial In Collective — topic map AFTER mandatory PREFLIGHT.md

**Read [PREFLIGHT.md](PREFLIGHT.md) FIRST for every DIC task.** This file is a topic map used *only after* that live-SHA-bound preflight; it is not another entrypoint, product authority or current provider/CI evidence.

## Governing sources
1. [Project operating guide](../../AGENTS.md), [ChatGPT Project Instructions copy](../CHATGPT_PROJECT_INSTRUCTIONS_TO_PASTE_2026-10-20.md), and [scoped journals](../workstreams/README.md).
2. [Master Specification](../MASTER_SPECIFICATION.md) and [Decision Ledger](../DECISION_LEDGER.json): Locked product requirements and explicit scoped supersessions.
3. [Approval coverage](../APPROVAL_COVERAGE_MATRIX.json), [Current Status](../CURRENT_STATUS.md), [Release Queue](../RELEASE_QUEUE.json), [documents](../README.md); consult current issues, exact-source CI and providers for live state.
4. [Source register](SOURCE_REGISTER.json), [authority rules](AUTHORITY_RULES.md), [preflight](PREFLIGHT.md), and [maintenance](MAINTENANCE.md). The [November 1 tree inventory](../audits/project-doc-index-20261101.json) is a pinned historical snapshot, **not** semantic review.

## Route by requested topic
| Topic | Required relevant context |
| --- | --- |
| Log Shot / Rate / Recommendation / grinder | Master Spec, Decision Ledger, `site/lib/engine.js`, [recovered espresso research intake](../research/espresso-originals-review-20261101.md) and [nine full original Markdown reports](../research/originals/README.md), [#335](https://github.com/Schulzet3/The-Dial-In-Collective/issues/335); distinguish approved heuristics from independently checked evidence |
| Add Coffee / URL autofill | [#33](https://github.com/Schulzet3/The-Dial-In-Collective/issues/33) remains OPEN for original603 accuracy; [#2389](https://github.com/Schulzet3/The-Dial-In-Collective/issues/2389) universal public-HTTPS best-effort preview and legacy directory retirement **DEPLOYED** November 13 (READY15, release `ad836aae`, Netlify `6af76f7c` READY/current); old Supabase table/alias archived with 4+4 records and Edge preview tombstone 410. Former November 13 prepublication audit is historical, not current allowlist authority. No approved-roaster directory may gate URL intake; preserve historical source archives and keep incomplete/missing facts editable and Pending |
| UX / offline / Community | Current Master Spec, relevant `site/cloud/`, `site/lib/`, stylesheet and scoped issues; preserve all private data/offline outboxes |
| Auth / privacy / migrations | [#96](https://github.com/Schulzet3/The-Dial-In-Collective/issues/96), RLS/migrations, provider evidence, permission tests; no unauthorised production writes |
| Backups / recovery | `main` operations `AGENTS.md`, `.github/workflows/nightly-backup.yml`, Issue #28, verified encrypted artifacts and correct private Drive parent |
| QA / audit / source | [#267](https://github.com/Schulzet3/The-Dial-In-Collective/issues/267), [V2 checkpoint](../audits/issue267-review-restart-v2-20261101.json), separate frozen/current ledgers; never conflate review with inventory |
| GitHub-wide records / word audit | [#504](https://github.com/Schulzet3/The-Dial-In-Collective/issues/504), [journal](../workstreams/issue-504.md), [direct-review ledger](../audits/issue504-coverage-ledger.json); #267 exclusively owns source-code/frozen-history literal review, no duplicate credit |
| Provider-wide audits | [#508 Netlify](https://github.com/Schulzet3/The-Dial-In-Collective/issues/508) and [#509 Supabase](https://github.com/Schulzet3/The-Dial-In-Collective/issues/509): independently source-bound provider reviews, no production changes without publication authority |
| READY / Releases / Netlify | Mandatory [PREFLIGHT §2A](PREFLIGHT.md), [December 9 success playbook](../releases/2026-12-09_READY3_SUCCESS_PLAYBOOK.md), [release runbook](../RELEASE_QUEUE_RUNBOOK.md), [#3347](../workstreams/issue-3347.md); actual publisher parity BEFORE READY, five exact candidate jobs, [live queue](../RELEASE_QUEUE.json), [status](../CURRENT_STATUS.md), one-use authorization, actual provider/smoke/backup-pin readbacks |
| Handoffs / historical / new attachments | [Source Register](SOURCE_REGISTER.json), historical handoffs and exact SHA-256; never elevate historical snapshots over scoped later decisions |

**Legacy Supabase classification (verified Nov 18, 2026, [#509 R342](../audits/issue509-r342-roaster-retirement-classification-20261118.json)):** The approved-roaster URL-gating directory and old preview-target RPC are **RETIRED**; the two protected `private.dic_roaster_*_provenance_archive` relations are **HISTORICAL / ARCHIVED**. Protected `private.dic_roaster_name_aliases` and `private.dic_official_source_attestations` remain **LEGACY ACTIVE** for internal canonical matching and separately trusted Verified-coffee proof, **not** for any-roaster URL preview gating; `private.dic_coffee_aliases` is active despite zero current rows. The deployed old `dic-preview-coffee` Edge endpoint remains a compatibility 410 tombstone; `dic-verify-coffee` retains the distinct global-verification route. Never drop or rename these still-live objects based on the directory-retirement label alone.

## Before acting
After live [PREFLIGHT](PREFLIGHT.md), verify relevant SHA, reconcile working journals and authoritative decisions, then read only the topic-relevant documents. For substantial write/release work, also perform the full applicable recovery, source checks, approval and testing. For brainstorming, no GitHub or provider writes are implied. If GitHub is unavailable, say so and fail closed for unsafe actions. GitHub's availability and automatic per-turn retrieval are **not** guaranteed by the presence of this file.

## Preserve and maintain
Link findings to [SOURCE_REGISTER](SOURCE_REGISTER.json); update actual authority files, scoped journals and source-bounded evidence rather than copying their claims here. See [MAINTENANCE](MAINTENANCE.md). The nine recovered reports, earlier implementation pack, S019 PDF and separate slow-feed PDF are distinct complementary research with explicit verification limits.
