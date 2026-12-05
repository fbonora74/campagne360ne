create function private.cancel_revoked_invitations() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name='profiles' then
    if old.role is distinct from new.role or old.status is distinct from new.status then
      update private.invitations set state='cancelled',proof_digest=null,verified_session=null
        where invited_by=old.id and state='pending';
    end if;
  elsif exists(select 1 from public.profiles where id=old.user_id and role='relay') then
    update private.invitations set state='cancelled',proof_digest=null,verified_session=null
      where invited_by=old.user_id and zone_id=old.zone_id and state='pending';
  end if;
  return null;
end
$$;
revoke all on function private.cancel_revoked_invitations() from public,anon,authenticated;
create trigger cancel_profile_invitations after update of role,status on public.profiles
for each row execute function private.cancel_revoked_invitations();
create trigger cancel_zone_invitations after delete on public.user_zones
for each row execute function private.cancel_revoked_invitations();

create or replace function public.reference_status() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'migration', '20261205000400',
    'vintage', edition.vintage,
    'importedAt', edition.imported_at,
    'territoryCount', (select count(*) from public.zones where vintage = edition.vintage)
  )
  from (select 1) as status
  left join lateral (select * from public.reference_editions order by vintage desc limit 1) edition on true
$$;
