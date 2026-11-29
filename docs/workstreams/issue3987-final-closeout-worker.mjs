import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {smoke} from './scripts/release/production-readonly-smoke.mjs';
const out='/tmp/dic-closeout-evidence';
const dev='61ab521703fc08f77db7366bf985dc3211861717',main='58351c639616f2a612ff1937b95f0638a0805243',request='a3b3b5e408a7980c04c48490c114cfbef423ca49',prod='e124071d725c7d5719b95890051d41f1ac054757',source='341c4eec33ac29f802c25d688ab1608b26e786d2',previous='ef1843a9bce9be4a50ccf9780f436f406d0d0dd9',deploy='6b0c55e3dba4b0a6fb83a2fb',id='DIC-20261129-READY1AUTOFILL-01',item='DIC-Q-3987-sticky-shot-defaults';
const git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:15e6}).trim();
const bytes=(ref,path)=>execFileSync('git',['show',ref+':'+path],{maxBuffer:15e6});
const hash=b=>createHash('sha256').update(b).digest('hex');
const save=(name,value)=>writeFileSync(out+'/'+name,typeof value==='string'?value:JSON.stringify(value,null,2));
const requireThat=(ok,msg)=>{if(!ok)throw Error(msg);};
const api=async(path,body)=>{const r=await fetch('https://api.github.com/repos/'+process.env.GITHUB_REPOSITORY+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});if(!r.ok)throw Error('GitHub '+r.status+' '+path);return r.json();};
const hud='<script async src="/.netlify/scripts/hud?variant=public" data-nf-variant="public" data-netlify-site-id="153277f2-e19e-4862-b9a6-f2e18ccde271" data-app-host="app.netlify.com" data-account-tier="free"></script>\n';
const hosting='\n<!-- This site is hosted on Netlify. Anyone can build and deploy a site\n     like this one for free: https://netlify.new/?utm_campaign=loops&utm_source=ai-legible&utm_medium=owned&utm_content=comment&utm_id=153277f2-e19e-4862-b9a6-f2e18ccde271\n     Netlify hosting facts for this site: static/SSR served via Netlify Edge. -->';
function normalizeHtml(value){let text=value;if(text.endsWith('</html>\n'+hud))text=text.slice(0,-hud.length);return text.replace('<meta charset="utf-8">'+hosting,'<meta charset="utf-8">');}
async function run(){
 for(const [branch,sha] of [['main',main],['development/backend-foundation',dev],['release/production',prod]])requireThat((await api('/git/ref/heads/'+branch)).object.sha===sha,'Ref moved '+branch);
 requireThat(git('rev-parse',dev+':docs/ai/PREFLIGHT.md')==='c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f','Preflight changed');
 const runs=[];
 for(const rid of [46285433454,46285433432,46285499378]){const r=await api('/actions/runs/'+rid);requireThat(r.head_sha===request&&r.status==='completed'&&r.conclusion==='success','Publication run not successful '+rid);runs.push({id:rid,head_sha:r.head_sha,name:r.name,conclusion:r.conclusion});}
 for(const sha of [main,dev,source]){
  const list=(await api('/actions/runs?head_sha='+sha+'&per_page=100')).workflow_runs.filter(r=>r.event==='push');
  const selected=sha===main?list.filter(r=>/controller/i.test(r.name)):list;
  requireThat(selected.length>0,'Missing exact push CI '+sha);
  const jobs=[];for(const r of selected){const data=await api('/actions/runs/'+r.id+'/jobs?per_page=100');for(const j of data.jobs)jobs.push({id:j.id,name:j.name,status:j.status,conclusion:j.conclusion});}
  if(sha===main)requireThat(selected.every(r=>r.status==='completed'&&r.conclusion==='success'),'Main CI incomplete');
  else for(const name of ['approval','validate','cloud-tests','mobile-browser-qa','sql'])requireThat(jobs.some(j=>j.name===name&&j.status==='completed'&&j.conclusion==='success'),'Required exact job missing '+sha+' '+name);
  runs.push({head_sha:sha,jobs});
 }
 save('run-readback.json',runs);
 const backup=bytes(main,'.github/workflows/nightly-backup.yml').toString();
 requireThat(backup.includes('ref: '+prod+'\n          path: backup-app-source'),'Backup pin mismatch');
 requireThat(backup.replace(prod,previous)===bytes(request,'.github/workflows/nightly-backup.yml').toString(),'Unexpected backup workflow delta');
 const ledger=JSON.parse(bytes(prod,'docs/RELEASE_CONSUMPTION.json')),before=JSON.parse(bytes(previous,'docs/RELEASE_CONSUMPTION.json'));
 const claimed=ledger.consumed.filter(x=>x.id===id);
 requireThat(claimed.length===1&&claimed[0].tested_source_sha===source,'Single consumption mismatch');
 requireThat(JSON.stringify(ledger.consumed.filter(x=>x.id!==id))===JSON.stringify(before.consumed),'Older consumption history changed');
 const claim=JSON.parse(bytes(prod,'docs/RELEASE_CLAIM_RECEIPT.json'));
 requireThat(claim.release_id===id&&claim.tested_source_sha===source&&claim.previous_release_head_sha===previous&&claim.granted_single_publication===true&&claim.approved_ready_queue_items.length===1&&claim.approved_ready_queue_items[0].id===item,'Claim receipt mismatch');
 const delta=git('diff','--name-only',source,prod).split('\n');save('candidate-production-delta.json',delta);
 requireThat(JSON.stringify(delta)===JSON.stringify(['docs/RELEASE_CLAIM_RECEIPT.json','docs/RELEASE_CONSUMPTION.json']),'Unexpected source-to-release delta');
 const routes=await smoke();save('public-smoke.json',routes);
 const assets=[];
 for(const origin of ['https://app.dialincollective.com','https://'+deploy+'--the-dial-in-collective.netlify.app']){
  for(const [route,path] of [['/','site/cloud.html'],['/lib/engine.js','site/lib/engine.js'],['/cloud/main.js','site/cloud/main.js'],['/admin.html','site/admin.html']]){
   const r=await fetch(origin+route,{method:'GET',redirect:'error',signal:AbortSignal.timeout(15000)});requireThat(r.ok,'Asset HTTP '+r.status+' '+route);
   const got=Buffer.from(await r.arrayBuffer()),expected=bytes(prod,path),html=path.endsWith('.html'),canonical=html?Buffer.from(normalizeHtml(got.toString())):got;
   requireThat(canonical.equals(expected),'Published source mismatch '+origin+route);
   if(html){requireThat(!Buffer.from(normalizeHtml(got.toString().replace('The Dial In Collective','UNEXPECTED'))).equals(expected),'Normalizer accepts modified app HTML');requireThat(!Buffer.from(normalizeHtml(got.toString()+'<script>unexpected()</script>')).equals(expected),'Normalizer accepts unknown injected script');}
   assets.push({origin,route,bytes:got.length,raw_sha256:hash(got),source_sha256:hash(expected),canonical_sha256:hash(canonical),verification:html?'EXACT_SOURCE_AFTER_TWO_LITERAL_PROVIDER_SNIPPETS_ONLY':'EXACT_RAW_BYTES'});
  }
 }
 save('asset-byte-proof.json',{source,release:prod,deploy,assets,normalizer_negative_checks:8,read_only:true,no_private_data:true});
 const base='1a5dbeb0d9be4b037629abead3a848ca35aefb33';
 requireThat(git('rev-parse','HEAD^{tree}')===base,'Wrong development base');
 git('apply','--check','/tmp/dic-dev.patch');git('apply','--index','/tmp/dic-dev.patch');git('diff','--cached','--check');
 requireThat(git('write-tree')==='b44aa2200a2d7d470cba17a8f1d03b947ca246f8','Original closeout patch differs');
 const paths=['docs/APPROVAL_COVERAGE_MATRIX.json','docs/CURRENT_STATUS.md','docs/RELEASE_QUEUE.json','docs/workstreams/README.md','docs/workstreams/ops-shot-autofill-20261128.md'];
 const qualification='Public verification PASS in run '+process.env.GITHUB_RUN_ID+': three read-only routes; four JavaScript responses byte-identical to released source; four HTML responses source-identical after removing ONLY the exact observed Netlify HUD suffix and Netlify hosting comment. No broad HTML normalization, unknown script allowance or provider change. The release differs from the frozen candidate ONLY in the independently validated RELEASE_CLAIM_RECEIPT.json and RELEASE_CONSUMPTION.json; both are required existing controller metadata. Physical-device and signed-in production checks NOT_PERFORMED.';
 const status='docs/CURRENT_STATUS.md';let statusText=readFileSync(status,'utf8');statusText=statusText.replace('Production read-only HTTP/asset/hash smoke is required to pass before committing this closeout; physical-device and signed-in private-data checks are NOT_PERFORMED, not PASS.',qualification);writeFileSync(status,statusText);
 const journal=paths.at(-1);let journalText=readFileSync(journal,'utf8');journalText=journalText.replace('and only consumption metadata may differ candidate-to-release.','and only the required claim-receipt and consumption metadata may differ candidate-to-release.');
 journalText+='\n\n## November 29 - final independent closeout verification [skip netlify]\n\nDIC_PREFLIGHT_VERIFIED development_sha='+dev+' preflight_blob_sha=c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f\n\nOwner: Finish everything please. '+qualification+'\n\nFailures fixed: earlier helper assumed main request remained HEAD, but authorized backup pin '+main+' had already advanced main; preserved it and verified its exact push controller CI. Its source-delta assumption omitted the controller-required claim receipt, and its raw HTML comparison ignored observed Netlify response additions. No runtime defect was inferred from unreliable summarized log text. Diagnosis46296111237 artifact15324300997 SHA2560ffa79f79cce157e354ca954bee7e0fc26a3bb7bb05ef69c695bd1263cacc694 independently downloaded and hashed; actual HTML contains the correct cloud/main.js bootstrap. Corrected narrow helper verifies both metadata records, all five exact source/integration jobs, and eight asset responses with eight negative HTML checks. No app suite/build repeated.\n\nQueue468 DEPLOYED/0 READY/6 IN_PROGRESS; every other queue row byte-equivalent as JSON and historical history prefix retained. Existing runtime/tests/workflows/grants preserved. Backup pin already verified, no duplicate pin/export/publication. Same-commit source receipt; coverage/intake must pass before Git object creation. Scope is five documentation files including journal index. Next: native nonforce docs integration, applicable exact approval and issue3987 closure.\n';writeFileSync(journal,journalText);
 const index=paths[3];let indexText=readFileSync(index,'utf8');const old='- [Issue #3987 persistent shot temperature and dialed-in grind](ops-shot-autofill-20261128.md) - owner-approved actual-value defaults; TESTING until exact source CI and frozen certification.';requireThat(indexText.includes(old),'Journal index entry changed');indexText=indexText.replace(old,'- [Issue #3987 persistent shot temperature and dialed-in grind](ops-shot-autofill-20261128.md) - DEPLOYED November 29, release e124071d; exact-source CI, public smoke and backup pin verified.');writeFileSync(index,indexText);
 const oldQueue=JSON.parse(bytes(dev,'docs/RELEASE_QUEUE.json')),newQueue=JSON.parse(readFileSync('docs/RELEASE_QUEUE.json'));
 for(const row of oldQueue.items.filter(x=>x.id!==item))requireThat(JSON.stringify(row)===JSON.stringify(newQueue.items.find(x=>x.id===row.id)),'Unrelated queue item changed '+row.id);
 requireThat(JSON.stringify(newQueue.history.slice(0,oldQueue.history.length))===JSON.stringify(oldQueue.history),'Old queue history changed');
 const counts={};for(const x of newQueue.items)counts[x.state]=(counts[x.state]||0)+1;requireThat(counts.DEPLOYED===468&&counts.IN_PROGRESS===6&&!counts.READY,'Queue counts wrong');
 for(const [label,args] of [['coverage',['scripts/audit/approval-coverage.mjs']],['queue',['scripts/release/release-queue.mjs','--enforce-intake']]])save(label+'.log',execFileSync('node',args,{encoding:'utf8',maxBuffer:15e6}));
 git('add',...paths);git('diff','--cached','--check');requireThat(git('diff','--cached','--name-only')===paths.join('\n'),'Final scope mismatch');
 const entries=[];for(const path of paths){const b=readFileSync(path),sha=git('hash-object',path),r=await api('/git/blobs',{content:b.toString('base64'),encoding:'base64'});requireThat(r.sha===sha,'Blob mismatch');entries.push({path,mode:'100644',type:'blob',sha});}
 const tree=await api('/git/trees',{base_tree:base,tree:entries});requireThat(tree.sha===git('write-tree'),'Remote tree mismatch');
 save('closeout-objects.json',{parent:dev,tree:tree.sha,entries,counts,main,prod,source,run:process.env.GITHUB_RUN_ID,public_smoke:'PASS',assets:8});
 save('closeout-docs.patch',execFileSync('git',['diff','--cached'],{encoding:'utf8',maxBuffer:15e6}));
 console.log('VERIFIED closeout tree '+tree.sha+'; NO REF/PROVIDER WRITE');
}
run().catch(e=>{save('failure.json',{message:e.message,stack:e.stack});console.error(e.message);process.exitCode=1;});
