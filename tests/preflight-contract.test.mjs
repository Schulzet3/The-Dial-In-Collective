import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {auditPreflightContract,CONTRACT_PATHS} from '../scripts/audit/preflight-contract.mjs';
const testingReceipt=new URL('../docs/TESTING_3889_CANDIDATE.json',import.meta.url);
const receiptPath=existsSync(testingReceipt)?testingReceipt:new URL('../docs/RELEASE_CANDIDATE.json',import.meta.url);
const candidateReceipt=existsSync(receiptPath)?JSON.parse(readFileSync(receiptPath,'utf8')):null;
const read=path=>{
 const local=readFileSync(new URL('../'+path,import.meta.url),'utf8');
 if(!candidateReceipt||path!=='.github/workflows/approval-continuity.yml')return local;
 // The verified source under test is the candidate's immutable development
 // parent. The publication candidate MUST preserve published workflow bytes.
 assert.ok(['DIC-READY-ONLY-SOURCE-1','DIC-TESTING-FROZEN-NONPUBLISHING-3889-V1'].includes(candidateReceipt.kind));
  assert.equal(candidateReceipt.publication_authorized,false);
 assert.match(candidateReceipt.development_source_sha,/^[a-f0-9]{40}$/);
 assert.match(candidateReceipt.published_source_sha,/^[a-f0-9]{40}$/);
 assert.ok((candidateReceipt.restored_unpublished_workflow_paths||candidateReceipt.restored_to_published_paths||[]).includes(path));
 const at=sha=>execFileSync('git',['show',sha+':'+path],{encoding:'utf8',timeout:10000});
 assert.equal(local,at(candidateReceipt.published_source_sha),
  'candidate approval workflow must match published Git bytes');
 return at(candidateReceipt.development_source_sha);
};
const snapshot=Object.fromEntries(CONTRACT_PATHS.map(path=>[path,read(path)]));
const change=(path,fn)=>auditPreflightContract(p=>p===path?fn(snapshot[p]):snapshot[p]);
test('single live preflight route is intact without added build or publisher',()=>{
 assert.deepEqual(auditPreflightContract(read),[]);
 const liveRoute=read('docs/ai/PREFLIGHT.md');
 assert.match(liveRoute,/Owner #3347 narrowly permits early nonpublishing READY-only source isolation and exact candidate CI/);
 assert.match(liveRoute,/No production grant, release request or publication write from a development-only request/);
});
test('missing or weakened fail-closed authority is rejected',()=>{
 assert.match(change('docs/ai/PREFLIGHT.md',s=>s.replace('**Fail closed:**','**Optional:**')).join(' '),/missing mandatory contract/);
 assert.match(change('docs/ai/PREFLIGHT.md',s=>s.replace('PREFLIGHT_UNAVAILABLE','CONTINUE_ANYWAY')).join(' '),/PREFLIGHT_UNAVAILABLE/);
});
test('AGENTS and the topic map cannot silently become alternate first documents',()=>{
 assert.match(change('AGENTS.md',s=>s.replace('# START HERE — mandatory DIC preflight','Historical note')).join(' '),/AGENTS.md: must put/);
 assert.match(change('docs/ai/CONTEXT_ENTRYPOINT.md',s=>s.replace('topic map AFTER mandatory PREFLIGHT.md','primary entrypoint')).join(' '),/must be secondary/);
});
test('documentation index and Project Instructions fail on route drift',()=>{
 assert.match(change('docs/README.md',s=>s.replace('Mandatory FIRST document','Optional reference')).join(' '),/wrong first document/);
 assert.match(change('docs/CHATGPT_PROJECT_INSTRUCTIONS_TO_PASTE_2026-10-20.md',s=>s.replace('FAIL CLOSED: no GitHub/provider writes','continue from memory')).join(' '),/Project Instructions must/);
 assert.match(change('docs/CHATGPT_PROJECT_INSTRUCTIONS_TO_PASTE_2026-10-20.md',s=>s.replace('FIRST fetch live `development/backend-foundation` SHA','FIRST fetch live development SHA')).join(' '),/Project Instructions must/);
 assert.match(change('docs/CHATGPT_PROJECT_INSTRUCTIONS_TO_PASTE_2026-10-20.md',s=>s.replace('Branches: development/backend-foundation=app','Branches: development=app')).join(' '),/Project Instructions must/);
});
test('instructions over 8000 chars or missing live source fail closed',()=>{
 assert.match(change('docs/CHATGPT_PROJECT_INSTRUCTIONS_TO_PASTE_2026-10-20.md',s=>s+'X'.repeat(Math.max(1,8001-s.length))).join(' '),/exceed 8000/);
 assert.match(auditPreflightContract(p=>{if(p==='docs/ai/PREFLIGHT.md')throw Error('unavailable');return snapshot[p];}).join(' '),/cannot read authoritative source/);
});
test('removing approval job enforcement is detected',()=>{
 assert.match(change('.github/workflows/approval-continuity.yml',s=>s.replace('run: node scripts/audit/preflight-contract.mjs','run: true')).join(' '),/workflow lacks preflight/);
});

test('removing Git-object receipt audit from continuity is rejected',()=>{
 assert.match(change('scripts/audit/verify-commit-checkpoint.mjs',s=>s.replace('auditPreflightReceipt(','bypassReceipt(')).join(' '),/preflight Git receipt gate missing/);
 assert.match(change('docs/ai/PREFLIGHT.md',s=>s.replace('DIC_PREFLIGHT_VERIFIED','MISSING_EVIDENCE')).join(' '),/missing mandatory contract/);
});

import {verifyProspectiveReadyTestScope,verifyProspectiveBatchReadyTestScope,verifyGeneralProspectiveBatchReadyTestScope} from './helpers/release-published-restoration.mjs';
test('#3889 prospective published-source QA excludes only exact proven unselected work',()=>{
 const id='DIC-Q-509-stale-project-shot-comment-20261122';
 const migration='supabase/migrations/20261122214500_dic_project_shot_comment_refresh.sql';
 const dev='a'.repeat(40),pub='2d22d448160d428a977f06482323646b92818fcf';
 const merge='5b5159823908f3ae660f45b3ad93c096be586aec';
 const m={schema_version:1,kind:'DIC-READY-ONLY-SOURCE-1',publication_authorized:false,
  candidate_branch:'release-candidates/prospect3889-'+'a'.repeat(20),
  development_source_sha:dev,published_source_sha:pub,selected_ready_item_ids:[id],
  restored_to_published_paths:['site/cloud/main.js'],restored_unpublished_workflow_paths:[],
  prospective_ready_preview:{status:'PROSPECTIVE_ONLY_FIVE_CI_AND_PROMOTION_PENDING',
   selected_id:id,baseline_queue_blob:'46304f47eb0e78fac8c7845155af86080900b3c4',
   identity_sha256:'b'.repeat(64)}};
 const q={published_base:{tested_source_sha:pub},items:[{id,issue:509,state:'READY',
  merged_source_sha:merge,scope_paths:[migration],tests:['existing native CI'],
  ci_runs:[45252457892],blockers:[]}]};
 const opts={manifest:m,queue:q,branch:'refs/heads/'+m.candidate_branch,
  commitParent:dev,sourceObjectAt:()=> '84cecbe69143b2170aa97a851198cc35b9926303'};
 assert.equal(verifyProspectiveReadyTestScope(opts),true);
 assert.equal(verifyProspectiveReadyTestScope({...opts,manifest:{}}),false);
 assert.throws(()=>verifyProspectiveReadyTestScope({...opts,manifest:{...m,publication_authorized:true}}));
 assert.throws(()=>verifyProspectiveReadyTestScope({...opts,manifest:{...m,candidate_branch:'release-candidates/unreviewed'}}));
 assert.throws(()=>verifyProspectiveReadyTestScope({...opts,commitParent:'c'.repeat(40)}));
 assert.throws(()=>verifyProspectiveReadyTestScope({...opts,queue:{...q,items:[{...q.items[0],state:'TESTING'}]}}));
 assert.throws(()=>verifyProspectiveReadyTestScope({...opts,queue:{...q,items:[...q.items,{id:'unready',state:'READY'}]}}));
 assert.throws(()=>verifyProspectiveReadyTestScope({...opts,sourceObjectAt:()=> 'f'.repeat(40)}));
});

test('#3889 two-ID preview requires exact selection, immutable queue and selected runtime/test objects',()=>{
 const migration='supabase/migrations/20261122214500_dic_project_shot_comment_refresh.sql';
 const runtime='src/server/coffee-narrative-evidence.mjs';
 const selectedTest='tests/coffee-issue33-r399-keller-tenure.test.mjs';
 const r399='DIC-Q-33-r399-original99-producer-tenure-precision';
 const ready1='DIC-Q-509-stale-project-shot-comment-20261122';
 const dev='a'.repeat(40),pub='2d22d448160d428a977f06482323646b92818fcf';
 const baseline='d9fc859d81a23e10ee2cd0e1a37013b93a4980e5';
 const baselineQueue='46304f47eb0e78fac8c7845155af86080900b3c4';
 const m={schema_version:1,kind:'DIC-READY-ONLY-SOURCE-1',publication_authorized:false,
  candidate_branch:'release-candidates/prospectbatch3889-'+'a'.repeat(20),
  development_source_sha:dev,published_source_sha:pub,selected_ready_item_ids:[r399,ready1],
  restored_to_published_paths:['site/cloud/main.js'],restored_unpublished_workflow_paths:[],
  excluded_unready_test_paths:[],
  prospective_ready_batch_preview:{status:'PROSPECTIVE_BATCH_PLAN_ONLY',publication_authorized:false,
   ready_certified:false,baseline_queue_blob:baselineQueue,added_ids:[r399],
   retained_ready_ids:[ready1],identity_sha256:'b'.repeat(64)}};
 const row=(id,issue,merged_source_sha,path)=>({id,issue,merged_source_sha,state:'READY',
  scope_paths:[path],tests:['source test'],ci_runs:[1],blockers:[],production_deployed:false});
 const q={published_base:{tested_source_sha:pub},items:[
  row(ready1,509,'5b5159823908f3ae660f45b3ad93c096be586aec',migration),
  row(r399,33,'513f98ac06cdd0fe569390354420158458342859',runtime)]};
 const objects={[migration]:'84cecbe69143b2170aa97a851198cc35b9926303',
  [runtime]:'3de11626496a0b698e558ec8929f0158e3083b0a',
  [selectedTest]:'16c4d572ecd43860a9cd4f1a7f2baffd670382ee'};
 const sourceObjectAt=(ref,path)=>path==='docs/RELEASE_QUEUE.json'?
  ({[baseline]:baselineQueue,[dev]:'dd9c0ea0ad69590555b243dc3e5c81b6ac080e0c',HEAD:'3f4e6ed4fc81e843c10cc17b2468c34bc3a04818'})[ref]:objects[path];
 const opts={manifest:m,queue:q,commitParent:dev,branch:'refs/heads/'+m.candidate_branch,sourceObjectAt};
 assert.equal(verifyProspectiveBatchReadyTestScope(opts),true);
 assert.equal(verifyProspectiveBatchReadyTestScope({...opts,manifest:{}}),false);
 for(const changes of [
  {publication_authorized:true},{selected_ready_item_ids:[ready1]},
  {candidate_branch:'release-candidates/unreviewed'},
  {prospective_ready_preview:{}},
  {restored_to_published_paths:[runtime]},
  {excluded_unready_test_paths:[selectedTest]},
  {prospective_ready_batch_preview:{...m.prospective_ready_batch_preview,ready_certified:true}},
  {prospective_ready_batch_preview:{...m.prospective_ready_batch_preview,retained_ready_ids:[]}}
 ]) assert.throws(()=>verifyProspectiveBatchReadyTestScope({...opts,manifest:{...m,...changes}}));
 assert.throws(()=>verifyProspectiveBatchReadyTestScope({...opts,commitParent:'c'.repeat(40)}));
 assert.throws(()=>verifyProspectiveBatchReadyTestScope({...opts,branch:'refs/heads/release-candidates/another'}));
 assert.throws(()=>verifyProspectiveBatchReadyTestScope({...opts,queue:{...q,items:[...q.items,row('unready',33,'f'.repeat(40),'other')]}}));
 assert.throws(()=>verifyProspectiveBatchReadyTestScope({...opts,sourceObjectAt:(ref,path)=>path===selectedTest?'f'.repeat(40):sourceObjectAt(ref,path)}));
 assert.throws(()=>verifyProspectiveBatchReadyTestScope({...opts,sourceObjectAt:(ref,path)=>ref==='HEAD'&&path==='docs/RELEASE_QUEUE.json'?'f'.repeat(40):sourceObjectAt(ref,path)}));
});

test('#3889 generalized scope reconstructs exact queue and rejects selected test or source contamination',()=>{
 const baselineRef='d9fc859d81a23e10ee2cd0e1a37013b93a4980e5';
 const baselineRaw=execFileSync('git',['show',baselineRef+':docs/RELEASE_QUEUE.json'],{
  encoding:'utf8',maxBuffer:4000000,timeout:15000});
 const baseline=JSON.parse(baselineRaw),pub=baseline.published_base.tested_source_sha;
 // Keep this generic proof fixture independent of specialized source groups.
 // Exact real baseline identities preserve the original queue/source negatives.
 const fixtureIds=['DIC-Q-455-r462-optional-measured-temperature-step-any',
  'DIC-Q-509-stale-project-shot-comment-20261122','DIC-Q-509-admin-normalized-identity'];
 const distinct=fixtureIds.map(id=>baseline.items.find(x=>x.id===id));
 assert.ok(distinct.every(x=>x?.state==='TESTING'&&x.scope_paths.length===1));
 assert.equal(new Set(distinct.map(x=>x.scope_paths[0])).size,3);
 const rows=distinct.map((x,i)=>({...x,merged_source_sha:String(i+1).repeat(40),
  state:'TESTING',production_deployed:false,tests:['fixture regression'],ci_runs:[i+1],blockers:['candidate certification']}));
 const parent=structuredClone(baseline);
 parent.items=parent.items.map(x=>rows.find(y=>y.id===x.id)||{...x,state:x.state==='TESTING'?'DEPLOYED':x.state});
 const queue=structuredClone(parent);
 for(const row of queue.items.filter(x=>rows.some(y=>y.id===x.id))){row.state='READY';row.blockers=[];}
 const ids=rows.map(x=>x.id).sort(),dev='a'.repeat(40);
 const m={schema_version:1,kind:'DIC-READY-ONLY-SOURCE-1',publication_authorized:false,
  candidate_branch:'release-candidates/prospectbatch3889-'+'a'.repeat(20),
  development_source_sha:dev,published_source_sha:pub,selected_ready_item_ids:ids,
  restored_to_published_paths:[],restored_unpublished_workflow_paths:[],
  prospective_ready_batch_preview:{status:'PROSPECTIVE_BATCH_PLAN_ONLY',publication_authorized:false,
   ready_certified:false,baseline_queue_blob:'46304f47eb0e78fac8c7845155af86080900b3c4',
   added_ids:ids,retained_ready_ids:[],identity_sha256:'b'.repeat(64)}};
 const pathRows=rows.map((x,i)=>({row:x,path:x.scope_paths[0],test:'tests/fixture-'+i+'.mjs',
  before:'100644:'+'c'.repeat(40),after:'100644:'+String(i+4).repeat(40)}));
 const raw={ [baselineRef]:baselineRaw,[dev]:JSON.stringify(parent,null,2)+'\n',HEAD:JSON.stringify(queue,null,2)+'\n'};
 const sourceObjectAt=(ref,path)=>{
  if(path==='docs/RELEASE_QUEUE.json'){
   const s=raw[ref];if(s===undefined)return null;
   const bytes=Buffer.from(s,'utf8');
   return '100644:'+createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  }
  const x=pathRows.find(x=>[x.path,x.test].includes(path));if(!x)return null;
  return [pub,x.row.merged_source_sha+'^'].includes(ref)?x.before:x.after;
 };
 const opts={manifest:m,queue,branch:'refs/heads/'+m.candidate_branch,commitParent:dev,
  readGitText:ref=>raw[ref],sourceObjectAt,
  firstParentChangedPaths:sha=>{const x=pathRows.find(x=>x.row.merged_source_sha===sha);return [x.path,x.test];},
  isAncestor:(a,b)=>b===dev};
 const selected=verifyGeneralProspectiveBatchReadyTestScope(opts);
 assert.deepEqual(selected,pathRows.flatMap(x=>[x.path,x.test]).sort());
 for(const changes of [
  {publication_authorized:true},{selected_ready_item_ids:ids.slice(1)},
  {restored_to_published_paths:[pathRows[0].path]},
  {excluded_unready_test_paths:[pathRows[0].test]},
  {restored_unpublished_workflow_paths:[pathRows[0].test]},
  {prospective_ready_batch_preview:{...m.prospective_ready_batch_preview,added_ids:ids.slice(1)}}
 ])assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,manifest:{...m,...changes}}));
 assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,commitParent:'f'.repeat(40)}));
 assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,branch:'refs/heads/unreviewed'}));
 assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,sourceObjectAt:(ref,path)=>
  ref==='HEAD'&&path===pathRows[0].test?'100644:'+'f'.repeat(40):sourceObjectAt(ref,path)}));
 assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,sourceObjectAt:(ref,path)=>
  ref===pathRows[0].row.merged_source_sha+'^'&&path===pathRows[0].path?'100644:'+'f'.repeat(40):sourceObjectAt(ref,path)}));
 const changed=structuredClone(queue);changed.items.find(x=>!ids.includes(x.id)).title+=' altered';
 assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,queue:changed}));
});

test('#3889 exact eight-ID frozen sibling and already-published SQL runner support remain source-bound',()=>{
 const frozen='8d144c217c52bff2780ff6c199282a0445ac1f8a';
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:4000000,timeout:20000});
 const ref=r=>r==='HEAD'?frozen:r;
 const readGitText=(r,path)=>git('show',ref(r)+':'+path);
 const sourceObjectAt=(r,path)=>{
  const lines=git('ls-tree','-z',ref(r),'--',path).split('\0').filter(Boolean);
  if(!lines.length)return null;
  assert.equal(lines.length,1);
  const match=/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(lines[0]);
  assert.ok(match&&match[3]===path);
  return match[1]+':'+match[2];
 };
 const readParents=sha=>{
  const [commit,...parents]=git('rev-list','--parents','-n','1',sha).trim().split(/\s+/);
  assert.equal(commit,sha);return parents;
 };
 const isAncestor=(a,b)=>{
  try{execFileSync('git',['merge-base','--is-ancestor',a,b],{stdio:'ignore',timeout:15000});return true;}
  catch(e){if(e.status===1)return false;throw e;}
 };
 const manifest=JSON.parse(readGitText('HEAD','docs/RELEASE_CANDIDATE.json'));
 const queue=JSON.parse(readGitText('HEAD','docs/RELEASE_QUEUE.json'));
 const opts={manifest,queue,branch:'refs/heads/'+manifest.candidate_branch,commitParent:readParents(frozen)[0],
  readGitText,sourceObjectAt,readParents,isAncestor,
  firstParentChangedPaths:sha=>git('diff','--name-only','--no-renames',sha+'^',sha).split(/\r?\n/).filter(Boolean)};
 assert.equal(isAncestor(manifest.published_source_sha,opts.commitParent),false);
 const selected=verifyGeneralProspectiveBatchReadyTestScope(opts);
 const runner='scripts/audit/isolated-sql-regression.sh';
 const fixture='supabase/tests/member_approval_finish_null_receipts.sql';
 assert.equal(manifest.selected_ready_item_ids.length,8);
 const historicalId='DIC-Q-509-member-approval-null-receipt-guard';
 const historical=queue.items.find(x=>x.id===historicalId);
 assert.ok(historical&&!Object.hasOwn(historical,'production_deployed'));
 for(const invalid of [true,null,'false',false]){
  const changed=structuredClone(queue);
  changed.items.find(x=>x.id===historicalId).production_deployed=invalid;
  assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,queue:changed}));
 }
 const removed=structuredClone(queue);
 const explicit=removed.items.find(x=>x.id!==historicalId&&manifest.selected_ready_item_ids.includes(x.id));
 assert.equal(explicit.production_deployed,false);
 delete explicit.production_deployed;
 assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,queue:removed}));
 assert.ok(selected.includes(runner)&&selected.includes(fixture));
 assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,readParents:()=>[]}));
 assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,readParents:()=>['f'.repeat(40)]}));
 assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,readGitText:(r,p)=>
  r===manifest.published_source_sha&&p==='docs/RELEASE_CANDIDATE.json'?'{}':readGitText(r,p)}));
 assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,sourceObjectAt:(r,p)=>
  r==='HEAD'&&p===runner?'100644:'+'f'.repeat(40):sourceObjectAt(r,p)}));
 assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,sourceObjectAt:(r,p)=>
  r==='HEAD'&&p===fixture?'100644:'+'f'.repeat(40):sourceObjectAt(r,p)}));
});

// Reproduce the exact failed READY10 candidate using independent frozen Git objects.
// All required native jobs remain separate; this test proves only source-scope compatibility.
test('#3889 selected specialist workflows stay published and already-published audit checker remains exact',()=>{
 const frozen='a9deb5994796c3791ea7bcf4886af32cb4872495';
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:4000000,timeout:20000});
 const ref=r=>r==='HEAD'?frozen:r;
 const readGitText=(r,path)=>git('show',ref(r)+':'+path);
 const sourceObjectAt=(r,path)=>{
  const lines=git('ls-tree','-z',ref(r),'--',path).split('\0').filter(Boolean);
  if(!lines.length)return null;
  assert.equal(lines.length,1);
  const match=/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(lines[0]);
  assert.ok(match&&match[3]===path);
  return match[1]+':'+match[2];
 };
 const readParents=sha=>{
  const [commit,...parents]=git('rev-list','--parents','-n','1',sha).trim().split(/\s+/);
  assert.equal(commit,sha);return parents;
 };
 const isAncestor=(a,b)=>{
  try{execFileSync('git',['merge-base','--is-ancestor',a,b],{stdio:'ignore',timeout:15000});return true;}
  catch(e){if(e.status===1)return false;throw e;}
 };
 const manifest=JSON.parse(readGitText('HEAD','docs/RELEASE_CANDIDATE.json'));
 const queue=JSON.parse(readGitText('HEAD','docs/RELEASE_QUEUE.json'));
 const opts={manifest,queue,branch:'refs/heads/'+manifest.candidate_branch,commitParent:readParents(frozen)[0],
  readGitText,sourceObjectAt,readParents,isAncestor,
  firstParentChangedPaths:sha=>git('diff','--name-only','--no-renames',sha+'^',sha).split(/\r?\n/).filter(Boolean)};
 const workflow='.github/workflows/issue33-r232-original371-372.yml';
 const checker='scripts/audit/issue33-r232-original371-372-check.mjs';
 const regression='tests/coffee-issue33-r232-original371-372.test.mjs';
 const merge='b585b9cf646da868e6c7c8871289c82f6d96e6ca';
 assert.equal(manifest.selected_ready_item_ids.length,10);
 assert.equal(sourceObjectAt(manifest.published_source_sha,workflow),null);
 assert.equal(sourceObjectAt(manifest.published_source_sha,checker),sourceObjectAt(merge,checker));
 assert.equal(sourceObjectAt(merge+'^',checker),null);
 const selected=verifyGeneralProspectiveBatchReadyTestScope(opts);
 const runner='scripts/audit/isolated-sql-regression.sh';
 const coverage='tests/sql-runner-coverage.test.mjs';
 const prior=JSON.parse(readGitText(manifest.development_source_sha,'docs/READY_BATCH_CERTIFICATION.json')).candidate_sha;
 for(const path of [workflow,checker,regression,runner,coverage])assert.ok(selected.includes(path));
 for(const path of [runner,coverage]){
  const published=sourceObjectAt(manifest.published_source_sha,path);
  assert.ok(published);
  assert.equal(sourceObjectAt(prior,path),published);
  assert.equal(sourceObjectAt('HEAD',path),published);
  for(const r of [prior,'HEAD'])
   assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,sourceObjectAt:(ref,p)=>
    ref===r&&p===path?'100644:'+'f'.repeat(40):sourceObjectAt(ref,p)}));
  const driftedDevelopment={...opts,sourceObjectAt:(ref,p)=>
   ref===manifest.development_source_sha&&p===path?'100644:'+'f'.repeat(40):sourceObjectAt(ref,p)};
  // The runner's historical object differs from its certified published
  // object, so the published-support proof requires exact live parity.
  // Coverage's historical object IS the frozen published object; a later
  // unready development edit must not invalidate retained certified bytes.
  if(path===runner)assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope(driftedDevelopment));
  else assert.deepEqual(verifyGeneralProspectiveBatchReadyTestScope(driftedDevelopment),selected);
 }
 assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,manifest:{...manifest,
  restored_unpublished_workflow_paths:manifest.restored_unpublished_workflow_paths.filter(p=>p!==workflow)}}));
 for(const path of [workflow,checker,regression])assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,
  manifest:{...manifest,excluded_unready_test_paths:[...manifest.excluded_unready_test_paths,path]}}));
 for(const [r,p] of [['HEAD',workflow],[manifest.development_source_sha,workflow],['HEAD',checker],
  [manifest.development_source_sha,checker],[merge,checker],['HEAD',regression]])
  assert.throws(()=>verifyGeneralProspectiveBatchReadyTestScope({...opts,sourceObjectAt:(ref,path)=>
   ref===r&&path===p?'100644:'+'f'.repeat(40):sourceObjectAt(ref,path)}));
});


// Independent exact Git history test for the actual 13-owner shared runtime
// path. This is source-scope proof, NOT frozen candidate or five-job proof.
test('#3889 selected-only QA replay reproduces exact main.js with all 13 historical owners',async()=>{
 const {verifySelectedOnlyQaReplay:verify}=await import('./helpers/release-published-restoration.mjs');
 const path='site/cloud/main.js',publishedRef='2d22d448160d428a977f06482323646b92818fcf';
 const liveRef='f97abb69907d437eff2e8c6d70acbefe86623519';
 const merges=[
  'cdacca413a28d8d3cad5fa45e70e93836981be91','bd9623a6d2ffd8c716e7b1ebd314d2e6f5d11bf9',
  '997b3c5d50f3a3d25999ddaf2f10044c906abcb7','742a041a903db00bace7b19994e23835e3ff6fd9',
  '52a506aff7c59018b07be0ffa8e90758aa9d3376','d0d28c9dff4114651fd872f0da7cd0747d065fea',
  'd8f247aa63754adb52d9e8f9994f1821f46bcadc','893a83491956fe58e2472aecd783c262f1e20874',
  'c1fb4b84acd315f6b68c5f1c3b3cdd409aa84b99','375124af34d3eab396db5d94d37c1897f0dc8a0d',
  'b6468c6c7bf4fbc59da1f91222eff9c27d222585','43306c3d8ea38aaf01491e16ca9930fcbcce6c47',
  '2f9228ed1fe07654896147472597c917a821a8d7'];
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:4000000,timeout:20000});
 const readGitText=(ref,p)=>git('show',ref+':'+p);
 const sourceObjectAt=(ref,p)=>{
  const lines=git('ls-tree','-z',ref,'--',p).split('\0').filter(Boolean);
  if(!lines.length)return null;
  assert.equal(lines.length,1);
  const m=/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(lines[0]);
  assert.ok(m&&m[3]===p);return m[1]+':'+m[2];
 };
 const firstParentPatch=(sha,p)=>git('diff','--no-color','--no-ext-diff','--no-textconv','--no-renames',
  '--full-index','--no-indent-heuristic','--diff-algorithm=myers','--unified=3','--src-prefix=a/','--dst-prefix=b/',sha+'^',sha,'--',p);
 const opts={path,merges,publishedRef,liveRef,readGitText,sourceObjectAt,firstParentPatch};
 assert.equal(sourceObjectAt(publishedRef,path),'100644:593c74844758d6f880888d0a40d631e6ec5d51c9');
 assert.equal(sourceObjectAt(liveRef,path),'100644:d5dab67b677ac42bcb4195f918ad4f7ed6b7a46c');
 assert.equal(verify(opts),true);
 for(const bad of [
  {merges:merges.slice(1)},{merges:merges.slice(0,-1)},{merges:[...merges,merges[0]]},
  {firstParentPatch:undefined},
  {firstParentPatch:(sha,p)=>firstParentPatch(sha,p).replace('index ','unbound ')},
  {readGitText:(ref,p)=>ref===merges[0]?readGitText(ref,p)+'forged\n':readGitText(ref,p)},
  {sourceObjectAt:(ref,p)=>ref===liveRef?'100644:'+'f'.repeat(40):sourceObjectAt(ref,p)}
 ])assert.throws(()=>verify({...opts,...bad}));
});


test('#3889 exact direct-child amendments and selected published guards reject forged source',async()=>{
 const {reviewedSelectedQaAmendment:amend,reviewedPublishedSelectedGuard:guard}=await import('./helpers/release-published-restoration.mjs');
 const dev='c4b3f2c10d54a4790cc0cd0b2b3b190dc46e501a',pub='2d22d448160d428a977f06482323646b92818fcf';
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:4000000,timeout:20000});
 const sourceObjectAt=(ref,path)=>{
  const lines=git('ls-tree','-z',ref==='HEAD'?dev:ref,'--',path).split('\0').filter(Boolean);
  if(!lines.length)return null;
  assert.equal(lines.length,1);
  const m=/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(lines[0]);
  assert.ok(m&&m[3]===path);return m[1]+':'+m[2];
 };
 const readParents=sha=>git('rev-list','--parents','-n','1',sha).trim().split(/\s+/).slice(1);
 const isAncestor=(a,b)=>{try{git('merge-base','--is-ancestor',a,b);return true;}
  catch(e){if(e.status===1)return false;throw e;}};
 const firstParentChangedPaths=sha=>git('diff','--name-only','--no-renames',sha+'^',sha).split(/\r?\n/).filter(Boolean);
 const common={dev,readParents,isAncestor,firstParentChangedPaths,sourceObjectAt};
 for(const [id,merge] of [
  ['DIC-Q-455-r411-nonpersonal-starting-yield-boundary','3945a7353dadf81e7702170dde58cb95241e5782'],
  ['DIC-Q-509-pending-coffee-null-flags','af0537cc8313328269eca4f92a5e4439bf84848b']
 ]){
  const opts={...common,row:{id,merged_source_sha:merge},initialPaths:firstParentChangedPaths(merge).filter(p=>!p.startsWith('docs/'))};
  const result=amend(opts);assert.ok(result?.paths.length);
  for(const bad of [{readParents:()=>['f'.repeat(40)]},{isAncestor:()=>false},
   {initialPaths:[]},{firstParentChangedPaths:()=>['site/cloud/client.js']},
   {sourceObjectAt:(r,p)=>r===result.merge?'100644:'+'f'.repeat(40):sourceObjectAt(r,p)}])
   assert.throws(()=>amend({...opts,...bad}));
  assert.equal(amend({...opts,row:{id:'unselected',merged_source_sha:merge}}),null);
 }
 for(const [path,merges] of [
  ['tests/issue455-local-success-physical-bounds.test.mjs',['997b3c5d50f3a3d25999ddaf2f10044c906abcb7']],
  ['tests/cloud-shot-rating-focus.test.mjs',['893a83491956fe58e2472aecd783c262f1e20874','c1fb4b84acd315f6b68c5f1c3b3cdd409aa84b99']],
  ['tests/cloud-draft-recommendation-context.test.mjs',['bd9623a6d2ffd8c716e7b1ebd314d2e6f5d11bf9','52a506aff7c59018b07be0ffa8e90758aa9d3376','d0d28c9dff4114651fd872f0da7cd0747d065fea','d8f247aa63754adb52d9e8f9994f1821f46bcadc']]
 ]){
  const opts={...common,path,merges,pub,mainSelected:true};
  assert.equal(guard(opts),true);
  assert.equal(guard({...opts,mainSelected:false}),false);
  assert.equal(guard({...opts,merges:merges.slice(0,-1)}),false);
  for(const bad of [{readParents:()=>[]},{isAncestor:()=>false},
   {sourceObjectAt:(r,p)=>r==='HEAD'&&p===path?'100644:'+'f'.repeat(40):sourceObjectAt(r,p)},
   {sourceObjectAt:(r,p)=>r===pub&&p===path?'100644:'+'f'.repeat(40):sourceObjectAt(r,p)}])
   assert.throws(()=>guard({...opts,...bad}));
 }
});

// Reproduce the real 22-addition + retained READY10 source selection before
// another hosted candidate build. This frozen failure remains historical
// evidence, not a five-job success or a certification.
test('#3889 22-addition frozen source proves exact mixed published SQL support and all selected paths',async()=>{
 const {reviewedPublishedSqlSupport:support,reviewedAlreadyPublishedAmendedQa:amended}=await import('./helpers/release-published-restoration.mjs');
 const frozen='a2ee7680879b34aeb4ef91cb71fdc5f40a659cb8';
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:8000000,timeout:30000});
 const ref=r=>r==='HEAD'?frozen:r;
 const readGitText=(r,p)=>git('show',ref(r)+':'+p);
 const sourceObjectAt=(r,p)=>{
  const rows=git('ls-tree','-z',ref(r),'--',p).split('\0').filter(Boolean);
  if(!rows.length)return null;
  assert.equal(rows.length,1);
  const m=/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(rows[0]);
  assert.ok(m&&m[3]===p);return m[1]+':'+m[2];
 };
 const readParents=r=>git('rev-list','--parents','-n','1',r).trim().split(/\s+/).slice(1);
 const isAncestor=(a,b)=>{try{execFileSync('git',['merge-base','--is-ancestor',a,b],{stdio:'ignore',timeout:15000});return true;}catch(e){if(e.status===1)return false;throw e;}};
 const firstParentChangedPaths=r=>git('diff','--name-only','--no-renames',r+'^',r).split(/\r?\n/).filter(Boolean);
 const firstParentPatch=(r,p)=>git('diff','--no-color','--no-ext-diff','--no-textconv','--no-renames','--full-index','--no-indent-heuristic','--diff-algorithm=myers','--unified=3','--src-prefix=a/','--dst-prefix=b/',r+'^',r,'--',p);
 const manifest=JSON.parse(readGitText('HEAD','docs/RELEASE_CANDIDATE.json'));
 const queue=JSON.parse(readGitText('HEAD','docs/RELEASE_QUEUE.json'));
 assert.equal(manifest.selected_ready_item_ids.length,32);
 const dev=manifest.development_source_sha,pub=manifest.published_source_sha;
 const priorCandidate=JSON.parse(readGitText(dev,'docs/READY_BATCH_CERTIFICATION.json')).candidate_sha;
 const runner='scripts/audit/isolated-sql-regression.sh';
 const opts={path:runner,pub,dev,priorCandidate,hasRetained:true,sourceObjectAt};
 assert.equal(sourceObjectAt(pub,runner),'100644:76578af1b7a2a9acce39802e2db933a8af9d0d10');
 assert.equal(support(opts),true);
 for(const r of [pub,dev,priorCandidate,'HEAD'])
  assert.equal(support({...opts,sourceObjectAt:(ref,p)=>ref===r&&p===runner?'100644:'+'f'.repeat(40):sourceObjectAt(ref,p)}),false);
 for(const path of ['site/cloud/main.js','supabase/tests/pending_coffee_null_guards.sql','.github/workflows/dic-isolated-sql.yml'])
  assert.equal(support({...opts,path,sourceObjectAt:()=> '100644:'+'f'.repeat(40)}),false);
 const fixture='supabase/tests/pending_coffee_null_guards.sql';
 const introduction='af0537cc8313328269eca4f92a5e4439bf84848b';
 const amendment='19b06f1a890ac26c9f8b9f13ce6c3a4634c85615';
 const fixOpts={path:fixture,merges:[introduction,amendment],pub,dev,readParents,isAncestor,firstParentChangedPaths,sourceObjectAt};
 assert.equal(sourceObjectAt(introduction+'^',fixture),null);
 assert.equal(sourceObjectAt(introduction,fixture),'100644:bb1ec0f354cb6ed9cad5353de68d4865c9fdcabf');
 assert.equal(sourceObjectAt(pub,fixture),'100644:be4ea6842ab2dd8c4eaf364c68f98613eb6424b0');
 assert.equal(amended(fixOpts),true);
 assert.equal(amended({...fixOpts,path:'supabase/migrations/20261114135500_dic_promote_pending_coffee_null_flags.sql'}),false);
 assert.equal(amended({...fixOpts,merges:[amendment,introduction]}),false);
 for(const r of [pub,introduction+'^'])assert.equal(amended({...fixOpts,sourceObjectAt:(ref,p)=>ref===r&&p===fixture?'100644:'+'f'.repeat(40):sourceObjectAt(ref,p)}),false);
 for(const r of [dev,'HEAD',amendment,introduction,amendment+'^'])
  assert.throws(()=>amended({...fixOpts,sourceObjectAt:(ref,p)=>ref===r&&p===fixture?'100644:'+'f'.repeat(40):sourceObjectAt(ref,p)}));
 assert.throws(()=>amended({...fixOpts,readParents:()=>[pub]}));
 assert.throws(()=>amended({...fixOpts,isAncestor:()=>false}));
 assert.throws(()=>amended({...fixOpts,firstParentChangedPaths:()=>[]}));
 const paths=verifyGeneralProspectiveBatchReadyTestScope({manifest,queue,branch:'refs/heads/'+manifest.candidate_branch,
  commitParent:readParents(frozen)[0],readGitText,sourceObjectAt,readParents,isAncestor,firstParentChangedPaths,firstParentPatch});
 for(const path of [runner,'supabase/tests/pending_coffee_null_guards.sql','tests/issue455-local-success-physical-bounds.test.mjs','site/cloud/main.js'])
  assert.ok(paths.includes(path),'selected assertion path retained '+path);
});


test('#3889 stale-family independent QA binds both historical migrations and every selected fixture to actual Git objects',async()=>{
 const {reviewedStaleFamilyQa:review}=await import('./helpers/release-published-restoration.mjs');
 const dev='eef0a6572c9c8e994894b97b516374b777a67df1',pub='2d22d448160d428a977f06482323646b92818fcf';
 const first='a45bb63ffd8a3eee164828c3c81e63baa6a8f155',last='1def2c9d6573297c406192b413ffc3e7620ffe7a';
 const prior='7ad87165296f638d87638c1120527e30fdac82ba';
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8',timeout:15000,maxBuffer:4000000}).trim();
 const queue=JSON.parse(git('show',dev+':docs/RELEASE_QUEUE.json'));
 const row=structuredClone(queue.items.find(x=>x.id==='DIC-Q-509-stale-family-statistics-reconcile'));
 assert.equal(row.state,'TESTING');
 row.ci_runs=[...new Set([...row.ci_runs,44519926449,44519926537,44519926388,44519926461])];
 const sourceObjectAt=(ref,path)=>{
  // Synthetic proposed HEAD uses actual immutable development Git objects for
  // these seven selected paths only. This is NOT a candidate certificate.
  const line=git('ls-tree',ref==='HEAD'?dev:ref,'--',path);
  if(!line)return null;
  const m=/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(line);
  assert.ok(m&&m[3]===path);return m[1]+':'+m[2];
 };
 const readParents=sha=>git('rev-list','--parents','-n','1',sha).split(/\s+/).slice(1);
 const isAncestor=(a,b)=>{try{git('merge-base','--is-ancestor',a,b);return true;}catch(e){if(e.status===1)return false;throw e;}};
 const firstParentChangedPaths=sha=>git('diff','--name-only','--no-renames',sha+'^',sha).split(/\r?\n/).filter(Boolean);
 const opts={row,dev,pub,readParents,isAncestor,firstParentChangedPaths,sourceObjectAt};
 const snapshot=structuredClone(row),proof=review(opts);
 const [m1,m2]=row.scope_paths;
 assert.deepEqual(proof.byPath.get(m1),[first]);assert.deepEqual(proof.byPath.get(m2),[last]);
 assert.equal(proof.byPath.size,7);assert.equal(proof.publishedFixtures.length,3);
 assert.deepEqual(row,snapshot);
 for(const bad of [
  {row:{...row,merged_source_sha:first}},{row:{...row,scope_paths:[m2]}},
  {row:{...row,ci_runs:row.ci_runs.filter(x=>x!==44519926449)}},
  {readParents:()=>[]},{readParents:sha=>readParents(sha).reverse()},
  {isAncestor:()=>false},{firstParentChangedPaths:sha=>[...firstParentChangedPaths(sha),'site/cloud/main.js']},
  {firstParentChangedPaths:sha=>firstParentChangedPaths(sha).filter(p=>p!==m1)},
  {retained:true,priorCandidate:prior},
  ...[first,last,dev,pub,'HEAD'].map(ref=>({sourceObjectAt:(sha,p)=>sha===ref&&p===m1?'100644:'+'f'.repeat(40):sourceObjectAt(sha,p)})),
  {sourceObjectAt:(sha,p)=>sha==='HEAD'&&p===proof.publishedFixtures[0]?null:sourceObjectAt(sha,p)},
  {sourceObjectAt:(sha,p)=>sha==='HEAD'&&p==='scripts/audit/isolated-sql-regression.sh'?null:sourceObjectAt(sha,p)}
 ])assert.throws(()=>review({...opts,...bad}));
 assert.equal(review({...opts,row:{...row,id:'DIC-Q-509-other'}}),null);
});


test('#3889 exact independent historical CI metadata replay preserves every other queue byte',async()=>{
 const {reviewedHistoricalQaReceiptQueue}=await import('./helpers/release-published-restoration.mjs');
 const ref='3661913e21808ebb4205e8c804c2bb231b2ad41a';
 const prior='7ad87165296f638d87638c1120527e30fdac82ba';
 const path='docs/RELEASE_QUEUE.json';
 const readGitText=(sha,p)=>execFileSync('git',['show',sha+':'+p],{encoding:'utf8',maxBuffer:4000000,timeout:20000});
 const raw=readGitText(ref,path),value=JSON.parse(raw);
 const sourceObjectAt=(sha,p)=>'100644:'+execFileSync('git',['rev-parse',sha+':'+p],{encoding:'utf8',timeout:15000}).trim();
 assert.equal(sourceObjectAt(ref,path),'100644:af0266a5cb9e56394bf976383adeda9b47653b38');
 const id='DIC-Q-509-stale-family-statistics-reconcile';
 const options={parent:{raw,value},added:[id],previousCandidate:prior,readGitText,sourceObjectAt};
 const corrected=reviewedHistoricalQaReceiptQueue(options);
 const expected=structuredClone(value);
 const removed=[["DIC-Q-509-admin-normalized-identity",[44405688303,44406406046,44406406174]],["DIC-Q-509-source-path-case-guard-20261115",[43715405733]],["DIC-Q-509-confirm-coffee-null-name",[44289071815,44289071927,44289525218,44290199558]],["DIC-Q-33-r347-original299-directions-source",[44685623135,44686742250]],["DIC-Q-509-admin-push-lazy-vault-poll",[44740390567,44741312173]],["DIC-Q-455-r444-pending-shot-form-lock",[45029642249]]];
 for(const [id,ids] of removed){
  const row=expected.items.find(x=>x.id===id);
  row.ci_runs=row.ci_runs.filter(run=>!ids.includes(run));
 }
 expected.items.find(x=>x.id===id).ci_runs.unshift(44519926449,44519926537,44519926388,44519926461);
 assert.deepEqual(corrected,expected);
 assert.equal(JSON.stringify(value,null,2)+'\n',raw);
 assert.equal(reviewedHistoricalQaReceiptQueue({...options,added:['other']}),null);
 assert.equal(reviewedHistoricalQaReceiptQueue({...options,parent:{raw:raw+' ',value}}),null);
 assert.throws(()=>reviewedHistoricalQaReceiptQueue({...options,previousCandidate:ref}));
 assert.throws(()=>reviewedHistoricalQaReceiptQueue({...options,sourceObjectAt:()=>null}));
 assert.throws(()=>reviewedHistoricalQaReceiptQueue({...options,readGitText:()=>raw+' '}));
 const changed=structuredClone(value);changed.items.find(x=>x.id===id).ci_runs.push(999);
 assert.throws(()=>reviewedHistoricalQaReceiptQueue({...options,parent:{raw,value:changed}}));
});
