import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {prevalidateReadySource} from './scripts/release/precertify-ready-source.mjs';
const out='/tmp/dic-3992-ready',app='/tmp/dic-3992-app';mkdirSync(out,{recursive:true});
const dev='d463457c44036ce44f9b037f868e98c957dad163',main='1ef73fd1986a4dd2ff5dea6e6b4cbcbc83a91b85',prod='e124071d725c7d5719b95890051d41f1ac054757',published='341c4eec33ac29f802c25d688ab1608b26e786d2',preflight='c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f';
const git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:15e6}).trim();
const ag=(...a)=>execFileSync('git',a,{cwd:app,encoding:'utf8',maxBuffer:15e6}).trim();
const raw=(ref,path)=>execFileSync('git',['show',ref+':'+path],{maxBuffer:15e6});
const save=(name,x)=>writeFileSync(out+'/'+name,JSON.stringify(x,null,2));
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
const api=async(path,body)=>{const r=await fetch('https://api.github.com/repos/'+process.env.GITHUB_REPOSITORY+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});if(!r.ok)throw Error('GitHub '+r.status+' '+path);return r.json();};
async function exactJobs(sha,names){
 const runs=(await api('/actions/runs?head_sha='+sha+'&event=push&per_page=100')).workflow_runs,proof=[];
 for(const r of runs){const jobs=(await api('/actions/runs/'+r.id+'/jobs?per_page=100')).jobs;proof.push({id:r.id,head_sha:r.head_sha,event:r.event,name:r.name,status:r.status,conclusion:r.conclusion,jobs:jobs.map(j=>({id:j.id,name:j.name,status:j.status,conclusion:j.conclusion}))});}
 for(const name of names)assert(proof.some(r=>r.head_sha===sha&&r.event==='push'&&r.status==='completed'&&r.conclusion==='success'&&r.jobs.some(j=>j.name===name&&j.status==='completed'&&j.conclusion==='success')),'Missing successful exact push '+sha+' '+name);
 save('ci-'+sha+'.json',proof);return proof;
}
async function objects(base,entries,expected){
 for(const x of entries)if(x.sha){const bytes=execFileSync('git',['cat-file','blob',x.sha],{maxBuffer:15e6}),b=await api('/git/blobs',{content:bytes.toString('base64'),encoding:'base64'});assert(b.sha===x.sha,'Blob changed');}
 const t=await api('/git/trees',{base_tree:base,tree:entries.map(x=>({path:x.path,mode:x.mode||'100644',type:'blob',sha:x.sha}))});assert(t.sha===expected,'Remote tree mismatch');return t.sha;
}
function stagedEntries(paths){assert(ag('diff','--cached','--name-only')===paths.join('\n'),'Unexpected staged scope');return paths.map(path=>({path,mode:'100644',sha:ag('hash-object',path)}));}
async function run(){
 const request=JSON.parse(raw(process.env.GITHUB_SHA,'docs/workstreams/issue3992-closeout-request.json'));
 assert(['proposal','candidate','certificate','audit'].includes(request.phase),'Unsupported phase');
 const liveDev=(await api('/git/ref/heads/development/backend-foundation')).object.sha;
 assert(liveDev===(request.phase==='audit'?request.development_sha:dev),'Development ref moved');
 assert((await api('/git/ref/heads/main')).object.sha===main,'Main ref moved');
 assert((await api('/git/ref/heads/release/production')).object.sha===prod,'Production moved');
 assert(git('rev-parse',liveDev+':docs/ai/PREFLIGHT.md')===preflight,'Preflight changed');
 assert(git('rev-parse','HEAD')===main&&git('rev-parse','HEAD^{tree}')==='cd0a2072b9f4667e58baafdce0d74ad999489b4e','Main repair source changed');
 await exactJobs(main,['release-controller-validate','controller-event-verification']);
 if(request.phase==='audit'){
  assert(/^[a-f0-9]{40}$/.test(request.development_sha),'Bad audited source');
  const {verifyCertifiedReadyEvidence}=await import('./scripts/release/verify-certified-ready-evidence.mjs');
  const result=await verifyCertifiedReadyEvidence({developmentSha:request.development_sha,token:process.env.GH_TOKEN});save('publisher-audit.json',result);console.log(JSON.stringify(result));return;
 }
 await exactJobs(dev,['approval','validate','cloud-tests','mobile-browser-qa']);
 if(request.phase==='proposal'){
  const patch=raw(process.env.GITHUB_SHA,'docs/workstreams/issue3992-proposal.patch');assert(createHash('sha256').update(patch).digest('hex')==='c16820a395620884bdae27fe529a978f3934f4e9177467d3b0f39244ae7e6971','Patch mismatch');
  writeFileSync(out+'/proposal.patch',patch);git('worktree','add','--detach',app,dev);ag('apply','--check',out+'/proposal.patch');ag('apply','--index',out+'/proposal.patch');ag('diff','--cached','--check');
  const tree=ag('write-tree');assert(tree==='4a86868b0601c9e9b451698caf86676b7db5cc99','Proposal tree changed');
  const entries=stagedEntries(['docs/RELEASE_QUEUE.json','docs/workstreams/issue-3992.md']);await objects(git('rev-parse',dev+'^{tree}'),entries,tree);save('objects.json',{phase:request.phase,parent:dev,second_parent:published,tree,entries});return;
 }
 assert(/^[a-f0-9]{40}$/.test(request.proposal_sha),'Bad proposal SHA');const proposal=request.proposal_sha;
 assert(git('rev-parse',proposal+'^{tree}')==='4a86868b0601c9e9b451698caf86676b7db5cc99','Proposal bytes changed');
 assert(git('rev-list','--parents','-n','1',proposal)===proposal+' '+dev+' '+published,'Proposal ancestry changed');
 if(request.phase==='candidate'){
  const receipt=prevalidateReadySource({developmentSourceSha:proposal,receipt:true});
  assert(receipt.manifest.publication_authorized===false&&JSON.stringify(receipt.manifest.selected_ready_item_ids)===JSON.stringify(['DIC-Q-3992-manifest-json-content-type']),'Candidate scope changed');
  save('candidate-receipt.json',receipt);await objects(git('rev-parse',proposal+'^{tree}'),receipt.delta_entries,receipt.expected_tree_sha);
  git('branch','dic-3992-frozen-source',receipt.candidate_local_sha);git('bundle','create',out+'/candidate.bundle','refs/heads/dic-3992-frozen-source','^'+dev,'^'+published);return;
 }
 assert(/^[a-f0-9]{40}$/.test(request.candidate_sha)&&/^release-candidates\/ready3347-[a-f0-9]{20}$/.test(request.candidate_branch),'Candidate identity missing');
 git('worktree','add','--detach',app,proposal);
 const {verifyReadyPromotion,readySelectionFingerprint,githubReadyPromotionReaders,gitReadyAncestry}=await import(pathToFileURL(app+'/scripts/release/ready-promotion-gate.mjs'));
 const {githubReleaseReaders}=await import(pathToFileURL(app+'/scripts/release/ready-evidence-gate.mjs'));
 const queue=JSON.parse(raw(proposal,'docs/RELEASE_QUEUE.json'));
 const certificate={schema_version:1,kind:'DIC-PREVALIDATED-READY-BATCH-1',candidate_branch:request.candidate_branch,candidate_sha:request.candidate_sha,run_ids:request.run_ids,ready_selection_sha256:readySelectionFingerprint(queue)};
 const verification=await verifyReadyPromotion({queue,certificate,developmentSha:proposal,...githubReadyPromotionReaders(process.env.GH_TOKEN),...await githubReleaseReaders(process.env.GH_TOKEN),isAncestor:gitReadyAncestry()});assert(verification.ready,JSON.stringify(verification));save('promotion-verification.json',verification);
 await exactJobs(request.candidate_sha,['approval','validate','cloud-tests','mobile-browser-qa','sql']);
 writeFileSync(app+'/docs/READY_BATCH_CERTIFICATION.json',JSON.stringify(certificate,null,2)+'\n');
 const journal=app+'/docs/workstreams/issue-3992.md',text='\n\n## November 29 - frozen READY certification [skip netlify]\n\nDIC_PREFLIGHT_VERIFIED development_sha='+dev+' preflight_blob_sha='+preflight+'\n\nMain repair PR3994 merged '+main+'; exact controller/event push checks SUCCESS. Frozen candidate '+request.candidate_sha+' on '+request.candidate_branch+', parent '+proposal+', has all five exact native PUSH jobs SUCCESS in runs '+request.run_ids.join(', ')+'. Independent live promotion verifier BATCH_RELEASE_READY in helper '+process.env.GITHUB_RUN_ID+'. Source isolation restores five unfinished runtime paths and exact published workflows/tests; unchanged six unfinished rows and all468 delivered receipts. Local126 focused controller assertions and8 manifest/smoke assertions PASS; existing source build/browser proof reused. No grant, request, provider, backup or production writes. Exact source/queue/certificate now ready for docs approval and nonforce integration; final live publisher audit still required. Production manifest MIME remains FAILED until NEW owner Publish. Physical device/signed-in production tests NOT_PERFORMED.\n';
 writeFileSync(journal,readFileSync(journal,'utf8')+text);
 const status=app+'/docs/CURRENT_STATUS.md';writeFileSync(status,'## November 29 - manifest header source certified READY; publication requires owner Publish\n\n#3992 frozen candidate `'+request.candidate_sha+'` has five exact native PUSH checks SUCCESS and independent promotion verification. Main source-provenance repair PR3994 is merged with exact controller CI. Queue468 DEPLOYED/1 READY/0 TESTING/6 IN_PROGRESS, all other records preserved. #3987 autofill remains delivered at e124071d, backup pin verified. Full production smoke still FAILS manifest MIME; no second publication has occurred or been authorized. NEW owner Publish is the remaining delivery gate. No private data/device acceptance claimed. See [3992 journal](workstreams/issue-3992.md).\n\n'+readFileSync(status,'utf8'));
 const paths=['docs/CURRENT_STATUS.md','docs/READY_BATCH_CERTIFICATION.json','docs/workstreams/issue-3992.md'];ag('add',...paths);ag('diff','--cached','--check');const entries=stagedEntries(paths),tree=ag('write-tree');await objects(git('rev-parse',proposal+'^{tree}'),entries,tree);save('objects.json',{phase:request.phase,parent:proposal,tree,entries,certificate});
}
run().catch(e=>{save('failure.json',{message:e.message,stack:e.stack});console.error(e.message);process.exitCode=1;});
