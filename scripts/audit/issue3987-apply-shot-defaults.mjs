// Isolated task worker ONLY. Never merged, shipped, scheduled or used as a publisher.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const BASE='3de096042d1c3b027825d312c7181a3bfb27cd51';
const PREFLIGHT='c59d7d5097a2224fcd254d6a4133c2cf01ee3a0f';
const KEY='current_owner_shot_defaults_20261128';
const read=p=>readFileSync(p,'utf8');
const write=(p,text)=>writeFileSync(p,text);
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),BASE);
assert.equal(git('rev-parse','HEAD:docs/ai/PREFLIGHT.md'),PREFLIGHT);
assert.equal(git('rev-parse','HEAD:site/lib/engine.js'),'33515aa60ce0357d7c4953138c43aeb8eab065a3');
function once(text,old,next){assert.equal(text.split(old).length,2,'Expected exactly one reviewed anchor: '+old.slice(0,80));return text.replace(old,next);}
let engine=read('site/lib/engine.js');
engine=once(engine," // A recorded temperature is still retained in History, but an archive\n  // with impossible dose/yield/time is not a reliable prior actual shot.\n  // Reuse existing Log Shot bounds; do not invent temperature thresholds.\n  const temps=measured.filter(x=>validRecordedTemperature(x.tempC)),same=temps.find(x=>x.style===style),temp=same||temps[0];",` // Owner #3987: temperature follows the latest saved actual across coffees,
 // not an older matching coffee/style or a generated recommendation. Keep
 // malformed/hidden archival measurements out and preserve original precision.
 const temperatureHistory=s.shots.filter(x=>!x.hidden&&typeof x.timestamp==='string'&&x.timestamp.trim()&&Number.isFinite(Date.parse(x.timestamp)))
  .sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp));
 const temp=familyEvidenceShots(s,temperatureHistory).find(x=>validRecordedTemperature(x.tempC));
 // Once dialed in, retain the compatible successful actual even after a later
 // unsuccessful experiment. No grind crosses coffee/equipment/context bounds.
 const dialedGrind=grinds.find(x=>x.dialedIn===true&&isDialed(x.tasteScales));`);
engine=once(engine,"  const differences=[];\n  if(temp.basketId!=null", "  const differences=[];\n  if(temp.coffeeId!==coffeeId)differences.push('another coffee');\n  if(temp.setupVersionId!==v.id)differences.push('a different setup');\n  if(temp.basketId!=null");
engine=once(engine,"grindSetting:grinds[0]?.grindSetting??'',tempC:v.advanced?.temperature?", "grindSetting:(dialedGrind||grinds[0])?.grindSetting??'',tempC:v.advanced?.temperature?");
write('site/lib/engine.js',engine);
write('tests/shot-defaults-autofill.test.mjs',String.raw`import test from 'node:test';
import assert from 'node:assert/strict';
import {hydrate} from '../site/cloud/mapping.js';
import {prefill} from '../site/lib/engine.js';
import {rawFixture,rawShot} from './cloud-fixtures/raw.js';

function fixture(){
 const raw=rawFixture();raw.setupPreferences[0].track_temperature=true;
 raw.shots=[rawShot({feed_mode:'standard',temperature_c:93.234567,grind_setting:1.25})];
 const s=hydrate(raw),original=structuredClone(s.shots[0]);
 s.shots=[];
 return {s,shot:(day,overrides={})=>({...structuredClone(original),id:'shot-'+day,timestamp:new Date(Date.UTC(2026,10,day,12)).toISOString(),...overrides})};
}
function target(s,id='coffee',options={}){
 if(!s.coffees.some(c=>c.id===id))s.coffees.push({...s.coffees[0],id,name:'Other coffee'});
 return prefill(s,id,options);
}
const notDialed={extraction:1,body:3,clarity:5,sweetness:5,astringency:1};

test('#3987 empty history does not invent a temperature or grinder setting',()=>{
 const {s}=fixture();const d=target(s);assert.equal(d.tempC,null);assert.equal(d.grindSetting,'');
 assert.equal(d.yieldG,'');assert.equal(d.timeS,'');assert.equal(d.notes,'');
 assert.ok(Object.values(d.tasteScales).every(v=>v===null));
});
test('#3987 latest temperature crosses coffees including a completely new coffee',()=>{
 const {s,shot}=fixture();s.shots=[shot(1,{tempC:91}),shot(2,{coffeeId:'other',tempC:94.123456})];
 assert.equal(target(s).tempC,94.123456);assert.equal(target(s,'brand-new').tempC,94.123456);
 assert.match(target(s).tempSource,/another coffee/);assert.equal(target(s,'brand-new').grindSetting,'');
});
test('#3987 latest actual temperature wins over an older matching style',()=>{
 const {s,shot}=fixture();s.shots=[shot(1,{tempC:91}),shot(2,{style:'Traditional',tempC:94.5})];
 assert.equal(target(s).tempC,94.5);assert.match(target(s).tempSource,/Traditional/);
});
test('#3987 last temperature remains available across setup versions without copying grind',()=>{
 const {s,shot}=fixture();s.shots=[shot(2,{setupVersionId:'previous-version',tempC:94.25})];
 const d=target(s);assert.equal(d.tempC,94.25);assert.equal(d.grindSetting,'');assert.match(d.tempSource,/different setup/);
});
test('#3987 timestamp chronology, not array order, selects the actual temperature',()=>{
 const {s,shot}=fixture();s.shots=[shot(8,{tempC:95.25}),shot(2,{tempC:91}),shot(5,{tempC:93})];
 assert.equal(target(s).tempC,95.25);
});
test('#3987 missing optional temperature does not erase the last entered value',()=>{
 const {s,shot}=fixture();s.shots=[shot(1,{tempC:93.125}),shot(2,{tempC:null})];assert.equal(target(s).tempC,93.125);
});
test('#3987 invalid and hidden history cannot replace a valid actual temperature',()=>{
 const {s,shot}=fixture();s.shots=[shot(1,{tempC:93.125}),shot(2,{tempC:120}),shot(3,{tempC:94,hidden:true}),shot(4,{tempC:94,timestamp:'invalid'}),shot(5,{tempC:94,doseG:0})];
 assert.equal(target(s).tempC,93.125);
});
test('#3987 unsuccessful and owner-local pending shots still remember measured temperature',()=>{
 const {s,shot}=fixture();s.shots=[shot(1,{tempC:91}),shot(2,{tempC:94.125,dialedIn:false,tasteScales:notDialed,cloudPending:true})];
 assert.equal(target(s,'new-coffee').tempC,94.125);
});
test('#3987 temperature opt-in is preserved',()=>{
 const {s,shot}=fixture();s.shots=[shot(1)];s.setups[0].versions[0].advanced.temperature=false;
 const d=target(s);assert.equal(d.tempC,null);assert.equal(d.tempSource,'');
});
test('#3987 dialed-in actual grind survives a later unsuccessful shot',()=>{
 const {s,shot}=fixture();s.shots=[shot(1,{grindSetting:1.234567}),shot(2,{grindSetting:3.5,dialedIn:false,tasteScales:notDialed})];
 assert.equal(target(s).grindSetting,1.234567);
});
test('#3987 a newer qualified success updates the remembered grinder setting',()=>{
 const {s,shot}=fixture();s.shots=[shot(1,{grindSetting:1.25}),shot(3,{grindSetting:2.375}),shot(2,{grindSetting:4,dialedIn:false,tasteScales:notDialed})];
 assert.equal(target(s).grindSetting,2.375);
});
test('#3987 zero is a valid dialed-in grinder setting, not an empty default',()=>{
 const {s,shot}=fixture();s.shots=[shot(1,{grindSetting:0}),shot(2,{grindSetting:2,dialedIn:false,tasteScales:notDialed})];
 assert.equal(target(s).grindSetting,0);
});
test('#3987 dialed-in marker alone cannot qualify an unsuccessful grind',()=>{
 const {s,shot}=fixture();s.shots=[shot(1,{grindSetting:1.25}),shot(2,{grindSetting:3,dialedIn:true,tasteScales:notDialed})];
 assert.equal(target(s).grindSetting,1.25);
});
test('#3987 before dial-in the latest valid actual grind still prefills',()=>{
 const {s,shot}=fixture();s.shots=[shot(1,{grindSetting:1,dialedIn:false,tasteScales:notDialed}),shot(2,{grindSetting:2.75,dialedIn:false,tasteScales:notDialed})];
 assert.equal(target(s).grindSetting,2.75);
});
test('#3987 grind never crosses coffee, setup, calibration, basket, style or feed',()=>{
 for(const override of [{coffeeId:'other'},{setupVersionId:'other'},{calibrationId:'other'},{basketId:'other'},{style:'Traditional'},{feedMode:'slow'}]){
  const {s,shot}=fixture();s.shots=[shot(1,{grindSetting:1.5,dialedIn:false,tasteScales:notDialed}),shot(2,{grindSetting:4,...override})];
  assert.equal(target(s).grindSetting,1.5,JSON.stringify(override));
 }
});
test('#3987 invalid measured success cannot displace a valid dialed-in actual',()=>{
 for(const override of [{doseG:0},{yieldG:0},{timeS:0},{grindSetting:99},{tempC:120}]){
  const {s,shot}=fixture();s.shots=[shot(1,{grindSetting:1.5}),shot(2,{grindSetting:4,...override})];
  assert.equal(target(s).grindSetting,1.5,JSON.stringify(override));
 }
});
test('#3987 prefilling never changes existing history, notes or recommendations',()=>{
 const {s,shot}=fixture();s.shots=[shot(1,{notes:'Private original note',grindSetting:1.234567}),shot(2,{coffeeId:'other',tempC:94.234567,dialedIn:false,tasteScales:notDialed})];
 const before=JSON.stringify(s);const d=target(s);
 assert.equal(JSON.stringify(s),before);assert.equal(d.tempC,94.234567);assert.equal(d.grindSetting,1.234567);
 assert.equal(d.yieldG,'');assert.equal(d.timeS,'');assert.equal(d.notes,'');
});
`);
const owner={decision_id:'UX-LAST-TEMPERATURE-DIALED-GRIND-20261128',status:'Locked owner supersession; implementation/testing pending',date:'2026-11-28',issue:3987,owner_source:'Direct owner request: same/new coffee always autofills last entered temperature; dialed-in coffee autofills its grinder setting; implement/test then run mandatory preflight and publish verified queue.',approved:['Latest valid saved actual temperature across this account\'s nonhidden shot history is the new-shot default irrespective of coffee/style/setup; retain exact Celsius value and existing display conversions, user-edit/clear controls and optional temperature tracking.','Prefer latest valid all-five-green dialed-in actual grind for the same coffee and compatible setup version/calibration/basket/style/feed; later unsuccessful shots do not displace that successful setting. Before a qualifying success retain latest valid actual grind fallback.'],supersedes_only:['Old temperature prefill same-coffee/setup/style priority and blank-on-new-coffee restriction.','Old unconditional most-recent-actual grind priority where a compatible dialed-in success exists.'],preserves:['No generated recommendation or canceled draft becomes actual history. No new temperature tracking requirement.','Existing dose defaults; blank yield/time, unrated taste scales and blank new notes.','Account isolation, offline queued actuals, history/private notes, original precision, source admission and calibration compatibility.','One-use source-bound publication gates and exclusion of unfinished work; this entry is not a production grant.']};
let ledger=read('docs/DECISION_LEDGER.json');assert.ok(!Object.hasOwn(JSON.parse(ledger),KEY));
ledger=ledger.replace(/\}\s*$/,',\n  '+JSON.stringify(KEY)+': '+JSON.stringify(owner)+'\n}\n');JSON.parse(ledger);write('docs/DECISION_LEDGER.json',ledger);
const section='\n\n## Owner supersession - last temperature and dialed-in grind (November 28, 2026; #3987)\n\nDecision `UX-LAST-TEMPERATURE-DIALED-GRIND-20261128` / `'+KEY+'` is explicitly owner-approved and Locked for this narrow scope. For new shots, the most recent valid saved actual temperature from the same account\'s nonhidden shot history carries forward across coffees (including a new coffee), styles and setup versions until the user edits it. Retain exact canonical Celsius precision, existing unit conversion and optional temperature tracking. No saved valid temperature means blank, not a recommendation. Invalid/incomplete/hidden history cannot seed an actual value. An omitted temperature does not erase the last entered actual.\n\nFor the same coffee, prefer the most recent valid all-five-green dialed-in actual grinder setting within the current compatible setup version, calibration, basket, style and feed mode. Later unsuccessful experiments do not overwrite this default; a newer qualifying dialed-in actual does. Before a compatible success, keep the previous latest-valid-actual fallback. Never copy another coffee\'s grind, translate calibrations or fabricate a recommendation as an actual. Both values remain editable.\n\nThis supersedes ONLY the older same-coffee/style temperature priority/blank-new-coffee rule and unconditional latest-actual grind priority. Preserve dose defaults, blank yield/time, unrated taste scales, blank new notes, exact saved history/notes, offline queued actuals, account isolation and recommendation provenance. No SQL, Auth, permission, data-retention or provider change. Publication remains one verified frozen batch through the existing sole controller, not an authorization to ship unfinished items. Tests and current delivery status belong to issue #3987 and its work journal, not this product decision.\n';
write('docs/MASTER_SPECIFICATION.md',read('docs/MASTER_SPECIFICATION.md')+section);
let matrix=read('docs/APPROVAL_COVERAGE_MATRIX.json');const parsed=JSON.parse(matrix);assert.ok(!parsed.owner_decision_key_inventory.includes(KEY));
parsed.owner_decision_key_inventory.push(KEY);parsed.owner_decision_key_inventory.sort();
matrix=matrix.replace(/("owner_decision_key_inventory"\s*:\s*)\[[\s\S]*?\]/,(_,prefix)=>prefix+JSON.stringify(parsed.owner_decision_key_inventory,null,2).replace(/\n/g,'\n  '));
const contract={id:'issue3987_last_temperature_dialed_grind',decision_key:KEY,issue:3987,scope:'Owner-approved new-shot temperature across coffees and compatible dialed-in actual grind defaults only',implementation:'TESTING_NOT_READY_NOT_DEPLOYED',device_acceptance:'NOT_PERFORMED; optional physical-device signoff is not claimed',assertions:[{path:'site/lib/engine.js',contains:'const temperatureHistory=s.shots.filter'},{path:'site/lib/engine.js',contains:'const dialedGrind=grinds.find(x=>x.dialedIn===true&&isDialed(x.tasteScales))'},{path:'tests/shot-defaults-autofill.test.mjs',contains:'#3987 latest temperature crosses coffees including a completely new coffee'},{path:'tests/shot-defaults-autofill.test.mjs',contains:'#3987 dialed-in actual grind survives a later unsuccessful shot'}]};
matrix=once(matrix,'"contracts": [','"contracts": [\n    '+JSON.stringify(contract)+',');JSON.parse(matrix);write('docs/APPROVAL_COVERAGE_MATRIX.json',matrix);
const item={id:'DIC-Q-3987-last-temperature-dialed-grind',issue:3987,pr:null,title:'Remember last actual temperature across coffees and dialed-in grinder setting',state:'IN_PROGRESS',merged_source_sha:null,scope_paths:['site/lib/engine.js','tests/shot-defaults-autofill.test.mjs'],owner_source:'Direct owner November 28 2026 request; UX-LAST-TEMPERATURE-DIALED-GRIND-20261128 in BOTH authority files; issue #3987.',tests:['NOT_RUN at source commit; focused prefill/temperature regressions and exact native CI must be verified.'],ci_runs:[],blockers:['Exact source tests/CI, integration and frozen isolated five-job certification pending.'],notes:'Source preparation only. Last valid actual temperature across coffees; compatible all-five-green actual grind preferred. Preserve optional tracking, original precision, offline/history/notes, no SQL/provider edits. Owner requested publication after verification; no grant consumed here.',production_deployed:false};
let queue=read('docs/RELEASE_QUEUE.json');assert.ok(!JSON.parse(queue).items.some(x=>x.id===item.id));queue=once(queue,'"items": [','"items": [\n    '+JSON.stringify(item)+',');JSON.parse(queue);write('docs/RELEASE_QUEUE.json',queue);
const journal='# Issue #3987 - owner-approved shot defaults\n\n## November 28, 2026 - source implementation, pending exact verification\n\nDIC_PREFLIGHT_VERIFIED development_sha='+BASE+' preflight_blob_sha='+PREFLIGHT+'\n\nAuthority: direct owner request in issue #3987. Narrow Locked supersession is recorded in BOTH Master Spec and Decision Ledger, with deliberate coverage inventory/contract. Acceptance: latest valid saved actual temperature across coffees, exact precision and opt-in; prefer latest compatible all-five-green actual grind; leave unsuccessful follow-up shots from replacing it. Preserve dose, blank yield/time, ratings, notes/history, offline actuals and account/equipment boundaries.\n\nPaths: site/lib/engine.js; tests/shot-defaults-autofill.test.mjs; both authority files, approval coverage, queue, status, this journal and journal index. No schema, Auth, provider configuration, private records or publication workflow change. Deterministic isolated worker applied bounded anchors after checking engine blob 33515aa60ce0357d7c4953138c43aeb8eab065a3 and current pinned preflight. The worker/script are NOT ancestors or files of this source commit.\n\nTests: NOT_RUN at commit construction. Seventeen new focused tests cover cross-coffee/style/setup reuse, precision, missing/invalid/hidden/offline history, opt-in, successful grind preference, zero, full taste qualification, latest-actual fallback, context boundaries and immutability. Existing prefill/temperature cases execute on this exact source in the preparation run; native CI follows. No PASS, READY, merge or deployment claim until actual results are read.\n\nNext: inspect exact source diff and focused results, repair any incompatible historical test expectations only within owner scope, obtain exact native CI, integrate nonforce with [skip netlify], certify isolated frozen source, renew mandatory preflight and use the sole existing publication controller for the newly authorized batch. Existing November 26 READY63 must be reconciled against actual deployed receipt, not replayed.\n';
write('docs/workstreams/issue-3987.md',journal);
let index=read('docs/workstreams/README.md');assert.ok(!index.includes('(issue-3987.md)'));index+='\n- [Issue #3987: owner-approved last temperature and dialed-in grind](issue-3987.md) - implementation and exact verification; no inferred deployment.\n';write('docs/workstreams/README.md',index);
let status=read('docs/CURRENT_STATUS.md');const lineEnd=status.indexOf('\n');assert.ok(lineEnd>0);status=status.slice(0,lineEnd+1)+'\n## November 28, 2026 - #3987 shot defaults IN_PROGRESS, not READY or deployed\n\nOwner approved last actual temperature across coffees and compatible dialed-in actual grind defaults, followed by verified publication. Source implementation and 17 focused regressions are prepared; exact test/CI, nonforce integration, frozen isolation/certification and sole-controller publication remain pending. See docs/workstreams/issue-3987.md and queue DIC-Q-3987-last-temperature-dialed-grind. Existing READY63 publication metadata needs actual receipt reconciliation; old grants must not be replayed. No provider/database/private record changes.\n'+status.slice(lineEnd+1);write('docs/CURRENT_STATUS.md',status);
const allowed=new Set(['site/lib/engine.js','tests/shot-defaults-autofill.test.mjs','docs/MASTER_SPECIFICATION.md','docs/DECISION_LEDGER.json','docs/APPROVAL_COVERAGE_MATRIX.json','docs/RELEASE_QUEUE.json','docs/CURRENT_STATUS.md','docs/workstreams/issue-3987.md','docs/workstreams/README.md']);
for(const line of git('status','--porcelain').split('\n').filter(Boolean)){const path=line.slice(3);assert.ok(allowed.has(path),'Unexpected changed path: '+path);}
console.log('Applied bounded #3987 patch; tests NOT_RUN; source branch only, no publication.');
