import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { localApi } from "../../scripts/supabase-local.mts";

async function withApplication(port: number, url: string, key: string, verify: (base: string) => Promise<void>) {
  const child = spawn(process.execPath, ["config/run-next.mjs", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    stdio: "ignore",
    env: { ...process.env, APP_DATA_MODE: "supabase", SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key },
  });
  const base = `http://127.0.0.1:${port}`;
  try {
    for (let attempt = 0; attempt < 60; attempt++) {
      if (child.exitCode !== null) throw new Error("Next.js a quitté avant d’être joignable.");
      const response = await fetch(base, { signal: AbortSignal.timeout(2000) }).catch(() => null);
      if (response?.ok) {
        await response.body?.cancel();
        await verify(base);
        return;
      }
      await wait(250);
    }
    throw new Error("Next.js ne répond pas.");
  } finally {
    if (child.pid && child.exitCode === null) {
      if (process.platform === "win32") spawnSync("taskkill.exe", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
      else child.kill();
    }
  }
}

test("Next.js lit la base locale, sépare les données et applique no-store", async () => {
  const { url, key } = localApi();
  await withApplication(3227, url, key, async (base) => {
    const map = await fetch(base + "/carte");
    assert.equal(map.status, 200);
    const body = await map.text();
    assert.match(body, /Millésime.*2026/);
    assert.match(body, /commune:74010/);
    assert.doesNotMatch(body, /Salle du Cairn/);
    const dashboard = await fetch(base + "/configuration/technique");
    assert.equal(dashboard.status, 200);
    const status = await dashboard.text();
    assert.match(status, /Connecté/);
    assert.match(status, /299/);
    assert.ok(!status.includes(key));
    const privatePage = await fetch(base + "/lieux");
    assert.equal(privatePage.status, 200);
    assert.match(privatePage.headers.get("cache-control") ?? "", /\bprivate\b.*\bno-store\b/);
    assert.match(await privatePage.text(), /Connexion/);
  });
});

test("Next.js conserve le mode Supabase lorsque la connexion échoue", async () => {
  const { key } = localApi();
  await withApplication(3228, "http://127.0.0.1:1", key, async (base) => {
    const response = await fetch(base + "/carte");
    const html = await response.text();
    assert.match(html, /Supabase est inaccessible/);
    assert.doesNotMatch(html, /commune:74010|Salle du Cairn/);
  });
});
