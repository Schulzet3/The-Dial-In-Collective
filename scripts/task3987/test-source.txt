import test from 'node:test';
import assert from 'node:assert/strict';
import {prefill} from '../site/lib/engine.js';
const green=()=>({extraction:3,body:3,clarity:5,sweetness:5,astringency:1});
const shot=(overrides={})=>({id:'shot',coffeeId:'a',setupId:'setup',setupVersionId:'v1',calibrationId:'cal1',basketId:'basket1',style:'Traditional',feedMode:'standard',timestamp:'2026-11-28T10:00:00Z',doseG:18,yieldG:36,timeS:28,grindSetting:5,tempC:93,hidden:false,dialedIn:false,tasteScales:{...green(),extraction:2},familyId:null,snapshot:{grinderMin:0,grinderMax:10},notes:'Original private note',...overrides});
const success=(overrides={})=>shot({dialedIn:true,tasteScales:green(),familyId:'family-a',...overrides});
function state(...shots){
 const version={id:'v1',grinder:'g',burrs:'b',grinderMin:0,grinderMax:10,calibrationId:'cal1',calibrations:[{id:'cal1',min:0,max:10}],tempUnit:'F',advanced:{temperature:true,slowFeed:true},slowFeed:false,defaultBasketId:'basket1',baskets:[{id:'basket1',doseG:18,archived:false},{id:'basket2',doseG:20,archived:false}]};
 const preferences=()=>({style:'Traditional',basketId:'basket1',currentFamilies:{},referenceFamilies:{},favoriteShots:{}});
 return {activeSetupId:'setup',preferences:'',setups:[{id:'setup',activeVersionId:'v1',versions:[version],workspaces:{v1:{coffees:{a:preferences(),b:preferences(),new:preferences()},recent:{}}}}],coffees:[{id:'a'},{id:'b'},{id:'new'}],shots,families:[{id:'family-a',coffeeId:'a',style:'Traditional'},{id:'family-a2',coffeeId:'a',style:'Traditional'},{id:'family-b',coffeeId:'b',style:'Traditional'}]};
}
const version=s=>s.setups[0].versions[0];
const prefs=s=>s.setups[0].workspaces.v1.coffees.a;
const recent={id:'recent',timestamp:'2026-11-28T11:00:00Z'};
test('temperature follows last actual into a brand-new coffee',()=>{
 const d=prefill(state(shot({coffeeId:'b',tempC:94})),'new');
 assert.equal(d.tempC,94);assert.equal(d.grindSetting,'');assert.match(d.tempSource,/different coffee/);
});
test('newer other-coffee temperature overrides older selected-coffee temperature',()=>{
 assert.equal(prefill(state(shot({tempC:92}),shot({...recent,coffeeId:'b',tempC:95})),'a').tempC,95);
});
test('most recent temperature wins over a matching older style',()=>{
 assert.equal(prefill(state(shot({tempC:92}),shot({...recent,style:'Turbo',tempC:96})),'a').tempC,96);
});
test('latest temperature and dialed grind are independent remembered values',()=>{
 const d=prefill(state(success({grindSetting:4.25,tempC:92}),shot({...recent,coffeeId:'b',tempC:94,grindSetting:8})),'a');
 assert.equal(d.tempC,94);assert.equal(d.grindSetting,4.25);
});
test('missing latest temperature does not erase a previous entry',()=>{
 assert.equal(prefill(state(shot({tempC:94}),shot({...recent,tempC:null})),'a').tempC,94);
});
for(const value of [NaN,Infinity,-Infinity,'95',true,69,101])test(`invalid temperature ${String(value)} is not recalled`,()=>{
 assert.equal(prefill(state(shot({tempC:92}),shot({...recent,coffeeId:'b',tempC:value})),'a').tempC,92);
});
for(const [key,value] of [['doseG',4],['yieldG',201],['timeS',0]])test(`impossible ${key} cannot seed temperature`,()=>{
 assert.equal(prefill(state(shot({tempC:92}),shot({...recent,coffeeId:'b',tempC:96,[key]:value})),'a').tempC,92);
});
test('hidden temperature history is excluded',()=>{
 assert.equal(prefill(state(shot({tempC:92}),shot({...recent,hidden:true,tempC:96})),'a').tempC,92);
});
test('temperature stays isolated to active equipment version',()=>{
 assert.equal(prefill(state(shot({tempC:92}),shot({...recent,setupVersionId:'v2',tempC:96})),'a').tempC,92);
});
test('timestamp ordering uses instants rather than timezone strings',()=>{
 assert.equal(prefill(state(shot({tempC:92,timestamp:'2026-11-28T11:00:00+02:00'}),shot({coffeeId:'b',tempC:96,timestamp:'2026-11-28T09:30:00Z'})),'a').tempC,96);
});
for(const timestamp of [null,'not-a-date','',33])test(`unusable timestamp ${String(timestamp)} cannot outrank valid history`,()=>{
 assert.equal(prefill(state(shot({tempC:92}),shot({...recent,timestamp,tempC:96})),'a').tempC,92);
});
test('new account has no invented temperature or grinder setting',()=>{
 const d=prefill(state(),'new');assert.equal(d.tempC,null);assert.equal(d.grindSetting,'');
});
test('temperature advanced toggle remains respected',()=>{
 const s=state(shot());version(s).advanced.temperature=false;
 const d=prefill(s,'a');assert.equal(d.tempC,null);assert.equal(d.tempSource,'');
});
test('canonical temperature precision survives either display-unit preference',()=>{
 const s=state(shot({tempC:93.33333333333333}));
 for(const unit of ['F','C']){version(s).tempUnit=unit;assert.equal(prefill(s,'new').tempC,93.33333333333333);}
});
test('temperature carries between styles/baskets/feed with provenance',()=>{
 const s=state(shot({coffeeId:'b',style:'Turbo',basketId:'basket2',feedMode:'slow',tempC:94}));
 const d=prefill(s,'a');assert.equal(d.tempC,94);
 assert.match(d.tempSource,/Turbo/);assert.match(d.tempSource,/different coffee/);assert.match(d.tempSource,/different basket/);assert.match(d.tempSource,/Slow Feed/);
});
test('successful grind survives a later unsuccessful experiment',()=>{
 assert.equal(prefill(state(success({grindSetting:4.25}),shot({...recent,grindSetting:7})),'a').grindSetting,4.25);
});
test('explicit Make Current favorite wins over newer success',()=>{
 const s=state(success({id:'chosen',grindSetting:4.25}),success({...recent,grindSetting:6}));
 prefs(s).currentFamilies.Traditional='family-a';prefs(s).favoriteShots['family-a']='chosen';
 assert.equal(prefill(s,'a').grindSetting,4.25);
});
test('selected compatible repeated recipe family beats an unrelated newer family',()=>{
 const s=state(success({id:'a1',grindSetting:4}),success({id:'a2',timestamp:'2026-11-28T10:30:00Z',grindSetting:4.5}),success({...recent,grindSetting:7,familyId:'family-a2',yieldG:54}));
 assert.equal(prefill(s,'a').grindSetting,4.5);
});
test('latest successful actual is used within selected family',()=>{
 assert.equal(prefill(state(success({grindSetting:4}),success({...recent,grindSetting:4.75})),'a').grindSetting,4.75);
});
test('before dialing in the existing latest matching grind behavior remains',()=>{
 assert.equal(prefill(state(shot({grindSetting:4}),shot({...recent,grindSetting:6})),'a').grindSetting,6);
});
test('grinder setting never transfers between coffees',()=>{
 const d=prefill(state(success({coffeeId:'b',familyId:'family-b'})),'a');assert.equal(d.grindSetting,'');assert.equal(d.tempC,93);
});
for(const [key,value] of [['setupVersionId','v2'],['calibrationId','cal2'],['style','Turbo'],['basketId','basket2'],['feedMode','slow']])test(`grinder does not cross ${key}`,()=>{
 assert.equal(prefill(state(success({[key]:value})),'a').grindSetting,'');
});
test('zero is a valid remembered dial setting, not an empty field',()=>{
 assert.equal(prefill(state(success({grindSetting:0})),'a').grindSetting,0);
});
test('exact measured grinder precision is retained',()=>{
 assert.equal(prefill(state(success({grindSetting:4.375})),'a').grindSetting,4.375);
});
test('out-of-range successful grinder does not replace valid prior actual',()=>{
 assert.equal(prefill(state(shot({grindSetting:4}),success({...recent,grindSetting:11})),'a').grindSetting,4);
});
test('a forged dialed marker does not beat a genuinely successful shot',()=>{
 assert.equal(prefill(state(success({grindSetting:4}),shot({...recent,grindSetting:7,dialedIn:true})),'a').grindSetting,4);
});
test('partial imported ratings do not create a successful preference',()=>{
 assert.equal(prefill(state(success({grindSetting:4}),success({...recent,grindSetting:7,tasteScales:{...green(),sweetness:null}})),'a').grindSetting,4);
});
test('hidden success cannot become the recalled grinder setting',()=>{
 assert.equal(prefill(state(shot({grindSetting:4}),success({...recent,hidden:true,grindSetting:7})),'a').grindSetting,4);
});
test('queued offline successful measurement can seed the next shot',()=>{
 assert.equal(prefill(state(success({grindSetting:4.25,cloudPending:true}),shot({...recent,grindSetting:7,cloudPending:true})),'a').grindSetting,4.25);
});
test('stale cross-coffee favorite cannot copy another coffee dial',()=>{
 const s=state(success({id:'mine',grindSetting:4}),success({...recent,coffeeId:'b',familyId:'family-b',grindSetting:8}));
 prefs(s).currentFamilies.Traditional='family-b';prefs(s).favoriteShots['family-b']='recent';
 assert.equal(prefill(s,'a').grindSetting,4);
});
test('new shot dose remains coffee-specific while temperature is remembered',()=>{
 const d=prefill(state(shot({doseG:17}),shot({...recent,coffeeId:'b',doseG:20,tempC:94})),'a');
 assert.equal(d.doseG,17);assert.equal(d.tempC,94);
});
test('new coffee does not inherit another coffee dose, time, yield, ratings or notes',()=>{
 const d=prefill(state(success({doseG:19,tempC:94})),'new');
 assert.equal(d.doseG,18);assert.equal(d.yieldG,'');assert.equal(d.timeS,'');assert.equal(d.notes,'');
 assert.deepEqual(d.tasteScales,{extraction:null,body:null,clarity:null,sweetness:null,astringency:null});
});
test('all historical data and recipe preferences are unchanged',()=>{
 const s=state(success({id:'chosen',grindSetting:4}),shot({...recent,coffeeId:'b',tempC:94}));
 prefs(s).currentFamilies.Traditional='family-a';prefs(s).favoriteShots['family-a']='chosen';
 const before=structuredClone(s);prefill(s,'a');prefill(s,'new');assert.deepEqual(s,before);
});
test('a newly saved changed temperature becomes the remembered value',()=>{
 const s=state(shot({tempC:92}));assert.equal(prefill(s,'new').tempC,92);
 s.shots.push(shot({...recent,coffeeId:'b',tempC:95}));assert.equal(prefill(s,'a').tempC,95);
});
test('separate account states cannot inherit each other settings',()=>{
 const a=state(success({tempC:95,grindSetting:4})),b=state();
 prefill(a,'new');assert.equal(prefill(b,'new').tempC,null);assert.equal(prefill(b,'a').grindSetting,'');
});
test('draft values remain editable and do not mutate stored settings',()=>{
 const s=state(success({tempC:92,grindSetting:4})),d=prefill(s,'a');
 d.tempC=95;d.grindSetting=6;assert.equal(d.tempC,95);assert.equal(d.grindSetting,6);
 assert.equal(s.shots[0].tempC,92);assert.equal(s.shots[0].grindSetting,4);
});
test('JSON reload retains history-derived defaults without separate storage',()=>{
 const s=state(success({grindSetting:4}),shot({...recent,coffeeId:'b',tempC:95}));
 assert.deepEqual(prefill(JSON.parse(JSON.stringify(s)),'a'),prefill(s,'a'));
});
