import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyDeliveredCiWorkflowRestoration as verify} from './helpers/release-published-restoration.mjs';

const path='.github/workflows/approval-continuity.yml';
const published='3a44b0c9dc92949bb864250ee774336031bff996';
const operational='9f968f3a1d1355bd79d860cd3e5b8c7bf03e5bf5';
const delivered='DIC-Q-3667-ci-parallel-full-suite';
const selected='DIC-Q-3992-manifest-json-content-type';
function fixture(){
 const d='a'.repeat(40),p='b'.repeat(40),branch='release-candidates/ready3347-1234';
 return {
  manifest:{schema_version:1,kind:'DIC-READY-ONLY-SOURCE-1',publication_authorized:false,candidate_branch:branch,
   development_source_sha:d,published_source_sha:p,selected_ready_item_ids:[selected],restored_unpublished_workflow_paths:[path]},
  queue:{published_base:{tested_source_sha:p},items:[
   {id:selected,state:'READY',scope_paths:['netlify.toml']},
   {id:delivered,state:'DEPLOYED',production_deployed:true,merged_source_sha:'8e89dfe942422789bae59338364139b274143e63',
    delivered_source_sha:'d8639edb2b4ee240afe6cd507086588c2493f2a5',delivered_release_id:'DIC-20261126-READY63-01'}]},
  branch:'refs/heads/'+branch,parents:[d],path,workingBlob:published,
  sourceObjectAt:(ref,name)=>name===path?'100644:'+(['HEAD',p].includes(ref)?published:operational):null
 };
}
test('ordinary frozen candidate retains published workflow bytes and tests reviewed operational configuration',()=>assert.doesNotThrow(()=>verify(fixture())));
test('ordinary workflow restoration rejects selected or uncertified workflow, mismatched source, and unauthorized context',()=>{
 for(const tamper of [
  f=>f.branch='refs/heads/development/backend-foundation',f=>f.parents.push('c'.repeat(40)),
  f=>f.manifest.publication_authorized=true,f=>f.manifest.selected_ready_item_ids.push(delivered),
  f=>f.queue.items[0].scope_paths=[path],f=>f.queue.items[1].state='TESTING',
  f=>f.queue.items[1].delivered_source_sha='c'.repeat(40),f=>f.queue.published_base.tested_source_sha='c'.repeat(40),
  f=>f.manifest.restored_unpublished_workflow_paths=[],f=>f.workingBlob=operational,
  f=>f.sourceObjectAt=()=> '100644:'+operational,f=>f.sourceObjectAt=()=> '100644:'+published,
  f=>f.path='.github/workflows/unreviewed.yml'
 ]){
  const f=fixture();tamper(f);assert.throws(()=>verify(f));
 }
});
