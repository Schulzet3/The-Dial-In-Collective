import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
const app='c85c35ec51dce4753b49582f205d5bc7e56c459b';
const published='ef1843a9bce9be4a50ccf9780f436f406d0d0dd9';
const tested='d8639edb2b4ee240afe6cd507086588c2493f2a5';
const blob='c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f';
const at='2026-11-29T15:45:00Z', delivered='2026-11-26T19:50:07.412Z';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:12e6});
const text=(sha,path)=>git('show',sha+':'+path);
if(git('rev-parse',app+':docs/ai/PREFLIGHT.md').trim()!==blob)throw Error('Preflight blob mismatch');
const q=JSON.parse(text(app,'docs/RELEASE_QUEUE.json'));
const receipt=JSON.parse(text(published,'docs/RELEASE_CLAIM_RECEIPT.json'));
const manifest=JSON.parse(text(published,'docs/RELEASE_CANDIDATE.json'));
if(receipt.release_id!=='DIC-20261126-READY63-01'||receipt.tested_source_sha!==tested)throw Error('Wrong publication claim');
const ids=receipt.approved_ready_queue_items.map(i=>i.id).sort();
const actual=q.items.filter(i=>i.state==='READY').map(i=>i.id).sort();
if(ids.length!==63||JSON.stringify(ids)!==JSON.stringify(actual)||JSON.stringify(ids)!==JSON.stringify([...manifest.selected_ready_item_ids].sort()))throw Error('Historical published READY IDs mismatch');
const proof='November 29 direct Netlify readback: deploy 6b088d5cbf6b8d27ae1f88b0 READY/current, exact release ef1843a9bce9be4a50ccf9780f436f406d0d0dd9, published November26 19:50:07.412Z; immutable release claim and consumed one-use ID DIC-20261126-READY63-01 bind all63 and tested d8639edb. Five functions remain active. #417 comment7201939206 records exact25 SQL/2 Edge prerequisites and protected-data checks; not repeated. Reconciliation only, no replay or new production effect.';
for(const i of q.items.filter(i=>ids.includes(i.id))){
 Object.assign(i,{state:'DEPLOYED',production_deployed:true,delivered_release_id:receipt.release_id,delivered_source_sha:tested,delivered_release_sha:published,delivered_netlify_deploy_id:'6b088d5cbf6b8d27ae1f88b0',delivered_at_utc:delivered,updated_at:at});
 i.notes=(i.notes||'')+'\n'+proof;
 q.history.push({date:'2026-11-29',issue:i.issue,item_id:i.id,state:'DEPLOYED',source_sha:tested,production_deployed:true,delivered_release_sha:published,delivered_netlify_deploy_id:'6b088d5cbf6b8d27ae1f88b0',at,evidence:proof});
}
q.published_base={...q.published_base,tested_source_sha:tested,release_sha:published,netlify_deploy_id:'6b088d5cbf6b8d27ae1f88b0'};
const research=q.items.find(i=>i.id==='DIC-Q-33-original603-independent-source-review');
if(research.state!=='IN_PROGRESS')throw Error('Unexpected research state');
research.scope_paths=[...new Set([...research.scope_paths,'src/server/coffee-direct-product-prose.mjs','src/server/coffee-source-facts.mjs'])].sort();
research.notes=(research.notes||'')+'\n#3987 source-isolation reconciliation: direct diff d8639edb..c85c35ec proves these two extractor paths also contain excluded, never-certified #33 source drift. Explicitly retain under existing independent-source review; restore exact published bytes in the new candidate. No research readiness or new runtime change.';
const i=q.items.find(i=>i.id==='DIC-Q-3987-sticky-shot-defaults');
if(i.state!=='TESTING'||i.merged_source_sha!==null)throw Error('Unexpected feature state');
Object.assign(i,{state:'READY',merged_source_sha:app,ci_runs:[46229277748,46229277727,46229277739],blockers:[],updated_at:at});
i.tests.push('Exact merged-source approval, validate, cloud-tests and mobile-browser-qa SUCCESS. New frozen candidate must separately pass all five required jobs before this provisional queue branch can merge.');
i.notes='PROVISIONAL queue-only promotion on a nonproduction PR under #3347. Not live READY until the frozen source certificate and all five exact candidate jobs independently verify. Source merge c85c35ec and 55 focused real-engine checks retained; no SQL/Auth/provider/member writes or publication in this commit.';
q.updated_at=at;
const appendix='\n\n## November 29 - reconcile delivered READY63 and provisionally certify #3987\n\nDIC_PREFLIGHT_VERIFIED development_sha='+app+' preflight_blob_sha='+blob+'\n\n'+proof+'\n\nOwner reiterates one current eligible queue publication through chat. GitHub native write actions verified; no environment switch is needed. PR3988 feature source c85c35ec already merged; 55/55 real-engine focused checks and four exact integrated jobs passed. This docs-only promotion preserves all six IN_PROGRESS exclusions, labels two additional unready extractor drift paths with their existing #33 owner, and provisionally selects ONLY DIC-Q-3987-sticky-shot-defaults. A second parent d8639edb links the exact prior frozen published candidate into development ancestry without changing any runtime/test/workflow bytes. No certificate, grant, production request or provider mutation here. The existing #3347 five-job frozen source certificate must be attached and approval pass before this promotion merges. Existing SQL/Edge dependencies from READY63 must not be reapplied. Next: existing main nonpublishing candidate assembler, source/import/excluded-test verification, one applicable build and five native checks; then one new source/ID-bound grant and the existing two-file main push controller under owner Publish.\n';
const status='## November 29 - verified historical READY63 delivery; #3987 provisional certification\n\n'+proof+'\n\nPR3988/c85c35ec implements both requested actual-value defaults; real-engine55 PASS and integrated approval/validate/cloud/mobile SUCCESS. This NONPRODUCTION promotion branch provisionally selects #3987 only; no current READY/DEPLOYED claim for it until exact frozen five-job certification. Six independent unfinished items remain excluded. No app runtime, historical data, SQL/Edge or provider change in this reconciliation.\n\n';
const outputs={
 'docs/RELEASE_QUEUE.json':JSON.stringify(q,null,2)+'\n',
 'docs/CURRENT_STATUS.md':status+text(app,'docs/CURRENT_STATUS.md'),
 'docs/workstreams/ops-shot-autofill-20261128.md':text(app,'docs/workstreams/ops-shot-autofill-20261128.md')+appendix
};
mkdirSync('promotion-output',{recursive:true});
const entries=[];
for(const [path,content] of Object.entries(outputs)){
 const data=Buffer.from(content),sha=createHash('sha1').update(Buffer.from('blob '+data.length+'\0')).update(data).digest('hex');
 writeFileSync('promotion-output/'+path.split('/').at(-1),data);
 if(process.env.DIC_UPLOAD_UNREACHABLE_BLOBS==='YES'){
  const res=execFileSync('gh',['api','--method','POST','repos/Schulzet3/The-Dial-In-Collective/git/blobs','--input','-'],{input:JSON.stringify({content,encoding:'utf-8'}),encoding:'utf8',maxBuffer:4e6});
  if(JSON.parse(res).sha!==sha)throw Error('Remote Git blob mismatch '+path);
 }
 entries.push({path,mode:'100644',type:'blob',sha,bytes:data.length});
}
writeFileSync('promotion-output/receipt.json',JSON.stringify({app,published,tested,entries},null,2)+'\n');
console.log(JSON.stringify({counts:q.items.reduce((a,i)=>(a[i.state]=(a[i.state]||0)+1,a),{}),entries},null,2));
