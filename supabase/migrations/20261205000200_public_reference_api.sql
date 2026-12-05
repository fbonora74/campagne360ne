create function public.reference_status() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'migration', '20261205000200',
    'vintage', edition.vintage,
    'importedAt', edition.imported_at,
    'territoryCount', (select count(*) from public.zones where vintage = edition.vintage)
  )
  from (select 1) as status
  left join lateral (select * from public.reference_editions order by vintage desc limit 1) edition on true;
$$;

create function public.geography_snapshot() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'vintage', edition.vintage,
    'departmentCodes', edition.department_codes,
    'territories', (select coalesce(jsonb_agg(jsonb_build_object(
      'id', z.reference_key, 'kind', z.kind, 'inseeCode', z.insee_code, 'name', z.name,
      'geometry', extensions.st_asgeojson(g.geometry, 9)::jsonb
    ) order by z.reference_key), '[]'::jsonb)
    from public.zones z left join public.zone_geometries g on g.zone_id = z.id where z.vintage = edition.vintage),
    'relations', (select coalesce(jsonb_agg(jsonb_build_object(
      'territoryId', z.reference_key, 'relatedId', target.reference_key, 'kind', r.kind
    ) order by z.reference_key, target.reference_key, r.kind), '[]'::jsonb)
    from public.zone_relations r join public.zones z on z.id = r.zone_id
    join public.zones target on target.id = r.related_id where z.vintage = edition.vintage)
  )
  from public.reference_editions edition order by edition.vintage desc limit 1;
$$;

revoke all on function public.reference_status(), public.geography_snapshot() from public, anon, authenticated;
grant execute on function public.reference_status(), public.geography_snapshot() to anon, authenticated;
