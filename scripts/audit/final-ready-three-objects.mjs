import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const repo='Schulzet3/The-Dial-In-Collective',dev='e3b4f9614a70093a667a4f9a832ce4f6352f8ba3',main='d499a81ab545182860ba24ced825663ebed802a1',pub='341c4eec33ac29f802c25d688ab1608b26e786d2',prod='e124071d725c7d5719b95890051d41f1ac054757',pre='c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f',source='7d47e4b274998c323e35f4c8e068ddfdf686bdf7';
const git=(args,opts={})=>execFileSync('git',args,{encoding:'utf8',maxBuffer:20e6,...opts});
const gh=(args,opts={})=>execFileSync('gh',['api',...args],{encoding:'utf8',maxBuffer:20e6,...opts});
const live=ref=>gh(['repos/'+repo+'/git/ref/heads/'+ref,'--jq','.object.sha']).trim();
const verifyLive=()=>{assert.equal(live('development/backend-foundation'),dev);assert.equal(live('main'),main);assert.equal(live('release/production'),prod);assert.equal(live('work/final-three-ready-promotion-20261204-r2'),source);};
verifyLive();assert.equal(git(['rev-parse',source+':docs/ai/PREFLIGHT.md']).trim(),pre);
assert.equal(git(['rev-parse',source+'^{tree}']).trim(),'5e589828592f05cf26de2bd9a9335a0ca4d725f0');
assert.equal(git(['rev-parse',source+'^1']).trim(),dev);assert.equal(git(['rev-parse',source+'^2']).trim(),pub);
const read=(ref,path)=>git(['show',ref+':'+path]);
const q=JSON.parse(read(source,'docs/RELEASE_QUEUE.json')),original=JSON.parse(read(dev,'docs/RELEASE_QUEUE.json'));
const ids=['DIC-Q-368-immutable-claim-git-cd-suppression','DIC-Q-33-r141-119-radiate-literal-island-blend-origin','DIC-Q-3992-manifest-json-content-type'].sort();
assert.deepEqual(q.items.filter(i=>i.state==='READY').map(i=>i.id).sort(),ids);
assert.deepEqual(q.items.filter(i=>!ids.includes(i.id)),original.items.filter(i=>!ids.includes(i.id)));
assert.deepEqual(q.history,original.history);assert.deepEqual(q.published_base,original.published_base);
const post=(kind,value)=>{assert.ok(['blobs','trees'].includes(kind));return JSON.parse(gh(['--method','POST','repos/'+repo+'/git/'+kind,'--input','-'],{input:JSON.stringify(value)}))};
const tmp=mkdtempSync(join(tmpdir(),'dic-three-receipt-'));
try{
 const ops=join(tmp,'ops');git(['worktree','add','--detach',ops,main]);
 const raw=execFileSync('node',[join(ops,'scripts/release/precertify-ready-source.mjs'),source,'--receipt'],{encoding:'utf8',maxBuffer:20e6});
 const receipt=JSON.parse(raw.slice(raw.indexOf('{')));
 assert.equal(receipt.status,'LOCAL_TREE_RECEIPT_NO_REMOTE_CANDIDATE');
 assert.equal(receipt.development_source_sha,source);assert.equal(receipt.published_source_sha,pub);
 assert.match(receipt.candidate_branch,/^release-candidates\/ready3347-[a-f0-9]{20}$/);
 for(const path of ['docs/RELEASE_CANDIDATE.json','docs/ACTIVE_WORK_2026-10-20_APPROVAL_TO_RELEASE_INTEGRITY.md']){
  const content=read(receipt.candidate_local_sha,path),b=Buffer.from(content),sha=createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
  assert.equal(receipt.delta_entries.find(x=>x.path===path)?.sha,sha);
  assert.equal(post('blobs',{content,encoding:'utf-8'}).sha,sha);
 }
 const cand=post('trees',{base_tree:'5e589828592f05cf26de2bd9a9335a0ca4d725f0',tree:receipt.delta_entries.map(x=>({path:x.path,mode:x.mode||'100644',type:'blob',sha:x.sha}))});
 assert.equal(cand.sha,receipt.expected_tree_sha);verifyLive();
 mkdirSync('candidate-output',{recursive:true});writeFileSync('candidate-output/receipt.json',JSON.stringify(receipt,null,2)+'\n');
 console.log(JSON.stringify({status:'UNREACHABLE_CANDIDATE_TREE_VERIFIED',tree_sha:cand.sha,provisional_source:source,candidate_branch:receipt.candidate_branch,entries:receipt.delta_entries.length,manifest:receipt.manifest}));
}finally{rmSync(tmp,{recursive:true,force:true})}
