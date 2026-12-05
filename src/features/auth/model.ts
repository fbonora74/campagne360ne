export const roleNames = { admin: "Administrateur", relay: "Relais", member: "Utilisateur standard" } as const;
export type Role = keyof typeof roleNames;
export type Profile = { id: string; nickname: string; role: Role; status: "active" | "suspended" };

export function validRole(value: unknown): value is Role {
  return typeof value === "string" && Object.hasOwn(roleNames, value);
}

export function validId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

export function nickname(value: unknown) {
  return typeof value === "string" && value.trim().length <= 60 ? value.trim() : "";
}

export function emailAddress(value: unknown) {
  if (typeof value !== "string") return "";
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@<>(),;:]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email) ? email : "";
}
