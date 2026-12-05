create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  nickname text not null check (char_length(btrim(nickname)) between 1 and 60),
  role text not null check (role in ('admin','relay','member')),
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger touch_updated_at before update on public.profiles
for each row execute function public.touch_updated_at();

create table public.user_zones (
  user_id uuid references public.profiles on delete cascade,
  zone_id uuid references public.zones,
  created_at timestamptz not null default now(),
  primary key (user_id, zone_id)
);
create index user_zones_zone_idx on public.user_zones (zone_id);

create table private.invitations (
  id uuid primary key default gen_random_uuid(),
  email_digest text not null check (email_digest ~ '^[0-9a-f]{64}$'),
  nickname text check (nickname is null or char_length(btrim(nickname)) between 1 and 60),
  role text not null check (role in ('admin','relay','member')),
  zone_id uuid references public.zones,
  invited_by uuid references public.profiles on delete set null,
  user_id uuid references auth.users on delete cascade,
  state text not null default 'pending' check (state in ('pending','accepted','cancelled','expired')),
  generation integer not null default 1,
  proof_digest text check (proof_digest is null or proof_digest ~ '^[0-9a-f]{64}$'),
  verified_session uuid,
  expires_at timestamptz not null default now() + interval '24 hours',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index invitations_one_pending on private.invitations(email_digest) where state='pending';
create index invitations_actor_idx on private.invitations(invited_by, created_at);
create index invitations_user_idx on private.invitations(user_id);
create trigger touch_updated_at before update on private.invitations
for each row execute function public.touch_updated_at();

create table private.auth_quotas (
  bucket text primary key,
  started_at timestamptz not null,
  attempts integer not null check (attempts > 0)
);
alter table public.profiles enable row level security;
alter table public.user_zones enable row level security;
alter table private.invitations enable row level security;
alter table private.auth_quotas enable row level security;
revoke all on public.profiles, public.user_zones, private.invitations, private.auth_quotas from public, anon, authenticated;

create function private.session_id() returns uuid
language sql stable set search_path = '' as $$
  select case when auth.jwt()->>'session_id' ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    then (auth.jwt()->>'session_id')::uuid end
$$;
create function private.active_role() returns text
language sql stable security definer set search_path = '' as $$
  select p.role from public.profiles p join auth.sessions s on s.user_id=p.id
  where p.id=auth.uid() and p.status='active' and s.id=private.session_id()
    and (s.not_after is null or s.not_after>now())
$$;
revoke all on function private.session_id(), private.active_role() from public, anon, authenticated;
grant execute on function private.active_role() to authenticated;

create or replace function private.can_manage_settings() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.active_role()='admin',false)
$$;

grant select on public.profiles, public.user_zones, public.places to authenticated;
grant update (nickname) on public.profiles to authenticated;
create policy read_profiles on public.profiles for select to authenticated
  using ((select private.active_role())='admin' or ((select private.active_role()) is not null and id=(select auth.uid())));
create policy update_nickname on public.profiles for update to authenticated
  using ((select private.active_role()) is not null and id=(select auth.uid()))
  with check ((select private.active_role()) is not null and id=(select auth.uid()));
create policy read_user_zones on public.user_zones for select to authenticated
  using ((select private.active_role())='admin' or ((select private.active_role()) is not null and user_id=(select auth.uid())));
create policy read_internal_places on public.places for select to authenticated
  using ((select private.active_role())='admin' or (exists (
    select 1 from public.user_zones a where a.user_id=(select auth.uid()) and a.zone_id=places.zone_id
  )));

create function private.take_quota(p_bucket text, p_limit integer) returns boolean
language plpgsql set search_path = '' as $$
declare allowed integer;
begin
  insert into private.auth_quotas as q (bucket, started_at, attempts) values (p_bucket, now(),1)
  on conflict (bucket) do update set
    started_at=case when q.started_at<=now()-interval '1 hour' then now() else q.started_at end,
    attempts=case when q.started_at<=now()-interval '1 hour' then 1 else q.attempts+1 end
  where q.started_at<=now()-interval '1 hour' or q.attempts<p_limit
  returning attempts into allowed;
  return allowed is not null;
end
$$;
create function private.may_invite(p_role text,p_zone uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.active_role()='admin' or (
    private.active_role()='relay' and p_role='member' and exists(
      select 1 from public.user_zones where user_id=auth.uid() and zone_id=p_zone
    )
  ),false)
$$;
revoke all on function private.take_quota(text,integer),private.may_invite(text,uuid) from public,anon,authenticated;

create function public.reserve_invitation(p_digest text,p_nickname text,p_role text,p_zone uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare invitation_id uuid;
begin
  if not private.may_invite(p_role,p_zone) then raise exception 'forbidden' using errcode='42501'; end if;
  if p_digest is null or p_digest !~ '^[0-9a-f]{64}$' then raise exception 'invalid_digest'; end if;
  if not private.take_quota('invite:'||auth.uid(),10) then return null; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_digest,0));
  if exists(select 1 from public.profiles p join auth.users u on u.id=p.id
    where encode(sha256(convert_to(lower(u.email),'UTF8')),'hex')=p_digest) then return null; end if;
  update private.invitations set state='expired',proof_digest=null,verified_session=null
    where email_digest=p_digest and state='pending' and expires_at<=now();
  insert into private.invitations(email_digest,nickname,role,zone_id,invited_by)
    values(p_digest,nullif(btrim(p_nickname),''),p_role,p_zone,auth.uid())
    on conflict (email_digest) where state='pending' do nothing returning id into invitation_id;
  return invitation_id;
end
$$;

create function public.list_invitations() returns table(
  id uuid,nickname text,role text,zone_id uuid,status text,expires_at timestamptz,can_resend boolean
) language sql stable security definer set search_path = '' as $$
  select i.id,i.nickname,i.role,i.zone_id,
    case when i.state='pending' and i.expires_at<=now() then 'expired' else i.state end,
    i.expires_at,i.user_id is not null and i.state='pending'
  from private.invitations i
  where private.active_role()='admin' or (i.invited_by=auth.uid() and private.may_invite(i.role,i.zone_id))
  order by i.created_at desc limit 100
$$;

create function public.change_invitation(p_id uuid,p_resend boolean) returns integer
language plpgsql security definer set search_path = '' as $$
declare invitation private.invitations;
begin
  select * into invitation from private.invitations where id=p_id for update;
  if not found or not private.may_invite(invitation.role,invitation.zone_id)
      or (private.active_role()<>'admin' and invitation.invited_by is distinct from auth.uid())
    then raise exception 'forbidden' using errcode='42501'; end if;
  if invitation.state<>'pending' or (p_resend and invitation.user_id is null) then return null; end if;
  if p_resend and not private.take_quota('invite:'||auth.uid(),10) then return null; end if;
  update private.invitations
    set state=case when p_resend then 'pending' else 'cancelled' end,
    expires_at=case when p_resend then now()+interval '24 hours' else expires_at end,
    generation=generation+1,verified_session=null,proof_digest=null where id=p_id
    returning generation into invitation.generation;
  return invitation.generation;
end
$$;

create function public.invitation_delivery(p_id uuid,p_generation integer,p_email text default null)
returns table(email text,user_exists boolean)
language sql stable security definer set search_path = '' as $$
  select coalesce(u.email,p_email),u.id is not null
  from private.invitations i left join auth.users u
    on encode(sha256(convert_to(lower(u.email),'UTF8')),'hex')=i.email_digest
  where i.id=p_id and i.generation=p_generation and i.state='pending' and i.expires_at>now()
    and (p_email is null or encode(sha256(convert_to(lower(p_email),'UTF8')),'hex')=i.email_digest)
    and not exists(select 1 from public.profiles where profiles.id=u.id)
$$;

create function public.bind_invitation(p_id uuid,p_generation integer,p_user uuid,p_proof text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update private.invitations i set user_id=p_user, proof_digest=p_proof
    where i.id=p_id and i.generation=p_generation and i.state='pending' and i.expires_at>now()
    and exists(select 1 from auth.users u where u.id=p_user
      and encode(sha256(convert_to(lower(u.email),'UTF8')),'hex')=i.email_digest);
  return found;
end
$$;

create function public.invitation_open(p_id uuid,p_proof text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from private.invitations where id=p_id and proof_digest=p_proof
    and state='pending' and expires_at>now())
$$;

create function public.verify_invitation_session(p_id uuid,p_proof text,p_user uuid,p_session uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update private.invitations set verified_session=p_session,proof_digest=null
  where id=p_id and user_id=p_user and proof_digest=p_proof and state='pending' and expires_at>now()
    and exists(select 1 from auth.sessions where id=p_session and user_id=p_user)
    and exists(select 1 from auth.users where id=p_user and email_confirmed_at is not null);
  return found;
end
$$;

create function public.pending_activation() returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(nickname,'') from private.invitations where user_id=auth.uid()
    and verified_session=private.session_id() and state='pending' and expires_at>now()
    and exists(select 1 from auth.sessions where id=private.session_id() and user_id=auth.uid())
  order by created_at desc limit 1
$$;

create function public.activate_invitation(p_nickname text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare invitation private.invitations;
begin
  if not exists(select 1 from auth.sessions where id=private.session_id() and user_id=auth.uid()
    and (not_after is null or not_after>now())) then return false; end if;
  select * into invitation from private.invitations where user_id=auth.uid()
    and verified_session=private.session_id() and state='pending' and expires_at>now()
    order by created_at desc limit 1 for update;
  if not found or exists(select 1 from public.profiles where id=auth.uid()) then return false; end if;
  insert into public.profiles(id,nickname,role) values(auth.uid(),btrim(p_nickname),invitation.role);
  if invitation.zone_id is not null then
    insert into public.user_zones(user_id,zone_id) values(auth.uid(),invitation.zone_id);
  end if;
  update private.invitations set state='accepted',verified_session=null where id=invitation.id;
  return true;
end
$$;

create function public.allow_email_login(p_email text,p_bucket text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  if not private.take_quota('login-origin:'||p_bucket,30) then return false; end if;
  select p.id into target from public.profiles p join auth.users u on u.id=p.id
    where lower(u.email)=p_email and p.status='active' and u.email_confirmed_at is not null;
  if target is null then return false; end if;
  return private.take_quota('login-user:'||target,4);
end
$$;

create function public.manage_profile(p_user uuid,p_role text,p_status text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(59221402);
  if private.active_role() is distinct from 'admin' or p_user is not distinct from auth.uid()
    then raise exception 'forbidden' using errcode='42501'; end if;
  update public.profiles set role=p_role,status=p_status where id=p_user;
  if not found then return false; end if;
  delete from auth.sessions where user_id=p_user;
  return true;
end
$$;

create function public.manage_user_zone(p_user uuid,p_zone uuid,p_grant boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.active_role() is distinct from 'admin' then raise exception 'forbidden' using errcode='42501'; end if;
  if p_grant then
    insert into public.user_zones(user_id,zone_id) values(p_user,p_zone) on conflict do nothing;
  else
    delete from public.user_zones where user_id=p_user and zone_id=p_zone;
  end if;
end
$$;

revoke all on function public.reserve_invitation(text,text,text,uuid),public.list_invitations(),
  public.change_invitation(uuid,boolean),public.pending_activation(),public.activate_invitation(text),
  public.manage_profile(uuid,text,text),public.manage_user_zone(uuid,uuid,boolean)
  from public,anon,authenticated;
grant execute on function public.reserve_invitation(text,text,text,uuid),public.list_invitations(),
  public.change_invitation(uuid,boolean),public.pending_activation(),public.activate_invitation(text),
  public.manage_profile(uuid,text,text),public.manage_user_zone(uuid,uuid,boolean) to authenticated;
revoke all on function public.invitation_delivery(uuid,integer,text),public.bind_invitation(uuid,integer,uuid,text),
  public.invitation_open(uuid,text),public.verify_invitation_session(uuid,text,uuid,uuid),public.allow_email_login(text,text)
  from public,anon,authenticated;
grant execute on function public.invitation_delivery(uuid,integer,text),public.bind_invitation(uuid,integer,uuid,text),
  public.invitation_open(uuid,text),public.verify_invitation_session(uuid,text,uuid,uuid),public.allow_email_login(text,text)
  to service_role;
