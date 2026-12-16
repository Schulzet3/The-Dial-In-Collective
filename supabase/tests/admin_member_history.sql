-- #4008: isolated synthetic history ownership, pagination, role and read-only checks.
begin;
do $admin_content$
<<fixture>>
declare
 admin_id uuid:='10000000-0000-4000-8000-000000000001';
 member_id uuid:=gen_random_uuid();
 pending_id uuid;canonical_id uuid;rev bigint;data jsonb;denied boolean;before_count bigint;
 setup_id uuid:=gen_random_uuid();version_id uuid:=gen_random_uuid();
 calibration_id uuid:=gen_random_uuid();basket_id uuid:=gen_random_uuid();
 basket_version_id uuid:=gen_random_uuid();library_id uuid;shot_id uuid;shot_rev bigint;
 canonical_before jsonb;shot_before jsonb;original_family uuid;replacement_family uuid;
 original_source jsonb;added_source jsonb;
 other_id uuid:=gen_random_uuid();other_library uuid;zero_library uuid;
begin
 if current_database()<>'dic_ci' then raise exception 'Disposable database only';end if;
 insert into auth.users(id,aud,role,email)
 values(member_id,'authenticated','authenticated','member-history-test@fixture.invalid');
 insert into private.beta_members(owner_id,enabled,admitted_at)
 values(member_id,true,now()) on conflict(owner_id) do update
 set enabled=true,admitted_at=now();
 insert into public.coffee_submissions(owner_id,proposed_data)
 values(member_id,jsonb_build_object('name','Admin Content Test','roaster','Test Roaster'))
 returning id,revision into pending_id,rev;
 -- Seed all data under the disposable privileged harness. Authenticated has
 -- SELECT only on canonical coffees and must never gain fixture write grants.
 insert into public.coffees(name,roaster,verification_state,origin,process,roast_level,
   variety,producer,elevation_m,tasting_notes,summary,espresso_notes)
 values('Canonical Fixture','Fixture Roaster','verified','Ethiopia','Washed','Light',
   'Heirloom','Synthetic producer','1900 m','Citrus','Original summary','Original espresso notes')
 returning id into canonical_id;
 insert into public.coffee_sources(coffee_id,source_url,source_kind,field_values,evidence_excerpt)
 values(canonical_id,'https://fixture.invalid/original-source','label',
   '{"origin":"Ethiopia"}'::jsonb,'Original synthetic source retained')
 returning to_jsonb(coffee_sources) into original_source;
 select to_jsonb(c) into canonical_before from public.coffees c where id=canonical_id;
 insert into public.setups(id,owner_id,name) values(setup_id,member_id,'Admin correction fixture');
 insert into public.setup_versions(id,owner_id,setup_id,machine_model,grinder_model)
 values(version_id,member_id,setup_id,'Synthetic machine','Synthetic grinder');
 update public.setups set active_version_id=version_id where id=setup_id;
 insert into public.grinder_calibrations(id,owner_id,setup_id,grinder_model,finest_setting,coarsest_setting)
 values(calibration_id,member_id,setup_id,'Synthetic grinder',0,10);
 insert into public.baskets(id,owner_id,setup_id,name)
 values(basket_id,member_id,setup_id,'Synthetic basket');
 insert into public.basket_versions(id,owner_id,setup_id,basket_id,basket_dose_g)
 values(basket_version_id,member_id,setup_id,basket_id,18);
 insert into public.setup_preferences(owner_id,setup_id,setup_version_id,calibration_id,default_basket_version_id)
 values(member_id,setup_id,version_id,calibration_id,basket_version_id);
 insert into public.library_entries(owner_id,coffee_id) values(member_id,canonical_id)
 returning id into library_id;
 insert into public.shots(owner_id,library_entry_id,setup_id,setup_version_id,
   basket_version_id,calibration_id,style,pulled_at,dose_g,yield_g,time_s,
   grind_setting,temperature_c,extraction,body,clarity,sweetness,astringency,equipment_snapshot)
 values(member_id,library_id,setup_id,version_id,basket_version_id,calibration_id,
   'Traditional',now(),18,36,25,2.125,93.27,3,3,5,5,1,'{}')
 returning id into shot_id;
 insert into public.shot_notes(owner_id,shot_id,notes)
 values(member_id,shot_id,'Original private fixture notes');
 perform private.classify_personal_shot(shot_id);
 select revision,to_jsonb(s) into shot_rev,shot_before from public.shots s where id=shot_id;
 original_family:=(shot_before->>'personal_family_id')::uuid;
 if original_family is null then raise exception 'Synthetic green shot was not classified';end if;
 select count(*) into before_count from public.shots;
 insert into auth.users(id,aud,role,email) values(other_id,'authenticated','authenticated','member-history-other@fixture.invalid');
 insert into private.beta_members(owner_id,enabled,admitted_at) values(other_id,false,now()) on conflict(owner_id) do update set enabled=false,admitted_at=now();
 insert into public.library_entries(owner_id,coffee_id) values(other_id,canonical_id) returning id into other_library;
 insert into public.library_entries(owner_id,submission_id) values(member_id,pending_id) returning id into zero_library;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 data:=public.dic_admin_member_history(member_id,'coffees',0,50);
 if data->>'member_id'<>member_id::text or (data->>'total')::int<>2 or jsonb_array_length(data->'items')<>2 then raise exception 'Member library total or identity incorrect';end if;
 if exists(select 1 from jsonb_array_elements(data->'items') i where i->>'owner_id'<>member_id::text or i->>'id'=other_library::text) then raise exception 'Cross-account coffee leaked';end if;
 if not exists(select 1 from jsonb_array_elements(data->'items') i where i->>'id'=library_id::text and (i->>'shot_count')::int=1) or not exists(select 1 from jsonb_array_elements(data->'items') i where i->>'id'=zero_library::text and (i->>'shot_count')::int=0) then raise exception 'Saved or zero-shot coffee missing';end if;
 if jsonb_array_length(public.dic_admin_member_history(member_id,'coffees',1,1)->'items')<>1 then raise exception 'Coffee pagination failed';end if;
 data:=public.dic_admin_member_history(member_id,'shots',0,50);
 if (data->>'total')::int<>1 or not exists(select 1 from jsonb_array_elements(data->'items') i where i->>'id'=shot_id::text and i->>'owner_id'=member_id::text and i->>'library_entry_id'=library_id::text and (i->>'dose_g')::numeric=18 and not(i?'notes')) then raise exception 'Shot history or note exclusion failed';end if;
 data:=public.dic_admin_member_history(other_id,'coffees',0,50);
 if (data->>'total')::int<>1 or data->'items'->0->>'id'<>other_library::text or (data->'items'->0->>'shot_count')::int<>0 then raise exception 'Removed-member shared library history incorrect';end if;
 if (public.dic_admin_member_history(other_id,'shots',0,50)->>'total')::int<>0 then raise exception 'Foreign shot leaked';end if;
 -- #4017 aggregate-only bounded exact identities, same definition as history.
 if to_regprocedure('public.dic_admin_member_counts(uuid[])') is not null then
  data:=public.dic_admin_member_counts(array[member_id,other_id]);
  if jsonb_array_length(data->'items')<>2 or not exists(select 1 from jsonb_array_elements(data->'items') i where i=jsonb_build_object('member_id',member_id,'saved_coffees',2,'logged_shots',1))
   or not exists(select 1 from jsonb_array_elements(data->'items') i where i=jsonb_build_object('member_id',other_id,'saved_coffees',1,'logged_shots',0)) then raise exception 'Exact active/removed member counts incorrect';end if;
  if has_function_privilege('anon','public.dic_admin_member_counts(uuid[])','execute') or has_function_privilege('anon','private.dic_admin_member_counts(uuid[])','execute') then raise exception 'Anonymous counts grant';end if;
  denied:=false;begin perform public.dic_admin_member_counts(array[member_id,member_id]);exception when invalid_parameter_value then denied:=true;end;
  if not denied then raise exception 'Duplicate aggregate subjects accepted';end if;
  denied:=false;begin perform public.dic_admin_member_counts(array_fill(member_id,array[51]));exception when invalid_parameter_value then denied:=true;end;
  if not denied then raise exception 'Unbounded aggregate accepted';end if;
  denied:=false;begin perform public.dic_admin_member_counts(array[member_id,gen_random_uuid()]);exception when invalid_parameter_value then denied:=true;end;
  if not denied then raise exception 'Unknown aggregate subject accepted';end if;
  denied:=false;begin perform public.dic_admin_member_counts(array[null::uuid]);exception when invalid_parameter_value then denied:=true;end;
  if not denied then raise exception 'Null aggregate subject accepted';end if;
 end if;
 denied:=false;begin perform public.dic_admin_member_history(member_id,'shots',0,51);exception when invalid_parameter_value then denied:=true;end;
 if not denied then raise exception 'Unbounded history page';end if;
 denied:=false;begin perform public.dic_admin_member_history(gen_random_uuid(),'shots',0,50);exception when invalid_parameter_value then denied:=true;end;
 if not denied then raise exception 'Unknown subject accepted';end if;
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',member_id::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',member_id,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 denied:=false;begin perform public.dic_admin_member_history(other_id,'coffees',0,50);exception when insufficient_privilege then denied:=true;end;
 if not denied then raise exception 'Non-admin history leaked';end if;
 if to_regprocedure('public.dic_admin_member_counts(uuid[])') is not null then
  denied:=false;begin perform public.dic_admin_member_counts(array[other_id]);exception when insufficient_privilege then denied:=true;end;
  if not denied then raise exception 'Non-admin counts leaked';end if;
  denied:=false;begin perform private.dic_admin_member_counts(array[other_id]);exception when insufficient_privilege then denied:=true;end;
  if not denied then raise exception 'Private aggregate role bypass';end if;
 end if;
 execute 'reset role';
 if (select count(*) from public.shots)<>before_count or (select to_jsonb(s) from public.shots s where id=shot_id)<>shot_before then raise exception 'History read mutated shots';end if;
end;
$admin_content$;
rollback;
