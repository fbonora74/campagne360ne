import { describe, expect, it } from "vitest";
import { placesWithinTerritory, scopedTerritoryIds, searchTerritories } from "../../src/features/geography/model";
import type { GeographicPlace, GeographicReference } from "../../src/features/geography/model";
import { geographicPlaces, reference } from "../../src/features/geography/reference";
import belfort from "../fixtures/reference-2026-90.json";

const technicalReference = belfort as GeographicReference;

describe("Référentiel public du Territoire de Belfort, COG 2026", () => {
  it("retrouve le nom officiel accentué et son contour IGN par nom et par code", () => {
    const [commune] = searchTerritories(technicalReference.territories, "etueffont 90041");
    expect(commune).toMatchObject({ name: "Étueffont", kind: "commune", inseeCode: "90041" });
    expect(commune.geometry?.type).toMatch(/Polygon$/);
  });

  it("distingue trois recouvrements cantonaux et le rattachement départemental de Belfort", () => {
    const relations = technicalReference.relations.filter(({ territoryId }) => territoryId === "commune:90010");
    expect(relations.filter(({ kind }) => kind === "canton_overlap").map(({ relatedId }) => relatedId))
      .toEqual(["canton:9002", "canton:9003", "canton:9004"]);
    expect(relations).toContainEqual({
      territoryId: "commune:90010", relatedId: "department:90", kind: "administrative_parent",
    });
    expect(technicalReference.territories.some(({ id }) => id === "canton:9099")).toBe(false);
    for (const id of ["region:27", "department:90", "canton:9002", "canton:9003", "canton:9004"]) {
      expect(scopedTerritoryIds(technicalReference, id).has("commune:90010")).toBe(true);
    }
  });

  it("affiche un lieu fictif dans le canton qui couvre son point, sans le dupliquer", () => {
    const place: GeographicPlace = {
      id: "fixture", name: "Lieu fictif de test", description: "", territoryId: "commune:90010",
      coordinates: [6.8604, 47.6384], symbols: [],
    };
    const cantons = technicalReference.territories.filter(({ id }) => ["canton:9002", "canton:9003", "canton:9004"].includes(id));
    const coveringCantons = cantons.filter(({ id, geometry }) =>
      placesWithinTerritory([place], scopedTerritoryIds(technicalReference, id), geometry).length > 0,
    );
    expect(coveringCantons.map(({ id }) => id)).toEqual(["canton:9003"]);
  });
});

describe("Référentiel de consultation de la Haute-Savoie", () => {
  it("conserve l’intégralité du département COG 2026 et ses contours", () => {
    expect(reference.vintage).toBe(2026);
    expect(reference.departmentCodes).toEqual(["74"]);
    const territories = reference.territories;
    expect(territories.filter(({ kind }) => kind === "commune")).toHaveLength(279);
    expect(territories.filter(({ kind }) => kind === "canton")).toHaveLength(17);
    const ids = new Set(territories.map(({ id }) => id));
    expect(ids.size).toBe(territories.length);
    for (const { territoryId, relatedId } of reference.relations) {
      expect(ids.has(territoryId)).toBe(true);
      expect(ids.has(relatedId)).toBe(true);
    }
    expect(territories.find(({ id }) => id === "department:74")).toMatchObject({ name: "Haute-Savoie", geometry: expect.any(Object) });
  });

  it("distingue les cantons officiels du secteur interne et filtre les lieux géolocalisés", () => {
    expect(reference.territories.find(({ kind }) => kind === "sector")).toMatchObject({ inseeCode: null, geometry: null });
    expect(reference.territories.find(({ id }) => id === "canton:7406")).toMatchObject({ kind: "canton", inseeCode: "7406" });
    const commune = reference.territories.find(({ id }) => id === "commune:74081");
    expect(commune?.geometry).not.toBeNull();
    expect(placesWithinTerritory(geographicPlaces, scopedTerritoryIds(reference, "commune:74081"), commune?.geometry ?? null)
      .map(({ id }) => id)).toEqual(["place-2"]);
  });
});
