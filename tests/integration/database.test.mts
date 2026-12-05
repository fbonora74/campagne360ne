import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import pg from "pg";
import { localApi, localDatabaseUrl } from "../../scripts/supabase-local.mts";

test("migrations PostgreSQL, référentiel Haute-Savoie et intégrité PostGIS", async () => {
  const db = new pg.Client({ connectionString: localDatabaseUrl(), connectionTimeoutMillis: 5000 });
  await db.connect();
  try {
    const migrations = await db.query("select version from supabase_migrations.schema_migrations order by version");
    assert.deepEqual(migrations.rows.map(({ version }) => version), ["20261205000100", "20261205000200", "20261205000300", "20261205000400"]);
    const counts = await db.query(`select kind,count(*)::int as count from public.zones where vintage=2026 group by kind order by kind`);
    assert.deepEqual(Object.fromEntries(counts.rows.map(({ kind, count }) => [kind, count])),
      { canton: 17, commune: 279, country: 1, department: 1, region: 1 });
    const geometry = (await db.query(`select extensions.postgis_version() as postgis,
      count(*)::int as total, count(*) filter (where not extensions.st_isvalid(geometry) or
        extensions.st_srid(geometry) <> 4326 or extensions.st_isempty(geometry))::int as invalid
      from public.zone_geometries`)).rows[0];
    assert.match(geometry.postgis, /^3\./);
    assert.equal(geometry.total, 298);
    assert.equal(geometry.invalid, 0);
    const links = (await db.query(`select count(*)::int as count from public.zone_relations`)).rows[0];
    assert.equal(links.count, 580);
    const annecy = (await db.query(`select count(*)::int as count from public.zone_relations r
      join public.zones z on z.id=r.zone_id where z.reference_key='commune:74010' and r.kind='canton_overlap'`)).rows[0];
    assert.equal(annecy.count, 4);
    const sources = await db.query("select code,license from public.geographic_sources order by code");
    assert.deepEqual(sources.rows.map(({ code }) => code), ["ign-admin-express", "insee-cog"]);
    assert.ok(sources.rows.every(({ license }) => license === "Licence Ouverte 2.0"));
    const withoutRls = await db.query(`select relname from pg_class where relnamespace='public'::regnamespace
      and relname=any($1) and not relrowsecurity`,
    [["geographic_sources", "reference_editions", "zone_types", "zones", "zone_geometries",
      "zone_relations", "place_types", "places", "general_settings", "map_settings"]]);
    assert.equal(withoutRls.rowCount, 0);
    assert.equal((await db.query("select public from storage.buckets where id='place-photos'")).rows[0].public, false);
  } finally {
    await db.end();
  }
});

test("lecture publique, refus anonyme et droits de réglage séparés", async () => {
  const db = new pg.Client({ connectionString: localDatabaseUrl(), connectionTimeoutMillis: 5000 });
  await db.connect();
  try {
    await db.query("begin");
    const user = randomUUID();
    const admin = randomUUID();
    const userSession = randomUUID();
    const adminSession = randomUUID();
    await db.query("insert into auth.users (id) values ($1), ($2)", [user, admin]);
    await db.query("insert into auth.sessions (id,user_id) values ($1,$2),($3,$4)", [userSession, user, adminSession, admin]);
    await db.query("insert into public.profiles (id,nickname,role) values ($1,'Membre fictif','member'),($2,'Admin fictif','admin')", [user, admin]);
    await db.query("insert into private.settings_administrators (user_id) values ($1)", [user]);
    await db.query("insert into public.zones (reference_key,kind,name) values ('sector:test','sector','Secteur de test')");

    async function denied(sql: string) {
      await db.query("savepoint denied_access");
      try {
        await assert.rejects(db.query(sql), { code: "42501" });
      } finally {
        await db.query("rollback to savepoint denied_access");
        await db.query("release savepoint denied_access");
      }
    }

    await db.query("set local role anon");
    assert.equal((await db.query("select count(*)::int as count from public.zones")).rows[0].count, 299);
    assert.equal((await db.query("select count(*)::int as count from public.zones where kind='sector'")).rows[0].count, 0);
    await denied("select * from public.places");
    await denied("select * from public.general_settings");
    await denied("update public.map_settings set label_zoom=12");
    await denied("update public.zones set name='Interdit'");
    await denied("insert into storage.objects (bucket_id,name) values ('place-photos','fictif.jpg')");

    await db.query("set local role authenticated");
    await db.query("select set_config('request.jwt.claims',$1,true)", [
      JSON.stringify({ sub: user, session_id: userSession, role: "authenticated", user_metadata: { role: "admin" } }),
    ]);
    assert.equal((await db.query("select * from public.general_settings")).rowCount, 0);
    assert.equal((await db.query("update public.general_settings set workspace_label='Interdit'")).rowCount, 0);
    await denied("insert into private.settings_administrators (user_id) values (auth.uid())");
    assert.equal((await db.query("select * from public.places")).rowCount, 0);

    await db.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify({ sub: admin, session_id: adminSession, role: "authenticated" })]);
    assert.equal((await db.query("update public.general_settings set workspace_label='Réglage fictif'")).rowCount, 1);
    assert.equal((await db.query("update public.map_settings set label_zoom=12")).rowCount, 1);
    assert.equal((await db.query("select workspace_label from public.general_settings")).rows[0].workspace_label, "Réglage fictif");
    assert.equal((await db.query("select label_zoom from public.map_settings")).rows[0].label_zoom, 12);
  } finally {
    await db.query("rollback");
    await db.end();
  }
});

test("API Supabase locale, Storage privé, Studio et Mailpit répondent réellement", async () => {
  const { url, key } = localApi();
  function get(path: string, method = "GET", data?: object) {
    return fetch(url + path, { method, signal: AbortSignal.timeout(6000),
      headers: { apikey: key, "Content-Type": "application/json" }, body: data && JSON.stringify(data) });
  }
  const status = await get("/rest/v1/rpc/reference_status");
  assert.equal(status.status, 200);
  assert.equal((await status.json()).territoryCount, 299);
  const reference = await get("/rest/v1/rpc/geography_snapshot");
  assert.equal(reference.status, 200);
  assert.equal((await reference.json()).territories.length, 299);
  for (const [path, method, data] of [
    ["/rest/v1/places", "GET"],
    ["/rest/v1/general_settings", "GET"],
    ["/rest/v1/map_settings?singleton=eq.true", "PATCH", { label_zoom: 12 }],
    ["/storage/v1/object/public/place-photos/fictif.jpg", "GET"],
  ] as const) {
    assert.ok((await get(path, method, data)).status >= 400, path);
  }
  assert.equal((await get("/auth/v1/health")).status, 200);
  const signup = await get("/auth/v1/signup", "POST", { email: "nouveau@example.invalid", password: "example-test-only-123" });
  assert.equal(signup.status, 422);
  assert.equal((await signup.json()).error_code, "signup_disabled");
  for (const port of [54323, 54324]) {
    assert.equal((await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(6000) })).status, 200);
  }
});
