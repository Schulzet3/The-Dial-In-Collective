import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {smoke} from '../scripts/release/production-readonly-smoke.mjs';

const config=readFileSync(new URL('../netlify.toml',import.meta.url),'utf8');
const manifest=readFileSync(new URL('../site/manifest.webmanifest',import.meta.url),'utf8');
const response=type=>new Response(manifest,{status:200,headers:{'content-type':type}});

test('Netlify explicitly serves only the install manifest as manifest JSON',()=>{
 const rules=config.split(/^\[\[headers\]\]\s*$/m).slice(1);
 const exact=rules.filter(rule=>/^\s*for\s*=\s*"\/manifest\.webmanifest"\s*$/m.test(rule));
 assert.equal(exact.length,1,'one exact-path rule, not a wildcard');
 assert.match(exact[0],/\[headers\.values\]\s*\n\s*Content-Type\s*=\s*"application\/manifest\+json; charset=utf-8"/);
 assert.equal(rules.length,1,'do not broaden MIME overrides to unrelated resources');
 assert.match(config,/publish = "dist"/);
 assert.match(config,/should-ignore-build\.mjs/);
 assert.match(config,/DIC_BUILD_ALLOWED/);
});

test('manifest identity and launch settings remain valid',()=>{
 const value=JSON.parse(manifest);
 assert.equal(value.name,'The Dial In Collective');
 for(const key of ['id','start_url','scope'])assert.equal(value[key],'/');
 assert.equal(value.display,'standalone');
 assert.ok(value.icons.length>=2);
});

test('strict read-only smoke accepts the configured manifest MIME',async()=>{
 const calls=[];
 const result=await smoke({paths:['/manifest.webmanifest'],fetchImpl:async(url,options)=>{
  calls.push({url,options});return response('application/manifest+json; charset=utf-8');
 }});
 assert.equal(result.checks.length,1);assert.equal(result.read_only,true);
 assert.equal(calls[0].options.method,'GET');assert.equal(calls[0].options.redirect,'error');
});

test('correct manifest bytes cannot conceal binary MIME or HTML fallback',async()=>{
 for(const type of ['application/octet-stream','text/html; charset=utf-8']){
  await assert.rejects(smoke({paths:['/manifest.webmanifest'],fetchImpl:async()=>response(type)}),/Production smoke failed \/manifest\.webmanifest/);
 }
});
