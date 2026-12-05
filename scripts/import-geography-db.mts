import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import pg from "pg";
import settings from "../config/geography.json" with { type: "json" };
import type { GeographicReference } from "../src/features/geography/model";
import { localDatabaseUrl } from "./supabase-local.mts";

const dataUrl = new URL("../src/features/geography/data/reference.json", import.meta.url);
const snapshot = JSON.parse(await readFile(dataUrl, "utf8")) as GeographicReference;
if (snapshot.vintage !== settings.vintage || JSON.stringify(snapshot.departmentCodes) !== JSON.stringify(settings.departments.toSorted())) {
  throw new Error("L’extrait géographique et la configuration de l’import ne correspondent pas.");
}
const checksum = createHash("sha256").update(JSON.stringify({ snapshot, settings })).digest("hex");
const db = new pg.Client({ connectionString: localDatabaseUrl(), connectionTimeoutMillis: 5000 });

await db.connect();
try {
  await db.query("begin");
  await db.query("select pg_advisory_xact_lock(59221401)");
  const existing = await db.query<{ checksum: string }>("select checksum from public.reference_editions where vintage = $1", [snapshot.vintage]);
  if (existing.rowCount) {
    if (existing.rows[0].checksum !== checksum) throw new Error("Ce millésime existe avec un contenu distinct. Import interrompu sans remplacement.");
    const dbCounts = await db.query<{ territories: number; relations: number; geometries: number }>(`
      select (select count(*)::int from public.zones where vintage=$1) territories,
        (select count(*)::int from public.zone_relations r join public.zones z on z.id=r.zone_id where z.vintage=$1 and r.kind<>'sector_membership') relations,
        (select count(*)::int from public.zone_geometries g join public.zones z on z.id=g.zone_id where z.vintage=$1) geometries
    `, [snapshot.vintage]);
    const counts = dbCounts.rows[0];
    if (counts.territories !== snapshot.territories.length || counts.relations !== snapshot.relations.length ||
      counts.geometries !== snapshot.territories.filter(({ geometry }) => geometry).length) {
      throw new Error("Le lot existant est incomplet. Vérifiez la base avant toute restauration.");
    }
    await db.query("commit");
    console.log(`COG ${snapshot.vintage} déjà importé · ${counts.territories} territoires · empreinte identique.`);
  } else {
    await db.query(`insert into public.geographic_sources (code,name,url,license)
      values ('insee-cog','Insee · Code officiel géographique',$1,$2),('ign-admin-express','IGN · ADMIN EXPRESS COG CARTO PE',$3,$4)
      on conflict (code) do nothing`, [settings.cog.page, settings.cog.license, settings.contours.page, settings.contours.license]);
    await db.query(`insert into public.reference_editions (vintage,department_codes,cog_source,geometry_source,source_updated_on,geometry_dataset,checksum)
      values ($1,$2,'insee-cog','ign-admin-express',$3,$4,$5)`,
    [snapshot.vintage, snapshot.departmentCodes, settings.cog.updatedOn, settings.contours.namespace, checksum]);
    await db.query(`insert into public.zones (vintage,reference_key,kind,insee_code,name)
      select $1, id, kind, "inseeCode", name from jsonb_to_recordset($2::jsonb) as row(id text, kind text, "inseeCode" text, name text)`,
    [snapshot.vintage, JSON.stringify(snapshot.territories)]);
    await db.query(`
      insert into public.zone_geometries (zone_id,geometry)
      select zone.id, extensions.st_multi(extensions.st_geomfromgeojson(row.geometry))
      from jsonb_to_recordset($2::jsonb) as row(id text, geometry jsonb)
      join public.zones zone on zone.reference_key=row.id and zone.vintage=$1
      where row.geometry is not null`, [snapshot.vintage, JSON.stringify(snapshot.territories)]);
    const relations = await db.query(`
      insert into public.zone_relations (zone_id,related_id,kind)
      select origin.id, destination.id, row.kind
      from jsonb_to_recordset($2::jsonb) as row("territoryId" text, "relatedId" text, kind text)
      join public.zones origin on origin.reference_key=row."territoryId" and origin.vintage=$1
      join public.zones destination on destination.reference_key=row."relatedId" and destination.vintage=$1`,
    [snapshot.vintage, JSON.stringify(snapshot.relations)]);
    if (relations.rowCount !== snapshot.relations.length) throw new Error("Le lot contient une relation orpheline.");
    await db.query("commit");
    console.log(`COG ${snapshot.vintage} · ${snapshot.territories.length} territoires et ${relations.rowCount} relations importés.`);
  }
} catch (error) {
  await db.query("rollback");
  throw error;
} finally {
  await db.end();
}
