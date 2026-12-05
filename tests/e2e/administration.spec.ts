import { expect, test } from "@playwright/test";

test("isole les parcours Auth du mode démonstration", async ({ page }) => {
  const response = await page.goto("/connexion");
  expect(response?.status()).toBe(404);
  await page.goto("/compte");
  await expect(page.getByRole("heading", { name: "Compte" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Se déconnecter" })).toHaveCount(0);
});
import tokens from "../../src/theme/tokens.json";

test("parcourt les écrans fictifs depuis la navigation principale", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".brand-mark")).toHaveText("360");
  await expect(page.locator("body")).toHaveCSS("font-family", /Montserrat Variable/);
  await expect(page.getByRole("heading", { name: "Tableau de bord" })).toBeVisible();

  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  await nav.getByRole("link", { name: "Agenda" }).click();
  await expect(page.getByText("8 décembre 2026 à 09:30")).toBeVisible();
  await expect(nav.getByRole("link", { name: "Agenda" })).toHaveAttribute("aria-current", "page");

  await nav.getByRole("link", { name: "Lieux" }).click();
  await expect(page.getByRole("heading", { name: "Salle du Cairn" })).toBeVisible();
  await page.getByRole("link", { name: "Voir les signalements" }).click();
  await expect(page.getByRole("heading", { name: "Signalements techniques" })).toBeVisible();
  await expect(page.getByText("Résolu")).toBeVisible();

  await nav.getByRole("link", { name: "Compte" }).click();
  await page.getByRole("link", { name: "Voir l’administration" }).click();
  await expect(page.getByRole("heading", { name: "Administration" })).toBeVisible();
  await expect(page.getByText("Suspendu")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth),
  );

  await nav.getByRole("link", { name: "Accueil" }).click();
  await expect(page.getByRole("heading", { name: "Tableau de bord" })).toBeVisible();
});

test("expose le manifeste installable et ses deux icônes", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  const response = await request.get("/manifest.webmanifest");
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  expect(manifest).toMatchObject({
    lang: "fr",
    display: "standalone",
    start_url: "/",
    theme_color: tokens.rail,
    background_color: tokens.canvas,
  });
  for (const size of [192, 512]) {
    const icon = await request.get(`/icons/icon-${size}.png`);
    expect(icon.ok()).toBe(true);
    expect(icon.headers()["content-type"]).toContain("image/png");
    const png = await icon.body();
    expect(png.readUInt32BE(16)).toBe(size);
    expect(png.readUInt32BE(20)).toBe(size);
  }
});

test("affiche la coquille publique hors connexion sans mettre les écrans en cache", async ({ page, context }) => {
  await page.goto("/administration");
  await expect(page.getByText("Profil Lin")).toBeVisible();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Connexion indisponible" })).toBeVisible();
  await expect(page.getByText("Profil Lin")).toHaveCount(0);
  expect(await page.evaluate(() => caches.keys())).toEqual([]);

  await context.setOffline(false);
  await page.getByRole("link", { name: "Réessayer" }).click();
  await expect(page.getByRole("heading", { name: "Tableau de bord" })).toBeVisible();
});
