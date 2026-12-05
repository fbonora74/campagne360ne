import "server-only";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { authConfig } from "./config";

export function digest(value: string) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function deliveryClient() {
  const config = authConfig();
  const key = process.env.SUPABASE_AUTH_ADMIN_KEY;
  if (!config?.local || !key) throw new Error("Distribution locale indisponible.");
  return createClient(config.url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}

export async function sendLink(email: string, token: string, type: "invite" | "magiclink", invitation?: string) {
  const config = authConfig();
  const address = new URL(process.env.AUTH_MAILPIT_URL ?? "http://127.0.0.1:54324");
  if (!config?.local || !email.endsWith(".invalid") || address.origin !== "http://127.0.0.1:54324" || address.username || address.password) {
    throw new Error("Distribution locale indisponible.");
  }
  const link = new URL("/connexion/lien", config.origin);
  link.hash = new URLSearchParams({ token_hash: token, type, ...(invitation ? { invitation } : {}) }).toString();
  const response = await fetch(new URL("/api/v1/send", address), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      From: { Email: "campagne360ne@example.invalid", Name: "Campagne360NE" },
      To: [{ Email: email }],
      Subject: invitation ? "Invitation Campagne360NE" : "Lien de connexion Campagne360NE",
      Text: `Ouvrez ce lien dans votre navigateur pour ${invitation ? "accepter l’invitation" : "vous connecter"}.\n\n${link.href}\n`,
    }),
    signal: AbortSignal.timeout(6000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Distribution locale indisponible.");
}

export async function deliverInvitation(id: string, generation: number, email?: string) {
  const service = deliveryClient();
  const { data: targets, error } = await service.rpc("invitation_delivery", {
    p_id: id, p_generation: generation, p_email: email ?? null,
  });
  const target = Array.isArray(targets) ? targets[0] as { email: string; user_exists: boolean } | undefined : undefined;
  if (error || !target?.email) throw new Error("Invitation indisponible.");
  const type = target.user_exists ? "magiclink" : "invite";
  const { data: link, error: linkError } = await service.auth.admin.generateLink({ type, email: target.email });
  if (linkError || !link.properties?.hashed_token || !link.user) throw new Error("Lien indisponible.");
  const token = link.properties.hashed_token;
  const { data: bound, error: bindError } = await service.rpc("bind_invitation", {
    p_id: id, p_generation: generation, p_user: link.user.id, p_proof: digest(token),
  });
  if (bindError || !bound) throw new Error("Invitation indisponible.");
  await sendLink(target.email, token, type, id);
}
