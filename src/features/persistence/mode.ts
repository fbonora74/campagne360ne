export function applicationMode(): "demo" | "supabase" {
  const mode = process.env.APP_DATA_MODE ?? "demo";
  if (mode === "demo" || mode === "supabase") return mode;
  throw new Error("APP_DATA_MODE doit valoir demo ou supabase.");
}
