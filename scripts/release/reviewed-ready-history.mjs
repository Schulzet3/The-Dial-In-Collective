// Reconcile only independently reviewed immutable historical receipts. The
// original failed attempts are evidence of fixes, never successful CI evidence.
// New candidates still require all five exact SUCCESS checks and isolation.
const BASE='341c4eec33ac29f802c25d688ab1608b26e786d2';
const GUARD='DIC-Q-368-immutable-claim-git-cd-suppression';
const R141='DIC-Q-33-r141-119-radiate-literal-island-blend-origin';
const GUARD_MERGE='2c58c10ff16e81ebd38699eac3cf74881602b9f7';
const R141_MERGE='91dbc9c324352ea419ccaa07bf46a7c63b53e98b';
const R141_WORKFLOW='.github/workflows/issue33-r141-119.yml';
const FAILED=Object.freeze({
 43184830452:'471fccd5270ea4896bba83dd91388621aa7ddb00',
 43185312664:'2696991989395aa17ea14f0879f485edbbeb6ef2'
});
export function reviewedHistoricalFailure({item,run,publishedSourceSha,frozenCandidateRunIds}={}){
 return publishedSourceSha===BASE&&Array.isArray(frozenCandidateRunIds)&&frozenCandidateRunIds.length>0&&
  item?.id===R141&&item.merged_source_sha===R141_MERGE&&
  item.ci_runs?.includes(43185445259)&&item.ci_runs?.includes(43186465917)&&
  Object.hasOwn(FAILED,run?.id)&&run.head_sha===FAILED[run.id]&&
  run.event==='pull_request'&&run.status==='completed'&&run.conclusion==='failure'&&
  run.path===R141_WORKFLOW;
}
export function verifyCorrectedHistoricalEvidence(item,runs,failed){
 if(!failed.length)return;
 if(item.id!==R141||item.merged_source_sha!==R141_MERGE||
  failed.length!==2||!Object.keys(FAILED).every(id=>failed.some(r=>r.id===Number(id)))||
  !runs.some(r=>r.id===43185445259&&r.head_sha==='0a5ae1f1cdd991218191a5e920aeffbcd688f49f'&&
    r.event==='pull_request'&&r.path===R141_WORKFLOW)||
  !runs.some(r=>r.id===43186465917&&r.head_sha===R141_MERGE&&r.event==='push'&&r.path===R141_WORKFLOW))
  throw Error('Reviewed failed attempts lack exact successful corrected PR and merged source receipts');
}
// Only the exact already-published QA object may replace historic QA bytes.
// No runtime path, unknown test, workflow modification, or newer unready QA
// can use this receipt. All other paths retain exact merged-object equality.
export function reviewedRestoredQaParity({item,path,actual,merged,publishedSourceSha,sourceObjectAt}={}){
 if(publishedSourceSha!==BASE||item?.scope_paths?.includes(path)||typeof sourceObjectAt!=='function')return false;
 const guard=item?.id===GUARD&&item.merged_source_sha===GUARD_MERGE&&
  path==='tests/netlify-credit-guard.test.mjs'&&
  merged==='100644:1173247dddf021a92579fe2105e971392301ad00'&&
  actual==='100644:83ab6ad5ccb8735c9d3d8d8851847e8e07bf58de';
 const audit=item?.id===R141&&item.merged_source_sha===R141_MERGE&&
  path===R141_WORKFLOW&&merged==='100644:cbbcad0dfbca05c82176a24094838ca9292d15e6'&&actual===null;
 return (guard||audit)&&sourceObjectAt(BASE,path)===actual;
}
