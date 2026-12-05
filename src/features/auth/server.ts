import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { applicationMode } from "@/features/persistence/mode";
import { authConfig } from "./config";
import type { Profile, Role } from "./model";

export function requireSupabaseMode() {
  if (applicationMode() !== "supabase") notFound();
}

export async function sessionClient(writable = false) {
  const config = authConfig();
  if (!config) return null;
  const jar = await cookies();
  return createServerClient(config.url, config.key, {
    cookieOptions: config.cookieOptions,
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (updates) => {
        if (writable) for (const { name, value, options } of updates) jar.set(name, value, options);
      },
    },
  });
}

export const identity = cache(async () => {
  const client = await sessionClient();
  if (!client) return null;
  const { data: { user } } = await client.auth.getUser();
  return user ? { client, id: user.id } : null;
});

export async function requireProfile(...roles: Role[]) {
  requireSupabaseMode();
  const current = await identity();
  if (!current) redirect("/connexion");
  const { data } = await current.client.from("profiles").select("id,nickname,role,status").eq("id", current.id).maybeSingle<Profile>();
  if (!data || data.status !== "active" || (roles.length && !roles.includes(data.role))) redirect("/acces-refuse");
  return { client: current.client, profile: data };
}
