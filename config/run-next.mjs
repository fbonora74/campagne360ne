import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";

// Load the environment without adding a flag that Next.js would forward to its workers.
loadEnvFile(fileURLToPath(new URL("./next.env", import.meta.url)));
await import("next/dist/bin/next");
