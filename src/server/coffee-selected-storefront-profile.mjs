// Current selected storefront profile evidence. No domain-specific allowlist.
import {coffeeHtmlAttributes,productMarkup} from './coffee-product-scope.mjs';
import {productCoffeeProse,NONCURRENT_COFFEE_PROSE} from './coffee-product-prose.mjs';
import {normalizeExplicitCoffeeTastingNotes,coffeeTastingNotesSubset,equivalentCoffeeTastingNotes} from './coffee-flavor-evidence.mjs';
import {coffeeIdentityKey} from './coffee-product-identity.mjs';
const key=coffeeIdentityKey;
const titleMatches=(a,b)=>!!key(a)&&key(a)===key(b);
const hasClass=(raw,token)=>String(coffeeHtmlAttributes(raw).class||'').split(/\s+/u).includes(token);
// One request-local reader: repeated source evidence queries must not reparse
// the same potentially large selected markup. Never retain data across requests.
export function createSelectedStorefrontProseReader(){
 const byCleaner=new Map();
 return (html,clean)=>{
  let byMarkup=byCleaner.get(clean);
  if(!byMarkup){byMarkup=new Map();byCleaner.set(clean,byMarkup);}
  if(!byMarkup.has(html))byMarkup.set(html,productCoffeeProse(html,clean));
  return byMarkup.get(html);
 };
}
const exactBlocks=(html,name,clean,readBlocks=productCoffeeProse)=>{
 const blocks=readBlocks(html,clean);
 const heads=blocks.filter(b=>b.tag==='h1');
 return heads.length&&heads.every(h=>titleMatches(h.text,name))?blocks:[];
};
// Exact selected H1, linked duplicate title, adjacent literal bullet profile,
// processing/origin roles and roast date. Never scan arbitrary hero bullets,
// another handle, related products or generic navigation.
export function selectedPurchaseHeaderNotes(html,{name,source_url,clean,readBlocks}={}){
 if(typeof html!=='string'||html.length>2_000_000||!name||typeof clean!=='function')return '';
 const page=productMarkup(html);
 const pattern=/<h1\b[^<>]{0,1500}>([\s\S]{1,1000}?)<\/h1>\s*<a\b([^<>]{1,1800})>\s*<h2\b[^<>]{0,1200}>([\s\S]{1,1000}?)<\/h2>\s*<\/a>\s*<div\b([^<>]{0,1000})>([^<>]{5,350})<\/div>\s*<div\b([^<>]{1,1200})>([^<>]{1,180})<\/div>\s*<div\b([^<>]{1,1200})>([^<>]{2,180})<\/div>\s*<h4\b([^<>]{1,1200})>([^<>]{3,180})<\/h4>/giu;
 const found=new Map();
 for(const m of page.matchAll(pattern)){
  if(!titleMatches(clean(m[1],200),name)||!titleMatches(clean(m[3],200),name)||
     !hasClass(m[2],'product__title')||!hasClass(m[6],'wash')||!hasClass(m[8],'origin')||
     !hasClass(m[10],'roasting__date')||!/^(?:Roasted On|Upcoming Roast)\s*:/iu.test(clean(m[11],180)))continue;
  try{
   const actual=new URL(source_url),linked=new URL(coffeeHtmlAttributes(m[2]).href,actual);
   if(linked.protocol!=='https:'||linked.host!==actual.host||linked.pathname.replace(/\/+$/,'')!==actual.pathname.replace(/\/+$/,''))continue;
  }catch{continue;}
  if(!exactBlocks(page,name,clean,readBlocks).length)return '';
  const parts=clean(m[5],350).split(/\s*[•·]\s*/u).filter(Boolean);
  if(parts.length<2||parts.length>6||parts.some(s=>!s||s.length>55||!normalizeExplicitCoffeeTastingNotes(s)))continue;
  const notes=normalizeExplicitCoffeeTastingNotes(parts.join(', '));
  if(notes)found.set(key(notes),notes);
 }
 return found.size===1?[...found.values()][0]:'';
}
// Recognize directly printed sensory terms, not predictions or ingredients.
// Each term is copied from an actual positive current-cup statement; no
// synonym inference or latent flavor mapping. Preserve the complete stage
// quotation as a separately qualified source fact.
const SENSORY=/\b(?:red fruits?|black fruits?|tropical fruits?|exotic fruits?|orange blossoms?|flower petals?|rose petals?|powdery violette|long jin tea|earl grey(?: tea)?|darjeeling(?: tea)?|ice tea|blackcurrants?|blueberries|blueberry|blackberries|blackberry|raspberries|raspberry|strawberries|strawberry|cranberries|cranberry|passion[ -]?fruit|jackfruit|persimmon|honeysuckle|chamomile|cascara|bergamote?|violette?|lychee|litchi|jasmine|jasmin|lavender|apricots?|peach(?:es)?|papaya|guava|mango|orange|lemon|cherry|cherries|grape|melon|tomato|linden|rose|honey|citrus|floral(?:ness)?|vegetal|chocolate|caramel|vanilla|almond|cocoa|pineapple|plum|pear|apple)\b/giu;
function literalTerms(text){
 const values=new Map();
 for(const sentence of String(text).split(/(?<=[.!?])\s+/u).slice(0,8)){
  if(NONCURRENT_COFFEE_PROSE.test(sentence)||/\b(?:should|would|might|could|probably|perhaps|predict|expect|when brewed|if|unless|in future|as it rests)\b/iu.test(sentence)||sentence.includes('?'))continue;
  for(const m of sentence.matchAll(SENSORY)){
   const value=m[0].toLowerCase();values.set(key(value),value);
  }
 }
 return [...values.values()];
}
export function selectedCoolingCupProfile(html,{name,clean,readBlocks}={}){
 if(typeof html!=='string'||html.length>2_000_000||!name||typeof clean!=='function')return null;
 const blocks=exactBlocks(html,name,clean,readBlocks);
 if(!blocks.length)return null;
 const own=blocks.filter(b=>!b.educational&&/^description$/iu.test(b.section));
 const staged=own.filter(b=>b.tag==='li'&&b.text.length<=550&&/^when\s+(?:hot|warm|cold)\b/iu.test(b.text));
 if(staged.length>=2&&staged.length<=3){
  const phases=staged.map(b=>b.text.match(/^when\s+(hot|warm|cold)\b\s*[:,]?\s*(.+)$/iu));
  if(phases.some(m=>!m)||phases[0][1].toLowerCase()!=='hot'||phases[1][1].toLowerCase()!=='warm'||
     (phases.length===3&&phases[2][1].toLowerCase()!=='cold'))return null;
  const all=new Map(),facts=[];
  for(const m of phases){
   const notes=literalTerms(m[2]);
   for(const value of notes)all.set(key(value),value);
   if(notes.length)facts.push({label:'Current selected '+m[1].toLowerCase()+' cup description',value:m[0]});
  }
  const value=normalizeExplicitCoffeeTastingNotes([...all.values()].join(', '));
  return value&&all.size>=2?{value,facts}:null;
 }
 // Actual current post-roast tasting, NOT the subsequent predicted changes
 // as the coffee rests. Require a direct own Description and exact H1.
 const found=new Map();
 for(const b of own.filter(b=>b.tag==='p')){
  for(const m of b.text.matchAll(/(?:^|[.!?]\s+)A few hours after roasting,\s+it tastes(?:\s+a bit of)?\s+([^.!?]{3,160})[.!?]?/giu)){
   const value=normalizeExplicitCoffeeTastingNotes(m[1]);
   if(value)found.set(key(value),{value,facts:[{label:'Current selected post-roast tasting',value:m[0].trim()}]});
  }
 }
 return found.size===1?[...found.values()][0]:null;
}
// An actual selected page title explicitly names the merchant. Hostname is
// corroboration, not a source of names. Exact selected H1 and title suffix
// are mandatory; do not replace arbitrary vendor/producer identities.
export function selectedTitleMerchant({html,name,source_url,siteName='',current='',notes='',clean,readBlocks}={}){
 if(typeof html!=='string'||html.length>2_000_000||!name||typeof clean!=='function')return '';
 const title=clean(html.match(/<title\b[^<>]{0,1800}>([\s\S]{1,500}?)<\/title>/iu)?.[1]||'',500);
 const pieces=title.split(/\s+[-–—|]\s+/u),merchant=pieces.at(-1);
 if(pieces.length<2||!titleMatches(pieces.slice(0,-1).join(' '),name)||!/\b(?:coffee|roasters?|roastery|roasting|caf[eé])(?:\b|$)/iu.test(merchant)||merchant.length>120)return '';
 try{
  const host=new URL(source_url).hostname.split('.').slice(0,-1).map(key);
  const full=key(merchant),stem=key(merchant.replace(/\s+(?:coffee|roasters?|roastery|roasting|caf[eé])$/iu,''));
  if(!host.some(p=>p===full||p.length>=5&&p===stem))return '';
 }catch{return '';}
 if(!exactBlocks(html,name,clean,readBlocks).length)return '';
 if(!current)return merchant;
 // A comma-delimited sensory string is demonstrably not a roaster only
 // when it matches/contains that same selected coffee's direct note list
 // and independently printed site identity agrees with the title.
 if(siteName&&titleMatches(siteName,merchant)&&current.split(',').length>=2&&notes&&
   (equivalentCoffeeTastingNotes(current,notes)||coffeeTastingNotesSubset(notes,current)))return merchant;
 return '';
}
// A complete selected blend of washed coffees is not merely a washed
// component. Do not infer the method from an origin, or overwrite a prior
// incompatible method. Require grammatical subject of the chosen blend.
export function selectedAllWashedBlend(html,{name,clean,readBlocks}={}){
 if(!/\b(?:blend|drip)\b/iu.test(name||''))return '';
 const found=new Set();
 for(const b of exactBlocks(html,name,clean,readBlocks)){
  if(!['p','li'].includes(b.tag)||b.educational||b.text.length>800||NONCURRENT_COFFEE_PROSE.test(b.text))continue;
  const m=b.text.match(/(?:^|[.!?,]\s+)([^.!?,]{3,100}?)\s+is\s+a\s+(?:harmonious\s+)?blend of washed\s+(?:[\p{L}\p{M}-]+\s+){0,4}coffees\b/iu);
  if(m&&titleMatches(m[1].trim(),name))found.add(m[0].trim());
 }
 return found.size===1?[...found][0]:'';
}
export function selectedCurrentWaterRemoval(html,{name,clean,readBlocks}={}){
 if(!/\bdecaf(?:feinated)?\b/iu.test(name||'')||/\b(?:half|partial|semi)[ -]?(?:caf|decaf)\b/iu.test(name))return [];
 const found=new Set();
 for(const b of exactBlocks(html,name,clean,readBlocks)){
  if(b.tag!=='p'||b.educational||b.text.length>900||NONCURRENT_COFFEE_PROSE.test(b.text))continue;
  const m=b.text.match(/^(?:This|Our)\s+decaf(?:feinated)?\s+(?:blend|coffee)\b[^.!?]{0,120}[.!?]\s+(Using the (?:chemical-free\s+)?(?:Swiss|Mountain)\s+Water\s*[®™]?\s+Process,\s+(?:\d{1,3}(?:\.\d+)?%\s+of\s+)?(?:the\s+)?caffeine\s+is\s+removed\b[^.!?]{0,160}[.!?]?)/iu);
  if(m)found.add(m[1]);
 }
 return [...found].slice(0,4);
}

// Exact selected short and main description expressly identify opposed green
// processing methods. Keep both claims for review, not a guessed winner.
// Only direct "Whole beans from ... [method] [cultivar]" claims qualify;
// education, blend components, and descriptions of different coffees do not.
export function selectedShortLongProcessConflict(html,{name,clean,readBlocks}={}){
 const blocks=exactBlocks(html,name,clean,readBlocks);
 const short=new Map(),long=new Map();
 const pattern=/^Whole beans from [^.!?]{2,190}?,\s*(?:a\s+)?(washed|natural|honey)(?:\s+processed)?\s+(?:geisha|gesha|bourbon|chiroso|heirloom|typica|caturra)\b/iu;
 const main=/^Whole beans from [^.!?]{2,190}[.!?]\s*It is a\s+(washed|natural|honey)\s+processed\s+(?:geisha|gesha|bourbon|chiroso|heirloom|typica|caturra)\b/iu;
 for(const b of blocks){
  if(b.tag!=='p'||b.educational||b.text.length>650||NONCURRENT_COFFEE_PROSE.test(b.text))continue;
  if(!b.section){
   const m=b.text.match(pattern);
   if(m)short.set(m[1].toLowerCase(),m[0]);
  }else if(/^description$/iu.test(b.section)){
   const m=b.text.match(main);
   if(m)long.set(m[1].toLowerCase(),m[0]);
  }
 }
 if(short.size!==1||long.size!==1)return null;
 const [s]=short,[l]=long;
 return s[0]!==l[0]?[{method:s[0],quote:s[1],label:'Selected short description'},{method:l[0],quote:l[1],label:'Selected main description'}]:null;
}
// A numeric cultivar is a more specific literal current claim than a broad
// heirloom category, not an inference of cultivar ancestry or a new origin.
export function selectedCurrentNumberedCultivar(html,{name,clean,readBlocks}={}){
 const found=new Map();
 for(const b of exactBlocks(html,name,clean,readBlocks)){
  if(b.tag!=='p'||b.educational||!/^description$/iu.test(b.section)||b.text.length>900||NONCURRENT_COFFEE_PROSE.test(b.text))continue;
  const m=b.text.match(/^Whole beans from [^.!?]{2,190}[,.!?]\s*It is a\s+(\d{4,6})\s+variety\s+(?:natural|washed|honey)\s+processed\b/iu);
  if(m)found.set(m[1],m[0]);
 }
 return found.size===1?{value:[...found.keys()][0],quote:[...found.values()][0]}:null;
}
// A roaster can quote a named reserve lot's cup profile; bind the number to
// the exact selected H1. A different quoted lot or generic educational
// description cannot supply the tasting list.
export function selectedNumberedReserveNotes(html,{name,clean,readBlocks}={}){
 const title=String(name||'').match(/\breserve\b[^.!?]{0,40}\b(\d{1,3})$/iu);
 if(!title)return null;
 const found=new Map();
 for(const b of exactBlocks(html,name,clean,readBlocks)){
  if(b.tag!=='p'||b.educational||!/^description$/iu.test(b.section)||b.text.length>1000)continue;
  const m=b.text.match(/^[A-Z]{1,5}\d{1,3}\s+[–—-]\s+(?:Grand\s+)?Reserve\s+No\.?\s*(\d{1,3})\s+[–—-][^.!?]{5,200}[.!?]\s*The cup opens with notes of\s+([^.!?]{3,160}?),\s*supported by\b/iu);
  if(!m||m[1]!==title[1])continue;
  const value=normalizeExplicitCoffeeTastingNotes(m[2]);
  if(value)found.set(key(value),{value,quote:m[0]});
 }
 return found.size===1?[...found.values()][0]:null;
}
// Exact selected current growing roles, not exporters, unnamed families,
// farm managers in general or the source's account of a different coffee.
export function selectedDirectGrower(html,{name,clean,readBlocks}={}){
 const own=exactBlocks(html,name,clean,readBlocks).filter(b=>['p','div','span'].includes(b.tag)&&!b.educational&&b.text.length<=1500&&
   (key(b.section)===key(name)||/^description$/iu.test(b.section)||!b.section));
 const found=new Map(),antecedents=new Map();
 const person="([\\p{Lu}][\\p{L}\\p{M}'’-]{1,40}(?:\\s+[\\p{Lu}][\\p{L}\\p{M}'’-]{1,40}){1,4})";
 const direct=[
  new RegExp('^Producer '+person+' manages [^.!?]{3,140},\\s+(?:a|an)\\s+[^.!?]{0,80}\\bfarm\\b','u'),
  new RegExp('^'+person+' produced this coffee on (?:his|her|their) (?:family )?farm\\b','u'),
  new RegExp('(?:^|[.!?]\\s+)For the past (?:one|two|three|four|five|six|seven|eight|nine|ten|\\d+) years?,\\s+'+person+' has been spearheading the growing effort which resulted in this (?:beautiful )?coffee\\b','u')
 ];
 for(const b of own){
  for(const re of direct){
   const m=b.text.match(re);
   if(m)found.set(key(m[1]),{value:m[1],quote:m[0]});
  }
  const m=b.text.match(new RegExp('(?:^|\\s)'+person+' harvests (?:his|her|their) coffee\\b','u'));
  if(m){
   const words=m[1].trim().split(/\s+/u);
   if(words.length>=2)antecedents.set(key(words[0]),{value:m[1],quote:m[0]});
  }
 }
 for(const b of own){
  const m=b.text.match(/^([\p{Lu}][\p{L}\p{M}'’-]{1,40}) grew this (?:coffee|geisha|gesha|bourbon|lot|variety) at (?:his|her|their) farm\b/u);
  const prior=m?antecedents.get(key(m[1])):null;
  if(prior)found.set(key(prior.value),{value:prior.value,quote:prior.quote+'; '+m[0]});
 }
 return found.size===1?[...found.values()][0]:null;
}
