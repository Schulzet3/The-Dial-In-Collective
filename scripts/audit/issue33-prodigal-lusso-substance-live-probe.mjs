#!/usr/bin/env node
// Current owner-requested three-roaster source cohort. Public read-only; never save or publish.
import {createHash} from 'node:crypto';
import {safeCoffeeUrl,fetchPublicCoffeeHtml,fetchPublicCoffeeProductRetry,isCoffeeProductDetailUrl} from '../../src/server/coffee-url-guard.mjs';
import {compactCoffeeProductHtml} from '../../src/server/coffee-product-prep.mjs';
import {extractPublicCoffeeFacts} from '../../src/server/coffee-page-metadata.mjs';
import {productCoffeeProse} from '../../src/server/coffee-product-prose.mjs';
import {shopifyProductRequest,extractShopifyProduct,mergePublicProductPreview} from '../../src/server/coffee-shopify-ajax.mjs';
const targets=[
  {
    "roaster": "Prodigal",
    "url": "https://getprodigal.com/products/nido-del-aguila",
    "name": "Nido Del Aguila",
    "notes": [
      "orange",
      "cranberry",
      "grape"
    ],
    "origin": "Peru",
    "process": "Anaerobic",
    "variety": "Red Gesha",
    "producer": "Gino Marin Ciriaco"
  },
  {
    "roaster": "Prodigal",
    "url": "https://getprodigal.com/products/el-espejo-lot-1",
    "name": "El Espejo Lot #1",
    "notes": [
      "tangerine",
      "dried cherry",
      "melon"
    ],
    "origin": "Colombia",
    "process": "Honey",
    "variety": "Pink Bourbon",
    "producer": "Reinel Borbon"
  },
  {
    "roaster": "Prodigal",
    "url": "https://getprodigal.com/products/finca-la-roca-v",
    "name": "Finca La Roca V",
    "notes": [
      "plum jam",
      "apricot",
      "melon"
    ],
    "origin": "Colombia",
    "process": "Honey",
    "producer": "Jorge Rojas"
  },
  {
    "roaster": "Prodigal",
    "url": "https://getprodigal.com/products/trinidad",
    "name": "Trinidad",
    "notes": [
      "rhubarb",
      "orange",
      "red wine"
    ],
    "origin": "Colombia",
    "process": "Anaerobic",
    "variety": "Pink Bourbon",
    "producer": "Tirso Castro"
  },
  {
    "roaster": "Prodigal",
    "url": "https://getprodigal.com/products/diamond-reserve",
    "name": "Diamond Reserve",
    "notes": [
      "cherry",
      "guava",
      "apricot"
    ],
    "origin": "Colombia",
    "process": "Washed",
    "producer": "Luis Caicedo"
  },
  {
    "roaster": "Prodigal",
    "url": "https://getprodigal.com/products/las-perlitas-chiroso-espresso",
    "name": "Las Perlitas Chiroso Espresso",
    "notes": [
      "orange",
      "currant",
      "clove"
    ],
    "origin": "Colombia",
    "process": "Washed",
    "variety": "Chiroso"
  },
  {
    "roaster": "Prodigal",
    "url": "https://getprodigal.com/products/las-perlitas-chiroso",
    "name": "Las Perlitas Chiroso",
    "notes": [
      "orange",
      "currant",
      "clove"
    ],
    "origin": "Colombia",
    "process": "Washed",
    "variety": "Chiroso"
  },
  {
    "roaster": "Prodigal",
    "url": "https://getprodigal.com/products/alpenglow",
    "name": "Alpenglow",
    "notes": [
      "pineapple",
      "orange pulp",
      "cranberry"
    ],
    "process": "Washed"
  },
  {
    "roaster": "Prodigal",
    "url": "https://getprodigal.com/products/mulu-espresso",
    "name": "Mulu Espresso",
    "notes": [
      "orange",
      "cran-apple",
      "cherry"
    ],
    "origin": "Ethiopia"
  },
  {
    "roaster": "Prodigal",
    "url": "https://getprodigal.com/products/habtamu-danche-espresso",
    "name": "Habtamu Danche Espresso",
    "notes": [
      "apricot",
      "pineapple",
      "jasmine"
    ],
    "origin": "Ethiopia",
    "process": "Washed"
  },
  {
    "roaster": "Prodigal",
    "url": "https://getprodigal.com/products/o-night-divine",
    "name": "O Night Divine",
    "notes": [
      "grape",
      "candied orange",
      "maple"
    ],
    "process": "Washed"
  },
  {
    "roaster": "Prodigal",
    "url": "https://getprodigal.com/products/milk-blend-espresso",
    "name": "Milk Blend Espresso",
    "notes": []
  },
  {
    "roaster": "Prodigal",
    "url": "https://getprodigal.com/products/boulder-blend-1",
    "name": "Boulder Blend",
    "notes": []
  },
  {
    "roaster": "Caffe Lusso",
    "url": "https://caffelusso.com/collections/coffee/products/hearth-fire-holiday-blend",
    "name": "Hearth & Fire Holiday Blend",
    "notes": [
      "dark chocolate",
      "candied berries",
      "warm baking spices"
    ]
  },
  {
    "roaster": "Caffe Lusso",
    "url": "https://caffelusso.com/collections/coffee/products/gran-miscela-carmo-espresso-blend",
    "name": "Gran Miscela Carmo Espresso Blend",
    "notes": [
      "milk chocolate",
      "caramel"
    ],
    "roast_level": "Medium",
    "producer_blank": true,
    "qualified": "Separate estate/component credits are not a named whole-blend producer."
  },
  {
    "roaster": "Caffe Lusso",
    "url": "https://caffelusso.com/collections/coffee/products/lionshare-espresso-blend",
    "name": "Lionshare Espresso Blend",
    "notes": [
      "cranberry",
      "salted chocolate"
    ],
    "roast_level": "Medium"
  },
  {
    "roaster": "Caffe Lusso",
    "url": "https://caffelusso.com/collections/coffee/products/rescue-freedom-blend",
    "name": "Atlas Free Blend",
    "notes": [
      "blueberry cobbler",
      "almond"
    ],
    "roast_level": "Medium"
  },
  {
    "roaster": "Caffe Lusso",
    "url": "https://caffelusso.com/collections/coffee/products/cold-brew-blend",
    "name": "Cold Brew Blend",
    "notes": [
      "mixed berries",
      "chocolate mousse"
    ],
    "roast_level": "Medium Light"
  },
  {
    "roaster": "Caffe Lusso",
    "url": "https://caffelusso.com/collections/coffee/products/decaf-blend",
    "name": "Decaf Blend",
    "notes": [
      "brown sugar",
      "toasted walnut"
    ],
    "roast_level": "Medium",
    "decaffeination_method": "Water Process"
  },
  {
    "roaster": "Caffe Lusso",
    "url": "https://caffelusso.com/collections/coffee/products/guatemala-finca-florencia",
    "name": "Guatemala Finca Florencia",
    "notes": [
      "baking chocolate",
      "orange peel"
    ],
    "roast_level": "Medium Dark",
    "origin": "Guatemala"
  },
  {
    "roaster": "Caffe Lusso",
    "url": "https://caffelusso.com/collections/coffee/products/sumatra-mutu-batak",
    "name": "Dark Sumatra",
    "notes": [
      "fresh earth",
      "cocoa"
    ],
    "roast_level": "Dark",
    "origin": "Indonesia"
  },
  {
    "roaster": "Caffe Lusso",
    "url": "https://caffelusso.com/collections/coffee/products/ethiopia-guji",
    "name": "Ethiopia Zema",
    "notes": [
      "blueberries & cream",
      "mango lassi",
      "dark honey"
    ],
    "origin": "Ethiopia",
    "process": "Natural",
    "qualified": "Visible Light vs printed label alt Light-Medium; audit any competing source facts."
  },
  {
    "roaster": "Caffe Lusso",
    "url": "https://caffelusso.com/collections/coffee/products/classic-drip",
    "name": "Classic Drip",
    "notes": [
      "toasted almonds",
      "citrus finish"
    ],
    "roast_level": "Medium Light",
    "process": "Washed"
  },
  {
    "roaster": "Caffe Lusso",
    "url": "https://caffelusso.com/collections/coffee/products/costa-rica-la-minita",
    "name": "Costa Rica La Minita",
    "notes": [
      "sweet citrus",
      "cocoa nibs",
      "clean finish"
    ],
    "origin": "Costa Rica",
    "roast_level": "Medium Light"
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/panama-finca-sophia-auction-lot-reserve-washed-3/",
    "name": "Panama Finca Sophia Auction Lot Reserve Washed 3",
    "notes": [
      "bergamot",
      "raspberry",
      "red grape",
      "peach",
      "honey"
    ],
    "origin": "Panama",
    "qualified": "Both current washed/honey statements must be flagged; fermentation and drying claims also require review.",
    "process_conflict": true
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/ethiopia-bedaye/",
    "name": "Ethiopia Bedaye",
    "notes": [
      "peach",
      "orange",
      "earl grey",
      "red fruits",
      "mango"
    ],
    "origin": "Ethiopia",
    "process": "Natural",
    "producer": "Metad"
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/ethiopia-dini/",
    "name": "Ethiopia Dini",
    "notes": [
      "red fruits",
      "blueberry",
      "blackcurrant",
      "black fruits",
      "orange"
    ],
    "origin": "Ethiopia",
    "process": "Natural",
    "producer": "Metad",
    "qualified": "Specific current 74140 claim, generic heirloom label preserved.",
    "variety": "74140"
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/panama-finca-deborah-unique-terroir/",
    "name": "Panama Finca Deborah Unique Terroir",
    "notes": [
      "jasmine",
      "lemon",
      "bergamote"
    ],
    "origin": "Panama",
    "process": "Washed",
    "producer": "Jamison Savage"
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/panama-iris-estate-terroir-2026/",
    "name": "Panama Iris Estate Terroir",
    "notes": [
      "jasmine",
      "violette",
      "litchi",
      "lemon",
      "bergamote"
    ],
    "origin": "Panama",
    "process": "Washed",
    "producer": "Jamison Savage"
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/panama-black-moon-farm-chiroso-21-33/",
    "name": "Panama Black Moon Farm Chiroso Lot 21/33",
    "notes": [
      "blackcurrant",
      "mango",
      "jackfruit",
      "passionfruit",
      "raspberry"
    ],
    "origin": "Panama",
    "process": "Anaerobic",
    "variety": "Chiroso",
    "producer": "Ratibor Hartmann"
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/panama-elida-estate-loma-washed-crd/",
    "name": "Panama Elida Estate Loma washed CRD",
    "notes": [
      "jasmine",
      "Long Jin tea"
    ],
    "origin": "Panama",
    "process": "Washed"
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/panama-morgan-estate-terroir/",
    "name": "Panama Morgan Estate Terroir",
    "notes": [
      "jasmine",
      "violette",
      "bergamote"
    ],
    "origin": "Panama",
    "process": "Washed",
    "producer": "Jamison Savage"
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/panama-finca-deborah-umbra/",
    "name": "Panama Finca Deborah Umbra",
    "notes": [
      "mango",
      "passionfruit",
      "strawberry",
      "papaya",
      "persimmon"
    ],
    "origin": "Panama",
    "process": "Natural",
    "producer": "Jamison Savage"
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/panama-mi-finquita-chibor-lot-126/",
    "name": "Panama Mi Finquita Chibor Lot 126",
    "notes": [
      "bergamot",
      "jasmine"
    ],
    "origin": "Panama",
    "qualified": "Preserve stage descriptions; future rest changes not promoted."
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/panama-auromar-catalina/",
    "name": "Panama Auromar Catalina",
    "notes": [
      "mango",
      "jackfruit",
      "passionfruit",
      "papaya",
      "guava"
    ],
    "origin": "Panama",
    "process": "Natural",
    "producer": "Roberto Brenes",
    "qualified": "Altitude printed as mm, do not silently reinterpret."
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/colombia-finca-la-betania-red-honey/",
    "name": "Colombia Finca La Betania Red Honey",
    "notes": [
      "peach",
      "apricot",
      "red fruits",
      "mango"
    ],
    "origin": "Colombia",
    "qualified": "Direct stage notes independently reviewed in first hosted capture.",
    "process": "Honey",
    "producer": "Linarco Rodríguez"
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/panama-elida-estate-falda-washed-crd/",
    "name": "Panama Elida Estate Falda washed CRD",
    "notes": [
      "jasmine",
      "violette",
      "peach",
      "apricot"
    ],
    "origin": "Panama",
    "qualified": "Direct stage notes independently reviewed in first hosted capture.",
    "process": "Washed"
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/ethiopia-banko-gotiti/",
    "name": "Ethiopia Banko Gotiti",
    "notes": [
      "peach",
      "apricot",
      "strawberry",
      "violette",
      "lavender",
      "bergamot"
    ],
    "origin": "Ethiopia",
    "process": "Washed",
    "qualified": "Verify literal sensory section; producer group and station roles distinct."
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/kenya-kagumo/",
    "name": "Kenya Kagumo",
    "notes": [
      "tomato",
      "peach"
    ],
    "origin": "Kenya",
    "process": "Washed",
    "qualified": "Future floral prediction must not be promoted as current notes."
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/panama-mi-finquita-chibor-lot-123/",
    "name": "Panama Mi Finquita Chibor Lot 123",
    "notes": [
      "jasmine",
      "violette",
      "orange blossom",
      "honeysuckle",
      "orange",
      "blueberry",
      "chamomile",
      "linden",
      "earl grey"
    ],
    "origin": "Panama",
    "qualified": "Direct stage notes independently reviewed in first hosted capture.",
    "process": "Washed"
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/panama-hacienda-la-esmeralda-fundador/",
    "name": "Panama Hacienda La Esmeralda Fundador",
    "notes": [
      "violette",
      "strawberry",
      "passionfruit",
      "jasmine",
      "rose",
      "lychee",
      "cherry",
      "peach",
      "cascara"
    ],
    "origin": "Panama",
    "producer": "Peterson family",
    "qualified": "Current short Natural vs main Washed must be flagged.",
    "process_conflict": true
  },
  {
    "roaster": "Substance Cafe",
    "url": "https://www.substancecafe.com/product/ethiopia-gesha-village-lot-137-2026/",
    "name": "Ethiopia Gesha Village Lot 137",
    "notes": [
      "violette",
      "strawberry",
      "rose",
      "lychee",
      "cherry"
    ],
    "origin": "Ethiopia",
    "process": "Natural",
    "producer": "Rachel Samuel",
    "qualified": "Inspect direct sensory section; French labels and same current lot."
  }
];
const norm=x=>String(x??'').replace(/[™®]/g,'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim();
const aliases={Prodigal:/^prodigal(?: coffee)?$/,'Caffe Lusso':/^caffe lusso(?: roastery| coffee)?$/,'Substance Cafe':/^substance(?: cafe| coffee)?$/};
const roast=x=>norm(x).replace(/^light medium$/,'medium light').replace(/^dark medium$/,'medium dark');
const clean=(x,max=20000)=>String(x||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/\s+/g,' ').trim().slice(0,max);
async function probe(t){
 const errors=[];let response,preview,sourceUrl=t.url,selectedProse=[],diagnostic={};
 try{
  const deadlineAt=Date.now()+25_000;
  if(!safeCoffeeUrl(t.url))throw Error('unsafe URL');
  response=await fetchPublicCoffeeHtml(t.url,{deadlineAt});
  if(response?.reason==='page_too_large'&&isCoffeeProductDetailUrl(t.url))
   response=await fetchPublicCoffeeProductRetry(response.source_url||t.url,{deadlineAt});
  sourceUrl=response?.source_url||t.url;
  if(response?.ok){
   const compact=compactCoffeeProductHtml(response.html);
   preview=extractPublicCoffeeFacts(compact||response.html,{source_url:sourceUrl});
   if(!preview?.ok&&compact&&compact!==response.html)preview=extractPublicCoffeeFacts(response.html,{source_url:sourceUrl});
   const page=compact||response.html;
   const h1=page.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/i);
   diagnostic={title:clean(page.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'',500),meta:page.match(/<meta\b[^>]*(?:og:site_name|application-name|og:title)[^>]*>/gi)?.slice(0,12)||[],headings:productCoffeeProse(page,clean).filter(b=>/^h[1-6]$/.test(b.tag)).slice(0,20).map(b=>({tag:b.tag,text:b.text.slice(0,250)})),hero:h1?clean(page.slice(h1.index,h1.index+18000),2200):'',heroHtml:h1&&t.roaster==='Prodigal'?page.slice(h1.index,h1.index+6500).replace(/\s+/g,' '):'',siteNames:[...page.matchAll(/"(?:@type|name|url)"\s*:\s*"([^"]{1,170})"/g)].slice(0,45).map(m=>m[0])};
   selectedProse=productCoffeeProse(compact||response.html,clean).filter(b=>!b.educational&&/tast|when hot|when warm|when cold|notes|process|variet|producer|growing effort/i.test(b.text)).slice(0,14).map(b=>({tag:b.tag,section:b.section,text:b.text.slice(0,400)}));
  }
  if(shopifyProductRequest(sourceUrl))preview=mergePublicProductPreview(preview,await extractShopifyProduct(sourceUrl,{deadlineAt}));
  if(!preview?.ok)errors.push('UNPARSED: '+(response?.reason||preview?.reason||'unknown'));
  else{
   const f=preview.fields||{};
   if(!norm(f.name).includes(norm(t.name)))errors.push('selected identity mismatch');
   if(!aliases[t.roaster].test(norm(f.roaster)))errors.push('roaster mismatch');
   for(const n of t.notes)if(!norm(f.tasting_notes).includes(norm(n)))errors.push('missing printed note: '+n);
   for(const k of ['origin','process','variety','producer','decaffeination_method'])if(t[k]&&!norm(f[k]).includes(norm(t[k])))errors.push('printed '+k+' mismatch: '+t[k]);
   if(t.process_conflict&&(f.process||!preview.conflicts?.includes('process')))errors.push('genuine current green process disagreement not withheld');
   if(t.producer_blank&&f.producer)errors.push('unnamed blend contributor promoted as named producer');
   if(t.roast_level&&roast(f.roast_level)!==roast(t.roast_level))errors.push('printed roast mismatch: '+t.roast_level);
  }
 }catch(e){errors.push(String(e));}
 return {expected:t,sourceUrl,fields:preview?.fields||{},conflicts:preview?.conflicts||[],source_facts:(preview?.source_facts||[]).filter(f=>['tasting_notes','roast_level','process','producer','variety','origin'].includes(f.field)).slice(0,16),selectedProse,diagnostic:{title:diagnostic.title,meta:diagnostic.meta,hero:diagnostic.hero?.slice(0,500)},html_sha256:response?.ok?createHash('sha256').update(response.html).digest('hex'):null,errors};
}
const results=[];
for(let i=0;i<targets.length;i+=3){
 for(const row of await Promise.all(targets.slice(i,i+3).map(probe))){
  results.push(row);console.log('[DIC THREE ROASTERS] '+JSON.stringify(row));
 }
}
const failed=results.filter(x=>x.errors.length);
console.log('[DIC THREE ROASTERS SUMMARY] '+JSON.stringify({attempted:results.length,passed_checked_assertions:results.length-failed.length,failed:failed.length,by_roaster:Object.fromEntries(Object.keys(aliases).map(r=>[r,{attempted:results.filter(x=>x.expected.roaster===r).length,passed:results.filter(x=>x.expected.roaster===r&&!x.errors.length).length}])),source_qualifications:targets.filter(t=>t.qualified||!t.notes.length).map(t=>({name:t.name,qualification:t.qualified||'No independently asserted tasting-note set'}))}));
if(failed.length)process.exitCode=1;
