create extension if not exists postgis with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;
revoke all on function public.touch_updated_at() from public, anon, authenticated;

create table public.geographic_sources (
  code text primary key,
  name text not null,
  url text not null check (url like 'https://%'),
  license text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.reference_editions (
  vintage integer primary key check (vintage between 1900 and 9999),
  department_codes text[] not null check (cardinality(department_codes) > 0),
  cog_source text not null references public.geographic_sources,
  geometry_source text not null references public.geographic_sources,
  source_updated_on date not null,
  geometry_dataset text not null,
  checksum text not null check (checksum ~ '^[0-9a-f]{64}$'),
  imported_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.zone_types (
  code text primary key,
  label text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.zones (
  id uuid primary key default gen_random_uuid(),
  reference_key text not null,
  vintage integer references public.reference_editions,
  kind text not null references public.zone_types,
  insee_code text,
  name text not null check (length(btrim(name)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (vintage, reference_key),
  unique (vintage, kind, insee_code),
  check ((kind = 'sector' and vintage is null and insee_code is null)
    or (kind <> 'sector' and vintage is not null and insee_code ~ '^[0-9A-Z]{2,5}$' and insee_code is not null))
);
create table public.zone_geometries (
  zone_id uuid primary key references public.zones,
  geometry extensions.geometry(MultiPolygon, 4326) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (extensions.st_isvalid(geometry) and not extensions.st_isempty(geometry))
);
create index zone_geometries_gist on public.zone_geometries using gist (geometry);
create table public.zone_relations (
  zone_id uuid references public.zones,
  related_id uuid references public.zones,
  kind text not null check (kind in ('administrative_parent','canton_membership','canton_overlap','sector_membership')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (zone_id, related_id, kind),
  check (zone_id <> related_id)
);
create index zone_relations_related on public.zone_relations (related_id, kind);

create function public.validate_zone_relation() returns trigger
language plpgsql set search_path = '' as $$
declare origin public.zones; destination public.zones;
begin
  select * into strict origin from public.zones where id = new.zone_id;
  select * into strict destination from public.zones where id = new.related_id;
  if new.kind = 'sector_membership' then
    if destination.kind <> 'sector' or origin.kind = 'sector' then
      raise exception 'Invalid sector membership' using errcode = '23514';
    end if;
  elsif origin.vintage is null or origin.vintage is distinct from destination.vintage or
    not (
      (new.kind = 'administrative_parent' and (origin.kind, destination.kind) in
        (('region','country'),('department','region'),('canton','department'),('commune','department')))
      or (new.kind in ('canton_membership','canton_overlap') and origin.kind = 'commune' and destination.kind = 'canton')
    ) then
    raise exception 'Invalid administrative relation' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.validate_zone_relation() from public, anon, authenticated;
create trigger validate_zone_relation before insert or update on public.zone_relations
for each row execute function public.validate_zone_relation();

create table public.place_types (
  code text primary key,
  label text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.places (
  id uuid primary key default gen_random_uuid(),
  type_code text not null references public.place_types,
  zone_id uuid references public.zones,
  name text not null check (length(btrim(name)) > 0),
  description text not null default '',
  technical_status text not null default 'available' check (technical_status in ('available','under_review','unavailable')),
  position extensions.geometry(Point, 4326),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (position is null or (not extensions.st_isempty(position)
    and extensions.st_x(position) between -180 and 180 and extensions.st_y(position) between -90 and 90))
);
create index places_position_gist on public.places using gist (position);
create index places_zone on public.places (zone_id);
create index places_type on public.places (type_code);

create table public.general_settings (
  singleton boolean primary key default true check (singleton),
  workspace_label text not null default 'Espace interne' check (length(btrim(workspace_label)) between 1 and 60),
  date_style text not null default 'long' check (date_style in ('long','short')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.map_settings (
  singleton boolean primary key default true check (singleton),
  opening_zone_id uuid references public.zones,
  label_zoom integer not null default 11 check (label_zoom between 8 and 16),
  show_boundaries boolean not null default true,
  show_commune_names boolean not null default true,
  show_places boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table private.settings_administrators (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
alter table private.settings_administrators enable row level security;
revoke all on private.settings_administrators from public, anon, authenticated;

create function private.can_manage_settings() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.settings_administrators where user_id = auth.uid());
$$;
revoke all on function private.can_manage_settings() from public, anon, authenticated;
grant execute on function private.can_manage_settings() to authenticated;

do $$
declare t text;
begin
  foreach t in array array['geographic_sources','reference_editions','zone_types','zones','zone_geometries',
    'zone_relations','place_types','places','general_settings','map_settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('create trigger touch_updated_at before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end;
$$;
grant select on public.geographic_sources, public.reference_editions, public.zone_types, public.zones,
  public.zone_geometries, public.zone_relations, public.place_types to anon, authenticated;
create policy read_sources on public.geographic_sources for select to anon, authenticated using (true);
create policy read_editions on public.reference_editions for select to anon, authenticated using (true);
create policy read_zone_types on public.zone_types for select to anon, authenticated using (true);
create policy read_official_zones on public.zones for select to anon, authenticated using (vintage is not null);
create policy read_official_geometries on public.zone_geometries for select to anon, authenticated
  using (exists (select 1 from public.zones where id = zone_geometries.zone_id));
create policy read_official_relations on public.zone_relations for select to anon, authenticated
  using (exists (select 1 from public.zones where id = zone_relations.zone_id)
    and exists (select 1 from public.zones where id = zone_relations.related_id));
create policy read_place_types on public.place_types for select to anon, authenticated using (true);
grant select on public.general_settings, public.map_settings to authenticated;
grant update (workspace_label, date_style) on public.general_settings to authenticated;
grant update (opening_zone_id, label_zoom, show_boundaries, show_commune_names, show_places) on public.map_settings to authenticated;
create policy read_general_settings on public.general_settings for select to authenticated using ((select private.can_manage_settings()));
create policy write_general_settings on public.general_settings for update to authenticated
  using ((select private.can_manage_settings())) with check ((select private.can_manage_settings()));
create policy read_map_settings on public.map_settings for select to authenticated using ((select private.can_manage_settings()));
create policy write_map_settings on public.map_settings for update to authenticated
  using ((select private.can_manage_settings())) with check ((select private.can_manage_settings()));

insert into public.zone_types (code,label) values ('country','Pays'),('region','Région'),('department','Département'),
  ('canton','Canton administratif'),('commune','Commune'),('sector','Secteur personnalisé');
insert into public.place_types (code,label) values ('meeting_room','Salle de réunion'),
  ('public_facility','Équipement public'),('other','Autre');
insert into public.general_settings default values;
insert into public.map_settings default values;
insert into storage.buckets (id, name, public) values ('place-photos', 'place-photos', false);
