import defaults from "../../../config/defaults.json";

type Role = "admin" | "relay" | "member";
type ReportStatus = "open" | "in_progress" | "resolved";
type PlaceType = "meeting_room" | "public_facility" | "other";

export const roleLabels: Record<Role, string> = {
  admin: "Admin",
  relay: "Relais",
  member: "Membre",
};

export const placeTypeLabels: Record<PlaceType, string> = {
  meeting_room: "Salle de réunion",
  public_facility: "Équipement public",
  other: "Autre",
};

export const reportStatusLabels: Record<ReportStatus, string> = {
  open: "Ouvert",
  in_progress: "En cours",
  resolved: "Résolu",
};

export const accounts = [
  { id: "demo-1", alias: "Profil Lin", role: "admin", active: true },
  { id: "demo-2", alias: "Profil Sauge", role: "relay", active: true },
  { id: "demo-3", alias: "Profil Craie", role: "member", active: false },
] as const satisfies readonly { id: string; alias: string; role: Role; active: boolean }[];

export const demoAccount = accounts[0];

export const places = [
  { id: "place-1", name: "Salle du Cairn", type: "meeting_room", zone: "Secteur Ardoise", condition: "Disponible", updatedAt: "2026-12-01T10:00:00Z" },
  { id: "place-2", name: "Pavillon du Quartz", type: "public_facility", zone: "Secteur Ardoise", condition: "Contrôle en cours", updatedAt: "2026-12-02T10:00:00Z" },
  { id: "place-3", name: "Atelier de la Marne", type: "other", zone: "Secteur Schiste", condition: "Disponible", updatedAt: "2026-12-03T10:00:00Z" },
] as const satisfies readonly { id: string; name: string; type: PlaceType; zone: string; condition: string; updatedAt: string }[];

export const reports = [
  { id: "report-1", placeId: "place-2", title: "Éclairage de l’entrée", description: "Vérifier le luminaire du sas.", status: "in_progress" },
  { id: "report-2", placeId: "place-1", title: "Poignée de la porte latérale", description: "Contrôler la fixation de la poignée.", status: "open" },
  { id: "report-3", placeId: "place-3", title: "Signalétique intérieure", description: "Panneau remis en place.", status: "resolved" },
] as const satisfies readonly { id: string; placeId: (typeof places)[number]["id"]; title: string; description: string; status: ReportStatus }[];

export const events = [
  { id: "event-1", title: "Revue des signalements", startsAt: "2026-12-08T08:30:00Z", place: places[0].name },
  { id: "event-2", title: "Inventaire des équipements", startsAt: "2026-12-10T13:00:00Z", place: places[2].name },
];

export function canPreviewAdministration(role: Role) {
  return role === "admin";
}

export function formatDate(isoDate: string, withTime = false, dateStyle: "long" | "short" = "long") {
  return new Intl.DateTimeFormat(defaults.locale, {
    timeZone: defaults.timezone,
    dateStyle,
    ...(withTime ? { timeStyle: "short" } : {}),
  }).format(new Date(isoDate));
}
