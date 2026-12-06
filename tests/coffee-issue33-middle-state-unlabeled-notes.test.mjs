import test from 'node:test';
import assert from 'node:assert/strict';
import {extractProductFlavorProfiles} from '../src/server/coffee-flavor-evidence.mjs';
import {extractPublicCoffeeFacts} from '../src/server/coffee-page-metadata.mjs';

const clean=(value,max=1000)=>String(value||'').replace(/<[^<>]{0,2000}>/g,' ').replace(/&amp;/gi,'&').replace(/&nbsp;/gi,' ').replace(/\s+/g,' ').trim().slice(0,max);
const specs=['Producer: Various Smallholders','Location: Oromia','Varietal: Landraces','Process: Washed','Elevation: 2000-2050 masl'];
const paragraphs=rows=>rows.map(row=>'<p>'+row+'</p>').join('');
const html=(title,body)=>'<html><head><meta property="og:type" content="product"><meta property="og:title" content="'+title+'"><meta property="og:site_name" content="Middle State Coffee"></head><body><main><h1>'+title+'</h1><p>from $30.00</p><div class="ProductItem-details-excerpt">'+body+'</div></main></body></html>';
const cases=[
 ['HUVER CASTILLO / COLOMBIA GESHA','Fruity Pebbles, Lilac, Pineapple Lemonade',['Producer: Huver Castillo','Location: Buesaco, Nariño','Varietal: Gesha','Process: Anaerobic Washed with a 210 hour Fermentation','Elevation: 1800 masl'],'220grams'],
 ['Nano Genji / ETHIOPIA','Peach Candy, Crisp, Floral, Bergamot',specs],
 ['SEGUNDO VALENCIA / COLOMBIA','Golden Kiwi, Red Grape, White Chocolate, Complex',['Producer: Segundo Valencia','Location: Alto Naranjal','Varietal: Castillo, Colombia','Process: Washed','Elevation: 1950 masl']],
 ['BUESACO SARENI / COLOMBIA','Golden Kiwi, Red Grape, White Chocolate, Complex',['Producer: Various Smallholders','Location: Nariño','Varietal: Castillo, Caturra, Colombia','Process: Washed','Elevation: 2100 masl']],
 ['MUGAYA / KENYA','Stone Fruit, Juicy, Pomegranate',['Producer: Various Smallholders','Location: Kirinyaga','Varietal: SL-28, SL-34','Process: Washed','Elevation: 1700-1800 masl']],
 ['YUKRO / ETHIOPIA','Stone Fruit, Jasmine, Orange Gelato, Clean',['Producer: Various Smallholders','Location: Agaro','Varietal: Ethiopia Landraces','Process: Washed','Elevation: 1800-2200 masl']],
 ['JOSE VASQUEZ / COLOMBIA','Mandarin, Lemon Taffy, Turbinado Sugar, clean',['Producer: Jose Vasquez','Location: Antioguia, Andes','Varietal: Colombia, Castillo, Caturra','Process: Washed','Elevation: 1860 masl']],
 ['JOSÉ RAMIREZ / GUATEMALA','Orange Blossom, Plum, Red Grape, Cherry Pie',['Producer: José Ramirez','Location: Santiago Atitlan','Varietal: Bourbon, Caturra, Catuai, Paraiso','Process: Natural','Elevation: 1600-2000 masl']],
 ['BUKU SAYASA / ETHIOPIA','Mulberry, Sweet Cream, Watermelon, Rosehip',['Producer: Various Smallholders within the EDN Ethiopian Coffee.','Location: Guji Zone','Varietal: Heirloom','Process: Natural','Elevation: 1900-2300 masl']],
 ['LANDSPEED','Chocolate Cherries, Lemon/Lime, Cookies and Cream, Floral',['50% Ethiopia - Chelchele','50% Honduras - La Paz Aprocomsa','Elevation: 1650-2100 masl','Process: Fully Washed','Varietal: Heirloom, Caturra, Castillo']],
 ['Instant Coffee // FINCA ROSITA','Blood Orange, Red Plum, Candied Mango',['Location: Huila','Varietal: Tabi','Process: Washed','Elevation: 1700-1900 masl']]
];
for(const [title,notes,rows,weight] of cases){
 test('Middle State printed unlabeled cup profile: '+title,()=>{
  const body=paragraphs([...(weight?[weight]:[]),notes,...rows,'FOB Cost: $11.17 kg','Our Cost: $13.92 kg']);
  const page=html(title,body);
  assert.deepEqual(extractProductFlavorProfiles(page,{clean}),[notes]);
  const result=extractPublicCoffeeFacts(page,{source_url:'https://www.middlestatecoffee.com/shop/'+title.toLowerCase().replace(/[^a-z0-9]+/g,'-')});
  assert.equal(result.ok,true);
  assert.equal(result.fields.tasting_notes,notes);
 });
}
test('inline strong and BR-separated specs, plus wholesale price before profile',()=>{
 const page=html('Nano Genji / ETHIOPIA - 10oz Box',paragraphs(['$12.80 Each'])+'<p><strong>Peach Candy, Crisp, Floral, Bergamot</strong><br>'+specs.join('<br>')+'</p>');
 assert.deepEqual(extractProductFlavorProfiles(page,{clean}),['Peach Candy, Crisp, Floral, Bergamot']);
});
test('explicit current notes retain priority over an unlabeled pre-spec list',()=>{
 const page=html('Nano Genji / ETHIOPIA',paragraphs(['Peach Candy, Crisp, Floral, Bergamot',...specs,'Tasting Notes: Raspberry, Chocolate, Orange']));
 assert.deepEqual(extractProductFlavorProfiles(page,{clean}),['Raspberry, Chocolate, Orange']);
});
test('no invented notes for sample packs, decaf, prices, cultivar or origin lists',()=>{
 for(const [title,rows] of [['Sample Pack',['Three 280g boxes of coffee','Choose from current offerings']],['DECAF / COLOMBIA',['EA washed coffee from Colombia.','FOB Cost: $9.56kg','Our Cost: $13.88kg']],['Varieties',['Gesha, Caturra, Castillo',...specs]],['Countries',['Colombia, Ethiopia, Kenya',...specs]],['Price',['$10, $20, $30',...specs]]]){
  assert.deepEqual(extractProductFlavorProfiles(html(title,paragraphs(rows)),{clean}),[]);
 }
});
test('unrelated or incomplete adjacent specifications cannot assign tasting notes',()=>{
 const page=html('Current Coffee',paragraphs(['Grapefruit, Lilac, Pineapple','Location: Oromia','Process: Washed'])+'<div class="related-products">'+paragraphs(['Peach, Cocoa, Jasmine',...specs])+'</div>');
 assert.deepEqual(extractProductFlavorProfiles(page,{clean}),[]);
});
test('competing complete unlabeled selected lists are not guessed',()=>{
 const page=html('Current Coffee',paragraphs(['Peach, Jasmine, Honey',...specs,'Orange, Apple, Caramel',...specs]));
 assert.deepEqual(extractProductFlavorProfiles(page,{clean}),[]);
});
