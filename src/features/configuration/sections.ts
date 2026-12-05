export const sections = {
  territoires: "Territoires",
  relations: "Relations géographiques",
  "types-de-lieux": "Types de lieux",
  carte: "Paramètres cartographiques",
  "fond-de-carte": "Fournisseur de fond de carte",
  general: "Paramètres généraux de l’application",
  technique: "État technique",
} as const;

export type Section = keyof typeof sections;
