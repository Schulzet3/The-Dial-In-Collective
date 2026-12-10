#!/usr/bin/env node
// #33 read-only official public source probe. No member tokens, quota, DB, mutation, or raw HTML retention.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {safeCoffeeUrl,fetchPublicCoffeeHtml,fetchPublicCoffeeProductRetry,isCoffeeProductDetailUrl} from '../../src/server/coffee-url-guard.mjs';
import {compactCoffeeProductHtml} from '../../src/server/coffee-product-prep.mjs';
import {extractPublicCoffeeFacts} from '../../src/server/coffee-page-metadata.mjs';
import {shopifyProductRequest,extractShopifyProduct,mergePublicProductPreview} from '../../src/server/coffee-shopify-ajax.mjs';
const targets=[["SEY","https://www.seycoffee.com/collections/coffee/products/2026-ricardo-velandia-santa-helena-2nd-harvest-colombia","Ricardo Velandia",["gooseberry","raspberry leaf","plum"]],["SEY","https://www.seycoffee.com/collections/coffee/products/2026-banko-gotiti-second-selection-ethiopia","Banko Gotiti",["nectarine","soft florals","clementine"]],["Hydrangea","https://hydrangea.coffee/products/chiroso-anaerobic-natural-blackmoon-farm-lot-2","Chiroso",["pineapple","strawberry","rose"]],["Hydrangea","https://hydrangea.coffee/products/castillo-lychee-washed-santa-monica-1","Castillo",["lychee","sakura","white chocolate"]],["Flower Child","https://flowerchildcoffee.com/products/las-perlitas-chiroso","Las Perlitas",["huckleberry","sugar cane","poppy"]],["Flower Child","https://flowerchildcoffee.com/products/decaf-el-nevado","El Nevado",["tamarind","brown sugar","almond butter"]]];
const results=[],failures=[];
for(const [roaster,url,identity,notes] of targets){
 try{
 assert.ok(safeCoffeeUrl(url),'invalid official HTTPS URL: '+url);
 const deadlineAt=Date.now()+15_000;
 let response=await fetchPublicCoffeeHtml(url,{deadlineAt});
 if(response?.reason==='page_too_large'&&isCoffeeProductDetailUrl(url))
  response=await fetchPublicCoffeeProductRetry(response.source_url||url,{deadlineAt});
 const sourceUrl=response?.source_url||url;
 let preview=null;
 if(response?.ok){
  const compact=compactCoffeeProductHtml(response.html);
  preview=extractPublicCoffeeFacts(compact||response.html,{source_url:sourceUrl});
  if(!preview?.ok&&compact&&compact!==response.html)
   preview=extractPublicCoffeeFacts(response.html,{source_url:sourceUrl});
 }
 if(shopifyProductRequest(sourceUrl)){
  const selected=await extractShopifyProduct(sourceUrl,{deadlineAt});
  if(roaster==='SEY'&&identity==='Banko Gotiti')console.log('[DIC SEY ROLE] '+JSON.stringify([preview,selected].map(x=>({producer:x?.fields?.producer,producer_source:x?.producer_source,review:x?.producer_review_note,source_facts:(x?.source_facts||[]).filter(f=>f.field==='producer'||f.field==='producer_context').slice(0,15)}))));
  preview=mergePublicProductPreview(preview,selected);
 }
 assert.equal(preview?.ok,true,roaster+' official source unavailable/unparsed: '+(response?.reason||preview?.reason||'unknown'));
 const name=String(preview.fields?.name||'');
 assert.ok(name.toLowerCase().includes(identity.toLowerCase()),roaster+' selected identity mismatch: '+name);
 const profile=String(preview.fields?.tasting_notes||'').toLowerCase();
 for(const note of notes)
  assert.ok(profile.includes(note),roaster+' source-printed note missing '+note+'; actual='+profile);
 if(roaster==='SEY'&&identity==='Banko Gotiti'){
  assert.equal(preview.fields.producer,undefined,'SEY selected Banko Gotiti is a receiving washing station, not a named grower');
  assert.match(preview.producer_review_note||'',/station.*smallholder/i,'Named receiving station role should remain reviewable');
 }
 if(roaster==='Flower Child'&&identity==='El Nevado')
  assert.notEqual(preview.fields.process,'Ethyl Acetate','Ethyl Acetate is decaffeination, not green processing');
 const r={roaster,source_url:sourceUrl,name,notes:preview.fields.tasting_notes,
  origin:preview.fields.origin||null,process:preview.fields.process||null,
  variety:preview.fields.variety||null,producer:preview.fields.producer||null,
  html_sha256:response?.ok?createHash('sha256').update(response.html).digest('hex'):null,
  conflicts:preview.conflicts||[]};
 results.push(r);
 console.log('[DIC THREE ROASTERS] '+JSON.stringify(r));
 }catch(error){failures.push({roaster,url,message:String(error)});console.error('[DIC THREE ROASTERS FAILURE] '+JSON.stringify(failures.at(-1)));}
}
assert.equal(failures.length,0,JSON.stringify(failures));
assert.equal(results.length,6);
console.log('[DIC THREE ROASTERS] VERIFIED SIX CURRENT SELECTED PUBLIC PRODUCTS; no member data or writes');
