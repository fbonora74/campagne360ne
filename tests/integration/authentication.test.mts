import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { chromium, expect } from "@playwright/test";
import type { BrowserContext, Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import { localApi, localAuthAdmin, localDatabaseUrl } from "../../scripts/supabase-local.mts";

const app = "http://127.0.0.1:3231";
const mailpit = "http://127.0.0.1:54324";

async function delivered(email: string, previous = "") {
  for (let attempt = 0; attempt < 30; attempt++) {
    const listing = await fetch(`${mailpit}/api/v1/search?query=${encodeURIComponent("to:" + email)}`);
    const payload = await listing.json() as { messages?: { ID: string }[] };
    const id = payload.messages?.[0]?.ID;
    if (id && id !== previous) {
      const emailResponse = await fetch(`${mailpit}/api/v1/message/${encodeURIComponent(id)}`);
      const message = await emailResponse.json() as { Text?: string };
      const link = message.Text?.match(/http:\/\/127\.0\.0\.1:3231\/connexion\/lien#[^\s]+/)?.[0];
      if (link) return { id, link };
    }
    await wait(300);
  }
  throw new Error("Mailpit n’a pas reçu le lien de test.");
}

async function openLink(page: Page, link: string) {
  try {
    await page.goto(link);
  } catch {
    throw new Error("Le lien local n’a pas pu être ouvert.");
  }
  await expect(page.getByRole("heading", { name: "Confirmation du lien" })).toBeVisible();
  await expect.poll(() => new URL(page.url()).hash.length).toBe(0);
  await page.getByRole("button", { name: "Continuer" }).click();
}

async function browserSession(context: BrowserContext) {
  const cookies = (await context.cookies()).filter(({ name }) => name === "campagne-auth" || name.startsWith("campagne-auth."))
    .sort((a, b) => a.name.localeCompare(b.name));
  const raw = cookies.map(({ value }) => value).join("");
  assert.ok(raw.startsWith("base64-"), "Session SSR absente");
  return JSON.parse(Buffer.from(raw.slice(7), "base64url").toString("utf8")) as {
    access_token: string; refresh_token: string; expires_at: number;
  };
}

test("parcours 3B avec Auth, Mailpit, trois rôles et Chromium mobile", { timeout: 150_000 }, async () => {
  const suffix = randomUUID().slice(0, 10);
  const emails = Object.fromEntries(["admin", "relay", "member", "expired", "cancelled"].map((kind) =>
    [kind, `test-${kind}-${suffix}@example.invalid`]));
  const root = localAuthAdmin();
  const api = localApi();
  const service = createClient(root.url, root.key, { auth: { persistSession: false, autoRefreshToken: false } });
  const db = new pg.Client({ connectionString: localDatabaseUrl() });
  await db.connect();
  const auditBefore = (await db.query("select count(*)::int as count from auth.audit_log_entries")).rows[0].count;
  const fixturePlaces = [randomUUID(), randomUUID()];
  const child = spawn(process.execPath, ["config/run-next.mjs", "start", "--hostname", "127.0.0.1", "--port", "3231"], {
    stdio: "ignore",
    env: { ...process.env, APP_DATA_MODE: "supabase", SUPABASE_URL: api.url, SUPABASE_PUBLISHABLE_KEY: api.key,
      SUPABASE_AUTH_ADMIN_KEY: root.key, APP_AUTH_ORIGIN: app },
  });
  let browser;
  try {
    const { data: created, error } = await service.auth.admin.createUser({ email: emails.admin, email_confirm: true });
    assert.ok(!error && created.user, "Création du compte fictif de test refusée");
    await db.query("insert into public.profiles(id,nickname,role) values($1,'Admin de test','admin')", [created.user.id]);
    const zones = await db.query<{ id: string; name: string }>("select id,name from public.zones where reference_key in ('commune:74010','commune:74081') order by name");
    const [annecy, cluses] = zones.rows;
    await db.query("insert into public.places(id,type_code,zone_id,name) values($1,'other',$2,'Lieu de test visible'),($3,'other',$4,'Lieu de test hors zone')",
      [fixturePlaces[0], annecy.id, fixturePlaces[1], cluses.id]);
    let ready = false;
    for (let i = 0; i < 50 && !ready; i++) {
      if (child.exitCode !== null) throw new Error("Next.js a quitté avant le test.");
      ready = await fetch(app).then((response) => response.ok).catch(() => false);
      if (!ready) await wait(250);
    }
    assert.ok(ready);
    browser = await chromium.launch();
    const mobile = { viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true };
    const admin = await browser.newPage(mobile);
    const relay = await browser.newPage(mobile);
    const member = await browser.newPage(mobile);
    const visitor = await browser.newPage(mobile);

    async function login(page: Page, email: string, previous = "") {
      await page.goto(app + "/connexion");
      await page.getByLabel("Adresse électronique").fill(email);
      await page.getByRole("button", { name: "Recevoir un lien" }).click();
      await expect(page.getByText("Si votre compte est actif", { exact: false })).toBeVisible();
      const message = await delivered(email, previous);
      await openLink(page, message.link);
      await expect(page.getByRole("heading", { name: "Mon profil" })).toBeVisible();
      return message;
    }
    async function invite(page: Page, email: string, alias: string, role = "member", zone?: string) {
      await page.goto(app + "/administration/invitations");
      await page.getByLabel("Adresse électronique").fill(email);
      await page.getByLabel("Pseudonyme facultatif").fill(alias);
      await page.getByLabel("Rôle", { exact: true }).selectOption(role);
      if (zone) await page.getByLabel("Commune", { exact: true }).selectOption(zone);
      await page.getByRole("button", { name: "Envoyer l’invitation" }).click();
      await expect(page.getByText("Invitation envoyée.", { exact: true })).toBeVisible();
      return delivered(email);
    }
    async function activate(page: Page, link: string, alias: string) {
      await openLink(page, link);
      await expect(page.getByRole("heading", { name: "Activation du compte" })).toBeVisible();
      await expect(page.getByLabel("Pseudonyme")).toHaveValue(alias);
      await page.getByRole("button", { name: "Activer mon compte" }).click();
      await expect(page.getByRole("heading", { name: "Mon profil" })).toBeVisible();
    }

    await visitor.goto(app + "/agenda");
    await expect(visitor.getByRole("heading", { name: "Connexion" })).toBeVisible();
    await login(admin, emails.admin);
    const relayMail = await invite(admin, emails.relay, "Relais de test", "relay");
    await admin.getByLabel("Adresse électronique").fill(emails.relay);
    await admin.getByRole("button", { name: "Envoyer l’invitation" }).click();
    await expect(admin.getByText("Invitation indisponible", { exact: false })).toBeVisible();
    await activate(relay, relayMail.link, "Relais de test");

    await admin.goto(app + "/administration/autorisations");
    await admin.getByLabel("Compte", { exact: true }).selectOption({ label: "Relais de test" });
    await admin.getByLabel("Commune", { exact: true }).selectOption(annecy.id);
    await admin.getByRole("button", { name: "Attribuer la commune" }).click();
    await expect(admin.getByText("Autorisation mise à jour.")).toBeVisible();

    const memberMail = await invite(relay, emails.member, "Membre de test", "member", annecy.id);
    await expect(relay.getByLabel("Rôle", { exact: true }).locator("option")).toHaveCount(1);
    await activate(member, memberMail.link, "Membre de test");
    await openLink(visitor, memberMail.link);
    await expect(visitor.getByText("Lien invalide", { exact: false })).toBeVisible();
    await member.getByLabel("Pseudonyme").fill("Membre renommé");
    await member.getByRole("button", { name: "Enregistrer le pseudonyme" }).click();
    await expect(member.getByText("Pseudonyme enregistré.")).toBeVisible();
    await member.goto(app + "/administration");
    await expect(member.getByRole("heading", { name: "Accès refusé" })).toBeVisible();

    const currentRelay = await browserSession(relay.context());
    const currentMember = await browserSession(member.context());
    const currentAdmin = await browserSession(admin.context());
    function rest(token: string, path: string, method = "GET", data?: object) {
      return fetch(api.url + "/rest/v1/" + path, { method,
        headers: { apikey: api.key, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=representation" },
        body: data && JSON.stringify(data) });
    }
    const deny = async (result: Promise<Response>) => assert.match(String((await result).status), /^(401|403)$/);
    await deny(rest(currentRelay.access_token, "rpc/reserve_invitation", "POST", {
      p_digest: "0".repeat(64), p_role: "admin", p_zone: annecy.id, p_nickname: null,
    }));
    await deny(rest(currentRelay.access_token, "rpc/reserve_invitation", "POST", {
      p_digest: "1".repeat(64), p_role: "member", p_zone: cluses.id, p_nickname: null,
    }));
    const self = (await (await rest(currentMember.access_token, "profiles?select=id")).json())[0] as { id: string };
    await deny(rest(currentMember.access_token, `profiles?id=eq.${self.id}`, "PATCH", { role: "admin" }));
    assert.match(String((await rest(currentMember.access_token, "rpc/bind_invitation", "POST", {
      p_id: randomUUID(), p_generation: 1, p_user: randomUUID(), p_proof: "2".repeat(64),
    })).status), /^(401|403|404)$/);
    assert.deepEqual(await (await rest(currentMember.access_token, `profiles?id=eq.${created.user.id}`, "PATCH", { nickname: "Interdit" })).json(), []);
    assert.deepEqual(await (await rest(currentMember.access_token, "general_settings")).json(), []);
    assert.equal((await (await rest(currentAdmin.access_token, "general_settings")).json()).length, 1);
    const accessible = await (await rest(currentMember.access_token, `places?select=id&id=in.(${fixturePlaces.join(",")})`)).json();
    assert.deepEqual(accessible, [{ id: fixturePlaces[0] }]);

    await member.goto(app + "/compte");
    const prior = await browserSession(member.context());
    await member.context().clearCookies({ name: /^campagne-auth/ });
    await member.context().addCookies([{
      name: "campagne-auth", httpOnly: true, sameSite: "Lax", url: app,
      value: "base64-" + Buffer.from(JSON.stringify({ ...prior, expires_at: 1 })).toString("base64url"),
    }]);
    await member.reload();
    await expect(member.getByRole("heading", { name: "Mon profil" })).toBeVisible();
    assert.ok((await browserSession(member.context())).expires_at > Date.now() / 1000, "Renouvellement absent");
    await member.getByRole("button", { name: "Se déconnecter" }).click();
    await expect(member.getByText("Vous êtes déconnecté.")).toBeVisible();
    await login(member, emails.member, memberMail.id);
    await expect.poll(() => member.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    await member.context().setOffline(true);
    await member.reload();
    await expect(member.getByRole("heading", { name: "Connexion indisponible" })).toBeVisible();
    assert.deepEqual(await member.evaluate(() => caches.keys()), []);
    await member.context().setOffline(false);

    const expired = await invite(admin, emails.expired, "Invitation expirée");
    await db.query(`update private.invitations set expires_at=now()-interval '1 minute'
      where user_id=(select id from auth.users where email=$1)`, [emails.expired]);
    await openLink(visitor, expired.link);
    await expect(visitor.getByText("Lien invalide", { exact: false })).toBeVisible();
    const expiredRow = admin.getByRole("listitem").filter({ hasText: "Invitation expirée" });
    await expiredRow.getByRole("button", { name: "Renvoyer" }).click();
    await expect(admin.getByText("Invitation envoyée.", { exact: true })).toBeVisible();
    const resent = await delivered(emails.expired, expired.id);
    await openLink(visitor, expired.link);
    await expect(visitor.getByText("Lien invalide", { exact: false })).toBeVisible();
    await activate(visitor, resent.link, "Invitation expirée");
    await visitor.getByRole("button", { name: "Se déconnecter" }).click();

    const cancelled = await invite(admin, emails.cancelled, "Invitation annulée");
    await admin.getByRole("listitem").filter({ hasText: "Invitation annulée" }).getByRole("button", { name: "Annuler" }).click();
    await expect(admin.getByText("Invitation annulée.", { exact: true })).toBeVisible();
    await openLink(visitor, cancelled.link);
    await expect(visitor.getByText("Lien invalide", { exact: false })).toBeVisible();

    await admin.goto(app + "/administration");
    const account = admin.getByRole("listitem").filter({ hasText: "Membre renommé" });
    await account.getByLabel("Statut").selectOption("suspended");
    const liveBeforeSuspension = await browserSession(member.context());
    await account.getByRole("button", { name: "Enregistrer et révoquer les sessions" }).click();
    await expect(admin.getByText("Compte mis à jour. Sessions révoquées.")).toBeVisible();
    assert.deepEqual(await (await rest(liveBeforeSuspension.access_token, "profiles")).json(), []);
    await member.goto(app + "/compte");
    await expect(member.getByText("Votre session a expiré", { exact: false })).toBeVisible();
    assert.equal((await db.query("select count(*)::int as count from auth.audit_log_entries")).rows[0].count, auditBefore);
  } finally {
    await browser?.close();
    if (child.pid && child.exitCode === null) {
      if (process.platform === "win32") spawnSync("taskkill.exe", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
      else child.kill();
    }
    // Restrict cleanup to this run’s random synthetic identities.
    const owned = await db.query<{ id: string }>("select id from auth.users where email=any($1::text[])", [Object.values(emails)]);
    for (const { id } of owned.rows) await service.auth.admin.deleteUser(id);
    await db.query("delete from public.places where id=any($1::uuid[])", [fixturePlaces]);
    await db.end();
  }
});
