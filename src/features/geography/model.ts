import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import type { MultiPolygon, Polygon } from "geojson";

export const territoryLabels = {
  country: "Pays",
  region: "Région",
  department: "Département",
  canton: "Canton administratif",
  commune: "Commune",
  sector: "Secteur personnalisé",
} as const;

export type TerritoryKind = keyof typeof territoryLabels;
export type Boundary = Polygon | MultiPolygon;

export interface Territory {
  id: string;
  kind: TerritoryKind;
  inseeCode: string | null;
  name: string;
  geometry: Boundary | null;
}

export interface TerritoryRelation {
  territoryId: string;
  relatedId: string;
  kind: "administrative_parent" | "canton_membership" | "canton_overlap" | "sector_membership";
}

export interface GeographicReference {
  vintage: number;
  departmentCodes: string[];
  territories: Territory[];
  relations: TerritoryRelation[];
}

export interface MapSymbol {
  letter: string;
  tone: "primary" | "accent" | "status";
  label: string;
  description: string;
}

export interface GeographicPlace {
  id: string;
  territoryId: string;
  name: string;
  description: string;
  coordinates: readonly [longitude: number, latitude: number];
  symbols: readonly MapSymbol[];
}

export function searchTerritories(territories: Territory[], query: string) {
  function normalize(value: string) {
    return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("fr");
  }
  const terms = normalize(query).trim().split(/\s+/);
  return territories.filter((territory) => {
    const text = normalize(`${territory.name} ${territory.inseeCode ?? ""}`);
    return terms.every((term) => text.includes(term));
  });
}

export function scopedTerritoryIds(reference: GeographicReference, territoryId: string) {
  const parentToChildren = new Map<string, string[]>();
  for (const relation of reference.relations) {
    const children = parentToChildren.get(relation.relatedId) ?? [];
    children.push(relation.territoryId);
    parentToChildren.set(relation.relatedId, children);
  }

  const scope = new Set([territoryId]);
  for (const parent of scope) {
    for (const child of parentToChildren.get(parent) ?? []) scope.add(child);
  }
  return scope;
}

export function placesWithinTerritory(
  places: readonly GeographicPlace[],
  scope: ReadonlySet<string>,
  geometry: Boundary | null,
) {
  return places.filter(({ territoryId, coordinates }) => scope.has(territoryId) &&
    (!geometry || booleanPointInPolygon([...coordinates], geometry)),
  );
}
