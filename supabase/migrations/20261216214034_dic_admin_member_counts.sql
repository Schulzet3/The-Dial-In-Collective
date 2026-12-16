-- #4017: strictly read-only aggregate projection for at most one visible Admin account page.
-- Match dic_admin_member_history totals exactly (including retained/hidden history).
create function private.dic_admin_member_counts(p_member_ids uuid[])
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare n integer; listing jsonb;
begin
 perform private.require_member();
 if auth.uid() is null or not private.is_admin() then
  raise exception using errcode='42501',message='Administrator required.';
 end if;
 n:=cardinality(p_member_ids);
 if n is null or n<1 or n>50 or array_ndims(p_member_ids)<>1
  or (select count(distinct requested.id) from unnest(p_member_ids) as requested(id))<>n then
  raise exception using errcode='22023',message='Invalid member count parameters.';
 end if;
 select coalesce(jsonb_agg(jsonb_build_object(
  'member_id',m.owner_id,
  'saved_coffees',(select count(*) from public.library_entries l where l.owner_id=m.owner_id),
  'logged_shots',(select count(*) from public.shots s where s.owner_id=m.owner_id)
 ) order by m.owner_id),'[]'::jsonb) into listing
 from private.beta_members m join auth.users u on u.id=m.owner_id
 where m.owner_id=any(p_member_ids) and m.admitted_at is not null;
 if jsonb_array_length(listing)<>n then
  raise exception using errcode='22023',message='Member counts unavailable.';
 end if;
 return jsonb_build_object('items',listing);
end;
$$;
create function public.dic_admin_member_counts(p_member_ids uuid[])
returns jsonb language sql stable security invoker set search_path='' as $$
 select private.dic_admin_member_counts(p_member_ids);
$$;
revoke all on function private.dic_admin_member_counts(uuid[]) from public,anon,authenticated;
revoke all on function public.dic_admin_member_counts(uuid[]) from public,anon,authenticated;
grant execute on function private.dic_admin_member_counts(uuid[]) to authenticated;
grant execute on function public.dic_admin_member_counts(uuid[]) to authenticated;
