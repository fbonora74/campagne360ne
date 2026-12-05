export const layerLabels = {
  boundaries: "Afficher les limites administratives",
  communeNames: "Afficher les noms des communes",
  places: "Afficher les lieux",
} as const;

export type Layer = keyof typeof layerLabels;
export type Layers = Record<Layer, boolean>;
export type ProviderChoice = "vector" | "environment" | "custom";

export interface TileProvider {
  url: string;
  attribution: string;
  attributionUrl: string;
}

export interface Preferences {
  version: 1;
  general: { workspaceLabel: string; dateStyle: "long" | "short" };
  map: { layers: Layers; territoryId: string; labelZoom: number };
  background: { choice: ProviderChoice; custom: TileProvider | null };
}

export const defaultPreferences: Preferences = {
  version: 1,
  general: { workspaceLabel: "Espace interne", dateStyle: "long" },
  map: { layers: { boundaries: true, communeNames: true, places: true }, territoryId: "", labelZoom: 11 },
  background: { choice: "environment", custom: null },
};

export function workspaceLabel(value: unknown) {
  return typeof value === "string" && value.trim().length <= 60 ? value.trim() : "";
}

export function validZoom(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 8 && value <= 16;
}

function isHttps(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function validateProvider(input: { url?: unknown; attribution?: unknown; attributionUrl?: unknown }): TileProvider | null {
  const { url, attribution, attributionUrl } = input;
  if (typeof url !== "string" || typeof attribution !== "string" || typeof attributionUrl !== "string") return null;
  const provider = { url: url.trim(), attribution: attribution.trim(), attributionUrl: attributionUrl.trim() };
  const variables = [...provider.url.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);
  const template = provider.url.replace(/\{(?:z|x|y|s|r)\}/g, "0");
  if (provider.url.length > 1000 || provider.attributionUrl.length > 1000 ||
      !provider.attribution || provider.attribution.length > 120 ||
      !["z", "x", "y"].every((key) => variables.includes(key)) ||
      /[{}]/.test(template) || !isHttps(template) || !isHttps(provider.attributionUrl)) return null;
  return provider;
}

export function parsePreferences(raw: string | null): Preferences {
  if (!raw) return defaultPreferences;
  try {
    const data = JSON.parse(raw);
    if (data?.version !== 1) return defaultPreferences;
    const custom = validateProvider(data.background?.custom ?? {});
    const choice = data.background?.choice;
    return {
      version: 1,
      general: {
        workspaceLabel: workspaceLabel(data.general?.workspaceLabel) || defaultPreferences.general.workspaceLabel,
        dateStyle: data.general?.dateStyle === "short" ? "short" : "long",
      },
      map: {
        layers: {
          boundaries: data.map?.layers?.boundaries !== false,
          communeNames: data.map?.layers?.communeNames !== false,
          places: data.map?.layers?.places !== false,
        },
        territoryId: typeof data.map?.territoryId === "string" && /^department:[A-Z0-9]{2,3}$/.test(data.map.territoryId)
          ? data.map.territoryId : "",
        labelZoom: validZoom(data.map?.labelZoom) ? data.map.labelZoom : defaultPreferences.map.labelZoom,
      },
      background: { choice: choice === "vector" || (choice === "custom" && custom) ? choice : "environment", custom },
    };
  } catch {
    return defaultPreferences;
  }
}

export function resolveProvider(preferences: Preferences["background"], environment: TileProvider | null) {
  if (preferences.choice === "custom") return preferences.custom;
  return preferences.choice === "environment" ? environment : null;
}
