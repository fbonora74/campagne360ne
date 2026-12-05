import { connection } from "next/server";
import { placeTypeLabels } from "../administration/demo-data";
import { reference } from "../geography/reference";
import type { GeographicReference } from "../geography/model";
import { applicationMode } from "./mode";

class ReferenceError extends Error {
  constructor(public readonly reason: "configuration" | "connection" | "migration" | "missing") {
    super("Référentiel indisponible.");
  }
}

export function referenceErrorMessage(error: unknown) {
  if (error instanceof ReferenceError) {
    switch (error.reason) {
      case "configuration": return "Renseignez l’adresse Supabase et la clé publique sur le serveur.";
      case "connection": return "Supabase est inaccessible. Vérifiez la connexion à la pile locale.";
      case "migration": return "Appliquez les migrations locales avant de consulter le référentiel.";
      case "missing": return "La base ne contient aucun référentiel importé.";
    }
  }
  return "Le chargement des données a échoué.";
}

async function readPublicData<T>(path: string): Promise<T> {
  await connection();
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key || (!key.startsWith("sb_publishable_") && !isLegacyAnonKey(key))) {
    throw new ReferenceError("configuration");
  }
  let url: URL;
  try {
    url = new URL("/rest/v1/" + path, base);
    const loopback = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
    if ((url.protocol !== "https:" && !(loopback && url.protocol === "http:")) || url.username || url.password) {
      throw new Error("Invalid URL");
    }
  } catch {
    throw new ReferenceError("configuration");
  }
  try {
    const response = await fetch(url, {
      headers: { apikey: key, ...(key.startsWith("sb_publishable_") ? {} : { Authorization: `Bearer ${key}` }) },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (response.status === 404) throw new ReferenceError("migration");
    if (!response.ok) throw new ReferenceError("connection");
    return await response.json() as T;
  } catch (error) {
    throw error instanceof ReferenceError ? error : new ReferenceError("connection");
  }
}

function isLegacyAnonKey(key: string) {
  try {
    const segments = key.split(".");
    return segments.length === 3 && JSON.parse(Buffer.from(segments[1], "base64url").toString("utf8")).role === "anon";
  } catch {
    return false;
  }
}

export async function readGeography(): Promise<GeographicReference> {
  if (applicationMode() === "demo") return reference;
  const data = await readPublicData<GeographicReference | null>("rpc/geography_snapshot");
  if (!data?.territories.length) throw new ReferenceError("missing");
  return data;
}

export async function readPlaceTypes() {
  if (applicationMode() === "demo") return Object.entries(placeTypeLabels).map(([code, label]) => ({ code, label }));
  return readPublicData<{ code: string; label: string }[]>("place_types?select=code,label&order=code");
}

export async function readTechnicalStatus() {
  if (applicationMode() === "demo") {
    return { connection: "Sans objet", migration: "Sans objet", vintage: reference.vintage,
      territoryCount: reference.territories.filter(({ inseeCode }) => inseeCode !== null).length, importedAt: null };
  }
  try {
    const status = await readPublicData<{
      migration: string; vintage: number | null; territoryCount: number; importedAt: string | null;
    }>("rpc/reference_status");
    return { ...status, connection: "Connecté",
      migration: status.migration === "20261205000400" ? `À jour · ${status.migration}` : "Version inattendue" };
  } catch (error) {
    return { connection: error instanceof ReferenceError && error.reason === "migration" ? "API joignable" : "Indisponible",
      migration: error instanceof ReferenceError && error.reason === "migration" ? "API de migration absente" : "Non vérifié",
      vintage: null, importedAt: null, territoryCount: null, error: referenceErrorMessage(error) };
  }
}
