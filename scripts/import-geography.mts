import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { parse } from "csv-parse/sync";
import polygonClipping from "polygon-clipping";
import type { MultiPolygon as ClipMultiPolygon } from "polygon-clipping";
import settings from "../config/geography.json" with { type: "json" };
import type { Boundary, GeographicReference, Territory, TerritoryKind, TerritoryRelation } from "../src/features/geography/model";

type CogRow = Record<string, string>;
type IgnPage = {
  type: "FeatureCollection";
  numberMatched: number;
  numberReturned: number;
  features: { geometry: Boundary; properties: { code_insee: string } }[];
};

const { values } = parseArgs({ options: {
  departments: { type: "string" },
  output: { type: "string", default: "src/features/geography/data/reference.json" },
} });
const codes = [...new Set(values.departments?.split(",").map((code) => code.trim().toUpperCase()) ?? settings.departments)].sort();

async function download(url: URL) {
  const response = await fetch(url, { signal: AbortSignal.timeout(45_000) });
  if (!response.ok) throw new Error(`${response.status} — ${url}`);
  return response;
}

async function cog(table: string): Promise<CogRow[]> {
  const url = new URL(`v_${table}_${settings.vintage}.csv`, settings.cog.base);
  const response = await download(url);
  return parse(await response.text(), { columns: true, bom: true, skip_empty_lines: true });
}

async function contours(layer: string, filter: string) {
  const features = new Map<string, Boundary>();
  const pageSize = 250;
  let total: number | undefined;
  do {
    const url = new URL(settings.contours.wfs);
    url.search = new URLSearchParams({
      SERVICE: "WFS", VERSION: "2.0.0", REQUEST: "GetFeature",
      TYPENAMES: `${settings.contours.namespace}:${layer}`,
      CQL_FILTER: filter, SORTBY: "code_insee", COUNT: String(pageSize),
      STARTINDEX: String(features.size), OUTPUTFORMAT: "application/json", SRSNAME: "EPSG:4326",
    }).toString();
    const response = await download(url);
    const page = await response.json() as IgnPage;
    if (page.type !== "FeatureCollection" || !Number.isSafeInteger(page.numberMatched) ||
      page.numberReturned !== page.features.length || (total !== undefined && total !== page.numberMatched) ||
      (!page.features.length && features.size < page.numberMatched)) {
      throw new Error(`Réponse IGN incomplète pour ${layer}.`);
    }
    total = page.numberMatched;
    for (const feature of page.features) {
      const code = feature.properties.code_insee;
      if (!code || features.has(code) || !["Polygon", "MultiPolygon"].includes(feature.geometry?.type)) {
        throw new Error(`Contour IGN inattendu ou doublon pour ${layer} ${code}.`);
      }
      features.set(code, feature.geometry);
    }
    if (features.size > total) throw new Error(`Pagination incohérente pour ${layer}.`);
  } while (features.size < total);
  return features;
}

function polygons(geometry: Boundary): ClipMultiPolygon {
  return (geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates) as ClipMultiPolygon;
}

function area(geometry: ClipMultiPolygon) {
  return geometry.reduce((sum, polygon) => sum + polygon.reduce((subtotal, ring, index) => {
    const [x0, y0] = ring[0];
    const twiceArea = ring.slice(1).reduce((area, [x, y], position) => {
      const [previousX, previousY] = ring[position];
      return area + (previousX - x0) * (y - y0) - (x - x0) * (previousY - y0);
    }, 0);
    return subtotal + Math.abs(twiceArea) * (index === 0 ? 1 : -1) / 2;
  }, 0), 0);
}

function territory(kind: TerritoryKind, code: string, name: string, geometry: Boundary | null): Territory {
  return { id: `${kind}:${code}`, kind, inseeCode: code, name, geometry };
}

function requireContour(geometries: Map<string, Boundary>, kind: TerritoryKind, code: string) {
  const geometry = geometries.get(code);
  if (!geometry) throw new Error(`Contour IGN absent pour ${kind} ${code}.`);
  return geometry;
}

async function importReference(): Promise<GeographicReference> {
  if (!codes.length || codes.some((code) => !/^(?:\d{2,3}|2[AB])$/.test(code))) {
    throw new Error("Indiquez un ou plusieurs codes départementaux INSEE séparés par des virgules.");
  }
  const [regions, departments, cantons, communes] = await Promise.all(
    ["region", "departement", "canton", "commune"].map(cog),
  );
  const departmentsByCode = new Map(departments.map((row) => [row.DEP, row]));
  const selected = codes.map((code) => {
    const row = departmentsByCode.get(code);
    if (!row) throw new Error(`Département absent du COG ${settings.vintage} : ${code}.`);
    return row;
  });

  const country = territory("country", "99100", "France", null);
  const territories: Territory[] = [country];
  const relations: TerritoryRelation[] = [];
  function add(child: Territory, relatedId: string) {
    territories.push(child);
    relations.push({ territoryId: child.id, relatedId, kind: "administrative_parent" });
  }

  for (const code of [...new Set(selected.map((row) => row.REG))].sort()) {
    const row = regions.find((entry) => entry.REG === code);
    if (!row) throw new Error(`Région absente du COG : ${code}.`);
    const geometries = await contours("region", `code_insee = '${code}'`);
    add(territory("region", code, row.LIBELLE, requireContour(geometries, "region", code)), country.id);
  }

  for (const department of selected) {
    const code = department.DEP;
    const filter = `code_insee_du_departement = '${code}'`;
    const [departmentGeometries, cantonGeometries, communeGeometries] = await Promise.all([
      contours("departement", `code_insee = '${code}'`),
      contours("canton", filter),
      contours("commune", filter),
    ]);
    const parent = territory("department", code, department.LIBELLE, requireContour(departmentGeometries, "department", code));
    add(parent, `region:${department.REG}`);

    const cantonRows = cantons.filter((row) => row.DEP === code);
    const pseudoCodes = new Set(cantonRows.filter((row) => row.TYPECT === "V").map((row) => row.CAN));
    const localCantons = cantonRows.filter((row) => row.TYPECT === "C").map((row) => {
      const geometry = requireContour(cantonGeometries, "canton", row.CAN);
      const canton = territory("canton", row.CAN, row.LIBELLE, geometry);
      add(canton, parent.id);
      return { canton, polygons: polygons(geometry) };
    });
    const officialCantons = new Set(localCantons.map(({ canton }) => canton.inseeCode));

    for (const row of communes.filter((entry) => entry.DEP === code && entry.TYPECOM === "COM")) {
      const geometry = requireContour(communeGeometries, "commune", row.COM);
      const commune = territory("commune", row.COM, row.LIBELLE, geometry);
      add(commune, parent.id);
      if (officialCantons.has(row.CAN)) {
        relations.push({ territoryId: commune.id, relatedId: `canton:${row.CAN}`, kind: "canton_membership" });
      } else if (pseudoCodes.has(row.CAN)) {
        const boundary = polygons(geometry);
        const minimumArea = area(boundary) * 0.0001;
        for (const canton of localCantons) {
          if (area(polygonClipping.intersection(boundary, canton.polygons)) > minimumArea) {
            relations.push({ territoryId: commune.id, relatedId: canton.canton.id, kind: "canton_overlap" });
          }
        }
      }
    }
  }

  return { vintage: settings.vintage, departmentCodes: codes, territories, relations };
}

const reference = await importReference();
const output = resolve(values.output);
const temporary = `${output}.${randomUUID()}.tmp`;
await mkdir(dirname(output), { recursive: true });
try {
  await writeFile(temporary, `${JSON.stringify(reference)}\n`, { flag: "wx" });
  await rename(temporary, output);
} finally {
  await rm(temporary, { force: true });
}
console.log(`COG ${reference.vintage} — ${reference.territories.length} territoires et ${reference.relations.length} relations. ${output}`);
