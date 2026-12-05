import { expect, test } from "@playwright/test";

test("enregistre et applique les réglages généraux et cartographiques après rechargement", async ({ page }) => {
  await page.goto("/configuration/general");
  await page.getByLabel("Libellé de l’espace").fill("Espace de démonstration");
  await page.getByLabel("Format des dates").selectOption("short");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("status")).toContainText("Paramètres enregistrés");
  await page.reload();
  await expect(page.getByLabel("Libellé de l’espace")).toHaveValue("Espace de démonstration");
  await expect(page.getByRole("banner")).toContainText("Espace de démonstration");
  await page.getByRole("link", { name: "Agenda" }).click();
  await expect(page.getByText(/08\/12\/2026/)).toBeVisible();

  await page.goto("/configuration/carte");
  await page.getByLabel("Département à l’ouverture").selectOption("department:74");
  await page.getByLabel("Zoom minimal des noms permanents").fill("12");
  await page.getByLabel("Afficher les limites administratives").uncheck();
  await page.getByLabel("Afficher les lieux").uncheck();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("status")).toContainText("Paramètres enregistrés");
  await page.reload();
  await expect(page.getByLabel("Zoom minimal des noms permanents")).toHaveValue("12");
  await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: "Carte" }).click();
  await expect(page.getByLabel("Territoire", { exact: true })).toHaveValue("department:74");
  await expect(page.getByLabel("Afficher les limites administratives")).not.toBeChecked();
  await expect(page.getByText("Couche des lieux masquée.")).toBeVisible();
  await expect(page.locator('[data-commune-code="74010"]')).toHaveAttribute("stroke", "none");
});

test("valide et mémorise le fond personnalisé, puis gère une panne de tuiles", async ({ page }) => {
  await page.route("https://tiles.example.invalid/**", (route) => route.abort());
  await page.goto("/configuration/fond-de-carte");
  await page.getByLabel("Fond à l’ouverture").selectOption("custom");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "modèle XYZ HTTPS" })).toBeVisible();
  await page.getByLabel("Modèle d’URL XYZ").fill("https://tiles.example.invalid/{z}/{x}/{y}.png");
  await page.getByLabel("Texte d’attribution").fill("Fond fictif");
  await page.getByLabel("Lien d’attribution").fill("https://tiles.example.invalid/attribution");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("status")).toContainText("Paramètres enregistrés");
  await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: "Carte" }).click();
  await expect(page.getByLabel("Fond de carte", { exact: true })).toHaveValue("custom");
  await expect(page.getByRole("link", { name: "Fond fictif" })).toHaveAttribute("href", "https://tiles.example.invalid/attribution");
  await page.getByRole("button", { name: "Utiliser les contours seuls" }).click();
  await expect(page.getByLabel("Fond de carte", { exact: true })).toHaveValue("vector");
  await expect(page.locator('[data-commune-code="74010"]')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Fond de carte", { exact: true })).toHaveValue("custom");
});
