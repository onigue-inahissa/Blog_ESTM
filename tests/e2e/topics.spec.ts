import { expect, test } from "@playwright/test";

test("le lien d'evitement place le focus sur le contenu", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/");
  await page.keyboard.press("Tab");

  const skipLink = page.getByRole("link", { name: /aller au contenu/i });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page.locator("#contenu")).toBeFocused();
  await expect(page).toHaveURL(/#contenu$/);
});

test("parcourt la liste puis le detail d'un sujet", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /blog officiel/i })).toBeVisible();
  const firstTopicLink = page.getByRole("article").first().getByRole("link");
  const linkName = await firstTopicLink.textContent();
  const href = await firstTopicLink.getAttribute("href");
  expect(linkName).toBeTruthy();
  expect(href).toMatch(/^\/topics\/\d+$/);
  await page.goto(href!);
  await expect(page).toHaveURL(/\/topics\/\d+$/, { timeout: 30000 });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: /commentaires/i })).toBeVisible();
});

test.describe("detail responsive serial", () => {
  test.describe.configure({ mode: "serial" });

  for (const width of [320, 375]) {
    test(`rend le detail a ${width}px puis conserve la lecture`, async ({ page }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto("/topics/20");

      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("heading", { level: 2, name: /commentaires/i })).toBeVisible();

      const detailWidth = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
      }));
      expect(detailWidth.content).toBeLessThanOrEqual(detailWidth.viewport);
    });
  }
});

test("affiche un etat explicite pour un sujet inconnu", async ({ page }) => {
  await page.goto("/topics/sujet-inconnu");
  await expect(page.getByRole("heading", { level: 1, name: /introuvable/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /revenir aux sujets/i })).toBeVisible();
});

test("reste lisible sans debordement horizontal a 320 puis 375 pixels", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /blog officiel/i })).toBeVisible();

  const homeWidth = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(homeWidth.content).toBeLessThanOrEqual(homeWidth.viewport);

  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: /blog officiel/i })).toBeVisible();
  const reflowWidth = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(reflowWidth.content).toBeLessThanOrEqual(reflowWidth.viewport);

  await expect(page.getByRole("article").first()).toBeVisible();
  await page.getByRole("article").first().getByRole("link").click();
  await expect(page).toHaveURL(/\/topics\/\d+$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 2, name: /commentaires/i })).toBeVisible({ timeout: 30_000 });

  const detailWidth = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(detailWidth.content).toBeLessThanOrEqual(detailWidth.viewport);
});

test("affiche les erreurs accessibles de la page de connexion", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/login?next=%2Ftopics%2F1");
  await page.getByRole("button", { name: "Se connecter" }).click();

  await expect(page.getByLabel("Adresse de connexion")).toBeFocused();
  await expect(page.getByLabel("Mot de passe")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Saisissez votre adresse de connexion")).toBeVisible();

  await page.getByLabel("Adresse de connexion").fill("membre@fictif.local");
  await page.getByLabel("Mot de passe").fill("MotDePasse-Test-123");
  await page.route("**/api/auth/login", async (route) => {
    await route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ error: { code: "unauthorized", message: "Refusé" } }),
    });
  });
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText("Adresse ou mot de passe incorrect.")).toBeVisible();

  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(widths.content).toBeLessThanOrEqual(widths.viewport);
});

test("LOT08 — palette, focus et redistribution sont vérifiables localement", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto("/login");

  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const email = page.getByLabel("Adresse de connexion");
  await email.focus();
  await expect(email).toBeFocused();
  const focus = await email.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
    };
  });
  expect(focus.outlineStyle).not.toBe("none");
  expect(parseFloat(focus.outlineWidth)).toBeGreaterThanOrEqual(1);

  const submit = page.getByRole("button", { name: "Se connecter" });
  const palette = await submit.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      background: style.backgroundColor,
      color: style.color,
    };
  });
  expect(palette.background).toBe("rgb(24, 66, 138)");
  expect(palette.color).toBe("rgb(255, 255, 255)");

  await page.goto("/");
  await expect(page.getByRole("article").first()).toBeVisible();
  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(widths.content).toBeLessThanOrEqual(widths.viewport);
});
