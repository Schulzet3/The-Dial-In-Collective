import test from 'node:test';
import assert from 'node:assert/strict';
import {extractPublicCoffeeFacts} from '../src/server/coffee-page-metadata.mjs';
import {extractShopifyAjaxData,shopifyProductRequest,mergePublicProductPreview} from '../src/server/coffee-shopify-ajax.mjs';
const samples=[
 ['SEY Ricardo','Ricardo Velandia PINK BOURBON - WASHED Colombia','SEY',
  '<p>In the cup we find gooseberry, raspberry leaf, and plum.</p><h3>VARIETAL</h3><div>Pink Bourbon</div><h3>ALTITUDE</h3><div>1,900 masl</div>',
  'https://www.seycoffee.com/collections/coffee/products/2026-ricardo-velandia-santa-helena-2nd-harvest-colombia',
  ['gooseberry','raspberry leaf','plum']],
 ['SEY Banko','Banko Gotiti ETHIOPIAN LANDRACE - WASHED Ethiopia','SEY',
  '<p>In the cup we find nectarine, soft florals, and clementine.</p><h3>VARIETAL</h3><div>Ethiopian Landrace</div><h3>ALTITUDE</h3><div>2,180 masl</div>',
  'https://www.seycoffee.com/collections/coffee/products/2026-banko-gotiti-second-selection-ethiopia',
  ['nectarine','soft florals','clementine']],
 ['Hydrangea Chiroso','Chiroso - Anaerobic Natural - Blackmoon Farm, Lot 2','Hydrangea',
  '<p>Tastes Like: Pineapple, Strawberry, Rose</p><p>Origin: Alto Quiel, Boquete, Chiriquí, Panama</p><p>Process: Anaerobic Natural</p>',
  'https://hydrangea.coffee/products/chiroso-anaerobic-natural-blackmoon-farm-lot-2',['pineapple','strawberry','rose']],
 ['Hydrangea Castillo','Castillo - Lychee Washed - Santa Monica','Hydrangea',
  '<p>Tastes Like: Lychee, Sakura, White Chocolate</p><p>Origin: Finca Santa Monica, Quindio, Colombia</p><p>Process: Washed Co-ferment with Lychee</p>',
  'https://hydrangea.coffee/products/castillo-lychee-washed-santa-monica-1',['lychee','sakura','white chocolate']],
 ['Flower Child Chiroso','Las Perlitas - Chiroso','Flower Child',
  '<p>Variety: Chiroso</p><p>Region: Urrao, Antioquia, Colombia</p><p>Process: Washed</p><p>Notes: Huckleberry, Sugar Cane, Poppy</p>',
  'https://flowerchildcoffee.com/products/las-perlitas-chiroso',['huckleberry','sugar cane','poppy']],
 ['Flower Child decaf','Decaf El Nevado','Flower Child',
  '<p>Varieties: Caturra, Castillo & V.Colombia</p><p>Region: Santa Maria, Huila, Colombia</p><p>Process: Ethyl Acetate</p><p>Notes: Rounded, tamarind, brown sugar, almond butter.</p>',
  'https://flowerchildcoffee.com/products/decaf-el-nevado',['tamarind','brown sugar','almond butter']]
];
const parse=(title,roaster,body,url)=>extractPublicCoffeeFacts(
 '<html><head><meta property="og:type" content="product"><meta property="og:title" content="'+title+'"><meta property="og:site_name" content="'+roaster+'"></head><body><nav><p>Notes: Wrong Nav Coffee</p></nav><main><h1>'+title+'</h1>'+body+'</main><footer>Notes: Wrong Footer Coffee</footer></body></html>',
 {source_url:url});
for(const [label,title,roaster,body,url,notes] of samples){
 test('current roaster source pattern: '+label,()=>{
  const r=parse(title,roaster,body,url);
  assert.equal(r.ok,true,label+' '+r.reason);
  const profile=String(r.fields.tasting_notes||'').toLowerCase();
  for(const note of notes)assert.ok(profile.includes(note),label+' missing '+note+'; actual='+profile);
  assert.doesNotMatch(profile,/wrong nav|wrong footer/i);
  assert.equal(r.fields.roast_level,undefined,'No invented roast category');
  if(label==='Flower Child decaf')assert.notEqual(r.fields.process,'Ethyl Acetate','Decaf EA is not green processing');
 });
}
test('exact selected Shopify handle prevents other-coffee Hydrangea contamination',()=>{
 const url='https://hydrangea.coffee/products/chiroso-anaerobic-natural-blackmoon-farm-lot-2';
 const request=shopifyProductRequest(url);
 assert.ok(request);
 const own=extractShopifyAjaxData({title:'Chiroso - Anaerobic Natural - Blackmoon Farm, Lot 2',
  handle:'chiroso-anaerobic-natural-blackmoon-farm-lot-2',
  description:'<p>Tastes Like: Pineapple, Strawberry, Rose</p><p>Process: Anaerobic Natural</p>'},request);
 assert.equal(own.ok,true);
 assert.equal(extractShopifyAjaxData({title:'Other Coffee',handle:'other-coffee',
  description:'<p>Tastes Like: Mango, Cocoa</p>'},request),null);
 const html=parse('Chiroso - Anaerobic Natural - Blackmoon Farm, Lot 2','Hydrangea',
  '<p>Tastes Like: Pineapple, Strawberry, Rose</p>',url);
 const merged=mergePublicProductPreview(html,own);
 assert.match(merged.fields.tasting_notes||'',/Pineapple.*Strawberry.*Rose/i);
});
test('Flower Child current Notes outrank unrelated narrative and products',()=>{
 const r=parse('Las Perlitas - Chiroso','Flower Child',
  '<p>Notes: Huckleberry, Sugar Cane, Poppy</p>'+
  '<p>Generic coffees can be fruity, chocolatey and floral.</p>'+
  '<section class="related-products"><h2>Other coffees</h2><p>Notes: Peach, Cherry, Vanilla</p></section>',
  'https://flowerchildcoffee.com/products/las-perlitas-chiroso');
 assert.equal(r.ok,true);
 assert.match(r.fields.tasting_notes||'',/Huckleberry.*Sugar Cane.*Poppy/i);
 assert.doesNotMatch(r.fields.tasting_notes||'',/Peach|Cherry|Vanilla/);
});

test('SEY Banko Gotiti station receiving smallholder cherries does not become the named grower',()=>{
 const name='Banko Gotiti SECOND SELECTION ETHIOPIAN LANDRACE - WASHED Ethiopia';
 const body='<p>This is our second selection of the season from the Banko Gotiti washing station in Gedeb. In the cup we find nectarine, soft florals, and clementine.</p>'+
  '<h2>ABOUT BANKO GOTITI</h2><p>Banko Gotiti is a small town in the south of Gedeo, Kochere, Yirgacheffe. Its washing station processes cherry from around 2,000 smallholder farmers, each working a garden plot.</p>';
 const url='https://www.seycoffee.com/collections/coffee/products/2026-banko-gotiti-second-selection-ethiopia';
 const actual=parse(name,'SEY',body,url);
 assert.equal(actual.ok,true);
 assert.equal(actual.fields.producer,undefined,'A named receiving station is not a named grower');
 assert.match(actual.fields.tasting_notes||'',/nectarine.*soft florals.*clementine/i);
});
test('Direct selected Producer label is not suppressed by station geography',()=>{
 const name='Banko Gotiti SECOND SELECTION ETHIOPIAN LANDRACE - WASHED Ethiopia';
 const body='<p>From the Banko Gotiti washing station in Gedeb.</p>'+
  '<p>Its washing station processes cherry from about 2,000 smallholder farmers.</p>'+
  '<p>Producer: Banko Gotiti</p><p>Tasting Notes: Nectarine, Soft Florals, Clementine</p>';
 const url='https://www.seycoffee.com/collections/coffee/products/2026-banko-gotiti-second-selection-ethiopia';
 const actual=parse(name,'SEY',body,url);
 assert.equal(actual.ok,true);
 assert.equal(actual.fields.producer,'Banko Gotiti','Do not contradict a directly printed Producer label');
});
test('Other coffee named station card never removes this coffee named producer',()=>{
 const name='Ricardo Velandia PINK BOURBON - WASHED Colombia';
 const body='<p>Producer: Ricardo Velandia</p><p>In the cup we find gooseberry, raspberry leaf, and plum.</p>'+
  '<section class="related-products"><p>Banko Gotiti washing station processes coffee from smallholder farmers.</p></section>';
 const url='https://www.seycoffee.com/collections/coffee/products/2026-ricardo-velandia-santa-helena-2nd-harvest-colombia';
 const actual=parse(name,'SEY',body,url);
 assert.equal(actual.ok,true);
 assert.equal(actual.fields.producer,'Ricardo Velandia');
});

test('exact selected role negative survives HTML and Shopify JSON merging in either order',()=>{
 const role={ok:true,fields:{name:'Banko Gotiti',roaster:'SEY'},
  source_facts:[{field:'producer_context',label:'Selected receiving station (review only)',value:'Banko Gotiti',source_type:'html',section:'Selected station receives coffee from independent smallholder growers, not grower identity',conflicting:false}],
  producer_review_note:'Selected receiving station serves smallholder farmers.'};
 const inferred={ok:true,fields:{name:'Banko Gotiti',roaster:'SEY',producer:'Banko Gotiti'},producer_source:'narrative',roaster_details:{named_producer:'Banko Gotiti'}};
 for(const [base,extra] of [[role,inferred],[inferred,role]]){
  const merged=mergePublicProductPreview(base,extra);
  assert.equal(merged.fields.producer,undefined);
  assert.equal(merged.roaster_details.named_producer,undefined);
  assert.match(merged.producer_review_note,/station.*smallholder/i);
  assert.ok(!merged.available.includes('producer'));
  assert.ok(merged.source_facts.some(f=>f.field==='producer_context'));
 }
 const explicit={...inferred,source_facts:[{field:'producer',label:'Producer',value:'Banko Gotiti',source_type:'product_json',section:'Selected product'}]};
 assert.equal(mergePublicProductPreview(role,explicit).fields.producer,'Banko Gotiti');
 const different={...inferred,fields:{...inferred.fields,producer:'Named Farm Grower'}};
 assert.equal(mergePublicProductPreview(role,different).fields.producer,'Named Farm Grower');
});
test('SEY source actual selected Shopify product name and station description keep station in review',()=>{
 const url='https://www.seycoffee.com/collections/coffee/products/2026-banko-gotiti-second-selection-ethiopia';
 const title='2026 Banko Gotiti; Second Selection - Ethiopia';
 const description='<p>This is our second selection of the season from the Banko Gotiti washing station in Gedeb. In the cup we find nectarine, soft florals, and clementine.</p><h2>ABOUT BANKO GOTITI</h2><p>Banko Gotiti is a small town in the south of Gedeo, in Kochere, Yirgacheffe. Its washing station processes cherry from around 2,000 smallholder farmers, each working a single-hectare garden plot.</p>';
 const actual=extractShopifyAjaxData({title,handle:'2026-banko-gotiti-second-selection-ethiopia',description,vendor:'SEY'},shopifyProductRequest(url));
 assert.equal(actual?.ok,true);
 assert.equal(actual.fields.producer,undefined);
 assert.match(actual.producer_review_note||'',/station.*smallholder/i);
});
