import { describe, expect, it } from "vitest";
import { defaultPreferences, parsePreferences, resolveProvider, validateProvider } from "../../src/features/configuration/preferences";

const provider = {
  url: "https://tiles.example.invalid/{z}/{x}/{y}.png",
  attribution: "Fond fictif",
  attributionUrl: "https://tiles.example.invalid/attribution",
};

describe("Préférences locales", () => {
  it("restaure les valeurs par défaut pour une version inconnue ou un document invalide", () => {
    expect(parsePreferences("{")).toEqual(defaultPreferences);
    expect(parsePreferences('{"version":2}')).toEqual(defaultPreferences);
    expect(parsePreferences('{"version":1,"map":{"labelZoom":99,"territoryId":"canton:7406","layers":{"places":false}}}').map)
      .toEqual({ territoryId: "", labelZoom: 11, layers: { boundaries: true, communeNames: true, places: false } });
  });

  it("valide les modèles XYZ HTTPS et exige une attribution HTTPS", () => {
    expect(validateProvider(provider)).toEqual(provider);
    expect(validateProvider({ ...provider, url: "https://tiles.example.invalid/{z}/{x}.png" })).toBeNull();
    expect(validateProvider({ ...provider, url: "https://login:password@tiles.example.invalid/{z}/{x}/{y}.png" })).toBeNull();
    expect(validateProvider({ ...provider, attributionUrl: "http://tiles.example.invalid/" })).toBeNull();
  });

  it("respecte le choix de fond et conserve une configuration valide après sérialisation", () => {
    const saved = { ...defaultPreferences, background: { choice: "custom" as const, custom: provider } };
    expect(resolveProvider(parsePreferences(JSON.stringify(saved)).background, null)).toEqual(provider);
    expect(resolveProvider({ choice: "vector", custom: provider }, provider)).toBeNull();
  });
});
