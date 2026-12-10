import test from 'node:test';
import assert from 'node:assert/strict';
import {extractPublicCoffeeFacts} from '../src/server/coffee-page-metadata.mjs';
import {createSelectedStorefrontProseReader,selectedPurchaseHeaderNotes,selectedCoolingCupProfile,selectedTitleMerchant,selectedAllWashedBlend,selectedCurrentWaterRemoval,selectedShortLongProcessConflict,selectedCurrentNumberedCultivar,selectedNumberedReserveNotes,selectedDirectGrower} from '../src/server/coffee-selected-storefront-profile.mjs';
const clean=(x,n=20000)=>String(x||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
const name='Hill Lot',source_url='https://example.test/products/hill-lot';
const hero='<main><div><h1>Hill Lot</h1><a href="/products/hill-lot" class="product__title"><h2 class="h1">Hill Lot</h2></a><div>tangerine • dried cherry • melon</div><div class="wash">Honey Pink Bourbon</div><div class="origin">Colombia</div><h4 class="roasting__date">Upcoming Roast: December 14</h4></div></main>';
test('exact current linked purchase header retains the printed flavor list',()=>assert.equal(selectedPurchaseHeaderNotes(hero,{name,source_url,clean}),'tangerine, dried cherry, melon'));
test('reject wrong handle, different H1 and arbitrary unbound bullets',()=>{
 assert.equal(selectedPurchaseHeaderNotes(hero.replace('/products/hill-lot','/products/other'),{name,source_url,clean}),'');
 assert.equal(selectedPurchaseHeaderNotes(hero.replace('<h1>Hill Lot','<h1>Other Lot'),{name,source_url,clean}),'');
 assert.equal(selectedPurchaseHeaderNotes('<main><h1>Hill Lot</h1><div>pear • apple • mango</div></main>',{name,source_url,clean}),'');
});
const cooling='<main><h1>Hill Lot</h1><h2>Description</h2><p>The coffee tastes:</p><ul><li>When hot, peach and orange.</li><li>When warm, earl grey, red fruits, mango.</li><li>When cold, it stays orange. It should turn to lavender.</li></ul></main>';
test('observed cooling-stage notes retain literal qualification; predictions excluded',()=>{
 const p=selectedCoolingCupProfile(cooling,{name,clean});assert.equal(p.value,'peach, orange, earl grey, red fruits, mango');assert.equal(p.facts.length,3);assert.match(p.facts[0].value,/When hot/);
 assert.equal(selectedCoolingCupProfile(cooling.replace('<h2>Description','<h2>Customer Reviews'),{name,clean}),null);
 assert.equal(selectedCoolingCupProfile(cooling.replace('<h1>Hill Lot','<h1>Other Lot'),{name,clean}),null);
});
test('explicit post-roast taste excludes hypothetical changes',()=>{
 const p=selectedCoolingCupProfile('<main><h1>Hill Lot</h1><h2>Description</h2><p>A few hours after roasting, it tastes a bit of tomato, peach. As it rests, it should be more floral.</p></main>',{name,clean});
 assert.equal(p.value,'tomato, peach');
});
test('merchant title must match exact selected product and corroborating host',()=>{
 const html='<html><head><title>Hill Lot – Example Café</title></head><body><main><h1>Hill Lot</h1></main></body></html>';
 const args={html,name,source_url:'https://examplecafe.test/product/hill-lot',clean};
 assert.equal(selectedTitleMerchant(args),'Example Café');
 assert.equal(selectedTitleMerchant({...args,source_url:'https://other.test/product/hill-lot'}),'');
 assert.equal(selectedTitleMerchant({...args,current:'Real Vendor'}),'');
 assert.equal(selectedTitleMerchant({...args,current:'Mango, Peach',notes:'Mango & Peach',siteName:'Example Café'}),'Example Café');
});
test('whole washed blend and decaf treatment require affirmative selected prose',()=>{
 assert.match(selectedAllWashedBlend('<main><h1>Classic Drip</h1><p>Classic Drip is a harmonious blend of washed Central American coffees.</p></main>',{name:'Classic Drip',clean}),/washed/);
 const html='<main><h1>Decaf Blend</h1><p>This decaf blend continues to surprise us. Using the chemical-free Swiss Water® Process, 99% of the caffeine is removed, but all the delicious flavors are preserved.</p></main>';
 assert.equal(selectedCurrentWaterRemoval(html,{name:'Decaf Blend',clean}).length,1);
 assert.equal(selectedCurrentWaterRemoval(html,{name:'Regular Blend',clean}).length,0);
});
test('full extractor uses exact visible bullet list and not foreign product content',()=>{
 const result=extractPublicCoffeeFacts('<html><head><meta property="og:site_name" content="Example Coffee"><meta property="og:title" content="Hill Lot"><meta property="og:type" content="product"></head><body>'+hero+'</body></html>',{source_url});
 assert.equal(result.ok,true);assert.equal(result.fields.tasting_notes,'tangerine, dried cherry, melon');
});

test('preserve genuine selected short/main process disagreement and reject equal claims',()=>{
 const page='<main><h1>Hill Lot</h1><p>Whole beans from Hill Farm in Panama, washed geisha.</p><h2>Description</h2><p>Whole beans from Hill Farm in Panama. It is a honey processed geisha.</p></main>';
 assert.deepEqual(selectedShortLongProcessConflict(page,{name,clean}).map(x=>x.method),['washed','honey']);
 assert.equal(selectedShortLongProcessConflict(page.replace('honey processed','washed processed'),{name,clean}),null);
 const preview=extractPublicCoffeeFacts(page,{source_url});
 assert.equal(preview.ok,true);assert.equal(preview.fields.process,undefined);assert.ok(preview.conflicts.includes('process'));
});
test('specific current cultivar statement does not invent a variety',()=>{
 const page='<main><h1>Hill Lot</h1><h2>Description</h2><p>Whole beans from Guji in Ethiopia. It is a 74140 variety natural processed.</p></main>';
 assert.equal(selectedCurrentNumberedCultivar(page,{name,clean}).value,'74140');
 assert.equal(selectedCurrentNumberedCultivar(page.replace('74140 variety','74140 bags'),{name,clean}),null);
});
test('direct growing role keeps selected name, not an exporter',()=>{
 const page='<main><h1>Hill Lot</h1><h2>Description</h2><p>Luis Caicedo produced this coffee on his family farm Buenos Aires.</p></main>';
 assert.equal(selectedDirectGrower(page,{name,clean}).value,'Luis Caicedo');
 assert.equal(selectedDirectGrower(page.replace('produced this coffee on his family farm','exported this coffee from'),{name,clean}),null);
});
test('reserve profile cannot borrow a different numbered lot',()=>{
 const page='<main><h1>Hill Reserve Washed 3</h1><h2>Description</h2><p>RW3 – Grand Reserve No 3 – combines intensity, sweetness, and structure. The cup opens with notes of bergamot, raspberry, red grape, peach, and honey, supported by layers of jammy fruit.</p></main>';
 assert.match(selectedNumberedReserveNotes(page,{name:'Hill Reserve Washed 3',clean}).value,/bergamot/);
 assert.equal(selectedNumberedReserveNotes(page.replace('No 3','No 4'),{name:'Hill Reserve Washed 3',clean}),null);
});
test('whole-blend selected list description can establish washed components',()=>{
 const page='<main><h1>Classic Drip</h1><ul><li>Crafted with the timeless joy of a classic morning drip in mind, Classic Drip is a harmonious blend of washed Central American coffees, designed to offer a lively citrusy finish.</li></ul></main>';
 assert.match(selectedAllWashedBlend(page,{name:'Classic Drip',clean}),/washed/);
});

test('numbered cultivar comma clause and growing-effort sentence inside selected inline description',()=>{
 const page='<main><h1>Hill Lot</h1><h2>Description</h2><p>Whole beans from Guji in Ethiopia, it is a 74140 variety natural processed. After a few hours after roasting, we can say the coffee tastes :</p><p>Variety: heirloom</p></main>';
 assert.equal(selectedCurrentNumberedCultivar(page,{name,clean}).value,'74140');
 assert.equal(extractPublicCoffeeFacts(page,{source_url}).fields.variety,'74140');
 const grow='<main><h1>Hill Lot</h1><h2>Hill Lot</h2><div>Just seven years ago, the land where this coffee grew was partially abandoned. For the past three years, Tirso Castro has been spearheading the growing effort which resulted in this beautiful coffee. The property is quite large.</div></main>';
 assert.equal(selectedDirectGrower(grow,{name,clean}).value,'Tirso Castro');
 assert.equal(selectedDirectGrower(grow.replace('<h2>Hill Lot','<h2>Customer Reviews'),{name,clean}),null);
});

// Sharing only a single extraction-local reader preserves source scope and
// avoids repeated structural scans. New requests must never see old blocks.
test('storefront prose reader reuses exact markup and cleaner only within one request',()=>{
 const reader=createSelectedStorefrontProseReader();
 const html='<main><h1>Hill Lot</h1><p>Fresh profile</p></main>';
 let calls=0;const counting=(...args)=>{calls++;return clean(...args);};
 const first=reader(html,counting),afterFirst=calls;
 assert.ok(afterFirst>0);assert.equal(reader(html,counting),first);assert.equal(calls,afterFirst);
 const changed=reader(html.replace('Fresh profile','Other profile'),counting);
 assert.notEqual(changed,first);assert.ok(calls>afterFirst);
 assert.notEqual(reader(html,clean),first);
 assert.notEqual(createSelectedStorefrontProseReader()(html,counting),first);
});
