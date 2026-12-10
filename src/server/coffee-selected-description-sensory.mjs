// Exact selected-product description notes supplement a shorter printed profile.
// Never use meta/SEO, related products, alternatives, preparation or guessed notes.
import {productCoffeeProse,NONCURRENT_COFFEE_PROSE} from './coffee-product-prose.mjs';
import {removeElements} from '../../supabase/functions/_shared/html-scan.mjs';
import {normalizeExplicitCoffeeTastingNotes} from './coffee-flavor-evidence.mjs';
const fold=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 .replace(/[^a-z0-9]+/g,' ').trim();
const unavailable=/\b(?:another|other|unrelated|previous|previously|former|formerly|historically|last year|used to|typically|usually|hypothetical|might|could|would|if|unless|when|only when|depending|alternative|instead|roast-specific|milk|creamer|syrup|prepared|brewed|served|added|mixed|cooled|heated)\b/i;
export function refineSelectedDescriptionSensory(html,{clean,notes}={}){
 if(typeof html!=='string'||html.length>2_000_000||typeof clean!=='function'||
  typeof notes!=='string'||notes.length<8||notes.length>300)return '';
 const blocks=productCoffeeProse(html,clean);
 const headings=blocks.filter(b=>b.tag==='h1'&&!b.educational);
 if(headings.length!==1||!headings[0].text||headings[0].text.length>180)return '';
 const parts=notes.split(/\s*(?:,|&|[•·;|]|\band\b)\s*/i).map(s=>s.trim()).filter(Boolean);
 if(parts.length<2||parts.length>8||parts.some(x=>!normalizeExplicitCoffeeTastingNotes(x)))return '';
 // The direct source must expressly mark the chosen product's description.
 // No arbitrary product JSON, recommendations, general story or hidden SEO.
 const descriptions=blocks.filter(b=>b.tag==='p'&&!b.educational&&
  ( /^description\s*:/i.test(b.text)||/^description$/i.test(b.section.trim()))&&
  b.text.length<1600&&!unavailable.test(b.section));
 if(descriptions.length!==1)return '';
 const paragraph=descriptions[0].text.replace(/^description\s*:\s*/i,'');
 if(!paragraph||/\b(?:as a (?:light|dark|medium)[ -]?roast|different (?:profiles?|roasts?)|either roast)\b/i.test(paragraph))return '';
 const found=new Map(),sourceSentences=paragraph.split(/(?<=[.!?])\s+/u).slice(0,16);
 let anchor=false;
 for(const sentence of sourceSentences){
  if(sentence.length>520||unavailable.test(sentence)||NONCURRENT_COFFEE_PROSE.test(sentence))continue;
  for(const match of sentence.matchAll(/\bnotes?\s+of\s+([^.!?;]{2,180})/gi)){
   const literal=match[1].split(/\s+(?:alongside|followed by|which|that|with|on the|mentioned|described)\b|,\s*(?:but|however)\b/i)[0]
    .replace(/\s+and\s+a\s+touch\s+of\s+.*$/i,'').replace(/[,\s]+$/,'').trim();
   if(!literal||literal.length>115)continue;
   const candidates=literal.split(/\s+(?:and|&)\s+/i).map(x=>x.trim()).filter(Boolean);
   if(candidates.length<1||candidates.length>3)continue;
   const parsed=candidates.map(x=>normalizeExplicitCoffeeTastingNotes(x));
   if(parsed.some(x=>!x||x.length>52||x.split(/\s+/).length>5||
      /\b(?:body|mouthfeel|acidity|finish|flavor|flavour|sweetness|coffee|beans?|notes?)\b/i.test(x)))continue;
   for(const phrase of parsed){
    const key=fold(phrase);
    if(parts.some(part=>fold(part)===key))anchor=true;
    else found.set(key,phrase);
   }
  }
 }
 // At least one word-identical selected labeled descriptor must corroborate
 // the direct description, and at most four additional literal notes are safe.
 if(!anchor||found.size<1||found.size>4)return '';
 const augmented=[...parts,...found.values()].join(', ');
 return normalizeExplicitCoffeeTastingNotes(augmented)||'';
}


// Keep one literal, unconditional flavor finish printed with the already
// selected coffee's full note list in its own current product paragraph.
export function refineSelectedCurrentLiteralFinish(html,{clean,notes}={}){
 if(typeof html!=='string'||html.length>2_000_000||typeof clean!=='function'||
  typeof notes!=='string'||notes.length<8||notes.length>300)return '';
 const blocks=productCoffeeProse(html,clean);
 const headings=blocks.filter(b=>b.tag==='h1'&&!b.educational);
 if(headings.length!==1||!headings[0].text||headings[0].text.length>180)return '';
 const parts=notes.split(/\s*(?:,|&|[•·;|]|\band\b)\s*/i).map(x=>x.trim()).filter(Boolean);
 if(parts.length<2||parts.length>8||parts.some(x=>!normalizeExplicitCoffeeTastingNotes(x)))return '';
 const hits=new Set();
 for(const block of blocks){
  if(block.tag!=='p'||block.educational||unavailable.test(block.section)||
   block.text.length<22||block.text.length>650||unavailable.test(block.text)||
   NONCURRENT_COFFEE_PROSE.test(block.text))continue;
  // Every canonical note must occur within this one selected paragraph;
  // unbound SEO, related products and other coffees cannot supply a finish.
  const owned=fold(block.text);
  if(!parts.every(part=>owned.includes(fold(part))))continue;
  for(const sentence of block.text.split(/(?<=[.!?])\s+/u).slice(0,12)){
   if(sentence.length>500)continue;
   const match=sentence.match(/(?:^|;)\s*([^;.!?]{3,105}\bnotes?)\s+with\s+(?:a|an)\s+([\p{L}\p{M}]+(?:[ -][\p{L}\p{M}]+){0,3})\s+finish[.!?]?$/iu);
   // Only one exact selected paragraph/sentence may supply a direct flavor finish.
   // Unrelated roast, prior lot, meta, and conditional milk remain excluded.
   const literalFinish=match?.[2]||(
    parts.every(part=>fold(sentence).includes(fold(part)))?
     sentence.match(/\b(?:balanced|rounded)\s+by\s+a\s+(?:(?:smooth|clean|bright|sweet|long|lingering|delicate)\s+)?finish\s+of\s+([\p{L}\p{M}]+(?:[ -][\p{L}\p{M}]+){0,3})(?=[.!?]|$)/iu)?.[1]:'');
   if(!literalFinish)continue;
   const finish=literalFinish.trim();
   if(/^(?:clean|smooth|bright|dry|long|short|pleasant|balanced|crisp|lingering|lasting|full|round|complex|delicate|fresh|soft|bold)$/i.test(finish)||
    /\b(?:body|mouthfeel|acidity|roast|process|brewed|served|milk|creamer|syrup|added|mixed|coffee|beans?)\b/i.test(finish)||
    parts.some(part=>fold(part)===fold(finish))||
    !normalizeExplicitCoffeeTastingNotes(finish))continue;
   hits.add(finish);
  }
 }
 if(hits.size!==1)return '';
 return normalizeExplicitCoffeeTastingNotes([...parts,...hits].join(', '))||'';
}



// Preserve a literal coordinated finish only when the selected coffee's
// current paragraph repeats accepted tasting notes in the very same sentence.
// Never use SEO, review, siblings, prior releases or conditional milk serving.
export function refineSelectedCurrentCoordinatedFinish(html,{clean,notes}={}){
 if(typeof html!=='string'||html.length>2_000_000||typeof clean!=='function'||
    typeof notes!=='string'||notes.length<6||notes.length>180)return '';
 const current=removeElements(html,['script','style','noscript','template','nav','aside','footer','header']);
 const blocks=productCoffeeProse(current,clean);
 const headings=blocks.filter(b=>b.tag==='h1'&&!b.educational);
 if(headings.length!==1||!headings[0].text||headings[0].text.length>180)return '';
 const title=fold(headings[0].text);
 const sections=/^(?:description|product description|coffee description|about this coffee|about the coffee|about coffee|the coffee|coffee details|overview)$/u;
 const forbidden=/\b(?:another|other|previous(?:ly)?|former(?:ly)?|historical(?:ly)?|hypothetical|might|could|would|if|unless|depending|alternative|instead|milk|creamer|syrup|prepared|brewed|served|added|mixed|cooled|heated|with cream)\b/iu;
 const found=new Set();
 for(const block of blocks){
  if(block.tag!=='p'||block.educational||block.text.length<45||
     block.text.length>1000||NONCURRENT_COFFEE_PROSE.test(block.text))continue;
  const section=fold(block.section);
  if(section&&section!==title&&!sections.test(section))continue;
  for(const sentence of block.text.split(/(?<=[.!?])\s+/u).slice(0,12)){
   if(sentence.length<45||sentence.length>550||forbidden.test(sentence)||
      !fold(sentence).includes(fold(notes)))continue;
   const match=sentence.match(/\bnotes?\b[^.!?]{0,200}?\b(?:creating|leaving|resulting\s+in)\s+(?:an?\s+)?(malty|nutty|chocolatey|chocolaty|fruity|floral|citrusy)\s+and\s+([\p{L}\p{M}]{3,32})\s+finish\b/iu);
   if(!match)continue;
   const end=match[2];
   if(!/(?:berry|chocolate|cocoa|caramel|vanilla|citrus|cherry|apple|peach|pear|plum|orange|lemon|lime|honey|toffee|hazelnut|almond|grape|mango|guava|papaya|nougat|molasses|jasmine|tea|cinnamon|clove|pineapple|melon)$/iu.test(end))continue;
   if(!normalizeExplicitCoffeeTastingNotes(match[1])||!normalizeExplicitCoffeeTastingNotes(end))continue;
   const value=normalizeExplicitCoffeeTastingNotes([notes,match[1],end].join(', '));
   if(value)found.add(value);
  }
 }
 return found.size===1?[...found][0]:'';
}

// Exact selected-product additional literal prose: review context, NOT a
// replacement for an independent, stronger printed Flavor/Notes label.
export function selectedCoffeeSupplementalTastingProse(html,{clean,notes}={}){
 if(typeof html!=='string'||html.length>2_000_000||typeof clean!=='function'||
  typeof notes!=='string'||notes.length<8||notes.length>300)return '';
 const blocks=productCoffeeProse(html,clean);
 const h1=blocks.filter(x=>x.tag==='h1'&&!x.educational);
 if(h1.length!==1||!h1[0].text||h1[0].text.length>180)return '';
 const canonical=notes.split(/\s*(?:,|&|[•·;|]|\band\b)\s*/iu).map(x=>x.trim()).filter(Boolean);
 if(canonical.length<2||canonical.length>8)return '';
 const candidates=[];
 for(const block of blocks){
  if(block.tag!=='p'||block.educational||block.text.length<25||block.text.length>1100||
   unavailable.test(block.section)||NONCURRENT_COFFEE_PROSE.test(block.text))continue;
  for(const sentence of block.text.split(/(?<=[.!?])\s+/u).slice(0,14)){
   if(sentence.length>350||unavailable.test(sentence)||NONCURRENT_COFFEE_PROSE.test(sentence))continue;
   const hit=sentence.match(/\b(?:the|its|this coffee['’]s?)\s+taste\s+(?:has|offers|features|shows)\s+(?:a\s+)?(?:tones?|notes?)\s+of\s+([^.!?;]{8,140})/iu);
   if(!hit)continue;
   const raw=hit[1].trim().replace(/\s+(?:tones?|notes?)$/iu,'');
   const terms=raw.split(/\s+along\s+with\s+|,\s*|\s+and\s+/iu).map(s=>s.trim()).filter(Boolean);
   if(terms.length<2||terms.length>6||terms.some(s=>s.length>36||s.split(/\s+/u).length>3||
    /\b(?:body|acidity|finish|roast|process|producer|farm|coffee|tea|milk|syrup|flavor|sweetness|mouthfeel)\b/iu.test(s)))continue;
   const value=normalizeExplicitCoffeeTastingNotes(terms.join(', '));
   if(!value||terms.some(s=>canonical.some(c=>fold(s)===fold(c))))continue;
   candidates.push(value);
  }
 }
 // Two nonidentical extra descriptions are not one unambiguous context list.
 return candidates.length===1?candidates[0]:'';
}


// A chosen current product can state a distinct, intrinsic flavor base
// coordinated with its ALREADY accepted two-or-more selected notes.
// "Milk chocolate" is a chocolate tasting note, not "coffee with milk".
// Require a single selected H1, one literal current paragraph, identical
// already accepted suffix notes, and no alternate/related/conditional source.
export function refineSelectedCurrentFlavorBase(html,{clean,notes}={}){
 if(typeof html!=='string'||html.length>2_000_000||typeof clean!=='function'||
    typeof notes!=='string'||notes.length<8||notes.length>300)return '';
 const blocks=productCoffeeProse(html,clean);
 const headings=blocks.filter(x=>x.tag==='h1'&&!x.educational);
 if(headings.length!==1||!headings[0].text||headings[0].text.length>180)return '';
 const selectedSection=fold(headings[0].text);
 const allowedProductSection=/^(?:product info|product information|product description|description|coffee description|about the coffee|about this coffee|about coffee|coffee details|details|coffee notes|tasting notes|flavor notes|flavour notes|flavor profile|flavour profile|coffee profile|the coffee|specifications|overview|coffee information)$/u;
 const parts=notes.split(/\s*(?:,|&|[•·;|]|\band\b)\s*/iu).map(s=>s.trim()).filter(Boolean);
 if(parts.length<2||parts.length>7||parts.some(s=>!normalizeExplicitCoffeeTastingNotes(s)))return '';
 const candidates=new Set();
 for(const block of blocks){
  if(block.tag!=='p'||block.educational||block.text.length<45||block.text.length>900||
     unavailable.test(block.section)||NONCURRENT_COFFEE_PROSE.test(block.section))continue;
  // Do not read a similarly worded sibling product paragraph after its own
  // product heading. Empty, selected H1 or bounded generic details are eligible.
  const section=fold(block.section);
  if(section&&section!==selectedSection&&!allowedProductSection.test(section))continue;
  for(const sentence of block.text.split(/(?<=[.!?])\s+/u).slice(0,14)){
   if(sentence.length>450||NONCURRENT_COFFEE_PROSE.test(sentence)||
      /\b(?:served|prepared|brewed|mixed|added|with milk\b|with cream\b|if|when|only when|depending|alternatively|hypothetical|previously|formerly|historically|different|another|other coffees?)\b/iu.test(sentence))continue;
   const match=sentence.match(/^(?:Its|This coffee['’]s)\s+([\p{L}\p{M}][\p{L}\p{M} -]{2,52}?)\s+base\s+is\s+complemented\s+with\s+notes\s+of\s+([^.!?;]{5,175})[.!?]?$/iu);
   if(!match)continue;
   const base=match[1].trim();
   // A sensory base requires a named literal flavor substance, not a roast,
   // mouthfeel, texture, milk service, generic "sweetness", or provenance.
   if(!/\b(?:chocolate|cocoa|cacao|caramel|toffee|hazelnut|almond|nougat|praline|vanilla|berry|cherry|fruit)\b/iu.test(base)||
      /\b(?:body|acidity|mouthfeel|finish|roast|brewing|brewed|served|with milk|coffee|beans?|texture|milk foam|creaminess|sweetness|processing)\b/iu.test(base))continue;
   const tail=match[2].replace(/,\s*(?:culminating|ending|resulting|leading)\b.*$/iu,'').trim();
   const printed=tail.split(/\s*(?:,|&|[•·;|]|\band\b)\s*/iu).map(s=>s.trim()).filter(Boolean);
   if(printed.length!==parts.length||printed.some(p=>!normalizeExplicitCoffeeTastingNotes(p))||
      !parts.every(p=>printed.some(t=>fold(t)===fold(p))))continue;
   if(parts.some(p=>fold(p)===fold(base)))continue;
   const complete=normalizeExplicitCoffeeTastingNotes([base,...parts].join(', '));
   if(complete)candidates.add(complete);
  }
 }
 return candidates.size===1?[...candidates][0]:'';
}



// A current chosen coffee can give a single literal sensory arc instead of a
// separate Tasting Notes caption: "floral aroma ... notes of A and B ...
// finishing with a hint of C". Only augment an existing direct two-note
// extraction when the *same* unqualified selected-product sentence repeats
// both accepted notes. Stronger printed lists and structured fields remain
// controlling at the call site; this helper never reads SEO or another coffee.
export function refineSelectedCurrentSensoryArc(html,{clean,notes}={}){
 if(typeof html!=='string'||html.length>2_000_000||typeof clean!=='function'||
    typeof notes!=='string'||notes.length<8||notes.length>220)return '';
 const selectedHtml=removeElements(html,['script','style','noscript','template','nav','aside','footer','header','select']);
 const blocks=productCoffeeProse(selectedHtml,clean);
 const headings=blocks.filter(b=>b.tag==='h1'&&!b.educational);
 if(headings.length!==1||!headings[0].text||headings[0].text.length>180)return '';
 const title=fold(headings[0].text);
 const allowed=/^(?:product info|product information|product description|description|coffee description|about the coffee|about this coffee|coffee details|details|coffee notes|tasting notes|flavor notes|flavour notes|coffee profile|overview)$/u;
 const parts=notes.split(/\s*(?:,|&|[•·;|]|\band\b)\s*/iu).map(x=>x.trim()).filter(Boolean);
 if(parts.length<2||parts.length>6||parts.some(x=>!normalizeExplicitCoffeeTastingNotes(x)))return '';
 const found=new Set();
 for(const block of blocks){
  if(block.tag!=='p'||block.educational||block.text.length<60||block.text.length>850||
     unavailable.test(block.section)||unavailable.test(block.text)||
     NONCURRENT_COFFEE_PROSE.test(block.text))continue;
  const section=fold(block.section);
  if(section&&section!==title&&!allowed.test(section))continue;
  for(const sentence of block.text.split(/(?<=[.!?])\s+/u).slice(0,12)){
   if(sentence.length>500||unavailable.test(sentence)||NONCURRENT_COFFEE_PROSE.test(sentence))continue;
   const arc=sentence.match(/\bwith\s+(?:an?\s+)?(?:(?:delicate|subtle|bright|gentle|distinct|pronounced)\s+)?(floral|jasmine|citrus|chocolate|vanilla|nutty)\s+aroma\s*,\s*(?:it|this coffee|the cup)\s+(?:reveals?|offers?|presents?|has|shows?)\s+notes?\s+of\s+([^.!?;,]{5,120}?)\s*,\s*finishing\s+with\s+(?:an?\s+)?(?:(?:soft|subtle|gentle|lingering|long)\s+)?(?:hint|note)\s+of\s+(vanilla|caramel|chocolate|cocoa|honey|toffee|jasmine|almond|hazelnut|citrus|cinnamon|orange|lemon|lime|peach|cherry|apple|berry|plum|grape|nougat|molasses|apricot)(?=[.!?]|$)/iu);
   if(!arc||fold(arc[2])!==fold(parts.join(' and ')))continue;
   const extras=[arc[1],arc[3]];
   if(extras.some(x=>parts.some(p=>fold(p)===fold(x)))||fold(extras[0])===fold(extras[1]))continue;
   const complete=normalizeExplicitCoffeeTastingNotes([extras[0],...parts,extras[1]].join(', '));
   if(complete)found.add(complete);
  }
 }
 // Multiple nonidentical selected narratives are a dispute, not an autofill.
 return found.size===1?[...found][0]:'';
}

// A present selected product sometimes says "we are tasting A and B with a C
// note" rather than "notes of A, B, C". The lower-ranked narrative extractor
// conservatively stops at "with a/an", dropping a literal third descriptor.
// Add one exact printed descriptor only when the same unqualified selected
// paragraph repeats ALL already accepted notes and there is one H1. No
// roaster-specific exceptions, meta, sibling products or guessed profiles.
export function refineSelectedCurrentTrailingFlavorNote(html,{clean,notes}={}){
 if(typeof html!=='string'||html.length>2_000_000||typeof clean!=='function'||
    typeof notes!=='string'||notes.length<8||notes.length>300)return '';
 // The shared product scope can still contain sibling <aside> and recommendation
 // furniture; remove those areas BEFORE collecting any current-note paragraph.
 const current=removeElements(html,['script','style','noscript','template','nav','aside','footer']);
 const blocks=productCoffeeProse(current,clean);
 const headings=blocks.filter(b=>b.tag==='h1'&&!b.educational);
 if(headings.length!==1||!headings[0].text||headings[0].text.length>180)return '';
 const selected=fold(headings[0].text);
 const allowed=/^(?:product info|product information|product description|description|coffee description|about the coffee|about this coffee|coffee details|details|coffee notes|tasting notes|flavor notes|flavour notes|coffee profile|overview)$/u;
 const parts=notes.split(/\s*(?:,|&|[•·;|]|\band\b)\s*/iu).map(s=>s.trim()).filter(Boolean);
 if(parts.length<2||parts.length>6||parts.some(p=>!normalizeExplicitCoffeeTastingNotes(p)))return '';
 const found=new Set();
 for(const block of blocks){
  if(block.tag!=='p'||block.educational||block.text.length<32||block.text.length>650||
     unavailable.test(block.section)||NONCURRENT_COFFEE_PROSE.test(block.text))continue;
  const section=fold(block.section);
  if(section&&section!==selected&&!allowed.test(section))continue;
  for(const sentence of block.text.split(/(?<=[.!?])\s+/u).slice(0,12)){
   if(sentence.length>450||unavailable.test(sentence)||NONCURRENT_COFFEE_PROSE.test(sentence))continue;
   const match=sentence.match(/^(?:In this (?:coffee|cup)\s+)?we(?:['’]re| are)\s+tasting\s+(.{5,155}?)\s+with\s+(?:a|an)\s+([\p{L}\p{M}][\p{L}\p{M} -]{2,55}?)\s+(?:tasting\s+|flavou?r\s+)?note(?:\s+that\s+[^.!?]{1,110})?[.!?]?$/iu);
   if(!match||fold(match[1])!==fold(parts.join(' and ')))continue;
   const extra=match[2].trim();
   if(extra.split(/\s+/u).length>3||
      /\b(?:body|mouthfeel|acidity|finish|flavou?r|roast|process|coffee|beans?|prepared|brew|milk|cream|clean|smooth|pleasant|delicate|lingering|bright|sweet)\b/iu.test(extra)||
      !/\b(?:bitters?|chocolate|cocoa|cacao|caramel|toffee|hazelnut|almond|vanilla|plum|cherry|orange|citrus|lemon|lime|apple|peach|pear|berry|berries|jasmine|floral|florals|grape|honey|nutmeg|clove|cinnamon|mango|melon|fruit|praline|nougat)\b/iu.test(extra)||
      parts.some(p=>fold(p)===fold(extra))||
      !normalizeExplicitCoffeeTastingNotes(extra))continue;
   const augmented=normalizeExplicitCoffeeTastingNotes([...parts,extra].join(', '));
   if(augmented)found.add(augmented);
  }
 }
 return found.size===1?[...found][0]:'';
}


// Direct current selected-product prose can state a literal tasting substance
// as an "overtone", while a sitewide roast tutorial supplies lower-ranked
// general espresso notes. Accept only ONE self-describing selected coffee
// paragraph under the matching product's "About" section. Never borrow a
// generic roast guide, another product, SEO, historical or conditional prose.
export function selectedCurrentProductOvertone(html,{clean}={}){
 if(typeof html!=='string'||html.length>2_000_000||typeof clean!=='function')return null;
 const scoped=removeElements(html,['script','style','noscript','template','nav','aside','footer','header','select']);
 const blocks=productCoffeeProse(scoped,clean);
 const h1=blocks.filter(b=>b.tag==='h1'&&!b.educational);
 if(h1.length!==1||h1[0].text.length>180)return null;
 const selected=fold(h1[0].text).replace(/\s+\d+(?:\.\d+)?\s*(?:oz|lb|lbs|g|kg)$/u,'');
 if(selected.length<8)return null;
 const hits=[];
 for(const block of blocks){
  if(block.tag!=='p'||block.educational||block.text.length<65||block.text.length>600||
    unavailable.test(block.text)||unavailable.test(block.section)||
    NONCURRENT_COFFEE_PROSE.test(block.text))continue;
  const section=fold(block.section).replace(/^about (?:our|the|this) /u,'');
  if(!section||!(section===selected||section.startsWith(selected+' ')||selected.startsWith(section+' ')))continue;
  for(const sentence of block.text.split(/(?<=[.!?])\s+/u).slice(0,8)){
   if(sentence.length>420||unavailable.test(sentence)||NONCURRENT_COFFEE_PROSE.test(sentence))continue;
   const m=sentence.match(/\b(?:our|the|this)\s+[^.!?]{3,90}?\bcoffee\s+is\s+an?\s+(?:light|medium(?:[ -]dark)?|dark)\s+roast\b[^.!?]{0,180}?\b(?:noticeable|distinct|pronounced|clear)\s+(chocolate|cocoa|caramel|toffee|vanilla|hazelnut|almond|citrus|cherry|berry)\s+overtones\b/iu);
   if(!m)continue;
   const value=normalizeExplicitCoffeeTastingNotes(m[1]);
   if(value)hits.push({value,section:block.section,quote:sentence.slice(0,300)});
  }
 }
 // If the selected product offers multiple such descriptions, keep them for
 // review rather than silently choosing the first or a merged profile.
 return hits.length===1?hits[0]:null;
}


// One unconditional, current selected paragraph can print one additional
// intrinsic flavor after repeating two already accepted labeled notes.
// Retain literal evidence for Source Review ONLY, never canonical autofill.
export function selectedCurrentNarrativeAdditionalTastingNote(html,{clean,notes}={}){
 if(typeof html!=='string'||html.length>2_000_000||typeof clean!=='function'||
  typeof notes!=='string'||notes.length<8||notes.length>300)return '';
 const blocks=productCoffeeProse(html,clean);
 const heads=blocks.filter(b=>b.tag==='h1'&&!b.educational);
 if(heads.length!==1||!heads[0].text||heads[0].text.length>180)return '';
 const accepted=notes.split(/\s*(?:,|&|[•·;|]|\band\b)\s*/iu).map(s=>s.trim()).filter(Boolean);
 if(accepted.length<2||accepted.length>8)return '';
 const found=new Set();
 for(const block of blocks){
  if(block.tag!=='p'||block.educational||block.text.length<40||block.text.length>1050||
   unavailable.test(block.section)||NONCURRENT_COFFEE_PROSE.test(block.section))continue;
  for(const sentence of block.text.split(/(?<=[.!?])\s+/u).slice(0,12)){
   if(sentence.length<35||sentence.length>520||unavailable.test(sentence)||
    NONCURRENT_COFFEE_PROSE.test(sentence))continue;
   const match=sentence.match(/\b(?:layered|paired|rounded(?:\s+out)?|finished|balanced)\s+with\s+notes?\s+of\s+([\p{L}\p{M}]+(?:[ -][\p{L}\p{M}]+){0,2})(?=[,;.!?]|$)/iu);
   if(!match)continue;
   const prefix=fold(sentence.slice(0,match.index));
   const corroborated=accepted.filter(x=>x.length>=3&&prefix.includes(fold(x)));
   if(new Set(corroborated.map(fold)).size<2)continue;
   const literal=match[1].trim();
   if(!normalizeExplicitCoffeeTastingNotes(literal)||literal.length>50||
    /\b(?:body|mouthfeel|texture|acidity|sweetness|finish|roast|process|coffee|beans?|milk|cream|syrup|water)\b/iu.test(literal)||
    accepted.some(x=>fold(x)===fold(literal)))continue;
   found.add(literal);
  }
 }
 return found.size===1?[...found][0]:'';
}


// One exact chosen product can print a coordinated pair of flavor substances
// across two consecutive sentences of its OWN current paragraph. Require the
// chosen H1/name, two already accepted labeled-note anchors IN that paragraph
// and unqualified direct "opens with ... and X, followed by ..." plus "hints
// of Y add ..." text. Only preserve X/Y for member Source Review; never rewrite
// the stronger printed Flavor Profile or borrow related/milk/history/SEO copy.
export function selectedCurrentMultiSentenceNarrativeNotes(html,{clean,notes}={}){
 if(typeof html!=='string'||html.length>2_000_000||typeof clean!=='function'||
   typeof notes!=='string'||notes.length<8||notes.length>300)return '';
 const selected=removeElements(html,['script','style','noscript','template','nav','aside','footer','header','select']);
 const blocks=productCoffeeProse(selected,clean);
 const heads=blocks.filter(b=>b.tag==='h1'&&!b.educational);
 if(heads.length!==1||!heads[0].text||heads[0].text.length>180)return '';
 const name=fold(heads[0].text);
 const accepted=notes.split(/\s*(?:,|&|[•·;|]|\band\b)\s*/iu).map(x=>x.trim()).filter(Boolean);
 if(accepted.length<3||accepted.length>8||accepted.some(x=>!normalizeExplicitCoffeeTastingNotes(x)))return '';
 const matches=[];
 for(const block of blocks){
  if(block.tag!=='p'||block.educational||block.text.length<80||block.text.length>800||
    unavailable.test(block.text)||unavailable.test(block.section)||
    NONCURRENT_COFFEE_PROSE.test(block.text)||NONCURRENT_COFFEE_PROSE.test(block.section))continue;
  const sentences=block.text.split(/(?<=[.!?])\s+/u).slice(0,8);
  for(let i=0;i<sentences.length-1;i++){
   const opening=sentences[i],following=sentences[i+1];
   if(opening.length>390||following.length>250||unavailable.test(opening)||unavailable.test(following))continue;
   const first=opening.match(/\b(?:opens|begins|starts)\s+with\b[^.!?]{3,145}?\band\s+([\p{L}]{3,20}(?:[ -][\p{L}]{3,20})?)\s*,?\s*followed\s+by\b/iu);
   const second=following.match(/\bhints?\s+of\s+([\p{L}]{3,20}(?:[ -][\p{L}]{3,20})?)\s+(?:add|adds|offer|offers|bring|brings)\b/iu);
   if(!first||!second||!fold(opening).startsWith(name+' opens with')&&
    !/^(?:this coffee|the coffee|our coffee)\s+(?:opens|begins|starts)\s+with\b/iu.test(opening))continue;
   const corroborated=accepted.filter(x=>fold(opening).includes(fold(x)));
   if(new Set(corroborated.map(fold)).size<2)continue;
   const extra=[first[1].trim(),second[1].trim()];
   if(new Set(extra.map(fold)).size!==2||extra.some(x=>
    x.length>45||/\b(?:body|mouthfeel|texture|acidity|sweetness|finish|roast|process|coffee|beans?|milk|cream|syrup|water)\b/iu.test(x)||
    accepted.some(part=>fold(part)===fold(x))||!normalizeExplicitCoffeeTastingNotes(x)))continue;
   const value=normalizeExplicitCoffeeTastingNotes(extra.join(', '));
   if(value)matches.push(value);
  }
 }
 return matches.length===1?matches[0]:'';
}

 
// Exact selected own paragraph, corroborated by the already accepted literal notes.
// Source Review ONLY: never add intrinsic aroma to canonical tasting autofill.
export function selectedCurrentIntrinsicAromaContext(html,{clean,notes}={}){
 if(typeof html!=='string'||html.length>2_000_000||typeof clean!=='function'||
  typeof notes!=='string'||notes.length<8||notes.length>300)return '';
 const current=removeElements(html,['script','style','noscript','template','nav','aside','footer','header','select']);
 const blocks=productCoffeeProse(current,clean);
 const h1=blocks.filter(b=>b.tag==='h1'&&!b.educational);
 if(h1.length!==1||!h1[0].text||h1[0].text.length>180)return '';
 const title=fold(h1[0].text);
 const allowed=/^(?:product info|product information|product description|description|coffee description|about the coffee|about this coffee|coffee details|details|coffee notes|tasting notes|flavor notes|flavour notes|coffee profile|overview)$/u;
 const parts=notes.split(/\s*(?:,|&|[•·;|]|\band\b)\s*/iu).map(x=>x.trim()).filter(Boolean);
 if(parts.length<2||parts.length>6)return '';
 const matches=new Set();
 for(const block of blocks){
  // Current product descriptions may be inline <span>s inside one own <div>,
  // not just paragraph tags. Structural selected scope still governs all three.
  if(!['p','div','span'].includes(block.tag)||block.educational||block.text.length<65||block.text.length>950||
   unavailable.test(block.section)||unavailable.test(block.text)||NONCURRENT_COFFEE_PROSE.test(block.text))continue;
  const section=fold(block.section);
  if(section&&section!==title&&!allowed.test(section))continue;
  const story=fold(block.text);
  if(!parts.every(x=>story.includes(fold(x))))continue;
  for(const sentence of block.text.split(/(?<=[.!?])\s+/u).slice(0,10)){
   if(sentence.length>380||unavailable.test(sentence)||NONCURRENT_COFFEE_PROSE.test(sentence))continue;
   const m=sentence.match(/\b(?:this|our|the)\s+coffee\s+opens?\s+with\s+(?:an?\s+)?(floral|jasmine|citrus|chocolate|vanilla|nutty|fruity)\s+aroma\b/iu);
   if(!m)continue;
   const literal=m[1].toLowerCase()+' aroma';
   if(parts.some(part=>fold(part).includes(fold(m[1]))))continue;
   matches.add(literal);
  }
 }
 return matches.size===1?[...matches][0]:'';
}

// One current selected product may publish a separate pair of intrinsic notes
// in its OWN direct paragraph, while the printed Cupping Notes list remains
// authoritative for autofill. Preserve this independently sourced pair for
// Source Review only; never combine, override or choose a canonical flavor.
export function selectedCurrentUnlabeledFlavorPair(html,{clean,notes}={}){
 if(typeof html!=='string'||html.length>2_000_000||typeof clean!=='function'||
    typeof notes!=='string'||notes.length<6||notes.length>300)return '';
 const selected=removeElements(html,['script','style','noscript','template','nav','aside','footer','header','select']);
 const blocks=productCoffeeProse(selected,clean);
 const headings=blocks.filter(b=>b.tag==='h1'&&!b.educational);
 if(headings.length!==1||!headings[0].text||headings[0].text.length>180)return '';
 const title=fold(headings[0].text);
 const safeSections=/^(?:product info|product information|product description|description|about this coffee|about the coffee|about coffee|coffee details|details|tasting notes|coffee notes|flavor profile|flavour profile|coffee profile|overview)$/u;
 const canonical=notes.split(/\s*(?:,|&|[•·;|]|\band\b)\s*/iu).map(fold).filter(Boolean);
 const found=new Set();
 for(const block of blocks){
  if(!['p','div','span'].includes(block.tag)||block.educational||block.text.length<55||block.text.length>800||
     unavailable.test(block.section)||NONCURRENT_COFFEE_PROSE.test(block.section))continue;
  const section=fold(block.section);
  if(section&&section!==title&&!safeSections.test(section))continue;
  for(const sentence of block.text.split(/(?<=[.!?])\s+/u).slice(0,10)){
   if(sentence.length<45||sentence.length>350||unavailable.test(sentence)||
      NONCURRENT_COFFEE_PROSE.test(sentence))continue;
   const m=sentence.match(/\bwith\s+notes?\s+of\s+([\p{L}\p{M}]+(?:[ -][\p{L}\p{M}]+){0,2})\s*,\s*([\p{L}\p{M}]+(?:[ -][\p{L}\p{M}]+){0,2})\s*,?\s+and\s+(?:a\s+)?(?:good|pleasing|lovely|balanced)\s+balance\b/iu);
   if(!m)continue;
   const pair=[m[1].trim(),m[2].trim()];
   if(pair.some(x=>x.length>45||/\b(?:body|acidity|finish|balance|texture|coffee|roast|process|milk|water|syrup|cream)\b/iu.test(x)||
      !normalizeExplicitCoffeeTastingNotes(x)))continue;
   if(fold(pair[0])===fold(pair[1])||pair.every(x=>canonical.includes(fold(x))))continue;
   const value=normalizeExplicitCoffeeTastingNotes(pair.join(', '));
   if(value)found.add(value);
  }
 }
 // Competing descriptions cannot establish one unambiguous current pair.
 return found.size===1?[...found][0]:'';
}

// Normalize three explicitly selected flavored-coffee substances only when
// current canonical extraction equals the WHOLE merchant sentence. Decorative
// "sweetness of" and "warmth of" connectors are source prose, not flavors.
// Preserve the original paragraph as Source Review. No sibling, metadata,
// previous lot, conditional drink, ingredient, roast or decaf inference.
export function refineSelectedCoordinatedFlavoredSubstances(html,{clean,notes}={}){
 if(typeof html!=='string'||html.length>2_000_000||typeof clean!=='function'||
    typeof notes!=='string'||notes.length<20||notes.length>300)return '';
 const blocks=productCoffeeProse(html,clean),heads=blocks.filter(b=>b.tag==='h1'&&!b.educational);
 if(heads.length!==1||!heads[0].text||heads[0].text.length>180)return '';
 const selected=fold(heads[0].text),allowed=/^(?:description|product description|coffee description|about this coffee|about the coffee|details|coffee details)$/u;
 const found=new Set();
 for(const block of blocks){
  if(block.tag!=='p'||block.educational||block.text.length<75||block.text.length>650||
     unavailable.test(block.text)||unavailable.test(block.section)||NONCURRENT_COFFEE_PROSE.test(block.text))continue;
  const section=fold(block.section);
  if(section&&section!==selected&&!allowed.test(section))continue;
  for(const sentence of block.text.split(/(?<=[.!?])\s+/u).slice(0,12)){
   if(sentence.length<80||sentence.length>450||unavailable.test(sentence)||NONCURRENT_COFFEE_PROSE.test(sentence))continue;
   const m=sentence.match(/\b(?:combines|blends|features)\s+the\s+(?:rich|distinct|delightful|delicious)\s+flavou?rs?\s+of\s+([\p{L}\p{M}][\p{L}\p{M} -]{2,48}),\s+the\s+(?:smooth|creamy|subtle|gentle)\s+sweetness\s+of\s+([\p{L}\p{M}][\p{L}\p{M} -]{2,48}),\s+and\s+the\s+(?:velvety|gentle|soft|warm)\s+warmth\s+of\s+([\p{L}\p{M}][\p{L}\p{M} -]{2,48})(?=[.!?]|$)/iu);
   if(!m)continue;
   // The merchant must actually name THIS current H1 in the same source
   // sentence before the flavor list. A sibling coffee under the same
   // layout/heading does not confer its tasting substances.
   const prefix=sentence.slice(0,m.index);
   if(!fold(prefix).includes(selected))continue;
   const originalList=m[0].replace(/^.*?\bflavou?rs?\s+of\s+/iu,'').trim();
   if(fold(notes)!==fold(originalList))continue;
   const literal=m.slice(1,4).map(v=>v.trim());
   if(literal.some(v=>v.length>48||v.split(/\s+/u).length>5||
     /\b(?:body|mouthfeel|acidity|finish|sweetness|roast|process|coffee|beans?|milk|cream|syrup|added|mixed|ingredient)\b/iu.test(v)||
     !normalizeExplicitCoffeeTastingNotes(v)))continue;
   const normalized=normalizeExplicitCoffeeTastingNotes(literal.join(', '));
   if(normalized)found.add(normalized);
  }
 }
 return found.size===1?[...found][0]:'';
}


// Recover a short literal list from a selected coffee's direct sensory sentence
// when the generic prose parser has left it blank or retained only its prefix.
// These are bounded grammatical forms, not merchant-name or coffee-name rules.
export function selectedCurrentDescriptionLiteralProfile(html,{clean,name}={}){
 if(typeof html!=='string'||html.length>2_000_000||typeof clean!=='function'||!name)return null;
 const blocks=productCoffeeProse(html,clean),title=fold(name);
 const heads=blocks.filter(b=>b.tag==='h1'&&!b.educational);
 if(heads.length>1||heads.length===1&&fold(heads[0].text)!==title)return null;
 const found=new Map();
 const literal=raw=>{
  const value=String(raw||'').trim().replace(/[, ]+$/,'');
  const parts=value.split(/\s*(?:,|&|\band\b)\s*/iu).filter(Boolean);
  if(parts.length<2||parts.length>6||parts.some(part=>part.length>50||
    !/^[\p{L}\p{M}][\p{L}\p{M}'’ -]*$/u.test(part)||part.split(/\s+/).length>4||
    /\b(?:coffee|bean|roast|process|brew|finish|texture|body|acidity|sweetness|producer|farm|variety|water|milk|syrup|ferment|cherries|dried seeds?|offers?|reveals?|brings?|supported|unfolds?|throughout)\b/iu.test(part)))return '';
  return normalizeExplicitCoffeeTastingNotes(parts.join(', '));
 };
 for(const b of blocks){
  if(!['p','div','span'].includes(b.tag)||b.educational||b.text.length>2200)continue;
  const section=fold(b.section);
  const story=/^(?:the deets|the story|coffee story|the details|about this coffee|about the coffee)$/u.test(section);
  if(section&&section!==title&&!story&&!/^(?:product info|product information|product description|description|coffee description|coffee details|tasting notes|overview)$/u.test(section))continue;
  const sentences=b.text.split(/(?<=[.!?])\s+/u).slice(0,24);
  for(let i=0;i<sentences.length;i++){
   const sentence=sentences[i].trim();
   if(sentence.length>420)continue;
   // Ignore any negative, historical, educational or hypothetical prefix.
   // The bounded "and none of..." tail in a direct cup claim is not a flavor.
   const positive=sentence.replace(/,\s*and none of [^.!?]+[.!?]?$/iu,'');
   if(NONCURRENT_COFFEE_PROSE.test(positive)||/\b(?:if|unless|might|could|would|depending|previous|another|other coffees?|added|milk|prepared|served)\b/iu.test(positive))continue;
   let match=positive.match(/^(?:vibrant|bright|delicate|distinct|clear|pronounced|expressive|rich|sweet|floral)\s+notes of\s+(.{3,160}?)\s+are supported by\b/iu);
   let raw=match?.[1],method='';
   if(!raw){
    match=positive.match(/^As (filter coffee|espresso),\s+it reveals notes of\s+(.{3,160}?)(?:,\s*supported by\b|[.!?]?$)/iu);
    if(match){method=match[1].toLowerCase();raw=match[2];}
   }
   if(!raw&&story){
    match=positive.match(/^The result is [^.!?]{3,100}?\bcoffee with waves of\s+(.{3,160}?)[.!?]?$/iu);
    if(match)raw=match[1];
    if(!raw){
     match=positive.match(/^The result is [^.!?]{3,100}?,\s*with ([\p{L}]+) notes,\s*hints of\s+(.{3,160}?),\s*(?:an?|the)\s+[^.!?]{1,30}\btexture\b/iu);
     if(match)raw=match[1]+', '+match[2];
    }
    if(!raw){
     match=positive.match(/^Look for (?:a|an) [^.!?]{0,65}?\bcup with (?:smooth|distinct|clear|rich|sweet) notes of\s+(.{3,160}?)[.!?]?$/iu);
     if(match)raw=match[1];
    }
    if(!raw&&i>0&&/\bthis coffee focuses on (?:sweet,?\s+)?(?:baking )?spices[.!?]?$/iu.test(sentences[i-1])){
     match=positive.match(/^Think\s+(.{3,100}?)[.!?]?$/iu);
     if(match)raw=match[1];
    }
   }
   const value=literal(raw);
   if(value)found.set(fold(value),{value,method,section:b.section,quote:sentence.slice(0,420)});
  }
 }
 return found.size===1?[...found.values()][0]:null;
}
