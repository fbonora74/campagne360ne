export const sessionCookie = "campagne-auth";

export function authConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  try {
    const endpoint = new URL(url);
    const origin = new URL(process.env.APP_AUTH_ORIGIN ?? "http://127.0.0.1:3000");
    const isLocal = (host: string) => ["127.0.0.1", "localhost", "[::1]"].includes(host);
    for (const address of [endpoint, origin]) {
      if (address.username || address.password ||
          (address.protocol !== "https:" && !(address.protocol === "http:" && isLocal(address.hostname)))) return null;
    }
    return {
      url: endpoint.origin, key, origin: origin.origin, local: isLocal(endpoint.hostname) && isLocal(origin.hostname),
      cookieOptions: { name: sessionCookie, httpOnly: true, sameSite: "lax" as const, secure: origin.protocol === "https:" },
    };
  } catch {
    return null;
  }
}
