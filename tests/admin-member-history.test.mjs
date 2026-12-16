import test from 'node:test';
import assert from 'node:assert/strict';
import {renderAdminAccessPanel,renderAdminMemberHistory,validateAdminMemberHistoryPage,validateAdminMemberCounts} from '../site/admin/view.js';
const id='10000000-0000-4000-8000-000000000001',other='20000000-0000-4000-8000-000000000001';
const page=(kind,items,total=items.length,offset=0)=>({member_id:id,kind,items,total,offset});
test('admitted active, admin and removed accounts offer history without altering access actions',()=>{
 const html=renderAdminAccessPanel({members:[{id,email:'<owner>',admin:true},{id:other,email:'member',enabled:false}]});
 assert.equal((html.match(/data-action="member-history-open"/g)||[]).length,2);
 assert.ok(html.includes('&lt;owner&gt;'));assert.ok(html.includes('Restore Access'));
});
test('exact identity and category, valid page size and owner on every row required',()=>{
 const good=page('shots',[{id:other,owner_id:id}]);
 assert.equal(validateAdminMemberHistoryPage(good,id,'shots',0),good);
 for(const bad of [{...good,member_id:other},{...good,offset:50},{...good,total:-1},{...good,items:[{id:other,owner_id:other}]},{...good,items:Array(51).fill(good.items[0])}])assert.throws(()=>validateAdminMemberHistoryPage(bad,id,'shots',0));
 assert.throws(()=>validateAdminMemberHistoryPage(good,id,'coffees',0));
});
test('history renders zero-shot coffees, shot metrics and ratings, never renders raw notes or edit controls',()=>{
 const html=renderAdminMemberHistory({id,email:'<member>',pages:{coffees:page('coffees',[{id,owner_id:id,coffee_name:'<coffee>',shot_count:0,status:'verified'}]),shots:page('shots',[{id:other,owner_id:id,library_entry_id:id,coffee_name:'Fixture',dose_g:18,yield_g:36,time_s:25,clarity:5,notes:'PRIVATE'}])}});
 for(const text of ['&lt;coffee&gt;','0 shots','18 g in / 36 g out','Clarity 5'])assert.ok(html.includes(text),text);
 assert.ok(!html.includes('&lt;member&gt;'));assert.ok(!html.includes('Close History'));assert.ok(!html.includes('member-history-close'));
 assert.ok(!html.includes('PRIVATE'));assert.ok(!html.includes('data-record-form'));
 assert.ok(html.includes('id="admin-member-library-'+id+'"'));assert.ok(html.includes('href="#admin-member-library-'+id+'"'));
 const offPage=renderAdminMemberHistory({id,pages:{coffees:page('coffees',[]),shots:page('shots',[{id:other,owner_id:id,library_entry_id:id}])}});
 assert.ok(offPage.includes('Library entry: '+id));assert.ok(!offPage.includes('href="#admin-member-library-'));
});
test('empty pages, errors and independent pagination are distinguishable',()=>{
 const html=renderAdminMemberHistory({id,pages:{coffees:page('coffees',[],75,50),shots:{error:true}}});
 assert.ok(html.includes('No saved coffees on this page'));assert.ok(html.includes('History unavailable'));assert.ok(html.includes('data-kind="coffees"'));assert.ok(!html.includes('data-kind="shots"'));
});

test('selected history is inline in exactly one account row and unlisted selections cannot render',()=>{
 const members=[{id,email:'First',enabled:true},{id:other,email:'Second',enabled:false}];
 const history={id,email:'First',pages:{coffees:page('coffees',[{id,owner_id:id,coffee_name:'Inline fixture'}]),shots:page('shots',[])}};
 const html=renderAdminAccessPanel({members},null,history);
 const rows=html.split('<li class="admin-member-row admin-account-row">');
 assert.equal(rows.length,3);
 assert.match(rows[1],/aria-expanded="true" aria-controls="admin-member-history"/);
 assert.ok(rows[1].includes('data-member-id="'+id+'"'));
 assert.ok(rows[1].includes('Inline fixture'));
 assert.match(rows[2],/aria-expanded="false"/);
 assert.ok(!rows[2].includes('admin-member-history'));
 assert.equal((html.match(/id="admin-member-history"/g)||[]).length,1);
 assert.ok(!renderAdminAccessPanel({members:[members[1]]},null,history).includes('id="admin-member-history"'));
 assert.ok(!renderAdminAccessPanel({members}).includes('id="admin-member-history"'));
 const switched=renderAdminAccessPanel({members},null,{id:other,email:'Second',pages:{}});
 assert.ok(!switched.split('<li class="admin-member-row admin-account-row">')[1].includes('admin-member-history'));
 assert.ok(switched.includes('data-member-id="'+other+'"'));
});

test('exact aggregate totals render for every collapsed account, including zero and protected/removed rows',()=>{
 const members=[{id,email:'First',admin:true},{id:other,email:'Second',enabled:false}];
 const data={items:[{member_id:other,saved_coffees:0,logged_shots:0},{member_id:id,saved_coffees:55,logged_shots:101}]};
 const counts=validateAdminMemberCounts(data,[id,other]);
 const html=renderAdminAccessPanel({members},null,null,counts);
 const rows=html.split('<li class="admin-member-row admin-account-row">');
 assert.match(rows[1],/Saved Coffees: 55<br>Logged Shots: 101/);
 assert.match(rows[2],/Saved Coffees: 0<br>Logged Shots: 0/);
 assert.match(rows[1],/Protected/);assert.match(rows[2],/Access removed · Personal history retained/);assert.match(rows[2],/Restore Access/);
 assert.doesNotMatch(html,/Administrator · Permanent access|Active · No automatic expiration/);
 assert.match(renderAdminAccessPanel({members}),/Saved Coffees: —<br>Logged Shots: —/);
 const paged=renderAdminAccessPanel({members},{items:[members[1]],offset:50,total:51},null,counts);
 assert.doesNotMatch(paged,/First|Saved Coffees: 55/);assert.match(paged,/Saved Coffees: 0<br>Logged Shots: 0/);
});
test('aggregate identity, completeness and numeric counts fail closed',()=>{
 const a={member_id:id,saved_coffees:0,logged_shots:0},z={member_id:other,saved_coffees:2,logged_shots:3};
 for(const items of [[a],[a,a],[a,{...z,member_id:'30000000-0000-4000-8000-000000000001'}],[a,{...z,logged_shots:-1}],[a,{...z,saved_coffees:'2'}],[a,{...z,saved_coffees:null}],[a,{...z,logged_shots:1.2}],[a,{...z,notes:'PRIVATE'}]])assert.throws(()=>validateAdminMemberCounts({items},[id,other]));
 assert.throws(()=>validateAdminMemberCounts({items:[a,a]},[id,id]));
 assert.throws(()=>validateAdminMemberCounts({items:[]},[]));
 assert.throws(()=>validateAdminMemberCounts({items:[]},Array(51).fill(id)));
});

test('selected row uses its newer verified history total without mixing another member or unavailable page',()=>{
 const members=[{id,email:'First',enabled:true},{id:other,email:'Second',enabled:true}];
 const counts=validateAdminMemberCounts({items:[{member_id:id,saved_coffees:4,logged_shots:7},{member_id:other,saved_coffees:2,logged_shots:3}]},[id,other]);
 const history={id,pages:{coffees:page('coffees',[],5),shots:{...page('shots',[],99),member_id:other}}};
 const rows=renderAdminAccessPanel({members},null,history,counts).split('<li class="admin-member-row admin-account-row">');
 assert.match(rows[1],/Saved Coffees: 5<br>Logged Shots: 7/);
 assert.match(rows[2],/Saved Coffees: 2<br>Logged Shots: 3/);
 const fallback=renderAdminAccessPanel({members},null,{id,pages:{coffees:{error:true},shots:page('shots',[],0)}},{});
 assert.match(fallback,/Saved Coffees: —<br>Logged Shots: 0/);
});
