import { spawn } from "node:child_process";
import { localApi, localAuthAdmin } from "./supabase-local.mts";

const { url, key } = localApi();
const args = process.argv.slice(2);
const portArgument = args.findIndex((value) => value === "--port" || value === "-p");
const port = portArgument >= 0 ? args[portArgument + 1] : args.find((value) => value.startsWith("--port="))?.slice(7) ?? "3000";
if (!/^\d{1,5}$/.test(port ?? "") || Number(port) < 1 || Number(port) > 65535) throw new Error("Port HTTP invalide.");
const server = spawn(process.execPath, ["config/run-next.mjs", "dev", ...args, "--hostname", "127.0.0.1"], {
  stdio: "inherit",
  env: { ...process.env, APP_DATA_MODE: "supabase", SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key,
    APP_AUTH_ORIGIN: `http://127.0.0.1:${port}`, SUPABASE_AUTH_ADMIN_KEY: localAuthAdmin().key },
});
server.on("error", () => { process.exitCode = 1; });
server.on("exit", (status) => { process.exitCode = status ?? 1; });
