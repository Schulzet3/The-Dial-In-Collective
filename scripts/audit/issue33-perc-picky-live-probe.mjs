#!/usr/bin/env node
// #33 official current whole-bean product audit; bounded read-only public HTTPS, no account or persistence.
import {createHash} from 'node:crypto';
import {safeCoffeeUrl,fetchPublicCoffeeHtml,fetchPublicCoffeeProductRetry,isCoffeeProductDetailUrl} from '../../src/server/coffee-url-guard.mjs';
import {compactCoffeeProductHtml} from '../../src/server/coffee-product-prep.mjs';
import {extractPublicCoffeeFacts} from '../../src/server/coffee-page-metadata.mjs';
import {productCoffeeProse} from '../../src/server/coffee-product-prose.mjs';
import {selectedCurrentDescriptionLiteralProfile} from '../../src/server/coffee-selected-description-sensory.mjs';
import {shopifyProductRequest,extractShopifyProduct,mergePublicProductPreview} from '../../src/server/coffee-shopify-ajax.mjs';
const targets=[
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/holiday-havoc?variant=51995910177082",
    "name": "Holiday Havoc",
    "notes": [
      "gingerbread",
      "sugar cookie"
    ]
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/nicaragua-finca-idealista?variant=67803535507770",
    "name": "Nicaragua Finca Idealista",
    "notes": [
      "blood orange",
      "cherry cola"
    ]
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/sumatra-kerinci-valley-adv-natural?variant=67979683070266",
    "name": "Sumatra Kerinci Valley",
    "notes": [
      "strawberry",
      "blackberry",
      "cantaloupe"
    ]
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/colombia-andres-martinez-chamomile?variant=68018045452602",
    "name": "Colombia Andres Martinez Chamomile",
    "notes": [
      "floral",
      "cinnamon",
      "pistachio",
      "panela"
    ]
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/colombia-el-vergel-adv-natural?variant=54107044249914",
    "name": "Colombia El Vergel Adv Natural",
    "notes": [
      "purple grape",
      "blackberry"
    ]
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/colombia-el-vergel-semi-washed?variant=54107052900666",
    "name": "Colombia El Vergel Semi-Washed",
    "notes": [
      "white grape",
      "sweet tea"
    ]
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/ethiopia-chelchele-1?variant=53807658991930",
    "name": "Ethiopia Chelchele",
    "notes": [
      "blueberry",
      "plum"
    ]
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/colombia-young-producers?variant=52001871036730",
    "name": "Colombia Young Producers",
    "notes": [
      "pink starburst",
      "cake icing"
    ]
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/colombia-diego-bermudez-castillo-m-03?variant=51260736569658",
    "name": "Colombia Diego Bermudez Castillo M-03",
    "notes": [
      "cinnamon roll",
      "spice cake"
    ]
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/decaf-colombia-nestor-lasso-ombligon?variant=53290094854458",
    "name": "Decaf Colombia Nestor Lasso Ombligon",
    "notes": [
      "raisinette",
      "pineapple"
    ]
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/rwanda-ngoma?variant=53768448672058",
    "name": "Rwanda Ngoma",
    "notes": [
      "panela",
      "dried apricot"
    ]
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/perc-up?variant=44057097503034",
    "name": "PERC UP",
    "notes": [
      "sweet orange",
      "brown sugar"
    ]
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/decaf?variant=44057029869882",
    "name": "Decaf Colombia Huila",
    "notes": [
      "vanilla",
      "toffee",
      "chocolate"
    ]
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/brazil?variant=44056980554042",
    "name": "Brazil Legender",
    "notes": [
      "brown sugar",
      "caramel",
      "cashew",
      "cocoa"
    ]
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/darrrk?variant=46999400251706",
    "name": "DARRRK",
    "notes": [],
    "roast": "Dark"
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/old-skool?variant=44057091375418",
    "name": "Old Skool",
    "notes": [
      "brown sugar",
      "cocoa"
    ]
  },
  {
    "roaster": "PERC",
    "url": "https://perccoffee.com/products/outpost-coffee",
    "name": "Outpost Coffee",
    "notes": [
      "graham cracker",
      "marshmallow"
    ]
  },
  {
    "roaster": "The Picky Chemist",
    "url": "https://en.thepickychemist.com/product-page/kithungururu-aa-100-250g",
    "name": "Kithungururu AB #100",
    "notes": [
      "blackberry",
      "blackcurrant",
      "green tea"
    ],
    "producer": "Kithungururu Factory",
    "process": "Washed"
  },
  {
    "roaster": "The Picky Chemist",
    "url": "https://en.thepickychemist.com/product-page/mutheka-kiandu-aa-009-250g",
    "name": "Mutheka Kiandu AA #009",
    "notes": [
      "rhubarb",
      "lime"
    ],
    "producer": "Mutheka Farmers Cooperative Society",
    "process": "Washed"
  },
  {
    "roaster": "The Picky Chemist",
    "url": "https://en.thepickychemist.com/product-page/colombia-finca-el-turpial-sl-28-sl-34",
    "name": "El Turpial - SL-28 & SL-34",
    "notes": [
      "cherry",
      "red berries",
      "raisin"
    ],
    "producer": "Emerson Felipe Narváez",
    "process": "Washed"
  },
  {
    "roaster": "The Picky Chemist",
    "url": "https://en.thepickychemist.com/product-page/colombia-finca-el-turpial-washed-geisha-lot-4",
    "name": "El Turpial - Washed Geisha - Lot 4",
    "notes": [
      "stone fruit",
      "mango"
    ],
    "producer": "Emerson Felipe Narváez",
    "process": "Washed"
  },
  {
    "roaster": "The Picky Chemist",
    "url": "https://en.thepickychemist.com/product-page/hacienda-la-esmeralda-private-collection-ca%C3%B1as-verdes-washed-geisha-80g",
    "name": "Hacienda La Esmeralda",
    "notes": [
      "jasmine",
      "citrus"
    ],
    "producer": "Hacienda La Esmeralda",
    "process": "Washed"
  },
  {
    "roaster": "The Picky Chemist",
    "url": "https://en.thepickychemist.com/product-page/gesha-village-lot-26134-oma-washed-100g",
    "name": "Gesha Village - Lot #26/134",
    "notes": [
      "bergamot",
      "white blossoms",
      "yellow peach"
    ],
    "producer": "Gesha Village Coffee Estate",
    "process": "Washed"
  },
  {
    "roaster": "The Picky Chemist",
    "url": "https://en.thepickychemist.com/product-page/gesha-village-lot-26127-oma-natural-100g",
    "name": "Gesha Village - Lot #26/127",
    "notes": [
      "strawberry jam",
      "blueberry",
      "wild rose"
    ],
    "producer": "Gesha Village Coffee Estate",
    "process": "Natural"
  }
];
const norm=value=>String(value??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
async function probe(t){
 const errors=[];
 const deadlineAt=Date.now()+25_000;
 let response,preview,sourceUrl=t.url,diagnostic;
 try{
  if(!safeCoffeeUrl(t.url))throw new Error('unsafe URL');
  response=await fetchPublicCoffeeHtml(t.url,{deadlineAt});
  if(response?.reason==='page_too_large'&&isCoffeeProductDetailUrl(t.url))
   response=await fetchPublicCoffeeProductRetry(response.source_url||t.url,{deadlineAt});
  sourceUrl=response?.source_url||t.url;
  if(response?.ok){
   const compact=compactCoffeeProductHtml(response.html);
   preview=extractPublicCoffeeFacts(compact||response.html,{source_url:sourceUrl});
   if(t.name==='Gesha Village - Lot #26/134'&&!preview?.fields?.tasting_notes){
    const clean=(s,max=9999)=>String(s||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/\s+/g,' ').trim().slice(0,max);
    const html=compact||response.html;
    const blocks=productCoffeeProse(html,clean).filter(b=>/bergamot|white blossoms/i.test(b.text)).slice(0,6).map(b=>({tag:b.tag,section:b.section,educational:b.educational,text:b.text.slice(0,600)}));
    const profiles=selectedCurrentDescriptionLiteralProfile(html,{clean,name:preview?.fields?.name||t.name});
    const structured=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]{1,160000}?)<\/script>/gi)].flatMap(m=>{try{const x=JSON.parse(m[1]);return [x,...(x['@graph']||[])].filter(y=>String(y['@type']).includes('Product')).map(y=>({name:y.name,description:String(y.description||'').slice(0,1800)}));}catch{return []}}).slice(0,4);
    diagnostic={blocks,profiles,structured};
   }
   if(!preview?.ok&&compact&&compact!==response.html)
    preview=extractPublicCoffeeFacts(response.html,{source_url:sourceUrl});
  }
  if(shopifyProductRequest(sourceUrl)){
   const selected=await extractShopifyProduct(sourceUrl,{deadlineAt});
   preview=mergePublicProductPreview(preview,selected);
  }
  if(!preview?.ok) errors.push('UNPARSED: '+(response?.reason||preview?.reason||'unknown'));
  else{
   const fields=preview.fields||{};
   if(!norm(fields.name).includes(norm(t.name)))errors.push('selected identity mismatch: '+fields.name);
   for(const note of t.notes)if(!norm(fields.tasting_notes).includes(norm(note)))errors.push('missing printed note: '+note);
   if(t.roaster==='The Picky Chemist'&&norm(fields.roaster)!==norm(t.roaster))errors.push('roaster misattributed: '+fields.roaster);
   if(t.roaster==='PERC'&&!/^perc(?: coffee| webstore)?$/i.test(fields.roaster||''))errors.push('roaster misattributed: '+fields.roaster);
   if(t.roast&&norm(fields.roast_level)!==norm(t.roast))errors.push('explicit roast mismatch: '+fields.roast_level);
   if(t.producer&&!norm(fields.producer).includes(norm(t.producer)))errors.push('printed producer mismatch');
   if(t.process&&!norm(fields.process).includes(norm(t.process)))errors.push('printed process mismatch');
   if(/decaf/i.test(t.name)&&/^(ethyl acetate|sugarcane|swiss water|water process)$/i.test(fields.process||''))errors.push('decaf method misclassified as green processing');
  }
 }catch(error){errors.push(String(error));}
 return {roaster:t.roaster,url:t.url,sourceUrl,expected:t,fields:preview?.fields||{},conflicts:preview?.conflicts||[],roaster_details:preview?.roaster_details||null,diagnostic,profile_source_facts:(preview?.source_facts||[]).filter(f=>f.field==='tasting_notes').slice(0,10),html_sha256:response?.ok?createHash('sha256').update(response.html).digest('hex'):null,errors};
}
const results=[];
for(let i=0;i<targets.length;i+=3){
 const rows=await Promise.all(targets.slice(i,i+3).map(probe));
 for(const row of rows){results.push(row);console.log('[DIC PERC PICKY] '+JSON.stringify(row));}
}
const failures=results.filter(x=>x.errors.length);
console.log('[DIC PERC PICKY SUMMARY] '+JSON.stringify({attempted:results.length,passed:results.length-failures.length,failed:failures.length,unparsed:failures.filter(x=>x.errors.some(e=>e.startsWith('UNPARSED'))).length}));
if(failures.length)process.exitCode=1;
