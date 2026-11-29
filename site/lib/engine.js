import {CONFIG,RATIOS,TIMES,TEMPS,roastIndex,num,round,clamp,norm,finite,newId,now,isDialed,tastesComplete} from './constants.js';
import {activeSetup,activeVersion,workspace,coffeeState,ensureCoffeeState,selectedBasket,feedMode,snapshot,validateShot,logAudit} from './model.js';
import {selectCommunityPrior} from './community-evidence.js';
export const mean = a => a.length ? a.reduce((x,y)=>x+y,0)/a.length : null;
export function quantile(a,q) {const b=[...a].sort((x,y)=>x-y);if(!b.length)return null;const pos=(b.length-1)*q,lo=Math.floor(pos);return b[lo]+(b[Math.min(lo+1,b.length-1)]-b[lo])*(pos-lo);}
export function stats(a,{singleWidth=0}={}) {
 const x=a.filter(finite).sort((a,b)=>a-b);if(!x.length)return null;
 let low=x[0], high=x.at(-1), core=x;
 if(x.length>=CONFIG.robustAt){const trim=Math.floor(x.length*CONFIG.trimFraction);core=x.slice(trim,x.length-trim);low=quantile(x,.1);high=quantile(x,.9);}
 const center=mean(core),observedLow=low,observedHigh=high;
 if(x.length===1||Math.abs(high-low)<1e-8){low=center-singleWidth;high=center+singleWidth;}
 return {low,high,center,count:x.length,observedLow,observedHigh,robust:x.length>=CONFIG.robustAt,estimatedWidth:observedLow===observedHigh};
}
export function readPreference(text) {
 const t=norm(text), clarity=(t.match(/\b(clarity|clean|bright|floral|citrus|fruity|fruit|juicy|light roast|delicate|berry)\b/g)||[]),body=(t.match(/\b(body|rich|syrupy|thick|chocolate|creamy|texture|caramel|milk|latte|cappuccino)\b/g)||[]);
 return clarity.length>body.length?'clarity':body.length>clarity.length?'body':null;
}
export function suggestedStyle(coffee,preferences='') {
 const p=readPreference(preferences),light=roastIndex(coffee.roastLevel)>=0&&roastIndex(coffee.roastLevel)<=3;
 if(light&&p==='clarity')return {style:'Turbo',reason:'Light roast and your preference for clarity suggest a Turbo starting point.'};
 return {style:'Traditional',reason:p==='body'?'A conventional starting point for your preference for body.':'A balanced starting point; choose any style you prefer.'};
}
export function baseline(coffee,style,dose,preferences='') {
 const index=roastIndex(coffee.roastLevel),r=index<0?roastIndex('Medium'):index;
 let ratio=RATIOS[style]?.[r]??2;let time=TIMES[style]?.[r>=roastIndex('Medium-Dark')?1:0]||[25,32];let temp=TEMPS[r];
 const reasons=[];const pref=readPreference(preferences);
 if(style==='Traditional'&&coffee.roasterRecipe?.ratio>0){
  // Source-provided ratios may be malformed or unsuitable for this basket.
  // Apply existing Log Shot yield bounds, including the existing preference
  // nudge; do not invent a new ratio or taste target.
  const candidate=ratio*.35+Number(coffee.roasterRecipe.ratio)*.65;
  const prefStep=pref==='clarity'?.15:pref==='body'?-.15:0;
  const proposedYield=(candidate+prefStep)*dose;
  if(Number.isFinite(proposedYield)&&
     proposedYield>=CONFIG.bounds.yieldG[0]&&proposedYield<=CONFIG.bounds.yieldG[1]){
   ratio=candidate;reasons.push('Starting ratio informed by the roaster recipe.');
  }else reasons.push('Roaster ratio not usable at this basket dose; using the roast/style starting point.');
 }
 if(pref&&style!=='Custom'){ratio+=pref==='clarity'?.15:-.15;reasons.push(`Ratio nudged by your preference for ${pref}.`);}
 if(index<0)reasons.push('Roast level unknown; Medium is a recipe fallback, not a coffee fact.');
 return {doseG:dose,ratio:{low:Math.max(.8,ratio-CONFIG.rangeHalfWidth),high:ratio+CONFIG.rangeHalfWidth,center:ratio},time:{low:time[0],high:time[1],center:mean(time)},tempC:temp,reasons,source:'Starting recommendation',observations:0,familyId:null,established:false};
}
// Never promote an archived/imported `dialedIn` marker into personal recipe
// evidence without verifying its five original recorded ideal ratings.
// A restored shot may carry a stale family ID from a different coffee or
// espresso style. Only the recorded family identity can anchor same-coffee
// recipe evidence. Preserve the original archived row without modifying it.
export function familyShots(s,id) {
 const family=s.families?.find(f=>f.id===id);
 if(!family)return [];
 return s.shots.filter(x=>!x.hidden&&x.dialedIn===true&&isDialed(x.tasteScales)&&
  x.familyId===id&&x.coffeeId===family.coffeeId&&x.style===family.style);
}
// Five green ratings do not validate malformed imported physical measurements.
// Preserve all originals in History; only measured rows inform recipe evidence.
function measuredRecipeShots(shots) {
 // Imported five-green ratings do not make out-of-entry-bounds readings
 // admissible measured recipes. Keep the original rows in private History.
 return shots.filter(sh=>['doseG','yieldG','timeS'].every(field=>{
  const [low,high]=CONFIG.bounds[field];
  return finite(sh[field])&&sh[field]>=low&&sh[field]<=high;
 })&&finite(sh.yieldG/sh.doseG));
}
// Existing shot-entry temperature bounds also govern imported historical
// evidence. Never rewrite older measurements or infer a temperature target.
function validRecordedTemperature(value){
 const [low,high]=CONFIG.bounds.tempC;
 return finite(value)&&value>=low&&value<=high;
}
// Recovered all-green History remains immutable. A recipe family's measured
// ratios/times cannot be established by explicitly impossible recorded
// grinder/temperature controls. Prefer the shot's original calibration snapshot
// over today's active dial range; old calibrated ranges are not interchangeable.
// Missing optional legacy controls remain eligible for their measured ratio.
function familyEvidenceShots(s,shots) {
 const byVersion=new Map((s.setups||[]).flatMap(set=>set.versions||[]).map(v=>[v.id,v]));
 return measuredRecipeShots(shots).filter(sh=>{
  if(sh.tempC!=null&&!validRecordedTemperature(sh.tempC))return false;
  if(sh.grindSetting==null)return true;
  if(!finite(sh.grindSetting)||sh.grindSetting<0)return false;
  const version=byVersion.get(sh.setupVersionId);
  const calibration=version?.calibrations?.find(c=>c.id===sh.calibrationId);
  const fromSnapshot=sh.snapshot;
  const low=finite(fromSnapshot?.grinderMin)?fromSnapshot.grinderMin:
   finite(calibration?.min)?calibration.min:
   sh.calibrationId===version?.calibrationId?version?.grinderMin:null;
  const high=finite(fromSnapshot?.grinderMax)?fromSnapshot.grinderMax:
   finite(calibration?.max)?calibration.max:
   sh.calibrationId===version?.calibrationId?version?.grinderMax:null;
  if(finite(low)&&finite(high)&&high<=low)return false;
  return (!finite(low)||sh.grindSetting>=low)&&(!finite(high)||sh.grindSetting<=high);
 });
}
export function familyStats(s,id) {
 const historical=familyShots(s,id);if(!historical.length)return null;
 const shots=familyEvidenceShots(s,historical);
 return {ratio:stats(shots.map(x=>x.yieldG/x.doseG),{singleWidth:1/(mean(shots.map(x=>x.doseG))||18)}),time:stats(shots.map(x=>x.timeS),{singleWidth:2}),count:shots.length,confirmed:shots.length>=2};
}
export function familiesFor(s,coffeeId,style) {return s.families.filter(f=>f.coffeeId===coffeeId&&f.style===style&&familyEvidenceShots(s,familyShots(s,f.id)).length);}
export function assignFamily(s,shot) {
 const ratio=shot.yieldG/shot.doseG;
 let best=null,dist=Infinity;
 for(const f of familiesFor(s,shot.coffeeId,shot.style)){
  // Keep incomplete legacy shots in History; they cannot anchor a recipe ratio.
  const value=familyStats(s,f.id)?.ratio?.center;
  if(!finite(value))continue;
  const d=Math.abs(value-ratio);
  if(d<dist&&d<=CONFIG.ratioFamilyDistance){best=f;dist=d;}
 }
 if(!best){best={id:newId('family'),coffeeId:shot.coffeeId,style:shot.style,seedRatio:ratio,createdAt:now()};s.families.push(best);}
 return best.id;
}
// Distinct successful ratio families remain internal, never merged into one range.
// Explicit favorite shots are authoritative; an automatically seeded Current is not.
function recipeHardwareTier(sh,version,basket,feed){
 if(sh.setupVersionId===version.id){
  if(sh.basketId===basket.id&&sh.feedMode===feed&&sh.calibrationId===version.calibrationId)return 6;
  if(sh.basketId===basket.id&&sh.feedMode===feed)return 5;
  if(sh.feedMode===feed&&sh.calibrationId===version.calibrationId)return 4;
  if(sh.feedMode===feed)return 3;
  return 2;
 }
 if(norm(version.grinder)&&norm(version.burrs)&&
    norm(sh.snapshot?.grinder)===norm(version.grinder)&&
    norm(sh.snapshot?.burrs)===norm(version.burrs))return 1;
 return 0;
}
export function chooseRecipeFamily(s,coffeeId,style,version,basket,feed,p=coffeeState(s,coffeeId)){
 const options=familiesFor(s,coffeeId,style).map(f=>{
  const shots=familyEvidenceShots(s,familyShots(s,f.id).filter(sh=>sh.coffeeId===coffeeId&&sh.style===style));
  if(!shots.length)return null;
  const tier=Math.max(...shots.map(sh=>recipeHardwareTier(sh,version,basket,feed)));
  const matched=shots.filter(sh=>recipeHardwareTier(sh,version,basket,feed)===tier);
  return {family:f,shots,tier,matched,ratio:quantile(matched.map(sh=>sh.yieldG/sh.doseG),.5)};
 }).filter(Boolean);
 if(!options.length)return null;
 const preferredId=p.currentFamilies?.[style],favoriteId=p.favoriteShots?.[preferredId];
 const manual=options.find(x=>x.family.id===preferredId&&favoriteId&&x.shots.some(sh=>
  sh.id===favoriteId&&sh.setupVersionId===version.id&&!sh.cloudPending));
 if(manual)return {...manual,basis:'manual',reason:options.length>1?'Your chosen successful recipe.':null};
 const tier=Math.max(...options.map(x=>x.tier));
 let relevant=options.filter(x=>x.tier===tier);
 // A repeated success wins over an equally compatible one-shot candidate.
 const repeated=relevant.filter(x=>x.matched.length>=2);
 if(repeated.length)relevant=repeated;
 const preference=readPreference(s.preferences);
 const spread=Math.max(...relevant.map(x=>x.ratio))-Math.min(...relevant.map(x=>x.ratio));
 let selected,basis;
 if(preference&&relevant.length>=2&&spread>=CONFIG.ratioFamilyDistance){
  selected=[...relevant].sort((a,b)=>(preference==='clarity'?b.ratio-a.ratio:a.ratio-b.ratio)||
   b.matched.length-a.matched.length||a.family.id.localeCompare(b.family.id))[0];
  basis='taste_proxy';
 }else{
  selected=[...relevant].sort((a,b)=>b.matched.length-a.matched.length||
   Number(b.family.id===preferredId)-Number(a.family.id===preferredId)||
   a.family.id.localeCompare(b.family.id))[0];
  basis='equipment_evidence';
 }
 // Five all-green ratings do NOT identify family-specific flavor. The ratio
 // direction is a transparent, low-confidence tie breaker, not measured taste.
 const reason=options.length<2?null:basis==='taste_proxy'?
  'Your '+preference+' preference slightly favors this '+
   (preference==='clarity'?'longer':'shorter')+
   '-ratio successful approach; taste differences are not verified.':
  tier>=2?'Selected from your most compatible successful setup history.':
  'Successful recipe reference from another setup; not yet proven on this setup.';
 return {...selected,basis,reason};
}

export function setupSimilarity(a,b) {
 const w=CONFIG.similarity;return Object.entries(w).reduce((sum,[key,value])=>sum+(key==='basket' ? (a.basketDoseG&&b.basketDoseG&&a.basketDoseG===b.basketDoseG?value:0) : (norm(a[key])&&norm(a[key])===norm(b[key])?value:0)),0);
}
function hardwareMatch(sh,v) {
 return sh.setupVersionId===v.id || (!!norm(v.grinder)&&!!norm(v.burrs)&&norm(sh.snapshot?.grinder)===norm(v.grinder)&&norm(sh.snapshot?.burrs)===norm(v.burrs));
}
export function grindStep(v) {return Math.max(.1,round(Math.abs(v.grinderMax-v.grinderMin)*CONFIG.grindRangeFraction));}
export function translateGrind(sh,v) {
 const old=sh.snapshot;
 // Legacy snapshots may omit one end of the recorded espresso range; do not
 // coerce null into a numeric zero or transfer across invalid calibrations.
 if(!old||!finite(sh.grindSetting)||!finite(old.grinderMin)||
    !finite(old.grinderMax)||old.grinderMax<=old.grinderMin||
    !finite(v.grinderMin)||!finite(v.grinderMax)||v.grinderMax<=v.grinderMin)return null;
 // Do not silently clip an out-of-range historical measurement to a valid
 // endpoint. Its position on that older espresso scale is not evidence.
 if(sh.grindSetting<old.grinderMin||sh.grindSetting>old.grinderMax)return null;
 const pos=(sh.grindSetting-old.grinderMin)/(old.grinderMax-old.grinderMin);
 return round(v.grinderMin+pos*(v.grinderMax-v.grinderMin));
}
export function grindGuidance(s,c,style,basket,feed,familyId=null) {
 // A legacy success flag alone is not evidence of five actually ideal ratings.
 const validSuccess=sh=>sh.dialedIn===true&&isDialed(sh.tasteScales);
 // Retain malformed imported shots in History, but not in measured grinder
 // or paired Slow Feed evidence. Do not change the original measurements.
 // Invalid legacy temperatures are retained in the original shot History, but
 // they cannot establish a proven personal grind setting or paired feed-mode effect.
 // Temperature was optional: null remains eligible, and valid 70-100 C readings
 // retain their original evidence status under existing Log Shot bounds.
 // Preserve source shots in History; only original-calibration-valid measurements
 // may establish a personal grinder dial or measured Standard/Slow Feed offset.
 const v=activeVersion(s),measured=familyEvidenceShots(s,s.shots).filter(sh=>
  sh.tempC==null||validRecordedTemperature(sh.tempC)),qual=measured.filter(sh=>!sh.hidden&&validSuccess(sh)&&sh.style===style&&sh.feedMode===feed&&hardwareMatch(sh,v)&&finite(sh.grindSetting));
 // Current-calibration history outside the entered espresso range remains
  // untouched in History, but is not proven current-scale grind evidence.
  const current=qual.filter(sh=>sh.calibrationId===v.calibrationId&&
   sh.grindSetting>=v.grinderMin&&sh.grindSetting<=v.grinderMax),same=current.filter(sh=>sh.coffeeId===c.id&&(!familyId||sh.familyId===familyId));
 const basketHits=same.filter(sh=>sh.basketId===basket.id);
 if(basketHits.length){
  const observed=basketHits.map(sh=>sh.grindSetting);
  const value=round(quantile(observed,.5));
  // Rounded/median references are estimates unless their displayed dial value
  // was actually measured in a qualifying five-green same-basket shot.
  const proven=observed.some(setting=>Math.abs(setting-value)<=1e-8);
  return {value,source:proven?'Your successful setting':
   'Estimated from your successful shots (rounded)',proven};
 }
 if(same.length)return {value:round(quantile(same.map(sh=>sh.grindSetting),.5)),source:'Reference from your other basket or setup',proven:false};
 const cross=qual.filter(sh=>sh.coffeeId===c.id&&sh.setupVersionId!==v.id&&(!familyId||sh.familyId===familyId));
 // A matching grinder/burr set does not mean the stored dial number is on
 // today's calibration scale. Use only snapshots with two valid bounds and
 // translate their relative positions; still an unproven starting reference.
 const translatedCross=cross.map(sh=>translateGrind(sh,v)).filter(finite);
 if(translatedCross.length)return {value:round(quantile(translatedCross,.5)),
  source:'Starting reference from matching grinder and burrs (relative range estimate)',proven:false};
 const sameOld=qual.filter(sh=>sh.coffeeId===c.id&&sh.calibrationId!==v.calibrationId&&sh.setupVersionId===v.id&&(!familyId||sh.familyId===familyId));
 // Old calibration rows may legitimately seed an estimated translation, but
 // legacy rows without an equipment snapshot must not yield null guidance.
 // Legacy success records without a parseable chronological timestamp remain
 // preserved, but cannot establish the latest previous-calibration reference.
 const translated=sameOld.filter(sh=>sh.snapshot&&typeof sh.timestamp==='string'&&sh.timestamp.trim()&&
   Number.isFinite(Date.parse(sh.timestamp)))
  .sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp))
  .map(sh=>translateGrind(sh,v)).find(finite);
 if(finite(translated))return {value:translated,source:'Estimated from previous calibration',proven:false};
 const rank=roastIndex(c.roastLevel);
 const similar=current.filter(sh=>sh.coffeeId!==c.id&&rank>=0&&roastIndex(s.coffees.find(x=>x.id===sh.coffeeId)?.roastLevel)===rank);
 if(similar.length)return {value:round(quantile(similar.map(sh=>sh.grindSetting),.5)),source:`From ${similar.length} successful shot${similar.length===1?'':'s'} on your similar coffees`,proven:false};
 // Neighbor tiers may inform a strictly lower-confidence prior only when
 // one side is a NEW lightest category. Preserve five old tiers' matching.
 const nearby=current.filter(sh=>{
  const other=roastIndex(s.coffees.find(x=>x.id===sh.coffeeId)?.roastLevel);
  return sh.coffeeId!==c.id&&rank>=0&&other>=0&&Math.abs(other-rank)===1&&(rank<2||other<2);
 });
 if(nearby.length)return {value:round(quantile(nearby.map(sh=>sh.grindSetting),.5)),source:'Nearby light-roast reference, unproven on this coffee',proven:false};
 // An unproven slow-feed grind must not reuse a Standard Feed number:
 // slower feeding changes burr loading, sometimes by a large amount. Prefer
 // actual successful slow-feed shots above; transfer a per-calibration paired
 // Standard/Slow difference only when the member has measured both modes.
 const starterFraction=['Turbo','Fast-Flow'].includes(style)?.75:.5;
 if(feed==='slow'){
  const span=v.grinderMax-v.grinderMin;
  const paired=new Map();
  for(const sh of measured){
   if(sh.hidden||!validSuccess(sh)||sh.setupVersionId!==v.id||
      sh.calibrationId!==v.calibrationId||sh.style!==style||
      sh.basketId!==basket.id||!finite(sh.grindSetting)||
      sh.grindSetting<v.grinderMin||sh.grindSetting>v.grinderMax||
      !['standard','slow'].includes(sh.feedMode))continue;
   const row=paired.get(sh.coffeeId)||{standard:[],slow:[]};
   row[sh.feedMode].push(sh.grindSetting);paired.set(sh.coffeeId,row);
  }
  const gaps=[...paired.values()].filter(x=>x.standard.length&&x.slow.length)
   .map(x=>quantile(x.standard,.5)-quantile(x.slow,.5))
   .filter(x=>x>=.1&&x<=span);
  const shift=gaps.length?quantile(gaps,.5):span*.4;
  const standard=measured.filter(sh=>!sh.hidden&&validSuccess(sh)&&
   sh.setupVersionId===v.id&&sh.calibrationId===v.calibrationId&&
   sh.coffeeId===c.id&&sh.style===style&&sh.basketId===basket.id&&
   sh.feedMode==='standard'&&finite(sh.grindSetting)&&
   sh.grindSetting>=v.grinderMin&&sh.grindSetting<=v.grinderMax);
  const anchor=standard.length?quantile(standard.map(sh=>sh.grindSetting),.5):
   v.grinderMin+span*starterFraction;
  const value=round(clamp(anchor-shift,v.grinderMin,v.grinderMax));
  return {value,source:gaps.length?
   'Slow Feed starting estimate from your paired feed-mode results':
   standard.length?'Slow Feed starting estimate adjusted from your Standard Feed result':
   'Cautious Slow Feed starting estimate (not yet proven)',proven:false};
 }
 return {value:round(v.grinderMin+(v.grinderMax-v.grinderMin)*starterFraction),source:'Espresso range starting estimate',proven:false};
}
// Historical rows may be retained in History without being admissible as
// measured grind-to-time calibration. Use existing Log Shot numeric bounds.
function validSensitivityMeasurement(s,version){
 if(!finite(s.grindSetting)||s.grindSetting<0)return false;
 for(const field of ['doseG','yieldG','timeS']){
  const [lo,hi]=CONFIG.bounds[field];
  if(!finite(s[field])||s[field]<lo||s[field]>hi)return false;
 }
 if(s.tempC!=null&&!validRecordedTemperature(s.tempC))return false;
 if(version&&(!finite(version.grinderMin)||!finite(version.grinderMax)||
  s.grindSetting<version.grinderMin||s.grindSetting>version.grinderMax))return false;
 const old=s.snapshot;
 if(old&&finite(old.grinderMin)&&finite(old.grinderMax)&&
  // An imported zero-width espresso calibration cannot establish a timing slope.
  (old.grinderMax<=old.grinderMin||
   s.grindSetting<old.grinderMin||s.grindSetting>old.grinderMax))return false;
 return true;
}
export function learnSensitivity(shots,version=null) {
 const groups=new Map();
 for(const s of shots){
  // Incomplete, out-of-bounds or undated imports cannot establish timing
  // sensitivity. Do not mutate their original private observations.
  if(!validSensitivityMeasurement(s,version)||
     s.hidden||s.feedMode==null||typeof s.timestamp!=='string'||!s.timestamp.trim()||
     !Number.isFinite(Date.parse(s.timestamp)))continue;const key=[s.coffeeId,s.style,s.setupVersionId,s.calibrationId,s.basketId,s.feedMode].join('|');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(s);}
 const slopes=[];
 for(const group of groups.values()){
  group.sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp));
  for(let i=1;i<group.length;i++){
   const a=group[i-1],b=group[i],dg=b.grindSetting-a.grindSetting;
   if(Math.abs(dg)<.09||Math.abs(a.doseG-b.doseG)>.6||Math.abs(a.yieldG-b.yieldG)>3)continue;
   // A missing temperature on only one side is not a controlled comparison.
   if((a.tempC==null)!==(b.tempC==null))continue;
   if(a.tempC!=null&&(!finite(a.tempC)||!finite(b.tempC)||Math.abs(a.tempC-b.tempC)>1))continue;
   const slope=(b.timeS-a.timeS)/dg;if(slope<-.5&&slope>-1000)slopes.push(slope);
  }
 }
 return slopes.length>=2?{secondsPerUnit:quantile(slopes,.5),samples:slopes.length}:null;
}
// Five green ratings and an in-range temperature are insufficient when the
// imported shot's dose/yield/time are physically invalid. Preserve History.
function temperatureGuidance(s,c,style,v,defaultC,familyId=null) {
 // Archived five-green temperatures cannot establish personal equipment guidance
 // when an explicitly recorded grinder setting was impossible in its original
 // espresso calibration. Preserve original History and missing legacy optionals.
 const sh=familyEvidenceShots(s,s.shots).filter(sh=>!sh.hidden&&sh.dialedIn===true&&isDialed(sh.tasteScales)&&
  sh.coffeeId===c.id&&validRecordedTemperature(sh.tempC)&&
  (sh.setupVersionId===v.id||(norm(v.machine)&&norm(sh.snapshot?.machine)===norm(v.machine))));
 if(familyId){
  const exact=sh.filter(x=>x.style===style&&x.familyId===familyId&&x.setupVersionId===v.id);
  return exact.length?mean(exact.map(x=>x.tempC)):defaultC;
 }
 const match=sh.filter(x=>x.style===style&&x.setupVersionId===v.id);
 return match.length?mean(match.map(x=>x.tempC)):defaultC;
}
// Conservative personal fallback for an unproven coffee: same equipment setup,
// shot style and known feed condition; same roast, then closer metadata and basket.
// Unverified/unsuccessful shots and community records cannot seed this reference.
export function personalSimilarCoffeeReference(s,coffee,version,style,feed,basketId){
 const targetRank=roastIndex(coffee?.roastLevel);
 if(targetRank<0)return null;
 const byId=new Map(s.coffees.map(c=>[c.id,c]));
 const matches=[],nearby=[];
 // A donor shot must be possible on its ORIGINAL grinder calibration, not
 // just today's active range. Preserve invalid imported shots in History.
 const originalCalibrationEligible=new Set(familyEvidenceShots(s,s.shots));
 for(const sh of s.shots){
  if(!originalCalibrationEligible.has(sh))continue;
  if(sh.hidden||sh.dialedIn!==true||!isDialed(sh.tasteScales)||sh.coffeeId===coffee.id||
     sh.setupVersionId!==version.id||sh.style!==style||sh.feedMode!==feed||
     // Reuse current Log Shot physical bounds for historical *evidence* only.
     // Imported originals remain untouched in private shot History.
     !measuredRecipeShots([sh]).length||
     // Historical optional controls may be absent, but explicitly impossible
     // values cannot certify a comparable five-green other-coffee donor.
     (sh.grindSetting!=null&&(
      !finite(sh.grindSetting)||sh.grindSetting<0||
      (finite(version.grinderMin)&&sh.grindSetting<version.grinderMin)||
      (finite(version.grinderMax)&&sh.grindSetting>version.grinderMax)))||
     (sh.tempC!=null&&!validRecordedTemperature(sh.tempC)))continue;
  const other=byId.get(sh.coffeeId);
  const rank=roastIndex(other?.roastLevel);
  if(rank<0)continue;
  const distance=Math.abs(rank-targetRank);
  if(distance>1||(distance===1&&targetRank>=2&&rank>=2))continue;
  let similarity=1;
  if(coffee.process&&other.process&&norm(coffee.process)===norm(other.process))similarity+=2;
  if(coffee.origin&&other.origin&&norm(coffee.origin)===norm(other.origin))similarity+=2;
  if(coffee.variety&&other.variety&&norm(coffee.variety)===norm(other.variety))similarity+=1;
  if(sh.basketId===basketId)similarity+=1;
  (distance===0?matches:nearby).push({sh,similarity});
 }
 const chosen=matches.length?matches:nearby;
 if(!chosen.length)return null;
 const highest=Math.max(...chosen.map(x=>x.similarity));
 const strongest=chosen.filter(x=>x.similarity>=highest-1);
 const sameBasket=strongest.filter(x=>x.sh.basketId===basketId);
 const eligible=sameBasket.length?sameBasket:strongest;
 return {ratio:quantile(eligible.map(x=>x.sh.yieldG/x.sh.doseG),.5),
  time:quantile(eligible.map(x=>x.sh.timeS),.5),
  count:eligible.length,
  coffees:new Set(eligible.map(x=>x.sh.coffeeId)).size,
  closeness:highest,nearby:!matches.length};
}
// Cross-style ratios are deliberately weak STARTING hints, not a way for a
// malformed imported five-green record to suppress a better same-style prior.
// Honor the shot's actual grinder calibration, never transplant a raw dial from
// another version. Missing historical optional readings remain admissible.
function crossStyleControlsUsable(s,sh,version){
 // Reuse original measured-shot eligibility, not today's grinder range, for
 // ratio-only cross-style evidence. An old dial is NEVER transferred to a
 // different style or current calibration.
 if(!familyEvidenceShots(s,[sh]).length)return false;
 if(sh.grindSetting==null)return true;
 const originalVersion=(s.setups||[]).flatMap(set=>set.versions||[])
  .find(x=>x.id===sh.setupVersionId);
 const calibration=originalVersion?.calibrations?.find(x=>x.id===sh.calibrationId);
 const low=finite(sh.snapshot?.grinderMin)?sh.snapshot.grinderMin:
  finite(calibration?.min)?calibration.min:
  sh.calibrationId===originalVersion?.calibrationId?originalVersion?.grinderMin:null;
 const high=finite(sh.snapshot?.grinderMax)?sh.snapshot.grinderMax:
  finite(calibration?.max)?calibration.max:
  sh.calibrationId===originalVersion?.calibrationId?originalVersion?.grinderMax:null;
 if(finite(low)&&finite(high))return true;
 // Unknown/partial original limits retain prior conservative current-range
 // fallback. Never infer that an unrecorded older calibration was valid.
 const same=sh.setupVersionId===version.id;
 const fallbackLow=same?version.grinderMin:sh.snapshot?.grinderMin;
 const fallbackHigh=same?version.grinderMax:sh.snapshot?.grinderMax;
 return (!finite(fallbackLow)||sh.grindSetting>=fallbackLow)&&
  (!finite(fallbackHigh)||sh.grindSetting<=fallbackHigh)&&
  (!finite(fallbackLow)||!finite(fallbackHigh)||fallbackHigh>fallbackLow);
}
export function recommendation(s,coffeeId,options={}) {
 const c=s.coffees.find(c=>c.id===coffeeId),v=activeVersion(s),p=coffeeState(s,coffeeId);
 if(!c||!v)return null;
 const style=options.style||p.style,basket=v.baskets.find(x=>x.id===options.basketId&&!x.archived)||selectedBasket(s,coffeeId),feed=options.feedMode||feedMode(v);
 const rec=baseline(c,style,basket.doseG,s.preferences);
 if(style==='Custom'&&p.custom){rec.ratio={low:p.custom.ratioLow,high:p.custom.ratioHigh,center:(p.custom.ratioLow+p.custom.ratioHigh)/2};rec.time={low:p.custom.timeLow,high:p.custom.timeHigh,center:(p.custom.timeLow+p.custom.timeHigh)/2};rec.reasons=[];}
 // Section 25.2 tier 5: personal success on similar coffees from THIS setup.
 // Do not override more relevant exact-coffee successful family data or the
 // higher-priority same-coffee cross-style evidence.
 // Imported success markers cannot suppress or transfer style evidence without all five original ideal scores.
 // Archived five-green rows are not physical evidence unless dose/yield/time
 // meet existing Log Shot bounds; original History remains untouched.
 const exactOther=measuredRecipeShots(s.shots).some(sh=>!sh.hidden&&sh.dialedIn===true&&isDialed(sh.tasteScales)&&sh.coffeeId===coffeeId&&sh.setupVersionId===v.id&&sh.style!==style&&sh.style!=='Custom'&&
  crossStyleControlsUsable(s,sh,v));
 // For Fast-Flow, comparable same-style successes outrank a Turbo cross-style fallback.
 const provisional=style==='Custom'||(exactOther&&style!=='Fast-Flow')?null:personalSimilarCoffeeReference(s,c,v,style,feed,basket.id);
 const familyChoice=chooseRecipeFamily(s,coffeeId,style,v,basket,feed,p);
 const chosen=familyChoice?.family||null;
 const peer=style==='Custom'||chosen||(exactOther&&style!=='Fast-Flow')?null:
  selectCommunityPrior(s.communityEvidence?.[coffeeId]?.[style],style);
 // Community exact release and related release outrank personal similar coffee;
 // personal similar outranks Community similar. No cross-style time/grind copying.
 const peerFirst=peer&&(peer.tierNumber<=4||!provisional);
 if(!chosen&&peerFirst){
  const confidence=(peer.tier==='exact'?.4:peer.tier==='related_release'?.22:.10)*
   Math.min(1,.45+.12*Math.min(peer.contributorCount,4));
  const ratio=round(rec.ratio.center+(peer.ratio-rec.ratio.center)*confidence,2);
  const time=round(rec.time.center+(peer.time-rec.time.center)*confidence);
  const rHalf=(rec.ratio.high-rec.ratio.low)/2,tHalf=(rec.time.high-rec.time.low)/2;
  rec.ratio={low:round(Math.max(.8,ratio-rHalf),2),center:ratio,high:round(ratio+rHalf,2)};
  rec.time={low:round(Math.max(1,time-tHalf)),center:time,high:round(time+tHalf)};
  rec.source='Unproven '+peer.tier.replaceAll('_',' ')+' Community starting reference';
  rec.communityEvidence={tier:peer.tier,shotCount:peer.shotCount,contributorCount:peer.contributorCount,
   ratioFamiliesAreEstimated:true,grindCalibrated:false};
  rec.reasons.unshift('Cautious '+peer.tier.replaceAll('_',' ')+' Community starting reference from '+
    peer.contributorCount+' independent contributor'+(peer.contributorCount===1?'':'s')+
    ' and '+peer.shotCount+' eligible '+style+' shot'+(peer.shotCount===1?'':'s')+
    '; not proven on your equipment.');
 }
 if(!chosen&&!peerFirst&&provisional){
  // Conservative shrinkage toward the existing roast/style prior avoids
  // treating a small number of similar coffees as an exact recipe.
  const weight=Math.min(.5,.16+.07*Math.min(provisional.count,3)+.025*Math.max(0,provisional.closeness-1))*(provisional.nearby?.5:1);
  const ratioCenter=round(rec.ratio.center+(provisional.ratio-rec.ratio.center)*weight,2);
  const ratioHalf=(rec.ratio.high-rec.ratio.low)/2;
  rec.ratio={low:round(Math.max(.8,ratioCenter-ratioHalf),2),center:ratioCenter,high:round(ratioCenter+ratioHalf,2)};
  const timeCenter=round(rec.time.center+(provisional.time-rec.time.center)*weight);
  const timeHalf=(rec.time.high-rec.time.low)/2;
  rec.time={low:round(Math.max(1,timeCenter-timeHalf)),center:timeCenter,high:round(timeCenter+timeHalf)};
  rec.source='Your successful similar coffees on this setup';
  rec.observations=provisional.count;
  rec.established=false;
  rec.reasons.unshift(provisional.nearby?`Cautious starting reference from ${provisional.count} successful ${style} shot${provisional.count===1?'':'s'} on nearby light-roast coffees; not proven for ${c.roastLevel}.`:`Starting reference from ${provisional.count} successful ${style} shot${provisional.count===1?'':'s'} on ${provisional.coffees} similar ${c.roastLevel} coffee${provisional.coffees===1?'':'s'} on this setup.`);
 }
 if(chosen){
  const all=familyChoice.shots,local=all.filter(sh=>sh.setupVersionId===v.id);
  const basketFeed=local.filter(sh=>sh.basketId===basket.id&&sh.feedMode===feed);
  const feedLocal=local.filter(sh=>sh.feedMode===feed);
  // Differences in time or temperature at the SAME ratio are observations,
  // not proof of a second recipe. Do not invent a time/temperature threshold.
  const comparable=basketFeed.filter(sh=>sh.calibrationId===v.calibrationId);
  const ratios=new Set(comparable.map(sh=>String(sh.yieldG/sh.doseG)));
  const differingTime=new Set(comparable.map(sh=>sh.timeS)).size>1;
  const differingTemp=new Set(comparable.map(sh=>sh.tempC==null?'unspecified':sh.tempC)).size>1;
  const unprovenNonRatioVariation=comparable.length>=2&&ratios.size===1&&(differingTime||differingTemp);
  const ratioEvidence=basketFeed.length?basketFeed:feedLocal.length?feedLocal:local.length?local:all;
  rec.ratio=stats(ratioEvidence.map(x=>x.yieldG/x.doseG),{singleWidth:CONFIG.singleYieldHalfWidth/basket.doseG});
  // Time from another setup, basket or feed must not masquerade as local proof.
  if(comparable.length){
   const time=stats(comparable.map(x=>x.timeS),{singleWidth:CONFIG.singleTimeHalfWidth});
   // The estimated single-success interval must not exceed existing Log Shot
   // time bounds. Preserve the measured center, five ratings and shot History.
   const [minTime,maxTime]=CONFIG.bounds.timeS;
   rec.time={...time,low:clamp(time.low,minTime,maxTime),
    high:clamp(time.high,minTime,maxTime)};
  }
  rec.familyId=chosen.id;rec.observations=ratioEvidence.length;rec.established=local.length>0;
  rec.source=local.length?'Your dialed in window':'Starting reference from your other setup';
  rec.familySelection={basis:familyChoice.basis,candidates:familiesFor(s,coffeeId,style).length,
   equipmentTier:familyChoice.tier,reason:familyChoice.reason,
    sameRatioNonRatioVariation:unprovenNonRatioVariation,
    nonRatioSignificance:unprovenNonRatioVariation?'unproven':'not_indicated'};
  rec.reasons=familyChoice.reason?[familyChoice.reason]:local.length?[]:
   ['Your successful ratio from another setup; time and grind remain starting estimates.'];
 } else if(style==='Fast-Flow'&&!provisional&&!peerFirst) {
  // Only closely compatible Turbo success can weakly inform the STARTING ratio.
  // Never import its measured time, grind, family, confirmation or shot count.
  const turbo=measuredRecipeShots(s.shots).filter(sh=>!sh.hidden&&sh.dialedIn===true&&isDialed(sh.tasteScales)&&sh.style==='Turbo'&&
   sh.coffeeId===coffeeId&&sh.setupVersionId===v.id&&sh.basketId===basket.id&&
   sh.feedMode===feed&&crossStyleControlsUsable(s,sh,v)&&sh.timeS>=8&&sh.timeS<=20&&
   sh.yieldG/sh.doseG>=1.8&&sh.yieldG/sh.doseG<=3.2);
  if(turbo.length){
   const r=roastIndex(c.roastLevel)<0?roastIndex('Medium'):roastIndex(c.roastLevel);
   const residual=mean(turbo.map(sh=>sh.yieldG/sh.doseG-RATIOS.Turbo[r]));
   const bias=clamp(residual*.2,-.12,.12);
   for(const k of ['low','center','high'])rec.ratio[k]=round(rec.ratio[k]+bias,2);
   rec.source='Unproven Fast-Flow starting estimate';
   rec.turboFallback={style:'Turbo',compatibleShots:turbo.length,ratioOnly:true};
   rec.reasons.unshift('Cautious ratio-only reference from '+turbo.length+' compatible Turbo shot'+(turbo.length===1?'':'s')+'; Fast-Flow time, grind and success remain independent.');
  }
 } else if(!peerFirst&&style!=='Custom'&&style!=='Fast-Flow') {
  // Weak residual only for legacy styles. Fast-Flow never shares this generic cross-style path.
  // Archived five-green taste ratings do not validate malformed measured
  // dose/yield/time. Only genuinely measured ratios may weakly bias another
  // style's starting ratio; no cross-style time or grind transfer.
  const other=measuredRecipeShots(s.shots).filter(sh=>!sh.hidden&&sh.dialedIn===true&&isDialed(sh.tasteScales)&&
   sh.coffeeId===coffeeId&&sh.style!==style&&sh.style!=='Fast-Flow'&&
   sh.style!=='Custom'&&RATIOS[sh.style]&&crossStyleControlsUsable(s,sh,v));
  if(other.length){const r=roastIndex(c.roastLevel)<0?roastIndex('Medium'):roastIndex(c.roastLevel);const residual=mean(other.map(sh=>sh.yieldG/sh.doseG-RATIOS[sh.style][r]));const bias=clamp(residual*.2,-.15,.15);for(const k of ['low','high','center'])rec.ratio[k]+=bias;rec.reasons.push('Small ratio adjustment informed by your other styles; time and grind stay style-specific.');}
 }
 // Personal families, similar-coffee and Community references may project an
 // unloggable starting yield onto another valid basket. Reuse Log Shot entry
 // bounds, never invent a numeric ratio optimum or rewrite original evidence.
 if(style!=='Custom'){
  const wasChosenFamily=!!chosen;
  const projectedYield=round(rec.ratio.center*rec.doseG);
  const [minYield,maxYield]=CONFIG.bounds.yieldG;
  if(!finite(projectedYield)||projectedYield<minYield||projectedYield>maxYield){
   const start=baseline(c,style,basket.doseG,s.preferences);
   rec.ratio=start.ratio;
   rec.time=start.time;
   rec.source='Starting recommendation';
   rec.familyId=null;
   rec.observations=0;
   rec.established=false;
   delete rec.familySelection;
   delete rec.communityEvidence;
   delete rec.turboFallback;
   rec.reasons=start.reasons;
   if(wasChosenFamily)
    rec.basketCompatibilityNote='Your saved successful recipe cannot be used at this basket dose within the Log Shot yield range. Showing a starting estimate; your saved shot is unchanged.';
   else
    rec.startingCompatibilityNote='This tentative starting reference exceeds the Log Shot yield range at this basket dose. Showing the roast/style starting estimate instead.';
  }
 }
 rec.grind=grindGuidance(s,c,style,basket,feed,rec.familyId);
 rec.tempC=temperatureGuidance(s,c,style,v,rec.tempC,rec.familyId);
 rec.style=style;rec.basketId=basket.id;rec.feedMode=feed;
 // A physically loggable starting center must not display a yield interval
 // outside the EXISTING 5-200 g Log Shot entry range. This changes display
 // endpoints only, not approved ratio priors or underlying measured records.
 const startingYield={low:round(rec.ratio.low*rec.doseG),high:round(rec.ratio.high*rec.doseG),center:round(rec.ratio.center*rec.doseG)};
 const [minStartingYield,maxStartingYield]=CONFIG.bounds.yieldG;
 rec.yield=startingYield.center>=minStartingYield&&startingYield.center<=maxStartingYield?
  {...startingYield,low:clamp(startingYield.low,minStartingYield,maxStartingYield),high:clamp(startingYield.high,minStartingYield,maxStartingYield)}:
  startingYield;
 // Successful shot families are chosen independently of any retired Experiment workflow.
 // An unloggable archived shot must never replace a usable fresh recommendation
  // with a cached adjustment or diagnostic based on impossible measured controls.
  // Preserve that shot, its original notes/ratings and its saved suggestion in History.
  // Imported non-green feedback must also be valid on its ORIGINAL recorded
  // grinder calibration. A corrupted newer snapshot stays in private History,
  // but cannot replace an older valid measured shot's next-shot advice.
  // A newer physically valid but incompletely rated archival row cannot
  // displace an older genuinely rated shot as the source of next-shot advice.
  // Preserve its original measurements, notes and missing ratings in History.
  const last=familyEvidenceShots(s,measuredRecipeShots(s.shots)).filter(sh=>tastesComplete(sh.tasteScales)&&!sh.hidden&&sh.coffeeId===coffeeId&&sh.setupVersionId===v.id&&sh.style===style&&sh.basketId===basket.id&&sh.feedMode===feed&&sh.calibrationId===v.calibrationId&&
   finite(sh.grindSetting)&&sh.grindSetting>=v.grinderMin&&sh.grindSetting<=v.grinderMax&&
   (sh.tempC==null||validRecordedTemperature(sh.tempC))&&
   typeof sh.timestamp==='string'&&sh.timestamp.trim()&&Number.isFinite(Date.parse(sh.timestamp))).sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp))[0];
 // Imported all-green taste scores remain preserved, but an unloggable
 // physical record cannot veto advice from a valid measured non-green shot.
 // Style-specific time/ratio *guidelines* are not validity constraints.
 // A success on another basket, feed mode or grinder calibration is still
 // valid history, but cannot veto feedback for this exact measured recipe
 // context. Preserve successful families and all five original taste scores.
 // Reuse the existing original-calibration evidence gate for archived
 // green success; today's espresso range cannot prove a past dial possible.
 const measuredLocalSuccess=familyEvidenceShots(s,measuredRecipeShots(s.shots)).some(sh=>
  !sh.hidden&&sh.coffeeId===coffeeId&&sh.setupVersionId===v.id&&sh.style===style&&
  sh.basketId===basket.id&&sh.feedMode===feed&&sh.calibrationId===v.calibrationId&&
  // Imported green history without a trustworthy chronological measurement
  // cannot veto feedback from the latest valid, timestamped rated shot.
  // Leave the original five ratings, notes and archived record untouched.
  typeof sh.timestamp==='string'&&sh.timestamp.trim()&&
  Number.isFinite(Date.parse(sh.timestamp))&&
  // An archived green label cannot veto actual latest feedback if its
  // recorded grind/temperature could not have been entered for this setup.
  // Preserve original ratings, measurements and private History unchanged.
  finite(sh.grindSetting)&&sh.grindSetting>=0&&
  (!finite(v.grinderMin)||sh.grindSetting>=v.grinderMin)&&
  (!finite(v.grinderMax)||sh.grindSetting<=v.grinderMax)&&
  (sh.tempC==null||validRecordedTemperature(sh.tempC))&&
  sh.dialedIn===true&&isDialed(sh.tasteScales));
 if(!options.ignoreAdvice&&last&&!measuredLocalSuccess){
  // Keep the recipe card consistent with fresh taste feedback, even before a
  // derived suggestion is cached (e.g. immediately after an offline shot).
  const cached=last.suggestion;
  // Legacy evenness feedback stored unchanged controls as 'next'; re-evaluate
  // without mutating the original shot or its stored suggestion.
  const oldNoOp=cached?.next&&cached.next.grindSetting===last.grindSetting&&
   cached.next.yieldCenter===last.yieldG&&
   (cached.next.tempC==null||cached.next.tempC===last.tempC);
  // Re-evaluate legacy cached +1/+2 g proposals for the displayed next recipe
  // without rewriting the historical shot or its original suggestion.
  const oldSmallYield=cached?.next&&finite(cached.next.yieldCenter)&&
   finite(last.yieldG)&&cached.next.grindSetting===last.grindSetting&&
   (cached.next.tempC==null||cached.next.tempC===last.tempC)&&
   Math.abs(cached.next.yieldCenter-last.yieldG)>1e-8&&
   Math.abs(cached.next.yieldCenter-last.yieldG)<meaningfulYieldStep(last);
  // A valid measured last shot does not certify a legacy cached *next* recipe.
  // Re-evaluate unsafe archival targets using the existing Log Shot limits;
  // preserve the original private suggestion, measurements and five ratings.
  const cachedNext=cached?.next;
  const outsideEntry=(field,value)=>value!=null&&
   (!finite(value)||value<CONFIG.bounds[field][0]||value>CONFIG.bounds[field][1]);
  const unsafeCachedNext=!!cachedNext&&(
   outsideEntry('doseG',cachedNext.doseG)||
   outsideEntry('yieldG',cachedNext.yieldCenter)||
   (cachedNext.grindSetting!=null&&(!finite(cachedNext.grindSetting)||
    cachedNext.grindSetting<v.grinderMin||cachedNext.grindSetting>v.grinderMax))||
   (cachedNext.tempC!=null&&!validRecordedTemperature(cachedNext.tempC))||
   // Older cached plans may be in-range yet change two or more controlled
   // settings at once; keep the approved single-intentional-change contract.
   [cachedNext.doseG!=null&&cachedNext.doseG!==last.doseG,
    cachedNext.yieldCenter!=null&&cachedNext.yieldCenter!==last.yieldG,
    cachedNext.grindSetting!=null&&cachedNext.grindSetting!==last.grindSetting,
    cachedNext.tempC!=null&&cachedNext.tempC!==last.tempC]
    .filter(Boolean).length>1);
  // A saved correction has no cached next step. Recalculate from the EDITED
  // five ratings rather than silently showing an unrelated starting recipe.
  // A legitimate no-action/bounds result remains a no-action result; the
  // original stored suggestion, notes and measured history are not rewritten.
  const missingActionCache=!!cached&&!cached.next&&cached.kind!=='diagnostic';
  const a=(oldNoOp||oldSmallYield||unsafeCachedNext||missingActionCache)?nextAdvice(s,last,rec):cached||nextAdvice(s,last,rec);
  if(a.next||a.kind==='diagnostic'){
   // Actual current-basket rated feedback supersedes a starting fallback.
   // Do not describe a measured next-shot adjustment as a starting estimate.
   if(rec.basketCompatibilityNote||rec.startingCompatibilityNote){
    delete rec.basketCompatibilityNote;
    delete rec.startingCompatibilityNote;
    rec.inapplicableFamilyWithCurrentFeedback=true;
   }
   // An applied next-shot adjustment keeps every other measured control
   // steady. Do not silently reset dose/temperature to starting defaults.
   // The owner-Locked Dose caption remains unchanged; the initial starting
   // recipe above still uses basket dose, while this adjustment uses actuals.
   const diagnostic=a.kind==='diagnostic';
   rec.reasons=diagnostic?['Review distribution and tamp consistency before changing a setting.']:[];
   rec.source=diagnostic?'Your last measured shot (preparation check)':'Adjustment from your latest taste rating';
   rec.diagnosticOnly=diagnostic;
   rec.doseG=a.next?.doseG??last.doseG;
   // Preserve exact original dose precision only when no new dose is proposed.
   rec.measuredDoseUnchanged=finite(rec.doseG)&&finite(last.doseG)&&
    Math.abs(rec.doseG-last.doseG)<=1e-8;
   rec.tempC=a.next?.tempC??last.tempC??null;
   rec.grind={value:a.next?.grindSetting??last.grindSetting,
    source:diagnostic?'Last measured grind; no change suggested':'Next setting to try',proven:false};
   const nextYield=a.next?.yieldCenter??last.yieldG;
   // Only NEW yield targets use the existing tenth-gram recipe convention.
   // On grind/temperature/preparation-only advice the yield is the original
   // measured control, not a second proposal. Preserve its recorded precision.
   const originalYieldUnchanged=finite(nextYield)&&finite(last.yieldG)&&
    Math.abs(nextYield-last.yieldG)<=1e-8;
   const displayYield=originalYieldUnchanged?Number(last.yieldG):round(nextYield);
   // An inclusive 200 g next-shot target is loggable, but an unclamped
   // +/-1 g display band would promise a 201 g upper limit. Apply the same
   // already-approved input bounds to the displayed band, not to History.
   const [minYield,maxYield]=CONFIG.bounds.yieldG;
   rec.yield={low:clamp(round(displayYield-1),minYield,maxYield),
    high:clamp(round(displayYield+1),minYield,maxYield),center:displayYield};
   rec.ratio={low:rec.yield.low/rec.doseG,high:rec.yield.high/rec.doseG,center:rec.yield.center/rec.doseG};
  }
 }
 // Every recommendation is a selectable tenth inside this setup's actual
 // espresso range. The guard also protects older measurements and fallbacks.
 // A yield-only adjustment or preparation check displays the original measured
 // grind, which may legitimately have more than one decimal place. Only NEW
 // proposed grind controls use the owner's rounded tenth convention.
 // The latest usable actual was already checked against the active range.
 const unchangedMeasuredGrind=last&&rec.grind&&finite(rec.grind.value)&&
  (rec.source==='Adjustment from your latest taste rating'||rec.diagnosticOnly)&&
  Math.abs(rec.grind.value-last.grindSetting)<=1e-8;
 // Select only one-tenth settings INSIDE the actual calibrated espresso range.
 // Fractional original measurements remain unchanged in private History and
 // in an unchanged measured-grind adjustment; never suggest a new half-step.
 const minTick=Math.ceil(v.grinderMin*10-1e-9),maxTick=Math.floor(v.grinderMax*10+1e-9);
 const hasTenth=Number.isFinite(minTick)&&Number.isFinite(maxTick)&&minTick<=maxTick;
 const gridMin=minTick/10,gridMax=maxTick/10;
 if(rec.grind){
  if(!hasTenth){
   if(!unchangedMeasuredGrind)rec.grind.value=null;
   rec.grind.source=unchangedMeasuredGrind?
    'Last measured grind; no new tenth-step setting fits this espresso range':
    'No tenth-step setting fits this espresso range. Review the setup range or enter your measured grind.';
   rec.grind.proven=false;rec.grind.copyable=false;
  }else if(finite(rec.grind.value)&&!unchangedMeasuredGrind){
   const proposed=rec.grind.value,selectable=clamp(round(proposed),gridMin,gridMax);
   rec.grind.value=selectable;
   if(Math.abs(selectable-proposed)>1e-8){
    rec.grind.proven=false;
    if(rec.grind.source==='Your successful setting')
     rec.grind.source='Estimated from your successful shots (rounded to a selectable setting)';
   }
  }
 }
 if(hasTenth&&!rec.established&&!rec.diagnosticOnly&&!rec.grind?.proven&&finite(rec.grind?.value)&&rec.source!=='Adjustment from your latest taste rating'){
  const step=grindStep(v);
  // Starting search bands are NOT confidence intervals. Both endpoints must
  // be selectable one-tenth values inside the actual grinder espresso range.
  const half=rec.grind.source==='Espresso range starting estimate'?step*2:step;
  const low=clamp(round(rec.grind.value-half),gridMin,gridMax);
  const high=clamp(round(rec.grind.value+half),gridMin,gridMax);
  if(low<high)rec.grind.range={low,high};
 }
 return rec;
}
export function prefill(s,coffeeId,options={}) {
 const v=activeVersion(s),p=coffeeState(s,coffeeId),basket=v.baskets.find(x=>x.id===options.basketId&&!x.archived)||selectedBasket(s,coffeeId),style=options.style||p.style,feed=options.feedMode||feedMode(v);
 // Temperature follows the latest saved actual across coffees on this setup.
 // Coffee-specific dose and grind remain scoped below; no cross-equipment transfer.
 const history=s.shots.filter(x=>!x.hidden&&x.setupVersionId===v.id&&typeof x.timestamp==='string'&&x.timestamp.trim()&&Number.isFinite(Date.parse(x.timestamp))).sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp));
 // Imported archival measurements remain in History but cannot prefill an
 // impossible dose or an out-of-espresso-range grind into a new shot.
 const [minDose,maxDose]=CONFIG.bounds.doseG;
 // Only a physically measured, loggable historical shot may seed numeric
 // Log Shot prefills. Keep incomplete/invalid imports and private notes in
 // History unchanged; they do not outrank an older valid measurement.
 // An archived shot with a corrupted explicit grinder or recorded temperature
 // must not supply a new shot's dose, grind or temperature. Original History
 // stays untouched; missing optional controls retain legacy compatibility.
 // Prefer the older shot's own espresso range, never silently translate grind.
 // A historical calibration may be disjoint from today's active espresso range.
 // The shared familyEvidenceShots gate already verifies original physical
 // eligibility; use the recorded scale for prefills, not today's scale.
 // Unknown legacy calibration still falls back to the active range.
 const versionsById=new Map((s.setups||[]).flatMap(set=>set.versions||[]).map(x=>[x.id,x]));
 const admissible=sh=>{
  if(sh.grindSetting!=null){
   const originalVersion=versionsById.get(sh.setupVersionId);
   const originalCalibration=originalVersion?.calibrations?.find(c=>c.id===sh.calibrationId);
   const min=finite(sh.snapshot?.grinderMin)?sh.snapshot.grinderMin:
    finite(originalCalibration?.min)?originalCalibration.min:
    sh.calibrationId===originalVersion?.calibrationId?originalVersion?.grinderMin:v.grinderMin;
   const max=finite(sh.snapshot?.grinderMax)?sh.snapshot.grinderMax:
    finite(originalCalibration?.max)?originalCalibration.max:
    sh.calibrationId===originalVersion?.calibrationId?originalVersion?.grinderMax:v.grinderMax;
   if(!finite(sh.grindSetting)||sh.grindSetting<0||
      (finite(min)&&sh.grindSetting<min)||
      (finite(max)&&sh.grindSetting>max)||
      (finite(min)&&finite(max)&&max<=min))return false;
  }
  return sh.tempC==null||validRecordedTemperature(sh.tempC);
 };
 // Original saved grinder calibration, not today's range, must qualify
 // archived measurements before they prefill a fresh Log Shot.
 const allMeasured=familyEvidenceShots(s,history).filter(admissible);
 const measured=allMeasured.filter(x=>x.coffeeId===coffeeId);
 const doses=measured.filter(x=>x.basketId===basket.id&&finite(x.doseG)&&x.doseG>=minDose&&x.doseG<=maxDose),
  grinds=measured.filter(x=>x.basketId===basket.id&&x.style===style&&x.feedMode===feed&&x.calibrationId===v.calibrationId&&
   finite(x.grindSetting)&&x.grindSetting>=v.grinderMin&&x.grindSetting<=v.grinderMax);
 // A recorded temperature is still retained in History, but an archive
 // with impossible dose/yield/time is not a reliable prior actual shot.
 // Reuse existing Log Shot bounds; do not invent temperature thresholds.
 const temp=allMeasured.find(x=>validRecordedTemperature(x.tempC));
 // Reuse an actual successful dial, never a suggested or averaged value.
 // Respect the existing selected recipe family and explicit Make Current choice.
 // Later unsuccessful experiments must not replace the dialed-in setting.
 const selected=chooseRecipeFamily(s,coffeeId,style,v,basket,feed,p);
 const successful=grinds.filter(x=>x.dialedIn===true&&isDialed(x.tasteScales));
 const familyId=selected?.family?.id;
 const familySuccess=familyId?successful.filter(x=>x.familyId===familyId):[];
 const favoriteId=familyId?p.favoriteShots?.[familyId]:null;
 const favorite=favoriteId?familySuccess.find(x=>x.id===favoriteId&&!x.cloudPending):null;
 const grind=favorite||familySuccess[0]||successful[0]||grinds[0];
 // Recall may cross coffee/style/basket/feed, but never silently alter the
 // stored temperature or pretend it was measured in the new context.
 // Unknown archival context must not be guessed.
 let tempSource='';
 if(temp&&v.advanced?.temperature){
  const differences=[];
  if(temp.coffeeId!==coffeeId)differences.push('a different coffee');
  if(temp.basketId!=null&&temp.basketId!==basket.id)differences.push('a different basket');
  if(temp.feedMode!=null&&temp.feedMode!==feed)
   differences.push(temp.feedMode==='slow'?'Slow Feed':temp.feedMode==='standard'?'Standard Feed':'a different feed mode');
  if(temp.style!==style)
   tempSource=`Last used on ${temp.style}${differences.length?` (${differences.join(', ')})`:''}`;
  else if(differences.length)tempSource=`Last used with ${differences.join(' and ')}`;
 }
 return {doseG:doses[0]?.doseG??basket.doseG,yieldG:'',timeS:'',grindSetting:grind?.grindSetting??'',tempC:v.advanced?.temperature?(temp?.tempC??null):null,tempSource,style,basketId:basket.id,feedMode:feed,tasteScales:{extraction:null,body:null,clarity:null,sweetness:null,astringency:null},notes:''};
}

 // Owner-approved measured-yield exploration (2026-11-04, #455).
 // Five grams is a product experiment step for a typical 36 g double, NOT a
 // scientific perceptibility threshold. Proportionate short yields by ~5/36.
function meaningfulYieldStep(shot){
 const yieldG=shot.yieldG;
 return yieldG>=36?5:Math.max(1,Math.min(5,Math.round(yieldG*5/36)));
}
function yieldTarget(shot,direction,anchor=shot.yieldG){
 const target=round(anchor+direction*meaningfulYieldStep(shot));
 return target>=5&&target<=200&&
  Math.abs(target-shot.yieldG)+1e-8>=meaningfulYieldStep(shot)?target:null;
}
// Directional hints must come from earlier measured *same-coffee* shots with
// unchanged setup, calibration, style, basket, feed, dose, grind, temperature
// and all four other green sensory ratings. This is not causal proof.
function comparableSweetnessYields(s,shot){
 const keys=['coffeeId','setupVersionId','calibrationId','style','basketId','feedMode'];
 // ISO timestamps with explicit offsets must be ordered by actual instants,
 // not by lexical text; an invalid legacy date cannot establish chronology.
 const shotAt=typeof shot.timestamp==='string'?Date.parse(shot.timestamp):NaN;
 if(keys.some(key=>shot[key]==null)||!Number.isFinite(shotAt))return [];
 // Only original-calibration-valid measured history can infer a same-coffee
 // sweetness direction. Retain impossible archived readings in History but
 // never let their apparent yield difference steer the next shot.
 const measured=new Set(familyEvidenceShots(s,s.shots));
 return s.shots.filter(prior=>{
  if(!measured.has(prior))return false;
  if(prior.id===shot.id||prior.hidden||keys.some(key=>prior[key]!==shot[key]))return false;
  const priorAt=typeof prior.timestamp==='string'?Date.parse(prior.timestamp):NaN;
  if(!Number.isFinite(priorAt)||priorAt>=shotAt)return false;
  // An archived taste observation is not valid measured-yield evidence when
  // its dose/yield is zero, negative, nonnumeric or has an overflowing ratio.
  // Apply existing shot-entry bounds to imported history used as
  // measured sweetness evidence, without rewriting archived observations.
  if(['doseG','yieldG','timeS'].some(field=>{
   const [low,high]=CONFIG.bounds[field];
   return !finite(prior[field])||prior[field]<low||prior[field]>high;
  })||
   !finite(prior.grindSetting)||!finite(prior.yieldG/prior.doseG)||
   Math.abs(prior.doseG-shot.doseG)>.1||
   Math.abs(prior.grindSetting-shot.grindSetting)>.05||
   Math.abs(prior.yieldG-shot.yieldG)<meaningfulYieldStep(shot))return false;
  const bothUnknown=prior.tempC==null&&shot.tempC==null;
  if(!bothUnknown&&!(finite(prior.tempC)&&finite(shot.tempC)&&
   Math.abs(prior.tempC-shot.tempC)<=.1))return false;
  const t=prior.tasteScales;
  return tastesComplete(t)&&t.extraction===3&&t.body===3&&
   t.clarity===5&&t.astringency===1;
 });
}
function sweetnessOnlyYieldAdvice(s,shot){
 const comparisons=comparableSweetnessYields(s,shot);
 const signals=comparisons.map(prior=>{
  const change=prior.tasteScales.sweetness-shot.tasteScales.sweetness;
  return change===0?0:Math.sign(change)*Math.sign(prior.yieldG-shot.yieldG);
 }).filter(Boolean);
 if(signals.some(x=>x!==signals[0]))return {
  title:'Compare your sweetness results',
  text:'Comparable shots point in conflicting yield directions. Review your taste notes before choosing another single adjustment.',
  next:null
 };
 let direction=signals.length?signals[0]:1,anchor=shot.yieldG,basis=signals.length?'observed':'exploratory';
 if(!signals.length){
  const flat=comparisons.filter(x=>x.tasteScales.sweetness===shot.tasteScales.sweetness);
  const sides=new Set(flat.map(x=>Math.sign(x.yieldG-shot.yieldG)));
  if(sides.size>1)return {
   title:'Review your yield experiments',
   text:'Comparable longer and shorter yields both gave the same sweetness rating. No supported next yield direction; compare the other taste notes before changing a control.',
   next:null
  };
  if(flat.length){
   direction=[...sides][0];
   anchor=direction<0?Math.min(...flat.map(x=>x.yieldG)):Math.max(...flat.map(x=>x.yieldG));
   basis='plateau';
  }
 }
 const center=yieldTarget(shot,direction,anchor);
 if(center==null)return {title:'Review before adjusting',
  text:'The next meaningful yield experiment would exceed the allowed 5–200 g range. Keep the original shot and compare its taste notes.',
  next:null};
 const longer=center>shot.yieldG;
 const detail=basis==='observed'?
  'Earlier comparable same-coffee ratings suggest this yield direction, but do not prove causation. Compare all five ratings.':
  basis==='plateau'?
  'A comparable earlier yield had the same sweetness rating. This exploratory trial checks beyond that earlier setting; compare all five ratings.':
  'Exploratory starting step, not a proven sweetness fix. Compare all five ratings after this shot.';
 return {title:longer?'Explore a longer yield':'Explore a shorter yield',
  text:'Try '+center.toFixed(1)+' g out with dose, grind and temperature unchanged. Then compare all five taste ratings.',
  evidenceNote:detail,
  next:{grindSetting:shot.grindSetting,yieldCenter:center}};
}

function nextAdviceRaw(s,shot,rec) {
 const v=activeVersion(s),t=shot.tasteScales;
 if(!tastesComplete(t))return {title:'Finish your taste ratings',text:'Rate all five sensory qualities before using taste feedback to adjust the next shot.',next:null};
 if(isDialed(t))return {title:'Dialed in. Nicely done.',text:'Balanced, sweet and clean for your taste. This shot adds to your successful recipe window.',next:null};
 const step=grindStep(v),fast=shot.timeS<rec.time.low,slow=shot.timeS>rec.time.high;
 const direction=t.extraction<3?'finer':t.extraction>3?'coarser':null;
 if(t.astringency>=3 || t.clarity<=2) return {title:'Check evenness first',text:'Try distributing the grounds more evenly while keeping tamp and recipe settings unchanged. Dryness or muddled flavors can have more than one cause.',kind:'diagnostic',next:null};
 if((direction==='finer'&&fast)||(direction==='coarser'&&slow)){
  // Preserve historical out-of-range guidance before the tenth-step fallback.
  // Original calibrated measurements are never silently changed.
  if(finite(shot.grindSetting)&&(shot.grindSetting<v.grinderMin||shot.grindSetting>v.grinderMax))
   return {title:'Review your grinder espresso range',text:'This recorded grind falls outside the current setup espresso range. Keep your measured shot and confirm the range before trying a single next-shot change.',next:null};
  // The response of another bean is not a calibrated response for this coffee.
  // Roast/processing/PSD and puck permeability can differ even on one grinder.
  // Use the existing bounded fixed step when this exact coffee has too few
  // controlled same-calibration, same-style, same-feed, same-basket pairs.
  const exact=s.shots.filter(x=>x.coffeeId===shot.coffeeId&&
   x.setupVersionId===shot.setupVersionId&&x.calibrationId===shot.calibrationId&&
   x.feedMode===shot.feedMode&&x.style===shot.style&&x.basketId===shot.basketId);
  const sens=learnSensitivity(exact,v);
  let move=step;if(sens){move=Math.max(.1,round(Math.min(step*4,Math.abs((rec.time.center-shot.timeS)/sens.secondsPerUnit))));}
  // A NEW grind target must be a genuine tenth-precision movement inside
  // the owner's espresso range; clamping to a fractional endpoint can make
  // the advice a no-op or recommend an unenterable grinder setting.
  const val=round(shot.grindSetting+(direction==='finer'?-move:move));
  const moves=direction==='finer'?val<shot.grindSetting:val>shot.grindSetting;
  if(moves&&val>=v.grinderMin&&val<=v.grinderMax)return {title:`Try a little ${direction}`,text:`Try grind ${val.toFixed(1)}. Keep dose and yield similar, then taste again.${sens?' Sized from your own comparable adjustments.':''}`,next:{grindSetting:val,yieldCenter:shot.yieldG}};
 }
 if(t.extraction!==3){
  const center=yieldTarget(shot,t.extraction<3?1:-1);
  if(center==null)return {title:'Check your extraction',text:'A meaningful yield change would exceed the allowed 5–200 g limit. Keep this shot as recorded.',next:null};
  return {title:t.extraction<3?'Try a longer yield':'Try a shorter yield',
   text:'Aim around '+center.toFixed(1)+' g out with dose and grind unchanged. Compare the balance.',
   next:{grindSetting:shot.grindSetting,yieldCenter:center}};
 }
 if(t.body!==3){
  const center=yieldTarget(shot,t.body<3?-1:1);
  if(center==null)return {title:'Check your texture',text:'A meaningful yield change would exceed the allowed 5–200 g limit. Keep this shot as recorded.',next:null};
  return {title:t.body<3?'Try more concentration':'Try opening up the texture',
   text:'Keep dose and grind steady; aim around '+center.toFixed(1)+' g out. Let taste decide.',
   next:{grindSetting:shot.grindSetting,yieldCenter:center}};
 }
 if(t.astringency>1&&v.advanced?.temperature&&finite(shot.tempC)&&shot.tempC>70){const temp=clamp(shot.tempC-1,70,100);return {title:'Try a small temperature change',text:'Try about 1 degree C (2 degrees F) cooler while keeping the other variables steady.',next:{grindSetting:shot.grindSetting,yieldCenter:shot.yieldG,tempC:temp}};}
 if(t.extraction===3&&t.body===3&&t.clarity===5&&t.astringency===1&&t.sweetness<5)
  return sweetnessOnlyYieldAdvice(s,shot);
 const center=yieldTarget(shot,1);
 if(center==null)return {title:'Review before adjusting',
  text:'A meaningful yield experiment would exceed the allowed 5–200 g limit. Keep the original recipe unchanged.',next:null};
 return {title:'Explore a small refinement',
  text:'Try '+center.toFixed(1)+' g out with the same grind; compare all five ratings.',
  evidenceNote:'Exploratory yield step, not a proven fix for these ratings. Compare all five ratings.',
  next:{grindSetting:shot.grindSetting,yieldCenter:center}};
}
// Applies to every next-shot advice path, including non-grind taste advice
// which retains the last shot's setting even when history used an old range.
export function nextAdvice(s,shot,rec){
 const advice=nextAdviceRaw(s,shot,rec),v=activeVersion(s);
 if(!v||!advice?.next)return advice;
 // A historical or imported actual grind may fall outside the CURRENT
 // espresso range. Keep that measurement intact; do not silently clamp
 // an unchanged grind into a SECOND, contradictory proposed adjustment.
 if(!finite(shot?.grindSetting)||!finite(advice.next.grindSetting))
  return {title:'Review your recorded grind',text:'The original grind measurement is not usable for a next-shot adjustment. Keep this shot in History and confirm your setup before trying another change.',next:null};
 if(shot.grindSetting<v.grinderMin||shot.grindSetting>v.grinderMax)
  return {title:'Review your grinder espresso range',text:'This recorded grind falls outside the current setup espresso range. Keep your measured shot and confirm the range before trying a single next-shot change.',next:null};
 // An unchanged actual setting is not a NEW grind recommendation. Preserve
 // its exact measured precision when recommending yield or temperature.
 // Only a genuinely changed grinder target is rounded/clamped to the
 // owner's 0.1-precision, in-range new-grind guidance rule.
 const unchanged=Math.abs(advice.next.grindSetting-shot.grindSetting)<=1e-8;
 const target=unchanged?shot.grindSetting:
  clamp(round(advice.next.grindSetting),v.grinderMin,v.grinderMax);
 return {...advice,next:{...advice.next,grindSetting:target}};
}
export function isExtreme(s,shot) {
 // Incomplete imported measurements remain in History, but cannot establish
 // the four measured reference shots or median for an outlier prompt.
 // An imported positive but out-of-entry-bounds measurement is not a
 // qualifying reference for the mandatory four-shot outlier baseline.
 // Keep the original archived row and all five original ratings untouched.
 // Older offline/archived rows can omit optional equipment readings.
 // familyEvidenceShots already verifies each recorded grinder setting against
 // its ORIGINAL snapshot/calibration and checks optional temperature bounds;
 // do not reject a valid archival dial against today's recalibrated range.
 // This preserves the same existing four-shot and context-matching rules.
 const prior=familyEvidenceShots(s,s.shots).filter(x=>!x.hidden&&x.dialedIn===true&&isDialed(x.tasteScales)&&
  x.coffeeId===shot.coffeeId&&x.style===shot.style&&
  x.setupVersionId===shot.setupVersionId&&x.id!==shot.id&&
  // Do not let *explicitly different* feed, basket, or grind-calibration
  // results create a four-shot outlier baseline for this recipe context.
  // Unrecorded legacy fields retain their existing fallback behavior;
  // this does not recategorize or mutate any archived shot.
  ['feedMode','basketId','calibrationId'].every(key=>
   x[key]==null||shot[key]==null||x[key]===shot[key]));
 if(prior.length<4)return false;
 return Math.abs(shot.yieldG/shot.doseG-quantile(prior.map(x=>x.yieldG/x.doseG),.5))>1.25||Math.abs(shot.timeS-quantile(prior.map(x=>x.timeS),.5))>25;
}
export function saveShot(s,coffeeId,input,{allowLegacyCustom=false}={}) {
 const c=s.coffees.find(x=>x.id===coffeeId),set=activeSetup(s),v=activeVersion(s);
 if(!c||!v)throw new Error('Coffee or setup not found.');
 // An already-saved shot is immutable on offline replay. Check ownership
 // before validating incoming NEW-shot fields: historical Custom styles,
 // retired baskets and partial legacy ratings may no longer be accepted for
 // new shots, but must not prevent a same-coffee idempotent readback.
 if(input.id){const existing=s.shots.find(x=>x.id===input.id);if(existing){
  if(existing.coffeeId!==coffeeId)throw new Error('This shot ID already belongs to a different coffee.');
  return existing;
 }}
 // A malformed explicit timestamp must not create a shot that History keeps
 // but recommendation/prefill cannot identify as the most recent measurement.
 // Missing timestamps still receive now(); existing-ID offline replays above
 // remain idempotent, even for immutable historical malformed records.
 if(input.timestamp != null && input.timestamp !== '' &&
    (typeof input.timestamp !== 'string' || !input.timestamp.trim() ||
     !Number.isFinite(Date.parse(input.timestamp))))
  throw new Error('Enter a valid shot date/time. The shot was not saved.');
 const errors=validateShot(input,{allowLegacyCustom});if(errors.length)throw new Error(errors.join(' '));
 // A stale/retired or unknown basket may be shown as a fallback in Log Shot,
 // but saving must never attach that obsolete ID to a NEW measured shot.
 // Reject before creating preference/audit state; never silently relabel it.
 if(!v.baskets?.some(b=>b.id===input.basketId&&!b.archived))
  throw new Error('Select an active basket before saving this shot.');
 const p=ensureCoffeeState(s,coffeeId);
 // Preserve the validated original dial value even when finer than the advice grid.
 const sh={id:input.id||newId('shot'),coffeeId,setupId:set.id,setupVersionId:v.id,calibrationId:v.calibrationId,basketId:input.basketId,style:input.style,timestamp:input.timestamp||now(),doseG:round(input.doseG),yieldG:round(input.yieldG),timeS:round(input.timeS),grindSetting:num(input.grindSetting),tempC:v.advanced?.temperature?num(input.tempC):null,feedMode:input.feedMode,notes:String(input.notes||''),tasteScales:{...input.tasteScales},dialedIn:isDialed(input.tasteScales),snapshot:snapshot(s,coffeeId,input.basketId),hidden:false,usedRecommendation:input.usedRecommendation||{},revision:1};
 if(s.shots.some(x=>x.id===sh.id))return s.shots.find(x=>x.id===sh.id); // idempotent save
 sh.outlierReview=isExtreme(s,sh)?'pending':'not_needed';
 sh.suggestion=nextAdvice(s,sh,recommendation(s,coffeeId,{style:input.style,basketId:input.basketId,feedMode:input.feedMode}));
 if(sh.dialedIn)sh.familyId=assignFamily(s,sh);else sh.familyId=null;
 s.shots.push(sh);
 if(sh.dialedIn&&!p.currentFamilies[sh.style])p.currentFamilies[sh.style]=sh.familyId;
 p.style=sh.style;p.basketId=sh.basketId;
 if(v.advanced?.slowFeed)v.slowFeed=sh.feedMode==='slow';
 const w=workspace(s);w.currentCoffeeId=coffeeId;w.recent[coffeeId]=now();
 logAudit(s,'shot.saved',{shotId:sh.id});return sh;
}
export function editShot(s,id,input) {
 const old=s.shots.find(x=>x.id===id);if(!old)throw new Error('Shot not found.');
 const merged={...old,...input};const errors=validateShot(merged,{allowLegacyCustom:old.style==='Custom'});if(errors.length)throw new Error(errors.join(' '));
 logAudit(s,'shot.edited',{shotId:id,before:{doseG:old.doseG,yieldG:old.yieldG,timeS:old.timeS,grindSetting:old.grindSetting,tempC:old.tempC,tasteScales:{...old.tasteScales},familyId:old.familyId},previousRevision:old.revision});
 const previousFamily=old.familyId;
 for(const k of ['doseG','yieldG','timeS'])old[k]=round(merged[k]);
 // Preserve measured grinder precision; 0.1 is the recommendation step, not a data limit.
 old.grindSetting=num(merged.grindSetting);
 old.tempC=num(merged.tempC);old.notes=String(merged.notes||'');old.tasteScales={...merged.tasteScales};old.dialedIn=isDialed(old.tasteScales);old.editedAt=now();old.revision++;old.familyId=null;
 if(old.dialedIn)old.familyId=assignFamily(s,old);
 old.outlierReview=isExtreme(s,old)?'pending':'not_needed';
 old.suggestion=old.dialedIn?{title:'Dialed in. Nicely done.',text:'Corrected result contributes to your successful window.',next:null}:{title:'Shot corrected',text:'Your recipe windows now reflect the corrected taste ratings.',next:null};
 // A deliberate Make Current choice follows the SAME corrected successful shot,
 // rather than silently becoming an automatic preference for another family.
 // If that shot is no longer successful, release the invalid manual favorite.
 // Editing a shot must not rewrite another coffee's independent Current/favorite,
 // even when a restored workspace carries a stale cross-coffee family/shot ID.
 for(const set of s.setups)for(const w of Object.values(set.workspaces))for(const [coffeeId,p] of Object.entries(w.coffees)){
  if(coffeeId!==old.coffeeId)continue;
  for(const [style,fid] of Object.entries(p.currentFamilies)){
   if(fid!==previousFamily||style!==old.style)continue;
   if(p.favoriteShots?.[fid]===id){
    if(old.dialedIn&&old.familyId===fid)continue;
    delete p.favoriteShots[fid];
    if(old.dialedIn){p.currentFamilies[style]=old.familyId;p.favoriteShots[old.familyId]=id;}
    else delete p.currentFamilies[style];
   }else if(!familyShots(s,fid).length){
    if(old.dialedIn)p.currentFamilies[style]=old.familyId;
    else delete p.currentFamilies[style];
   }
  }
 }
 return old;
}
export function hideShot(s,id) {const sh=s.shots.find(x=>x.id===id);if(!sh)return;sh.hidden=true;sh.hiddenAt=now();logAudit(s,'shot.hidden',{shotId:id,retainQualifyingContribution:sh.dialedIn});}
export function makeCurrent(s,shotId) {
 const sh=s.shots.find(x=>x.id===shotId);if(sh?.dialedIn!==true||!isDialed(sh.tasteScales)||sh.hidden)throw new Error('Choose a visible all-green shot.');
 // An old five-green marker does not certify unloggable imported measurements.
 // Keep original History/notes; a chosen Current must qualify as recipe evidence.
 if(!measuredRecipeShots([sh]).length)throw new Error('Choose a shot with valid recorded dose, yield and time.');
 const version=activeVersion(s);
 if(sh.setupVersionId!==version?.id)throw new Error('This is a reference from another setup. Log a successful shot here first.');
 // Keep original all-green imported history even if an explicitly recorded
 // grinder or temperature could not be entered today. Such a shot cannot
 // become the chosen Current recipe; missing legacy optionals remain eligible.
 if(sh.grindSetting!=null&&(!finite(sh.grindSetting)||sh.grindSetting<0||
    (finite(version.grinderMin)&&sh.grindSetting<version.grinderMin)||
    (finite(version.grinderMax)&&sh.grindSetting>version.grinderMax)))
  throw new Error('Choose a shot with a valid recorded grinder setting for this setup.');
 if(sh.tempC!=null&&!validRecordedTemperature(sh.tempC))
  throw new Error('Choose a shot with a valid recorded temperature.');
 // A historical all-green row must be physically possible on its ORIGINAL
 // grinder calibration, not only within today's active espresso range.
 // Preserve the original shot/notes even when it cannot become Current.
 if(!familyEvidenceShots(s,[sh]).length)
  throw new Error('Choose a shot with a valid recorded original grinder calibration.');
 // Do not store a phantom currentFamilies/favoriteShots key for malformed
 // imported all-green rows missing their historical recipe-family identity.
 if(typeof sh.familyId!=='string'||!sh.familyId.trim())throw new Error('Choose a shot with an assigned recipe family. The original history remains unchanged.');
 // A restored shot may refer to a missing family or one from another coffee/style.
 // Never create a phantom Current preference from a dangling identity.
 if(!s.families?.some(f=>f.id===sh.familyId&&f.coffeeId===sh.coffeeId&&f.style===sh.style))
  throw new Error('Choose a shot with a matching recorded recipe family. The original history remains unchanged.');
 const p=ensureCoffeeState(s,sh.coffeeId);p.currentFamilies[sh.style]=sh.familyId;p.favoriteShots[sh.familyId]=sh.id;p.style=sh.style;
 logAudit(s,'recipe.preferred',{coffeeId:sh.coffeeId,familyId:sh.familyId,shotId});
}
export function contributorWeight(n) {return n<=1?1:n===2?1.2:n<=4?1.4:n<=7?1.6:n<=12?1.8:2;}
export function communitySummary(shots) {
 // Only physically eligible measured dose/yield ratios can support a
 // contributor statistic. Reuse the already-approved Log Shot entry bounds;
 // ratio-only legacy helper rows need not contain a time measurement.
 // Keep malformed historical records and private notes untouched in History.
 const valid=shots.filter(s=>s.dialedIn===true&&isDialed(s.tasteScales)&&s.outlierReview!=='pending'&&
  finite(s.doseG)&&s.doseG>=CONFIG.bounds.doseG[0]&&s.doseG<=CONFIG.bounds.doseG[1]&&
  finite(s.yieldG)&&s.yieldG>=CONFIG.bounds.yieldG[0]&&s.yieldG<=CONFIG.bounds.yieldG[1]&&
  finite(s.yieldG/s.doseG));const users=new Map();
 for(const sh of valid){const id=sh.contributorId||'local_user';if(!users.has(id))users.set(id,[]);users.get(id).push(sh);}
 let total=0,sum=0;
 const contributors=[...users.values()].map(arr=>({center:stats(arr.map(s=>s.yieldG/s.doseG)).center,weight:contributorWeight(arr.length)}));
 const centers=contributors.map(x=>x.center),median=quantile(centers,.5),mad=quantile(centers.map(x=>Math.abs(x-median)),.5);
 for(const item of contributors){const value=contributors.length>=5?clamp(item.center,median-Math.max(.1,3*mad),median+Math.max(.1,3*mad)):item.center;sum+=value*item.weight;total+=item.weight;}
 return {shotCount:valid.length,contributors:users.size,ratio:total?sum/total:null,confirmed:users.size>=2,confidence:users.size<2?'Early Data':users.size<10?'Moderate Confidence':'Strong Confidence'};
}
