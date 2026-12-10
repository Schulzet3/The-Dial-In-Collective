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
