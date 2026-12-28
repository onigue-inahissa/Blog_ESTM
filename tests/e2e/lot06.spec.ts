import { expect, test } from "@playwright/test";

async function mockLot06Page(page: import("@playwright/test").Page) {
  await page.context().addCookies([{
    name: "estm_session",
    value: "session-fictive-lot06",
    url: "http://127.0.0.1:3100",
  }]);
}

async function expectLot06MediaState(page: import("@playwright/test").Page) {
  await expect(page.getByRole("heading", { level: 1, name: "Créer un sujet" })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Téléversement pas encore disponible", { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("10 MiB", { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("24M pixels", { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("100 MiB", { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/60 s source/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/30 s clip final/)).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ajouter un média — désactivé", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /télévers|upload/i })).toHaveCount(0);
  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(widths.content).toBeLessThanOrEqual(widths.viewport);
}

test("LOT06 — /topics/new réel avec médias fictifs à 375 px puis desktop", async ({ page }) => {
  test.setTimeout(60_000);
  await mockLot06Page(page);

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/topics/new");
  await expectLot06MediaState(page);

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/topics/new");
  await expectLot06MediaState(page);
});

test("LOT06 — proxy policy sans upload à 375 px", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");

  const result = await page.evaluate(async () => {
    const response = await fetch("/api/media/policy", { headers: { accept: "application/json" } });
    return {
      status: response.status,
      body: await response.json() as {
        status: string;
        imageMaxBytes: number;
        videoMaxBytes: number;
        documentedErrors: number[];
      },
    };
  });
  expect(result.status).toBe(200);
  expect(result.body.status).toBe("not_implemented");
  expect(result.body.imageMaxBytes).toBe(10485760);
  expect(result.body.videoMaxBytes).toBe(104857600);
  expect(result.body.documentedErrors).toEqual([413, 415, 422, 429]);

  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(widths.content).toBeLessThanOrEqual(widths.viewport);
});

test("LOT06 — policy indisponible/réseau sans succès desktop", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/");
  await page.route("**/api/media/policy", (route) => route.fulfill({
    status: 503,
    contentType: "application/json",
    body: JSON.stringify({ error: { code: "unavailable", message: "Indisponible" } }),
  }));
  const unavailable = await page.evaluate(async () => {
    const response = await fetch("/api/media/policy");
    return { status: response.status, body: await response.json() };
  });
  expect(unavailable.status).toBe(503);

  await page.route("**/api/media/policy", (route) => route.abort("failed"));
  const network = await page.evaluate(async () => {
    try {
      await fetch("/api/media/policy");
      return "unexpected-success";
    } catch {
      return "network";
    }
  });
  expect(network).toBe("network");
});
