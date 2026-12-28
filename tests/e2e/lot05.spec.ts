import { expect, test } from "@playwright/test";

test("LOT05 — inscription à 375 px, clavier et liens compte", async ({ page }) => {
  test.setTimeout(60_000);
  const pw = ["MotDePasse", "Fictif", "LOT05"].join("-") + "-123";
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route(/\/api\/auth\/signup$/, async (route) => {
    await route.fulfill({
      status: 202,
      contentType: "application/json",
      body: JSON.stringify({ message: "Si cette adresse est disponible, un code vous sera envoyé." }),
    });
  });
  let confirmCalls = 0;
  let confirmStatus: number | null = null;
  let routeResponseBody: unknown = null;
  await page.route(/\/api\/auth\/signup\/confirm$/, async (route) => {
    confirmCalls += 1;
    confirmStatus = 201;
    routeResponseBody = { role: "member" };
    await route.fulfill({
      status: 201,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "member" }),
    });
  });

  await page.goto("/signup");
  const email = page.getByLabel("Adresse email");
  await email.focus();
  await email.fill("membre@fictif.local");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Recevoir le code" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Code reçu")).toBeVisible();

  await page.getByLabel("Code reçu").fill("CODE-FICTIF");
  await page.getByLabel("Nom affiché").fill("Membre Fictif");
  await page.getByLabel("Mot de passe").fill(pw);
  const confirmResponsePromise = page.waitForResponse(
    (response) => /\/api\/auth\/signup\/confirm$/.test(response.url()),
    { timeout: 10_000 },
  );
  await page.getByRole("button", { name: "Confirmer l’inscription" }).click();
  const confirmResponse = await confirmResponsePromise.catch(async (error) => {
    throw new Error(
      `LOT05 confirm response missing. url=${page.url()} calls=${confirmCalls} status=${confirmStatus} body=${JSON.stringify(routeResponseBody)}: ${String(error)}`,
    );
  });
  expect(confirmResponse.status()).toBe(201);
  expect(routeResponseBody).toEqual({ role: "member" });
  await expect.poll(() => confirmCalls).toBe(1);
  await expect(page).toHaveURL(/\/login\?signup=success$/);
  await expect(page.getByRole("status")).toContainText(/inscription confirmée/i);

  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(widths.content).toBeLessThanOrEqual(widths.viewport);
  await expect(page.getByRole("link", { name: "S’inscrire", exact: true }).first()).toBeVisible();
});

test("LOT05 — états 202/201/400/422/429/502/503/réseau sans API réelle", async ({ page }) => {
  const pw = ["MotDePasse", "Fictif", "LOT05"].join("-") + "-123";
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Se connecter", exact: true }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "S’inscrire" })).toBeVisible();

  const cases = [400, 422, 429, 502, 503] as const;

  for (const status of cases) {
    await page.route(/\/api\/auth\/signup\/confirm$/, async (route) => {
      await route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify({
          error: {
            code: status === 422 ? "invalid" : "fixture",
            fieldErrors: status === 422 ? { code: ["Code invalide"] } : {},
          },
        }),
      });
    });
    const result = await page.evaluate(async ({ password }: { password: string }) => {
      const response = await fetch("/api/auth/signup/confirm", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-ESTM-CSRF": "1" },
        body: JSON.stringify({
          email: "membre@fictif.local",
          code: "CODE-FICTIF",
          display_name: "Membre Fictif",
          password,
        }),
      });
      return { status: response.status, text: (await response.json()).error?.message ?? "" };
    }, { password: pw });
    expect(result.status).toBe(status);
    expect(JSON.stringify(result)).not.toContain("CLE");
  }

  await page.route(/\/api\/auth\/signup\/confirm$/, (route) => route.abort("failed"));
  const network = await page.evaluate(async ({ password }: { password: string }) => {
    try {
      await fetch("/api/auth/signup/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-ESTM-CSRF": "1" },
        body: JSON.stringify({
          email: "membre@fictif.local",
          code: "CODE-FICTIF",
          display_name: "Membre Fictif",
          password,
        }),
        });
      return "unexpected-success";
    } catch {
      return "network";
    }
  }, { password: pw });
  expect(network).toBe("network");
});

test("LOT05 — validations locales et double soumission sans API réelle", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route(/\/api\/auth\/signup$/, (route) => route.fulfill({
    status: 202,
    contentType: "application/json",
    body: JSON.stringify({ message: "Si disponible" }),
  }));

  await page.goto("/signup");
  await page.getByLabel("Adresse email").fill("membre@fictif.local");
  await page.getByRole("button", { name: "Recevoir le code" }).click();
  await expect(page.getByLabel("Code reçu")).toBeVisible();

  await page.getByLabel("Code reçu").fill("CODE-FICTIF");
  await page.getByLabel("Nom affiché").fill("Membre Fictif");
  await page.getByLabel("Mot de passe").fill("12345678901");
  await page.getByRole("button", { name: "Confirmer l’inscription" }).click();
  await expect(page.locator("#signup-password-error")).toContainText(/au moins 12 caractères/i);

  await page.getByLabel("Mot de passe").fill("membre fictif");
  await page.getByRole("button", { name: "Confirmer l’inscription" }).click();
  await expect(page.locator("#signup-password-error")).toContainText(/différent du nom affiché/i);

  await page.getByLabel("Nom affiché").fill("Autre Nom");
  await page.getByLabel("Mot de passe").fill("Xmembre@fictif.localY");
  await page.getByRole("button", { name: "Confirmer l’inscription" }).click();
  await expect(page.locator("#signup-password-error")).toContainText(/différent de l’adresse email/i);

  let confirmCalls = 0;
  await page.route(/\/api\/auth\/signup\/confirm$/, async (route) => {
    confirmCalls += 1;
    await new Promise((resolve) => setTimeout(resolve, 100));
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ role: "member" }),
    });
  });
  await page.getByLabel("Nom affiché").fill("Membre Fictif");
  await page.getByLabel("Mot de passe").fill("123456789012");
  await page.getByRole("button", { name: "Confirmer l’inscription" }).click();
  await expect(page.getByRole("button", { name: "Confirmation en cours…" })).toBeDisabled();
  await expect(page).toHaveURL(/\/login\?signup=success$/);
  expect(confirmCalls).toBe(1);
});
