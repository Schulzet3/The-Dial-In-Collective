import test from 'node:test';
import assert from 'node:assert/strict';
import {selectedCurrentDescriptionLiteralProfile} from '../src/server/coffee-selected-description-sensory.mjs';
import {extractPublicCoffeeFacts} from '../src/server/coffee-page-metadata.mjs';
import {preferredCoffeeRoasterName} from '../src/server/coffee-product-identity.mjs';

const clean=(text,max=9999)=>text.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
const read=(p,{story=false}={})=>selectedCurrentDescriptionLiteralProfile(
 '<main><h1>Selected lot</h1>'+(story?'<h2>THE DEETS!</h2>':'')+'<p>'+p+'</p></main>',
 {clean,name:'Selected lot'});
test('current story waves, hints, baking-spice analogy and bounded positive list',()=>{
 assert.equal(read('The result is a sweet, fruity coffee with waves of strawberry, blackberry, and cantaloupe.',{story:true})?.value,'strawberry, blackberry, cantaloupe');
 assert.equal(read('The result is refined and expressive, with floral notes, hints of cinnamon, pistachio, and panela, a creamy texture, and soft citrus undertones.',{story:true})?.value,'floral, cinnamon, pistachio, panela');
 assert.equal(read('This coffee focuses on sweet, baking spices. Think cinnamon roll and spice cake.',{story:true})?.value,'cinnamon roll, spice cake');
 assert.equal(read('Look for a balanced cup with smooth notes of vanilla, toffee, chocolate, and none of the catawampus of those edgy caff coffees.',{story:true})?.value,'vanilla, toffee, chocolate');
});
test('literal sensory list stops before support prose and retains filter qualification',()=>{
 assert.equal(read('Vibrant notes of stone fruit and ripe mango are supported by juicy citrus acidity.')?.value,'stone fruit, ripe mango');
 const profile=read('As filter coffee, it reveals notes of bergamot, white blossoms, and yellow peach, supported by buttery sweetness.');
 assert.equal(profile?.value,'bergamot, white blossoms, yellow peach');
 assert.equal(profile?.method,'filter coffee');
});
test('unrelated product, educational, conditional, incompatible and ingredient evidence fail closed',()=>{
 assert.equal(read('If served with milk, vibrant notes of chocolate and caramel are supported by creamy sweetness.'),null);
 assert.equal(read('Vibrant notes of stone fruit and ripe mango are supported by citrus. Vibrant notes of cocoa and cherry are supported by acidity.'),null);
 assert.equal(read('Look for a balanced cup with smooth notes of vanilla, toffee, chocolate.'),null);
 assert.equal(read('The result is a coffee with waves of cherries and dried seeds.',{story:true}),null);
 assert.equal(selectedCurrentDescriptionLiteralProfile('<main><h1>Selected lot</h1><h2>Brewing guide</h2><p>Vibrant notes of chocolate and caramel are supported by sweetness.</p></main>',{clean,name:'Selected lot'}),null);
});
test('roaster URL corruption is never favored over a literal clean name',()=>{
 assert.equal(preferredCoffeeRoasterName('Example Coffeehttps://admin.shopify.com/store/example','Example Coffee'),'Example Coffee');
 assert.equal(preferredCoffeeRoasterName('Example Coffee','Example Coffeehttps://admin.shopify.com/store/example'),'Example Coffee');
});
test('matched merchant title and producer label distinguish grower from roaster',()=>{
 const url='https://en.examplemerchant.com/product-page/estate-lot';
 const json={'@context':'https://schema.org','@type':'Product',name:'Estate Lot',url,brand:{'@type':'Brand',name:'Estate Grower'},description:'Producer: Estate Grower'};
 const page='<html><head><title>Estate Lot | Example Merchant</title><meta property="og:site_name" content="Example Merchant"><meta property="og:url" content="'+url+'"><script type="application/ld+json">'+JSON.stringify(json)+'</script></head><body><main><h1>Estate Lot</h1><p>Producer: Estate Grower</p></main></body></html>';
 const result=extractPublicCoffeeFacts(page,{source_url:url});
 assert.equal(result.ok,true);
 assert.equal(result.fields.producer,'Estate Grower');
 assert.equal(result.fields.roaster,'Example Merchant');
});

test('exact selected structured description preserves filter notes without inventing roast',()=>{
 const url='https://examplemerchant.com/product-page/estate-lot';
 const json={'@context':'https://schema.org','@type':'Product',name:'Estate Lot',url,brand:{'@type':'Brand',name:'Example Merchant'},description:'This washed coffee expresses a floral profile. As filter coffee, it reveals notes of bergamot, white blossoms, and yellow peach, supported by delicate sweetness. As espresso, the sweetness becomes more pronounced.'};
 const page='<html><head><title>Estate Lot | Example Merchant</title><script type="application/ld+json">'+JSON.stringify(json)+'</script></head><body><main><h1>Estate Lot</h1><p>Process: Washed</p></main></body></html>';
 const result=extractPublicCoffeeFacts(page,{source_url:url});
 assert.equal(result.ok,true);
 assert.equal(result.fields.tasting_notes,'bergamot, white blossoms, yellow peach');
 assert.equal(result.fields.roast_level,undefined);
 assert.ok(result.source_facts?.some(f=>f.field==='tasting_notes'&&f.source_type==='product_json'&&f.label.includes('filter coffee')));
});

test('Explicit current selected notes outrank a different descriptive sentence',()=>{
 const url='https://examplemerchant.com/product-page/estate-lot';
 const page='<html><head><meta property="og:type" content="product"><meta property="og:title" content="Estate Lot"><meta property="og:site_name" content="Example Merchant"></head><body><main><h1>Estate Lot</h1><p>Tasting Notes: cherry, cocoa</p><p>Vibrant notes of stone fruit and ripe mango are supported by juicy citrus acidity.</p></main></body></html>';
 const actual=extractPublicCoffeeFacts(page,{source_url:url});
 assert.equal(actual.ok,true);
 assert.match(actual.fields.tasting_notes||'',/cherry.*cocoa/i);
 assert.doesNotMatch(actual.fields.tasting_notes||'',/mango/i);
});
