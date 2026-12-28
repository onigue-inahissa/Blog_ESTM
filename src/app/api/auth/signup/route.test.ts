import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as signupPost } from "./route";
import { POST as confirmPost } from "./confirm/route";

const pw = ["MotDePasse", "Fictif", "LOT05"].join("-") + "-123";

beforeEach(() => {
  vi.restoreAllMocks();
  process.env.ESTM_BLOG_API_URL = "https://api.fictif.invalid";
});

function request(url: string, body: object): NextRequest {
  return new NextRequest(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-ESTM-CSRF": "1" },
    body: JSON.stringify(body),
  });
}

describe("signup proxies", () => {
  it("valide email, code, nom et mot de passe avant le repository", async () => {
    const signupResponse = await signupPost(request("http://localhost/api/auth/signup", { email: "adresse-invalide" }));
    expect(signupResponse.status).toBe(422);
    await expect(signupResponse.json()).resolves.toMatchObject({
      error: { fieldErrors: { email: expect.any(Array) } },
    });

    const confirmResponse = await confirmPost(request("http://localhost/api/auth/signup/confirm", {
      email: "membre@fictif.local",
      code: " ",
      display_name: "Membre Fictif",
      password: "Xmembre@fictif.localY",
    }));
    expect(confirmResponse.status).toBe(422);
    await expect(confirmResponse.json()).resolves.toMatchObject({
      error: { fieldErrors: {
        code: expect.any(Array),
        password: expect.any(Array),
      } },
    });

    const invalidPasswordCases = [
      { password: "12345678901", displayName: "Membre Fictif", email: "membre@fictif.local" },
      { password: "membre fictif", displayName: "Membre Fictif", email: "membre@fictif.local" },
      { password: "membre@fictif.local", displayName: "Autre Nom", email: "membre@fictif.local" },
    ];
    for (const invalid of invalidPasswordCases) {
      const response = await confirmPost(request("http://localhost/api/auth/signup/confirm", {
        email: invalid.email,
        code: "CODE-FICTIF",
        display_name: invalid.displayName,
        password: invalid.password,
      }));
      expect(response.status).toBe(422);
      await expect(response.json()).resolves.toMatchObject({
        error: { fieldErrors: { password: expect.any(Array) } },
      });
    }
  });

  it("proxy signup 202 sans divulguer l’existence", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
      message: "Si cette adresse est disponible, un code vous sera envoyé.",
    }), { status: 202, headers: { "Content-Type": "application/json" } }));
    const response = await signupPost(request("http://localhost/api/auth/signup", { email: "membre@fictif.local" }));
    expect(response.status).toBe(202);
  });

  it("proxy confirm 400/422/429/502/503", async () => {
    for (const status of [400, 422, 429, 502, 503]) {
      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({
        error: { code: "fixture", fieldErrors: status === 422 ? { code: ["Code invalide"] } : {} },
      }), { status, headers: { "Content-Type": "application/json" } }));
      const response = await confirmPost(request("http://localhost/api/auth/signup/confirm", {
        email: "membre@fictif.local", code: "CODE-FICTIF",
        display_name: "Membre Fictif", password: pw,
      }));
      expect(response.status).toBe(status);
    }
  });

  it("traduit une panne réseau de confirmation en 502", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("offline"));
    const response = await confirmPost(request("http://localhost/api/auth/signup/confirm", {
      email: "membre@fictif.local",
      code: "CODE-FICTIF",
      display_name: "Membre Fictif",
      password: pw,
    }));
    expect(response.status).toBe(502);
  });

  it("refuse une mutation cross-site sans CSRF", async () => {
    const requestWithOrigin = new NextRequest("http://localhost/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://evil.example" },
      body: JSON.stringify({ email: "membre@fictif.local" }),
    });
    const response = await signupPost(requestWithOrigin);
    expect(response.status).toBe(403);
  });
});
