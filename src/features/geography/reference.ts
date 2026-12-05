import snapshot from "./data/reference.json";
import { places } from "../administration/demo-data";
import type { GeographicPlace, GeographicReference, MapSymbol } from "./model";

const publicReference = snapshot as GeographicReference;
const demoSector = { id: "sector:demo-nord", kind: "sector", inseeCode: null, name: "Secteur fictif Nord", geometry: null } as const;

export const mapSymbols = {
  meeting: { letter: "R", tone: "primary", label: "Réunion", description: "Salle de réunion fictive" },
  equipment: { letter: "É", tone: "accent", label: "Équipement", description: "Équipement administratif fictif" },
  reception: { letter: "A", tone: "status", label: "Accueil", description: "Point d’accueil fictif" },
} as const satisfies Record<string, MapSymbol>;

const demonstrationPlaces = [
  {
    id: places[0].id, territoryId: "commune:74010", name: places[0].name,
    description: "Exemple fictif d’espace de réunion et de point d’accueil.",
    coordinates: [6.1192, 45.9085], symbols: [mapSymbols.meeting, mapSymbols.reception],
  },
  {
    id: places[1].id, territoryId: "commune:74081", name: places[1].name,
    description: "Exemple fictif d’équipement administratif.",
    coordinates: [6.581, 46.0605], symbols: [mapSymbols.equipment],
  },
] as const satisfies readonly GeographicPlace[];

const demoMembers = publicReference.territories.filter(({ id }) => demonstrationPlaces.some(({ territoryId }) => territoryId === id));
export const reference: GeographicReference = {
  ...publicReference,
  territories: demoMembers.length ? [...publicReference.territories, demoSector] : publicReference.territories,
  relations: [
    ...publicReference.relations,
    ...demoMembers.map(({ id }) => ({ territoryId: id, relatedId: demoSector.id, kind: "sector_membership" as const })),
  ],
};
export const geographicPlaces = demonstrationPlaces.filter((place) =>
  publicReference.territories.some((territory) => territory.id === place.territoryId),
);
