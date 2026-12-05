import { expect, test } from "@playwright/test";

test("recherche, sélectionne et consulte un lieu sur la carte", async ({ page, isMobile }) => {
  await page.goto("/");
  await page.getByRole("navigation").getByRole("link", { name: "Carte" }).click();
  await expect(page.getByRole("heading", { name: "Carte des territoires" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Zoom avant" })).toBeVisible();
  await expect(page.getByLabel("Territoire", { exact: true })).toHaveValue("department:74");
  await page.getByLabel("Afficher les lieux").uncheck();
  const annecy = page.locator('[data-commune-code="74010"]');
  await annecy.scrollIntoViewIfNeeded();
  const hit = await annecy.evaluate((path: SVGPathElement) => {
    const box = path.getBoundingClientRect();
    const projection = path.getScreenCTM()?.inverse();
    if (!projection) throw new Error("Missing SVG projection");
    for (let x = Math.ceil(box.left); x < box.right; x += 2) {
      for (let y = Math.ceil(box.top); y < box.bottom; y += 2) {
        if (document.elementFromPoint(x, y) === path && path.isPointInFill(new DOMPoint(x, y).matrixTransform(projection))) {
          return { x, y, width: box.width };
        }
      }
    }
    throw new Error("No visible point inside Annecy");
  });
  if (isMobile) await page.touchscreen.tap(hit.x, hit.y);
  else await page.mouse.click(hit.x, hit.y);
  await expect(page.getByLabel("Territoire", { exact: true })).toHaveValue("commune:74010");
  await expect.poll(async () => (await annecy.boundingBox())?.width ?? 0).toBeGreaterThan(hit.width);
  await expect(page.getByText("Commune · INSEE 74010 · COG 2026")).toBeVisible();
  await expect(page.locator(".leaflet-tooltip").getByText("Annecy", { exact: true })).toBeVisible();
  await page.getByLabel("Afficher les lieux").check();
  await page.getByRole("button", { name: "Salle du Cairn", exact: true }).click();
  await expect(page.locator(".leaflet-popup")).toContainText("Exemple fictif d’espace de réunion");
  await expect(page.locator(".leaflet-popup")).toContainText("Point d’accueil fictif");
  await expect(page.getByText("Contours © IGN", { exact: false })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Légende" })).toBeVisible();
  await page.getByLabel("Afficher les limites administratives").uncheck();
  await expect(annecy).toHaveAttribute("stroke", "none");
  await page.getByLabel("Afficher les noms des communes").uncheck();
  await expect(annecy).toHaveCount(0);
  await page.getByLabel("Afficher les lieux").uncheck();
  await expect(page.locator(".map-place-marker")).toHaveCount(0);
  await page.getByLabel("Rechercher une commune").fill("evian");
  await page.getByRole("button", { name: "Évian-les-Bains · 74119" }).click();
  await expect(page.getByLabel("Territoire", { exact: true })).toHaveValue("commune:74119");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth),
  );
});

test("consulte les relations publiques dans Configuration", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: "Configuration" }).click();
  const navigation = page.getByRole("navigation", { name: "Rubriques de configuration" });
  await expect(navigation.getByRole("link")).toHaveCount(7);
  await navigation.getByRole("link", { name: "Types de lieux" }).click();
  await expect(page.getByText("meeting_room")).toBeVisible();
  await navigation.getByRole("link", { name: "Territoires" }).click();
  await page.getByLabel("Type de territoire").selectOption("sector");
  await page.getByRole("button", { name: "Secteur fictif Nord" }).click();
  await expect(page.getByText("Sans code officiel")).toBeVisible();
  await navigation.getByRole("link", { name: "Relations géographiques" }).click();
  await page.getByLabel("Type de territoire").selectOption("commune");
  await page.getByLabel("Rechercher un territoire").fill("74081");
  await page.getByRole("button", { name: "Cluses · 74081" }).click();
  await page.getByLabel("Nature de la relation").selectOption("canton_membership");
  const details = page.getByRole("region", { name: "Fiche du territoire" });
  await expect(details.getByText("Appartenance au canton (Insee) · Vers le territoire")).toBeVisible();
  await expect(details.getByText("Rattachement administratif · Vers le territoire")).toHaveCount(0);
});
