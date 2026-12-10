import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {walkthroughMarkup,gettingStartedMarkup,firstSetupWelcomeMarkup,WALKTHROUGH_SHA256} from '../site/cloud/help.js';
import {fileAllowlist} from '../scripts/audit/site-integrity.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const containsActiveHelpVideoFit=css=>/\.help-video-frame\s+video\s*\{[^}]*\bobject-fit\s*:\s*contain(?:\s*[;}])/.test(css.replace(/\/\*[\s\S]*?\*\//g,''));
test('first-use and Settings offer keyboard-operable help routes',()=>{
 const app=read('site/cloud/main.js');
 assert.match(app,/Help &amp; Getting Started/);
 for(const a of ['watch-walkthrough','getting-started-guide'])assert.ok(app.includes("if(a==='"+a+"')"),a);
 assert.match(app,/if\(!setup\)return firstSetupWelcomeMarkup\(\)/);
 assert.match(firstSetupWelcomeMarkup(),/data-action="getting-started-guide"/);
 const guide=gettingStartedMarkup();
 for(const x of ['Log A Shot','Save Shot &amp; Get Suggestion','Shot History','Astringency','support@dialincollective.com'])assert.ok(guide.includes(x),x);
 assert.doesNotMatch(guide,/<script|onclick=|onerror=/i);
});
test('video controls, optional captions and readable layout',()=>{
 const h=walkthroughMarkup();
 assert.match(h,/<video[^>]*controls[^>]*playsinline[^>]*preload="metadata"/);
 assert.doesNotMatch(h,/autoplay/);
 assert.match(h,/kind="captions"/);assert.doesNotMatch(h,/<track[^>]*\bdefault\b/);
 assert.match(h,/data-walkthrough-error/);
 assert.match(h,/Transcript and accessible alternative/);
 assert.equal(containsActiveHelpVideoFit(read('site/visual.css')),true);
 assert.match(WALKTHROUGH_SHA256,/^[a-f0-9]{64}$/);
 for(const p of ['cloud/help.js','media/first-shot.en.vtt','media/first-shot-transcript.txt','media/first-shot-poster.svg'])assert.ok(fileAllowlist().has(p),p);
});

test('help video object-fit rule is active, not a commented or unrelated CSS declaration',()=>{
 const live='.help-video-frame video{display:block;object-fit:contain;border:0}';
 assert.equal(containsActiveHelpVideoFit(live),true);
 for(const disabled of ['/* '+live+' */','.other video{object-fit:contain}',
  '.help-video-frame video{/*object-fit:contain*/display:block}'])
  assert.equal(containsActiveHelpVideoFit(disabled),false,disabled);
});
test('exact approved video bytes exist and are playable MP4 format',()=>{
 const p=new URL('../site/media/first-shot-walkthrough.mp4',import.meta.url),bytes=readFileSync(p);
 assert.equal(bytes.length,5189416);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'8fd97805543d28578ee7a0622c46b44fd3242b407745b6776d42dcec5126aec9');
 assert.equal(bytes.toString('ascii',4,8),'ftyp');
 assert.ok(bytes.includes(Buffer.from('moov')),'MP4 requires indexed metadata for seeking');
 assert.ok(bytes.includes(Buffer.from('mdat')),'MP4 has actual media samples');
 const build=read('build_cloud.mjs');
 assert.ok(build.includes("'media/first-shot-walkthrough.mp4'"));
 assert.match(build,/walkthrough video missing or SHA-256 does not match approved source/i);
 assert.match(build,/!file\.endsWith\('\.mp4'\)/,'PWA must not cache video as a static shell resource');
});
test('approved English captions are valid ordered WebVTT and stay within runtime',()=>{
 const vtt=read('site/media/first-shot.en.vtt');
 assert.match(vtt,/^WEBVTT\s*\n/);
 const pairs=[...vtt.matchAll(/(\d\d:\d\d:\d\d\.\d\d\d) --> (\d\d:\d\d:\d\d\.\d\d\d)/g)];
 assert.equal(pairs.length,21);
 const seconds=s=>{const h=s.split(':');return Number(h[0])*3600+Number(h[1])*60+Number(h[2])};
 let previous=0;
 for(const [,a,b] of pairs){assert.ok(seconds(a)>=previous-0.005);assert.ok(seconds(b)>seconds(a));previous=seconds(b)}
 assert.equal(previous,130.6);
});

test('approved V6 guide starts with Web App installation, then optional video and six steps',()=>{
 const h=gettingStartedMarkup();
 for(const label of ['iPhone','Safari','Android','Chrome','Add to Home Screen','Open as Web App','Install','Create shortcut','Equipment Details (Optional)','automatically approved after duplicate and conflict checks','private shots','Make Current Recipe','Cloud Sync Details'])assert.ok(h.includes(label),label);
 assert.ok(h.indexOf('help-install-title')<h.indexOf('data-guide-player'));
 assert.ok(h.indexOf('data-guide-player')<h.indexOf('class="help-steps"'));
 assert.match(h,/<video data-guide-player controls playsinline preload="metadata"/);
 assert.doesNotMatch(h,/<track[^>]*\bdefault\b|<video[^>]*\bautoplay\b|Hambela.*Yirgacheffe/);
 assert.match(h,/data-guide-error/);
 assert.match(h,/first-shot-transcript\.txt/);
 assert.match(read('site/cloud/main.js'),/showGettingStarted\(\).*data-guide-player.*data-guide-error/);
 assert.match(read('site/visual.css'),/\.help-platforms\{display:grid/);
 assert.match(read('site/visual.css'),/@media\(max-width:480px\)\{\.help-platforms\{grid-template-columns:1fr\}/);
});

test('signed-out home offers the existing setup guide before account creation',()=>{
 const app=read('site/cloud/main.js');
 const auth=app.slice(app.indexOf(' auth(){'),app.indexOf(' coffees(){'));
 const link="!reset&&!signup?button('View Setup Guide &amp; Video','getting-started-guide','','secondary full space-top')";
 assert.ok(auth.includes(link),'public control uses the existing fixed guide dialog only on sign-in');
 assert.ok(auth.indexOf(link)<auth.indexOf("'Create An Account'"));
 assert.ok(auth.indexOf('if(this.identity)')<auth.indexOf(link));
 assert.match(app,/if\(a==='getting-started-guide'\)\{this\.showGettingStarted\(\);return;\}/);
 assert.match(gettingStartedMarkup(),/data-guide-player/);
 assert.match(gettingStartedMarkup(),/class="help-steps"/);
});
