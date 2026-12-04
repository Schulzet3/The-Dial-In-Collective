import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const repo="Schulzet3/The-Dial-In-Collective",dev='723f4144f96a5b3a2986a74a08302cc99073fd09',main='d499a81ab545182860ba24ced825663ebed802a1',pub='341c4eec33ac29f802c25d688ab1608b26e786d2',prod='e124071d725c7d5719b95890051d41f1ac054757',pre='c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f';
const git=(args,opts={})=>execFileSync('git',args,{encoding:'utf8',maxBuffer:20e6,...opts});
const gh=(args,opts={})=>execFileSync('gh',['api',...args],{encoding:'utf8',maxBuffer:20e6,...opts});
const live=ref=>gh(['repos/'+repo+'/git/ref/heads/'+ref,'--jq','.object.sha']).trim();
const verifyLive=()=>{assert.equal(live('development/backend-foundation'),dev);assert.equal(live('main'),main);assert.equal(live('release/production'),prod);};
verifyLive();assert.equal(git(['rev-parse',dev+':docs/ai/PREFLIGHT.md']).trim(),pre);
assert.equal(git(['rev-parse',dev+':docs/RELEASE_QUEUE.json']).trim(),'c19919ae879429a7baa65af0ee489e651cc90a47');
const read=(ref,path)=>git(['show',ref+':'+path]);
const q=JSON.parse(read(dev,'docs/RELEASE_QUEUE.json')),original=structuredClone(q);
assert.equal(q.published_base.tested_source_sha,pub);
const ids=['DIC-Q-368-immutable-claim-git-cd-suppression','DIC-Q-33-r141-119-radiate-literal-island-blend-origin','DIC-Q-3992-manifest-json-content-type'].sort();
assert.deepEqual(q.items.filter(i=>i.state==='TESTING').map(i=>i.id).sort(),ids);
assert.equal(q.items.filter(i=>i.state==='READY').length,0);
for(const i of q.items.filter(i=>ids.includes(i.id))){i.state='READY';i.blockers=[];}
assert.deepEqual(q.items.filter(i=>!ids.includes(i.id)),original.items.filter(i=>!ids.includes(i.id)));
assert.deepEqual(q.history,original.history);
const journal='docs/ACTIVE_WORK_2026-10-20_APPROVAL_TO_RELEASE_INTEGRITY.md';
const append='\n\nDIC_PREFLIGHT_VERIFIED development_sha='+dev+' preflight_blob_sha='+pre+'\n\n## December 4 - PROVISIONAL frozen three-source preparation [skip netlify]\nOwner readiness only. This unreachable source is not live READY; provisional selected state solely for exact candidate staging. Preserve parent #33 research exclusions and every original history row. Five native SUCCESS checks and source certificate required before live queue promotion. No grant, production or provider action.\n';
const files={'docs/RELEASE_QUEUE.json':JSON.stringify(q,null,2)+'\n',[journal]:read(dev,journal).trimEnd()+append};
const shaOf=content=>{const b=Buffer.from(content);return createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex')};
const post=(kind,value)=>{assert.ok(['blobs','trees','commits'].includes(kind));return JSON.parse(gh(['--method','POST','repos/'+repo+'/git/'+kind,'--input','-'],{input:JSON.stringify(value)}))};
const tmp=mkdtempSync(join(tmpdir(),'dic-three-')),env={...process.env,GIT_INDEX_FILE:join(tmp,'index')};
try{
 git(['read-tree',dev],{env});const entries=[];
 for(const [path,content] of Object.entries(files)){
  const sha=shaOf(content);assert.equal(git(['hash-object','-w','--stdin'],{input:content}).trim(),sha);
  git(['update-index','--add','--cacheinfo','100644',sha,path],{env});
  assert.equal(post('blobs',{content,encoding:'utf-8'}).sha,sha);entries.push({path,mode:'100644',type:'blob',sha});
 }
 const base=git(['rev-parse',dev+'^{tree}']).trim(),tree=git(['write-tree'],{env}).trim();
 assert.equal(post('trees',{base_tree:base,tree:entries}).sha,tree);
 const message='Provisional nonpublishing final three source selection [skip netlify]';
 const identity={name:'DIC READY preparation',email:'dic-ready-preparation@users.noreply.github.com',date:'2026-12-04T22:10:00Z'};
 const local=git(['commit-tree',tree,'-p',dev,'-p',pub,'-m',message],{env:{...process.env,GIT_AUTHOR_NAME:identity.name,GIT_AUTHOR_EMAIL:identity.email,GIT_AUTHOR_DATE:identity.date,GIT_COMMITTER_NAME:identity.name,GIT_COMMITTER_EMAIL:identity.email,GIT_COMMITTER_DATE:identity.date}}).trim();
 const remote=post('commits',{message,tree,parents:[dev,pub],author:identity,committer:identity}).sha;
 console.log(JSON.stringify({status:'UNREACHABLE_PROVISIONAL_TREE',tree_sha:tree,local_source:local,remote_source:remote,entries,ids}));
 assert.equal(remote,local,'remote provisional commit must match the exact local object');
 verifyLive();
 const ops=join(tmp,'ops');git(['worktree','add','--detach',ops,main]);
 const raw=execFileSync('node',[join(ops,'scripts/release/precertify-ready-source.mjs'),local,'--receipt'],{encoding:'utf8',maxBuffer:20e6});
 const receipt=JSON.parse(raw.slice(raw.indexOf('{')));
 assert.equal(receipt.status,'LOCAL_TREE_RECEIPT_NO_REMOTE_CANDIDATE');
 assert.equal(receipt.development_source_sha,local);assert.equal(receipt.published_source_sha,pub);
 assert.match(receipt.candidate_branch,/^release-candidates\/ready3347-[a-f0-9]{20}$/);
 for(const path of ['docs/RELEASE_CANDIDATE.json',journal]){
  const content=read(receipt.candidate_local_sha,path),sha=shaOf(content);
  assert.equal(receipt.delta_entries.find(x=>x.path===path)?.sha,sha);
  assert.equal(post('blobs',{content,encoding:'utf-8'}).sha,sha);
 }
 const cand=post('trees',{base_tree:tree,tree:receipt.delta_entries.map(x=>({path:x.path,mode:x.mode||'100644',type:'blob',sha:x.sha}))});
 assert.equal(cand.sha,receipt.expected_tree_sha);verifyLive();
 mkdirSync('candidate-output',{recursive:true});writeFileSync('candidate-output/receipt.json',JSON.stringify(receipt,null,2)+'\n');
 console.log(JSON.stringify({status:'UNREACHABLE_CANDIDATE_TREE_VERIFIED',tree_sha:cand.sha,provisional_source:local,candidate_branch:receipt.candidate_branch,entries:receipt.delta_entries.length,manifest:receipt.manifest}));
}finally{rmSync(tmp,{recursive:true,force:true})}
