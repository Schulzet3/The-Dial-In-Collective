// CI ONLY. Real HMAC-signed JWTs, verified by disposable PostgREST 12.2,
// targeting ONLY locally built dic_ci; NOT GoTrue-issued production tokens.
import assert from 'node:assert/strict';
import {createHmac,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
import {signupApprovalSecurityAcceptance} from './issue1756-signup-approval-acceptance.mjs';

const url=process.env.DIC_CI_HTTP_URL;
const secret=process.env.DIC_CI_JWT_SECRET;
const pg=process.env.DIC_CI_SQL_CONTAINER;
if(process.env.GITHUB_ACTIONS!=='true'||!/^http:\/\/127\.0\.0\.1:8762$/.test(url||'')||
   !/^[0-9a-f]{64}$/.test(secret||'')||!/^dic-ci-pg-[0-9-]+$/.test(pg||'')) {
 throw Error('Signed HTTP acceptance is confined to the isolated CI runner');
}
const admin='10000000-0000-4000-8000-000000000001';
const member='40000000-0000-4000-8000-000000000005';
const heldOwner='40000000-0000-4000-8000-000000000006';
const heldShot='50000000-0000-4000-8000-000000000006';
const disabled='20000000-0000-4000-8000-000000000017';
const unadmitted='20000000-0000-4000-8000-000000000016';
const b64=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
function sign(sub,extra={}) {
 const header=b64({alg:'HS256',typ:'JWT'});
 const payload=b64({role:'authenticated',aud:'authenticated',iss:'dic-isolated-ci',
  sub,exp:Math.floor(Date.now()/1000)+1800,...extra});
 const input=header+'.'+payload;
 return input+'.'+createHmac('sha256',secret).update(input).digest('base64url');
}
const tokens={admin:sign(admin),member:sign(member),owner:sign(heldOwner),
 disabled:sign(disabled),unadmitted:sign(unadmitted),
 forged:sign(member,{user_metadata:{is_admin:true},app_metadata:{role:'admin'}})};
const sql=query=>execFileSync('docker',['exec',pg,'psql','-X','-A','-t',
 '-v','ON_ERROR_STOP=1','-U','postgres','-d','dic_ci','-c',query],
 {encoding:'utf8',timeout:10000}).trim();
let passed=0;
function pass(name){passed++;console.log('PASS '+String(passed).padStart(2,'0')+' '+name);}
async function call(path,token,body) {
 const headers={'accept':'application/json'};
 if(token!==undefined)headers.authorization='Bearer '+token;
 if(body!==undefined)headers['content-type']='application/json';
 const response=await fetch(url+path,{method:body===undefined?'GET':'POST',
  headers,body:body===undefined?undefined:JSON.stringify(body),
  redirect:'manual',signal:AbortSignal.timeout(10000)});
 const raw=await response.text();
 let data;
 try{data=JSON.parse(raw)}catch{data=null}
 return {status:response.status,data};
}
async function denied(name,path,token,body,expectedCode='42501') {
 const r=await call(path,token,body);
 assert.ok([401,403].includes(r.status),name+' HTTP '+r.status);
 assert.equal(r.data?.code,expectedCode,name+' SQLSTATE');
 pass(name);
}
const rpc=(name,token,args={})=>call('/rpc/'+name,token,args);
const scalar=(expr)=>sql('select '+expr+';');
const quality=()=>scalar("(select cs.quality_state from public.community_shots cs join private.contribution_links l on l.community_shot_id=cs.id where l.shot_id='"+heldShot+"')");
const revision=()=>Number(scalar("(select revision from public.shots where id='"+heldShot+"')"));
assert.equal(scalar('current_database()'),'dic_ci');
assert.equal(quality(),'held');
pass('Held shot produced naturally by six disposable contributors and contextual quality checks');

let r=await rpc('dic_session_status',tokens.member);
assert.equal(r.status,200);assert.equal(r.data?.admitted,true);assert.equal(r.data?.admin,false);
pass('Cryptographically signed ordinary-member HTTP role validated');
r=await rpc('dic_session_status',tokens.admin);
assert.equal(r.status,200);assert.equal(r.data?.admin,true);
pass('Distinct signed administrator HTTP role validated');

r=await rpc('dic_browse_community_shots',tokens.member,{p_limit:20,p_offset:0});
assert.equal(r.status,200);assert.ok(r.data?.total>=5);
assert.ok(Array.isArray(r.data?.shots));
assert.ok(!/PRIVATE_CI_NOTE_MUST_NOT_LEAK|owner_id|contributor_id|shot_id/i.test(JSON.stringify(r.data)));
pass('Signed admitted member sees only sanitized eligible Community DTO');
r=await call('/shots?select=owner_id&limit=1',tokens.member);
assert.equal(r.status,200);
assert.ok(Array.isArray(r.data)&&r.data.length>0);
assert.ok(r.data.every(row=>row.owner_id===member));
r=await call('/shot_notes?select=owner_id&limit=1',tokens.member);
assert.equal(r.status,200);
assert.ok(Array.isArray(r.data)&&r.data.length>0);
assert.ok(r.data.every(row=>row.owner_id===member));
pass('Signed member sees own records but zero foreign contributors shots or notes');

await denied('Anonymous cannot browse private Community','/rpc/dic_browse_community_shots',undefined,{p_limit:5,p_offset:0});
await denied('Never-admitted signed identity cannot browse','/rpc/dic_browse_community_shots',tokens.unadmitted,{p_limit:5,p_offset:0});
await denied('Disabled signed identity cannot browse','/rpc/dic_browse_community_shots',tokens.disabled,{p_limit:5,p_offset:0});
await denied('Never-admitted signed identity cannot fetch personal data','/rpc/dic_read_personal_state',tokens.unadmitted,{});
await denied('Disabled signed identity cannot fetch personal data','/rpc/dic_read_personal_state',tokens.disabled,{});
r=await rpc('dic_session_status',tokens.disabled);
assert.equal(r.status,200);assert.equal(r.data?.admitted,false);
pass('Signed disabled-session status cannot represent admitted user');
await denied('Ordinary member cannot read administrator dashboard','/rpc/dic_admin_dashboard',tokens.member,{});
await denied('Ordinary member cannot read administrator access overview','/rpc/dic_admin_access_overview',tokens.member,{});
await denied('Forged user_metadata and app_metadata cannot read administrator dashboard','/rpc/dic_admin_dashboard',tokens.forged,{});

if(existsSync('supabase/migrations/20261210111301_dic_admin_member_history.sql')){
 const args={p_member_id:member,p_kind:'shots',p_offset:0,p_limit:50};
 for(const who of ['member','forged','disabled','unadmitted'])await denied('Member history denies '+who,'/rpc/dic_admin_member_history',tokens[who],args);
 await denied('Member history denies anonymous','/rpc/dic_admin_member_history',undefined,args);
 for(const kind of ['coffees','shots']){
  const page=await rpc('dic_admin_member_history',tokens.admin,{...args,p_kind:kind});
  assert.equal(page.status,200);assert.equal(page.data.member_id,member);assert.equal(page.data.kind,kind);
  assert.ok(page.data.total>0&&page.data.items.length>0);
  assert.ok(page.data.items.every(row=>row.owner_id===member&&!Object.hasOwn(row,'notes')));
  pass('Signed current admin reads exact '+kind+' without private notes');
 }
}
if(existsSync('supabase/migrations/20261216214034_dic_admin_member_counts.sql')){
 const args={p_member_ids:[member,disabled]};
 for(const who of ['member','forged','disabled','unadmitted'])await denied('Member counts denies '+who,'/rpc/dic_admin_member_counts',tokens[who],args);
 await denied('Member counts denies anonymous','/rpc/dic_admin_member_counts',undefined,args);
 const result=await rpc('dic_admin_member_counts',tokens.admin,args);
 assert.equal(result.status,200);
 assert.equal(result.data.items.length,2);
 for(const member_id of args.p_member_ids){
  const count=result.data.items.find(row=>row.member_id===member_id);
  assert.deepEqual(Object.keys(count).sort(),['logged_shots','member_id','saved_coffees']);
  for(const [kind,key] of [['coffees','saved_coffees'],['shots','logged_shots']]){
   const page=await rpc('dic_admin_member_history',tokens.admin,{p_member_id:member_id,p_kind:kind,p_offset:0,p_limit:1});
   assert.equal(page.status,200);assert.equal(count[key],page.data.total);
  }
 }
 pass('Signed current admin reads exact aggregate-only member totals, including removed account');
}
// Issue #96: endpoints introduced after the owner's accepted October 20-21
// two-account checks. Exercise real cryptographic JWTs in disposable PostgREST,
// never reuse owner credentials or send protected data outside dic_ci.
const adminDeltaSnapshot=()=>({
 shots:scalar('(select count(*) from public.shots)'),
 privateNotes:scalar('(select count(*) from public.shot_notes)'),
 coffeeReviews:scalar('(select count(*) from public.admin_reviews)'),
 editAudit:scalar('(select count(*) from private.admin_content_edits)'),
 deleteReceipts:scalar('(select count(*) from private.dic_admin_delete_receipts)')
});
const beforeAdminDeltas=adminDeltaSnapshot();
const newAdminEndpoints=[
 ['paged creator and private note listing','dic_admin_records',{p_kind:'shots',p_offset:0,p_limit:1}],
 ['bounded searchable private record listing','dic_admin_search_records',{p_kind:'shots',p_query:'',p_offset:0,p_limit:1}],
 ['Admin Pending candidates','dic_admin_coffee_candidates',{p_submission_id:null}],
 ['Admin conflict comparison','dic_admin_review_candidates',{p_submission_id:null}],
 ['Admin impact preview','dic_admin_delete_preview',{p_kind:'shot',p_record_id:null}],
 ['Admin coffee correction','dic_admin_edit_coffee',{p_record_id:null,p_expected_revision:1,p_details:{},p_reason:'UNAUTHORIZED_CI',p_kind:'approved'}],
 ['Admin shot/private-note correction','dic_admin_edit_shot',{p_record_id:null,p_expected_revision:1,p_details:{},p_reason:'UNAUTHORIZED_CI',p_kind:'shot'}],
 ['Admin review or merge','dic_admin_review_coffee',{p_submission_id:null,p_expected_revision:1,p_action:'approve',p_reason:'UNAUTHORIZED_CI',p_canonical_id:null}],
 ['Admin irreversible delete','dic_admin_delete_record',{p_kind:'shot',p_record_id:null,p_expected_revision:1,p_expected_impact:{}}]
];
for(const [purpose,name,args] of newAdminEndpoints){
 await denied('Ordinary member blocked from newer '+purpose,'/rpc/'+name,tokens.member,args);
}
await denied('Forged role metadata cannot search private Admin records',
 '/rpc/dic_admin_search_records',tokens.forged,{p_kind:'shots',p_query:'',p_offset:0,p_limit:1});
await denied('Disabled signed user cannot read newer Admin records',
 '/rpc/dic_admin_records',tokens.disabled,{p_kind:'shots',p_offset:0,p_limit:1});
await denied('Anonymous cannot execute newer Admin review comparison',
 '/rpc/dic_admin_review_candidates',undefined,{p_submission_id:null});
assert.deepEqual(adminDeltaSnapshot(),beforeAdminDeltas,
 'Denied newer Admin RPCs must not change any private shots, notes or audit receipts');
pass('Denied newer signed Admin endpoints preserved all private shot/note/decision records');
r=await rpc('dic_admin_records',tokens.admin,{p_kind:'shots',p_offset:0,p_limit:1});
assert.equal(r.status,200);assert.ok(Array.isArray(r.data?.items));
r=await rpc('dic_admin_search_records',tokens.admin,
 {p_kind:'shots',p_query:'',p_offset:0,p_limit:1});
assert.equal(r.status,200);assert.ok(Array.isArray(r.data?.items));
pass('Same two new protected listings remain usable to the genuine signed Admin fixture');

// Issue #96: exercise real signed PostgREST Admin editing and protected audit
// on the isolated dic_ci fixture, without any GoTrue/production credentials.
const adminEditShotId=scalar(`(select s.id::text from public.shots s join public.shot_notes n
 on n.shot_id=s.id and n.owner_id=s.owner_id where s.owner_id='${member}'::uuid
 order by s.id limit 1)`);
assert.match(adminEditShotId,/^[a-f0-9-]{36}$/i,'Existing member-owned synthetic shot with private note required');
const adminEditShotRevision=Number(scalar(`(select revision from public.shots
 where id='${adminEditShotId}'::uuid)`));
assert.ok(Number.isSafeInteger(adminEditShotRevision)&&adminEditShotRevision>0);
const adminEditShotInvariant=()=>scalar(`(select md5(jsonb_build_object(
 'owner',s.owner_id,'library_entry',s.library_entry_id,'setup',s.setup_id,
 'style',s.style,'dose',s.dose_g,'yield',s.yield_g,'time',s.time_s,
 'snapshot',s.equipment_snapshot)::text)
 from public.shots s where s.id='${adminEditShotId}'::uuid)`);
const adminEditNoteHash=()=>scalar(`(select md5(n.notes) from public.shot_notes n
 where n.shot_id='${adminEditShotId}'::uuid)`);
const adminEditAuditCount=()=>Number(scalar(`(select count(*) from private.admin_content_edits
 where record_id='${adminEditShotId}'::uuid and record_kind='shot')`));
// Classification may legitimately assign a missing family when an Admin edit
// re-runs the normal owner-scoped recipe classifier. Identity and measurements
// are invariant, while the resulting family must belong to this member.
const adminEditFamily=()=>scalar(`(select coalesce(s.personal_family_id::text,'') from public.shots s where s.id='${adminEditShotId}'::uuid)`);
const familyOwnerValid=()=>scalar(`(select case when s.personal_family_id is null then true else exists(
 select 1 from public.personal_recipe_families f where f.id=s.personal_family_id
 and f.owner_id=s.owner_id and f.library_entry_id=s.library_entry_id and f.style=s.style)
 end from public.shots s where s.id='${adminEditShotId}'::uuid)`);
const initialFamily=adminEditFamily();
const editInvariantBefore=adminEditShotInvariant();
const editNotesBefore=adminEditNoteHash();
const editAuditBefore=adminEditAuditCount();
const newAdminFixtureNote='DIC96 synthetic approved Admin-only correction - no member content';
const adminEditArgs={p_record_id:adminEditShotId,p_expected_revision:adminEditShotRevision,
 p_details:{notes:newAdminFixtureNote},p_reason:'Issue96 isolated signed HTTP Admin audit acceptance',p_kind:'shot'};
await denied('Admitted ordinary member cannot use Admin edit on own existing shot',
 '/rpc/dic_admin_edit_shot',tokens.member,adminEditArgs);
await denied('Forged admin metadata cannot change existing private notes',
 '/rpc/dic_admin_edit_shot',tokens.forged,adminEditArgs);
await denied('Disabled signed member cannot change private notes using Admin route',
 '/rpc/dic_admin_edit_shot',tokens.disabled,adminEditArgs);
await denied('Anonymous cannot change existing private notes using Admin route',
 '/rpc/dic_admin_edit_shot',undefined,adminEditArgs);
assert.equal(adminEditNoteHash(),editNotesBefore);
assert.equal(adminEditAuditCount(),editAuditBefore);
pass('Denied real-record Admin HTTP attempts preserve private note and audit');
let editResponse=await rpc('dic_admin_edit_shot',tokens.admin,
 {...adminEditArgs,p_expected_revision:adminEditShotRevision+9});
assert.equal(editResponse.status,409,'Stale Admin edit must promptly return HTTP conflict (no retry loop)');
assert.equal(editResponse.data?.code,'PT409','Stale edit must use nonretryable PostgREST conflict SQLSTATE');
assert.match(editResponse.data?.message||'',/changed; refresh before editing/i);
assert.equal(adminEditNoteHash(),editNotesBefore);
assert.equal(adminEditAuditCount(),editAuditBefore);
pass('Stale signed Admin HTTP edit rejects before note or audit mutation');
editResponse=await rpc('dic_admin_edit_shot',tokens.admin,adminEditArgs);
assert.equal(editResponse.status,200,'Signed admitted Admin must be able to correct fixture note');
assert.equal(editResponse.data?.ok,true);
assert.equal(editResponse.data?.audited,true);
assert.equal(adminEditAuditCount(),editAuditBefore+1);
assert.equal(scalar(`(select n.notes from public.shot_notes n where
 n.shot_id='${adminEditShotId}'::uuid)`),newAdminFixtureNote);
pass('Signed Admin HTTP correction updates member fixture note once and records audit');
assert.equal(adminEditShotInvariant(),editInvariantBefore,
 'Admin note-only correction must preserve member ownership, recipe measurements, equipment and history links');
assert.equal(familyOwnerValid(),'t','Any reclassified recipe family must be owned by the original member and coffee/style');
if(initialFamily)assert.equal(adminEditFamily(),initialFamily,'Existing recipe family must remain stable for unchanged measurements');
const verifiedAudit=scalar(`(select exists(select 1 from private.admin_content_edits e
 where e.record_id='${adminEditShotId}'::uuid and e.record_kind='shot'
 and e.actor_id='${admin}'::uuid and e.subject_owner_id='${member}'::uuid
 and md5(e.before_values->>'notes')='${editNotesBefore}'
 and e.after_values->>'notes'='${newAdminFixtureNote}'))`);
assert.equal(verifiedAudit,'t');
pass('Cross-owner Admin audit preserves identity/measurements and valid family classification');
let noteRead=await call('/shot_notes?select=notes&shot_id=eq.'+adminEditShotId,tokens.member);
assert.equal(noteRead.status,200);
assert.ok(noteRead.data?.some(x=>x.notes===newAdminFixtureNote));
noteRead=await call('/shot_notes?select=notes&shot_id=eq.'+adminEditShotId,tokens.owner);
assert.equal(noteRead.status,200);
assert.deepEqual(noteRead.data,[]);
pass('Edited note remains visible to its owner but never to unrelated member');
let adminEditListed=false;
for(let offset=0;offset<250;offset+=50){
 const listing=await rpc('dic_admin_records',tokens.admin,{p_kind:'shots',p_offset:offset,p_limit:50});
 assert.equal(listing.status,200);
 const item=listing.data?.items?.find(x=>x.id===adminEditShotId);
 if(item){assert.equal(item.notes,newAdminFixtureNote);assert.equal(item.creator_id,member);
  adminEditListed=true;break;}
 if(!listing.data?.items?.length||offset+50>=Number(listing.data?.total||0))break;
}
assert.ok(adminEditListed,'Signed Admin records must include edited cross-owner note in scoped fixture');
pass('Admin-only paginated HTTP record projection displays audited private-note correction');

const eventsBefore=scalar('(select count(*) from private.admin_access_events)');
await denied('Ordinary member cannot enable a disabled account',
 '/rpc/dic_admin_set_member_access',tokens.member,
 {p_member_id:disabled,p_enabled:true});
assert.equal(scalar('(select count(*) from private.admin_access_events)'),eventsBefore);
assert.equal(scalar("(select enabled from private.beta_members where owner_id='"+disabled+"')"),'f');
assert.equal(scalar("(select to_regclass('private.beta_invites') is null)"),'t');
pass('Forbidden administrator writes left membership/audit unchanged and historical code table absent');

r=await rpc('dic_my_community_outliers',tokens.member);
assert.equal(r.status,200);assert.deepEqual(r.data,[]);
r=await rpc('dic_my_community_outliers',tokens.owner);
assert.equal(r.status,200);assert.equal(r.data?.length,1);
assert.equal(r.data?.[0]?.shot_id,heldShot);
pass('Only legitimate signed owner can see the held-shot review prompt');
r=await rpc('dic_confirm_community_outlier',tokens.member,
 {p_shot_id:heldShot,p_expected_revision:revision()});
assert.equal(r.status,200);assert.equal(r.data?.ok,false);
assert.equal(quality(),'held');
pass('Foreign member cannot confirm or mutate another member held shot');
r=await rpc('dic_confirm_community_outlier',tokens.owner,
 {p_shot_id:heldShot,p_expected_revision:revision()+200});
assert.equal(r.status,200);assert.equal(r.data?.ok,false);
assert.equal(quality(),'held');
pass('Owner stale revision cannot confirm and does not change held evidence');
r=await rpc('dic_confirm_community_outlier',tokens.owner,
 {p_shot_id:heldShot,p_expected_revision:revision()});
assert.equal(r.status,200);assert.equal(r.data?.ok,true);
assert.equal(r.data?.state,'eligible');assert.equal(quality(),'eligible');
pass('Owner signed confirmation promotes the specifically reviewed held shot');
r=await rpc('dic_confirm_community_outlier',tokens.owner,
 {p_shot_id:heldShot,p_expected_revision:revision()});
assert.equal(r.status,200);assert.equal(r.data?.ok,false);assert.equal(quality(),'eligible');
pass('Confirm retries are idempotently refused once resolved');

sql("update public.shots set time_s=155 where id='"+heldShot+"'");
assert.equal(quality(),'held');
r=await rpc('dic_my_community_outliers',tokens.owner);
assert.equal(r.status,200);assert.equal(r.data?.length,1);
pass('Substantive source correction invalidates prior confirmation and creates fresh owner review');
sql("update public.shots set time_s=25 where id='"+heldShot+"'");
assert.equal(quality(),'eligible');
pass('Corrected plausible original shot becomes eligible using same projection');
sql("update public.shots set hidden_at=clock_timestamp() where id='"+heldShot+"'");
assert.equal(quality(),'eligible');
pass('Hiding personal shot preserves already valid anonymized contribution');
sql("update public.shots set clarity=4 where id='"+heldShot+"'");
assert.equal(quality(),'withdrawn');
pass('Correction to non-green taste removes Community evidence');
sql("update public.shots set clarity=5 where id='"+heldShot+"'");
assert.equal(quality(),'eligible');
pass('Restored green rating re-qualifies same anonymous projection');

sql("update private.beta_members set enabled=false where owner_id='"+member+"'");
await denied('Existing valid bearer immediately loses access after membership disabled',
 '/rpc/dic_browse_community_shots',tokens.member,{p_limit:5,p_offset:0});
r=await rpc('dic_session_status',tokens.member);
assert.equal(r.status,200);assert.equal(r.data?.admitted,false);
pass('No token reissue needed to enforce server revocation');
const tampered=tokens.admin.slice(0,-5)+'xxxxx';
r=await rpc('dic_admin_dashboard',tampered);
assert.equal(r.status,401);assert.ok(['PGRST301','PGRST302'].includes(r.data?.code));
pass('Invalid HMAC signature rejected before any database authorization');
assert.equal(scalar('(select count(*) from public.shot_notes)'), '6');
pass('All isolated personal notes preserved and never returned to foreign client');

// Issue #5/#10: A disposable but REAL HTTP/JWT/PostgREST test environment.
// The seeded identities below never exist in hosted Supabase. PostgREST verifies
// cryptographic signatures; the service role uses ONLY this CI's fresh key.
const injected=readFileSync(new URL('../sql/issue-5-10-signed-http-fixture.sql',import.meta.url),'utf8');
execFileSync('docker',['exec','-i',pg,'psql','-X','-v','ON_ERROR_STOP=1',
 '-U','postgres','-d','dic_ci'],{input:injected,encoding:'utf8',timeout:30000});
const familyUser='70000000-0000-4000-8000-000000000007';
const familyToken=sign(familyUser);
const serviceToken=sign(familyUser,{role:'service_role'});
const short='78000000-0000-4000-8000-000000000001';
const long='78000000-0000-4000-8000-000000000003';
const sourceId='79000000-0000-4000-8000-000000000001';
const pendingId='79000000-0000-4000-8000-000000000002';
const originalLibrary='7a000000-0000-4000-8000-000000000002';
const shortFamily=scalar("(select personal_family_id from public.shots where id='"+short+"')");
const longFamily=scalar("(select personal_family_id from public.shots where id='"+long+"')");
assert.match(shortFamily,/^[0-9a-f-]{36}$/);assert.notEqual(shortFamily,longFamily);
pass('Two independently confirmed same-member same-setup families exist only in disposable SQL');

r=await rpc('dic_session_status',familyToken);
assert.equal(r.status,200);assert.equal(r.data?.admitted,true);
pass('New synthetic member signs in through real HMAC JWT and PostgREST admission check');
r=await rpc('dic_read_personal_state',familyToken);
assert.equal(r.status,200);
assert.ok(r.data?.families?.some(x=>x.id===shortFamily));
assert.ok(r.data?.families?.some(x=>x.id===longFamily));
pass('Signed owner loads both eligible families and original shots from live local HTTP API');

const preferenceRevision=()=>Number(scalar("(select revision from public.recipe_preferences where owner_id='"+familyUser+"' and library_entry_id='77000000-0000-4000-8000-000000000007' and style='Turbo')"));
const selectShot=async(shot,rev)=>rpc('dic_mutate',familyToken,{mutation_id:randomUUID(),
 action:'make_current',payload:{shot_id:shot,expected_revision:rev}});
r=await selectShot(short,preferenceRevision());
assert.equal(r.status,200);assert.equal(r.data?.ok,true);
assert.equal(scalar("(select favorite_shot_id from public.recipe_preferences where owner_id='"+familyUser+"' and style='Turbo')"),short);
pass('Signed owner selects first internal family by authenticated revision-checked RPC');
r=await selectShot(long,preferenceRevision()-1);
assert.ok(r.status>=400||r.data?.code==='conflict'||r.data?.ok===false);
assert.equal(scalar("(select favorite_shot_id from public.recipe_preferences where owner_id='"+familyUser+"' and style='Turbo')"),short);
pass('Signed stale retry cannot override existing manually selected family');
r=await selectShot(long,preferenceRevision());
assert.equal(r.status,200);assert.equal(r.data?.ok,true);
assert.equal(scalar("(select current_family_id from public.recipe_preferences where owner_id='"+familyUser+"' and style='Turbo')"),longFamily);
r=await rpc('dic_read_personal_state',familyToken);
assert.equal(r.status,200);
assert.ok(r.data?.recipePreferences?.some(x=>x.current_family_id===longFamily&&x.favorite_shot_id===long));
pass('Two-family switch survives a new authenticated HTTP state reload');
r=await selectShot(short,preferenceRevision());
assert.equal(r.status,200);assert.equal(r.data?.ok,true);
assert.equal(scalar("(select current_family_id from public.recipe_preferences where owner_id='"+familyUser+"' and style='Turbo')"),shortFamily);
pass('Signed member switches back without changing shot or family identity');

r=await rpc('dic_read_personal_state',tokens.owner);
assert.equal(r.status,200);
assert.ok(!r.data?.shots?.some(x=>[short,long].includes(x.id)));
assert.ok(!r.data?.families?.some(x=>[shortFamily,longFamily].includes(x.id)));
pass('A separate genuine signed JWT cannot read another synthetic owner recipe history');
r=await rpc('dic_mutate',tokens.owner,{mutation_id:randomUUID(),action:'make_current',
 payload:{shot_id:short,expected_revision:preferenceRevision()}});
assert.ok(r.status>=400||r.data?.ok!==true);
assert.equal(scalar("(select favorite_shot_id from public.recipe_preferences where owner_id='"+familyUser+"' and style='Turbo')"),short);
pass('Foreign signed account cannot Make Current someone elses recipe');

await denied('Owner JWT cannot invoke service-only official verifier',
 '/rpc/dic_trusted_source_verify',familyToken,{submission_id:sourceId,evidence:{}});
r=await rpc('dic_source_check_target',serviceToken,{submission_id:sourceId});
assert.equal(r.status,200);assert.equal(r.data?.producer,'CI Washing Station');
assert.equal(r.data?.submission_revision,1);
pass('Locally signed service JWT alone reads trusted official-source producer and revision');
r=await rpc('dic_source_claim',serviceToken,{submission_id:sourceId});
assert.equal(r.status,200);assert.equal(r.data?.allowed,true);
pass('Local service-role JWT obtains source-claim budget under actual PostgREST role');
const evidence={checked_url:'https://sweetbloomcoffee.com/products/ci-official',
 product_name:'CI Official Product',title_matches:true,evidence_kind:'jsonld_product',
 submission_revision:1,release_label:'2026',
 verified_fields:{name:'CI Official Product',origin:'Gedeb, Ethiopia',
  producer:'CI Washing Station',process:'Washed'}};
r=await rpc('dic_trusted_source_verify',serviceToken,{submission_id:sourceId,evidence});
assert.equal(r.status,200);assert.equal(r.data?.ok,true);
assert.equal(r.data?.status,'verified');
const officialCoffee=r.data.coffee_id;
assert.equal(scalar("(select count(*) from public.coffee_sources where coffee_id='"+officialCoffee+"' and source_kind='roaster_page')"),'1');
pass('Service JWT promotes synthetic source-matched Pending and records official provenance');
r=await rpc('dic_trusted_source_verify',serviceToken,{submission_id:sourceId,evidence});
assert.equal(r.status,200);assert.equal(r.data?.already_verified,true);
assert.equal(scalar("(select count(*) from public.coffee_sources where coffee_id='"+officialCoffee+"' and source_kind='roaster_page')"),'1');
pass('Signed service replay preserves one canonical and one official provenance record');

r=await rpc('dic_member_retry_pending_approval',tokens.owner,
 {p_submission_id:pendingId,p_expected_revision:1});
assert.ok(r.status>=400||r.data?.ok!==true);
assert.equal(scalar("(select status from public.coffee_submissions where id='"+pendingId+"')"),'pending');
pass('Foreign member signed Retry cannot change someone elses Pending record');
r=await rpc('dic_member_retry_pending_approval',familyToken,
 {p_submission_id:pendingId,p_expected_revision:99});
assert.equal(r.status,200);assert.equal(r.data?.code,'conflict');
assert.equal(scalar("(select status from public.coffee_submissions where id='"+pendingId+"')"),'pending');
pass('Stale signed Pending retry does not approve or alter record');
r=await rpc('dic_member_retry_pending_approval',familyToken,
 {p_submission_id:pendingId,p_expected_revision:1});
assert.equal(r.status,200);assert.equal(r.data?.status,'verified');
assert.equal(scalar("(select count(*) from public.library_entries where id='"+originalLibrary+"' and submission_id is null and coffee_id is not null)"),'1');
assert.equal(scalar("(select status from public.coffee_submissions where id='"+pendingId+"')"),'approved');
pass('Real signed HTTP Pending Retry promotes exact owner while preserving original library UUID');
assert.equal(scalar("(select count(*) from public.shot_notes)"),'6');
pass('All disposable signed acceptance scenarios preserve six preexisting private shot notes');

// Durable private attribution through the actual authenticated HTTP mutation route.
const attributedShot=randomUUID();
r=await rpc('dic_apply_client_change',familyToken,{
 expected_owner:familyUser,mutation_id:randomUUID(),action:'save_shot',
 payload:{id:attributedShot,expected_revision:0,
  library_entry_id:'77000000-0000-4000-8000-000000000007',
  setup_id:'71000000-0000-4000-8000-000000000007',
  setup_version_id:'72000000-0000-4000-8000-000000000007',
  basket_version_id:'74000000-0000-4000-8000-000000000007',
  calibration_id:'75000000-0000-4000-8000-000000000007',
  style:'Turbo',dose_g:18,yield_g:40,time_s:25,grind_setting:2,
  temperature_c:92,feed_mode:'standard',
  taste:{extraction:3,body:3,clarity:5,sweetness:5,astringency:1},
  recommendation_context:{source_label:'Unproven exact Community starting reference',
   used_controls:['grind'],community_tier:'exact',contributor_count:3,shot_count:7}}
});
assert.equal(r.status,200);
assert.equal(r.data?.ok,true);
assert.equal(scalar("(select recommendation_context->>'kind' from public.shots where id='"+attributedShot+"')"),'member_selected_starting_reference');
assert.equal(scalar("(select recommendation_context->>'source_verified_independently' from public.shots where id='"+attributedShot+"')"),'false');
pass('Signed admitted owner preserves unverified source attribution through real HTTP mutation');
r=await rpc('dic_read_personal_state',familyToken);
assert.equal(r.status,200);
assert.ok(r.data?.shots?.some(x=>x.id===attributedShot&&
 x.recommendation_context?.community_tier==='exact'));
pass('Signed fresh hydration returns historical private shot source without trusting it as verified');
r=await rpc('dic_read_personal_state',tokens.owner);
assert.equal(r.status,200);
assert.ok(!r.data?.shots?.some(x=>x.id===attributedShot));
pass('Another signed member never receives private recommendation source context');


await signupApprovalSecurityAcceptance({rpc,sql,scalar,sign,pass,denied,adminToken:tokens.admin,memberToken:familyToken,pg});

console.log('RESULT: '+passed+' isolated genuine-HMAC-signed PostgREST HTTP/quality assertions PASS; NO GoTrue or production sessions tested.');
