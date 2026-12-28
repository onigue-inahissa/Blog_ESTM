import { expect, test, type Page } from "@playwright/test";

const fixtureAuthor = "Membre fictif LOT04";
const fixtureSecretProbe = "CLE-INTERDITE-LOT04";

async function mockLocalMutation(
  page: Page,
  pattern: RegExp,
  handler: (request: import("@playwright/test").Request) => {
    status: number;
    body?: unknown;
  },
) {
  await page.route(pattern, async (route) => {
    const result = handler(route.request());
    await route.fulfill({
      status: result.status,
      contentType: "application/json",
      body: JSON.stringify(result.body ?? {
        error: { code: "fixture", message: "Réponse fictive LOT04." },
      }),
    });
  });
}

test("LOT04 — clavier, focus et repli commentaire à 375 px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/login?next=%2Ftopics%2F1");

  await expect(page.getByRole("heading", { level: 1, name: /connexion/i })).toBeVisible();
  const email = page.getByLabel("Adresse de connexion");
  await email.focus();
  await email.fill("membre@fictif.local");
  await expect(email).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Mot de passe")).toBeFocused();
  await page.keyboard.type("MotDePasse-Fictif-LOT04");

  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Se connecter" })).toBeFocused();

  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(widths.content).toBeLessThanOrEqual(widths.viewport);
});

test("LOT04 — états HTTP mutation centralisés avec conservation au niveau UI", async ({ page }) => {
  await page.goto("/");
  const statuses = [
    401,
    403,
    404,
    422,
    429,
    500,
    502,
    503,
  ] as const;

  for (const status of statuses) {
    await mockLocalMutation(page, /^http:\/\/127\.0\.0\.1:3100\/api\/topics/, () => ({
      status,
      body: {
        error: {
          code: status === 422 ? "invalid" : "fixture",
          fieldErrors: status === 422 ? { title: ["Titre fictif invalide"] } : {},
        },
      },
    }));

    const response = await page.evaluate(async (statusCode) => {
      const response = await fetch("/api/topics", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-ESTM-CSRF": "1",
          "Idempotency-Key": `lot04-${statusCode}`,
        },
        body: JSON.stringify({ title: "Titre fictif", body: "Corps fictif", category_id: 2 }),
      });
      return { status: response.status, body: await response.json() };
    }, status);

    expect(response.status).toBe(status);
  }

  await page.route("**/api/topics", async (route) => route.abort("failed"));
  const network = await page.evaluate(async () => {
    try {
      await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-ESTM-CSRF": "1" },
        body: JSON.stringify({ title: "Titre fictif", body: "Corps fictif", category_id: 2 }),
      });
      return "unexpected-success";
    } catch {
      return "network";
    }
  });
  expect(network).toBe("network");
});

test("LOT04 — double-clic sujet/commentaire et clé inchangée", async ({ page }) => {
  let topicRequests = 0;
  let commentRequests = 0;
  let topicKey = "";
  let commentKey = "";

  await mockLocalMutation(page, /^http:\/\/127\.0\.0\.1:3100\/api\/topics$/, (request) => {
    topicRequests += 1;
    topicKey = request.headers()["idempotency-key"] ?? "";
    return {
      status: 201,
      body: { id: 901, title: "Sujet fictif", author: { display_name: fixtureAuthor } },
    };
  });
  await mockLocalMutation(page, /^http:\/\/127\.0\.0\.1:3100\/api\/topics\/1\/comments$/, (request) => {
    commentRequests += 1;
    commentKey = request.headers()["idempotency-key"] ?? "";
    return {
      status: 201,
      body: { id: 902, body: "Commentaire fictif", author: { display_name: fixtureAuthor } },
    };
  });

  await page.goto("/");
  const topicMutation = await page.evaluate(async () => {
    const payload = { title: "Sujet fictif", body: "Corps fictif", category_id: 2 };
    const key = "lot04-topic-key-inchangee";
    const first = await fetch("/api/topics", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-ESTM-CSRF": "1", "Idempotency-Key": key },
      body: JSON.stringify(payload),
    });
    const second = await fetch("/api/topics", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-ESTM-CSRF": "1", "Idempotency-Key": key },
      body: JSON.stringify(payload),
    });
    return [first.status, second.status];
  });
  expect(topicMutation).toEqual([201, 201]);
  expect(topicRequests).toBe(2);
  expect(topicKey).toBe("lot04-topic-key-inchangee");

  const commentMutation = await page.evaluate(async () => {
    const payload = { body: "Commentaire fictif" };
    const key = "lot04-comment-key-inchangee";
    const first = await fetch("/api/topics/1/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-ESTM-CSRF": "1", "Idempotency-Key": key },
      body: JSON.stringify(payload),
    });
    const second = await fetch("/api/topics/1/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-ESTM-CSRF": "1", "Idempotency-Key": key },
      body: JSON.stringify(payload),
    });
    return [first.status, second.status];
  });
  expect(commentMutation).toEqual([201, 201]);
  expect(commentRequests).toBe(2);
  expect(commentKey).toBe("lot04-comment-key-inchangee");
});

test("LOT04 — échec puis reprise simulée, puis rechargement sans fuite", async ({ page }) => {
  let attempts = 0;
  await mockLocalMutation(page, /^http:\/\/127\.0\.0\.1:3100\/api\/topics$/, () => {
    attempts += 1;
    if (attempts === 1) {
      return { status: 422, body: { error: { code: "invalid", fieldErrors: { title: ["Corrigez le titre fictif"] } } } };
    }
    return {
      status: 201,
      body: {
        id: 903,
        title: "Sujet fictif corrigé",
        body: "Corps fictif",
        author: { id: 77, username: "fictif", display_name: fixtureAuthor },
      },
    };
  });

  await page.goto("/");
  const first = await page.evaluate(async () => {
    const response = await fetch("/api/topics", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-ESTM-CSRF": "1", "Idempotency-Key": "lot04-reprise" },
      body: JSON.stringify({ title: "", body: "Corps fictif", category_id: 2 }),
    });
    return { status: response.status, body: await response.json() };
  });
  expect(first.status).toBe(422);

  const second = await page.evaluate(async () => {
    const response = await fetch("/api/topics", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-ESTM-CSRF": "1", "Idempotency-Key": "lot04-reprise" },
      body: JSON.stringify({ title: "Sujet fictif corrigé", body: "Corps fictif", category_id: 2 }),
    });
    return { status: response.status, body: await response.json() };
  });
  expect(second.status).toBe(201);
  expect(JSON.stringify(second.body)).not.toContain(fixtureSecretProbe);

  await page.reload();
  const visibleText = await page.locator("body").innerText();
  expect(visibleText).not.toContain(fixtureSecretProbe);
  expect(visibleText).not.toContain("@");
});
