// One-time source-object transport. Never creates refs or publishes.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const repo='Schulzet3/The-Dial-In-Collective',dev='d463457c44036ce44f9b037f868e98c957dad163',main='d499a81ab545182860ba24ced825663ebed802a1',prod='e124071d725c7d5719b95890051d41f1ac054757',pre='c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f';
const git=(args,opts={})=>execFileSync('git',args,{encoding:'utf8',maxBuffer:20e6,...opts});
const gh=(args,opts={})=>execFileSync('gh',['api',...args],{encoding:'utf8',maxBuffer:20e6,...opts});
const live=ref=>gh(['repos/'+repo+'/git/ref/heads/'+ref,'--jq','.object.sha']).trim();
assert.equal(live('development/backend-foundation'),dev);assert.equal(live('main'),main);assert.equal(live('release/production'),prod);
const read=path=>git(['show',dev+':'+path]);const obj=(ref,path)=>git(['rev-parse',ref+':'+path]).trim();
assert.equal(obj(dev,'docs/ai/PREFLIGHT.md'),pre);
assert.equal(obj(dev,'docs/RELEASE_QUEUE.json'),'fff4e7d2d30d39e371ca0d4a3c14883a6a9124cf');
assert.equal(obj(dev,'netlify.toml'),'743a6d1649beaef2106b4218349f864ea725ab3f');
assert.equal(obj(dev,'src/server/coffee-blend-evidence.mjs'),'9b43b7ecbe129854ae4d4bd892c8e850527be33d');
assert.equal(obj(dev,'scripts/netlify/should-ignore-build.mjs'),'c02d68a0e069a6f8402e40a2575559f00f694fa8');
assert.equal(obj(prod,'src/server/coffee-page-metadata.mjs'),'cdf1b661ad1176bf95e182133190bf9a5a7858cc');
assert.equal(obj(dev,'src/server/coffee-page-metadata.mjs'),'491b42d8db03439ac3f9d61271b3eb542088618d');
const raw=read('docs/RELEASE_QUEUE.json'),q=JSON.parse(raw),original=structuredClone(q),at='2026-12-04T22:05:00Z';
const find=id=>{const x=q.items.filter(i=>i.id===id);assert.equal(x.length,1,id);return x[0]};
const parent=find('DIC-Q-33-original603-independent-source-review');
const transfers=[
 ['DIC-Q-33-residual-source-accuracy','Parent-only original603/owner77 source-accuracy triage, historical missing/review assertions and every distinct current field acceptance remain OPEN in original603 parent. No separate deployable bytes.'],
 ['DIC-Q-33-r117-unrendered-metadata-shell','Generic SEO-only-shell denial already covered by later R171 per existing evidence. Original #577/#578 rendered selected-product identity remains unverified; transfer source-limited case acceptance, tests and provenance to #33.'],
 ['DIC-Q-33-r201-original299-post-ready-anonymous-grower','Exact original R201 anonymous-family normalization hunk is present in published tested 341c4eec and actual release e124071d, metadata blob cdf1b661ad1176bf95e182133190bf9a5a7858cc. No distinct R201 release grant claimed. Exact R201 test 22b50e366468ba58bf757d1c575a77bdc98341df absent from published tree; preserve it, historical selected run 43609303347 SUCCESS and current #299 adjudication under #33. Dev metadata blob 491b42d8db03439ac3f9d61271b3eb542088618d has three unrelated unready insertions (project-team name disagreement, named narrative grower, station ownership/leader conflict). Transfer this file exclusion to parent; never include drift merely because R201 hunk exists.']
];
for(const [id,reason] of transfers){const a=find(id);assert.equal(a.state,'IN_PROGRESS');q.history.push({...a,state:'CONSOLIDATED_RESEARCH',previous_state:a.state,consolidated_into:parent.id,consolidation_reason:reason,consolidated_at_utc:at,production_deployed:false})}
q.items=q.items.filter(i=>!transfers.some(([id])=>id===i.id));
parent.scope_paths=[...new Set([...parent.scope_paths,'src/server/coffee-page-metadata.mjs'])];
parent.test_scope_paths=[...new Set([...(parent.test_scope_paths||[]),'tests/coffee-issue33-r201-original299.test.mjs'])];
parent.blockers.push('Transferred residuals: original603/owner77 individual source accuracy, #577/#578 rendered identity, #299 source-specific test/adjudication and unrelated current metadata drift acceptance. Preserve unavailable, conflicting and missing facts without inference.');
parent.notes+='\nDec 4 consolidated research: '+transfers.map(([id,reason])=>id+': '+reason).join('\n')+'\nFull prior records preserved in history. #33 remains OPEN; preserve all three unready extractor paths and tests.';
const guard=find('DIC-Q-368-immutable-claim-git-cd-suppression');guard.state='TESTING';guard.test_scope_paths=['tests/netlify-credit-guard.test.mjs'];guard.blockers=['Independent current Git-connected compatibility and five exact isolated candidate SUCCESS checks required. #417 sole Git-connected publisher unchanged; no obsolete alternate API publisher.'];
guard.tests.push('Dec 4 original merged and dev guard exact blob c02d68a0e069a6f8402e40a2575559f00f694fa8. Actual current production commit has [dic-publish] subject with no [skip netlify]; narrow skip defense only. Current guard test blob 83ab6ad5ccb8735c9d3d8d8851847e8e07bf58de checks normal marker and contradictory skip marker. Historical merged approval 41423064217 FAILED; fresh candidate CI required.');
guard.ci_runs=[...new Set([...guard.ci_runs,41423064379,41423064323])];guard.notes+='\nDec 4 owner final queue readiness approval: narrow compatible guard only, not revival of obsolete #368 alternate publisher.';
const rad=find('DIC-Q-33-r141-119-radiate-literal-island-blend-origin');rad.state='TESTING';rad.test_scope_paths=['tests/coffee-issue33-r141-119.test.mjs'];rad.tests.push('Dec 4 independently read actual exact merged PUSH: selected 43186465917, approval 43186466060, cloud 43186465998, Node 43186466084 and Python 43186465981 SUCCESS. Dev runtime 9b43b7ecbe129854ae4d4bd892c8e850527be33d and test 4bfcdcccac010814e906904e56a57e10b1888a02 match original 91dbc9c3; published blend 1fdf44b98c8d41616802690ba25f5efd5e4336ab lacks correction. No new official source fetch claimed.');
rad.ci_runs=[...new Set([...rad.ci_runs,43186465917,43186466060,43186465998,43186466084,43186465981])];rad.blockers=['Fresh frozen candidate five native SUCCESS checks and current selected-source acceptance required; original603 parent remains open.'];
const mime=find('DIC-Q-3992-manifest-json-content-type');mime.merged_source_sha=dev;mime.pr=3993;mime.tests.push('PR3993 merged at d463457c; native approval 46298475142, cloud UX 46298475138, cloud app 46298475132 SUCCESS. Exact header blob 743a6d1649beaef2106b4218349f864ea725ab3f and regression 5eb7dce94118924d3e0b2a03a534b2bc3e089eb8. Main #3994 acceptance 46299372841 SUCCESS; stale precert fallback 46299372648 FAILED and #3995 repair main d499a81a exact controller 47434524618 and precert 47434524364 SUCCESS. Issue #3992 reopened.');mime.ci_runs=[46298475142,46298475138,46298475132];mime.blockers=['Five exact frozen candidate SUCCESS checks and certificate pending; separate owner Publish then strict MIME postflight required.'];
q.updated_at=at;for(const a of [parent,guard,rad,mime])a.updated_at=at;
assert.deepEqual(q.items.filter(i=>i.state==='DEPLOYED'),original.items.filter(i=>i.state==='DEPLOYED'));
assert.deepEqual(q.history.slice(0,original.history.length),original.history);
assert.deepEqual(q.published_base,original.published_base);
assert.equal(q.items.filter(i=>i.state==='TESTING').length,3);assert.equal(q.items.filter(i=>i.state==='IN_PROGRESS').length,1);assert.equal(q.items.filter(i=>i.state==='READY').length,0);
const receipt='\n\n## December 4 - final queue cleanup and source reconciliation [skip netlify]\nDIC_PREFLIGHT_VERIFIED development_sha='+dev+' preflight_blob_sha='+pre+'\n- Owner cleanup and final queue readiness only, no Publish. Archived full three research/duplicate records into queue.history and transferred all distinct outstanding criteria to #33 original603 parent: '+transfers.map(x=>x[0]).join('; ')+'. #33 OPEN; all three unfinished runtime paths remain excluded. R201 code hunk already present in published metadata; no independent R201 deployment claimed.\n- R141 exact existing runtime/test and original five scoped source runs verified; #368 narrow skip defense compatible with current Git-connected publisher (not obsolete API publisher), failed historical merge approval preserved; #3992 merged header/test and actual applicable push receipts verified. Main #3995 exact merged controller 47434524618 and precert 47434524364 SUCCESS. Queue 468 DEPLOYED, 3 TESTING, 1 IN_PROGRESS, 0 READY. Next actual exact candidate isolation/five checks, not premature READY. No provider, production, data, grant or backup change.\n';
const paths={
 'docs/RELEASE_QUEUE.json':JSON.stringify(q,null,2)+'\n',
 'docs/CURRENT_STATUS.md':'## December 4 - final queue cleanup and source reconciliation (nonpublishing)\n\nMain #3995 merged '+main+'; controller 47434524618 and read-only precert 47434524364 SUCCESS. Removed obsolete implicit prospective selection of already deployed ID. #3992 reopened, merged header/test and applicable CI verified; awaiting exact frozen certification. Production unchanged.\n\nQueue: 468 DEPLOYED / 3 TESTING / 1 IN_PROGRESS / 0 READY. Three research/duplicate rows preserved in history and all residual criteria transferred to original603 parent #33. R141 island-region, #368 narrow existing-publisher guard and #3992 TESTING. Original603 remains OPEN, no invented facts or research certification. Five exact candidate jobs required. [Scoped journal](workstreams/release-ready-batch.md).\n\n'+read('docs/CURRENT_STATUS.md')
};
for(const path of ['docs/workstreams/issue-33.md','docs/workstreams/issue-3992.md','docs/workstreams/release-ready-batch.md'])paths[path]=read(path)+receipt;
const shaOf=content=>{const b=Buffer.from(content);return createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex')};
const post=(kind,value)=>{assert.ok(['blobs','trees'].includes(kind));return JSON.parse(gh(['--method','POST','repos/'+repo+'/git/'+kind,'--input','-'],{input:JSON.stringify(value)}))};
const base=git(['rev-parse',dev+'^{tree}']).trim(),tmp=mkdtempSync(join(tmpdir(),'dic-queue-tree-')),env={...process.env,GIT_INDEX_FILE:join(tmp,'index')};
try{
 git(['read-tree',dev],{env});const entries=[];
 for(const [path,content] of Object.entries(paths)){
  const sha=shaOf(content);assert.equal(git(['hash-object','-w','--stdin'],{input:content}).trim(),sha);
  git(['update-index','--add','--cacheinfo','100644',sha,path],{env});
  assert.equal(post('blobs',{content,encoding:'utf-8'}).sha,sha);
  entries.push({path,mode:'100644',type:'blob',sha});
 }
 const expected=git(['write-tree'],{env}).trim();const remote=post('trees',{base_tree:base,tree:entries});
 assert.equal(remote.sha,expected);assert.equal(live('development/backend-foundation'),dev);assert.equal(live('main'),main);assert.equal(live('release/production'),prod);
 mkdirSync('candidate-output',{recursive:true});const result={status:'UNREACHABLE_CLEANUP_TREE_VERIFIED',dev,main,prod,base,tree_sha:expected,entries,counts:{DEPLOYED:468,TESTING:3,IN_PROGRESS:1,READY:0},consolidated:transfers.map(x=>x[0])};
 writeFileSync('candidate-output/receipt.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}finally{rmSync(tmp,{force:true,recursive:true})}
