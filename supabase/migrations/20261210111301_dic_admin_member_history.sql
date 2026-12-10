-- #4008: strictly read-only, exact account-scoped administrator history.
create function private.dic_admin_member_history(p_member_id uuid,p_kind text,p_offset integer default 0,p_limit integer default 50)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare n bigint; listing jsonb;
begin
 perform private.require_member();
 if auth.uid() is null or not private.is_admin() then
  raise exception using errcode='42501',message='Administrator required.';
 end if;
 if p_member_id is null or p_kind is null or p_kind not in ('coffees','shots') or p_offset is null or p_offset<0 or p_offset>1000000 or p_limit is null or p_limit<1 or p_limit>50 then
  raise exception using errcode='22023',message='Invalid member history parameters.';
 end if;
 if not exists(select 1 from private.beta_members m join auth.users u on u.id=m.owner_id where m.owner_id=p_member_id and m.admitted_at is not null) then
  raise exception using errcode='22023',message='Member history unavailable.';
 end if;
 if p_kind='coffees' then
  select count(*) into n from public.library_entries l where l.owner_id=p_member_id;
  select coalesce(jsonb_agg(v.row_data order by v.created_at desc,v.id desc),'[]'::jsonb) into listing
  from (select l.id,l.created_at,jsonb_build_object('id',l.id,'owner_id',l.owner_id,'created_at',l.created_at,'hidden',l.hidden_at is not null,
   'coffee_name',coalesce(c.name,p.proposed_data->>'name','Coffee unavailable'),'coffee_roaster',coalesce(c.roaster,p.proposed_data->>'roaster',''),'status',coalesce(c.verification_state,p.status,'unknown'),
   'shot_count',(select count(*) from public.shots s where s.owner_id=l.owner_id and s.library_entry_id=l.id)) row_data
   from public.library_entries l left join public.coffees c on c.id=l.coffee_id left join public.coffee_submissions p on p.id=l.submission_id and p.owner_id=l.owner_id
   where l.owner_id=p_member_id order by l.created_at desc,l.id desc limit p_limit offset p_offset) v;
 else
  select count(*) into n from public.shots s where s.owner_id=p_member_id;
  select coalesce(jsonb_agg(v.row_data order by v.pulled_at desc,v.id desc),'[]'::jsonb) into listing
  from (select s.id,s.pulled_at,jsonb_build_object('id',s.id,'owner_id',s.owner_id,'library_entry_id',s.library_entry_id,'pulled_at',s.pulled_at,
   'coffee_name',coalesce(c.name,p.proposed_data->>'name','Coffee unavailable'),'coffee_roaster',coalesce(c.roaster,p.proposed_data->>'roaster',''),
   'style',s.style,'dose_g',s.dose_g,'yield_g',s.yield_g,'time_s',s.time_s,'grind_setting',s.grind_setting,'temperature_c',s.temperature_c,
   'extraction',s.extraction,'body',s.body,'clarity',s.clarity,'sweetness',s.sweetness,'astringency',s.astringency,'is_dialed_in',s.is_dialed_in,'hidden',s.hidden_at is not null) row_data
   from public.shots s left join public.library_entries l on l.id=s.library_entry_id and l.owner_id=s.owner_id left join public.coffees c on c.id=l.coffee_id
   left join public.coffee_submissions p on p.id=l.submission_id and p.owner_id=l.owner_id
   where s.owner_id=p_member_id order by s.pulled_at desc,s.id desc limit p_limit offset p_offset) v;
 end if;
 return jsonb_build_object('member_id',p_member_id,'kind',p_kind,'total',n,'offset',p_offset,'items',listing);
end;
$$;
create function public.dic_admin_member_history(p_member_id uuid,p_kind text,p_offset integer default 0,p_limit integer default 50)
returns jsonb language sql stable security invoker set search_path='' as $$
 select private.dic_admin_member_history(p_member_id,p_kind,p_offset,p_limit);
$$;
revoke all on function private.dic_admin_member_history(uuid,text,integer,integer) from public,anon,authenticated;
revoke all on function public.dic_admin_member_history(uuid,text,integer,integer) from public,anon,authenticated;
grant execute on function private.dic_admin_member_history(uuid,text,integer,integer) to authenticated;
grant execute on function public.dic_admin_member_history(uuid,text,integer,integer) to authenticated;
