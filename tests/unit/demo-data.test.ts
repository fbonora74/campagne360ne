import { describe, expect, it } from "vitest";
import defaults from "../../config/defaults.json";
import { canPreviewAdministration, formatDate, places, placeTypeLabels, reports, reportStatusLabels, roleLabels } from "../../src/features/administration/demo-data";

describe("Démonstration administrative", () => {
  it("réserve l’aperçu d’administration au rôle admin fictif", () => {
    expect(canPreviewAdministration("admin")).toBe(true);
    expect(canPreviewAdministration("relay")).toBe(false);
    expect(canPreviewAdministration("member")).toBe(false);
  });

  it("respecte les catégories, rôles et statuts du référentiel", () => {
    expect(Object.keys(placeTypeLabels)).toEqual(defaults.placeTypes);
    expect(Object.keys(reportStatusLabels)).toEqual(defaults.technicalReportStatuses);
    expect(Object.keys(roleLabels)).toEqual(defaults.roles);
    for (const report of reports) {
      expect(places.some((place) => place.id === report.placeId)).toBe(true);
    }
  });

  it("affiche les dates UTC à Paris en hiver et en été", () => {
    expect(formatDate("2026-12-08T08:30:00Z", true)).toBe("8 décembre 2026 à 09:30");
    expect(formatDate("2026-07-01T22:30:00Z", true)).toBe("2 juillet 2026 à 00:30");
  });
});
