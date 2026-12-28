import { afterEach, describe, expect, it, vi } from "vitest";
import { login, logout, me, signup, signupConfirm } from "./auth-repository";

afterEach(() => vi.restoreAllMocks());

describe("auth repository", () => {
  it("conserve la neutralité d’un signup 202", async () => {
    process.env.ESTM_BLOG_API_URL = "https://api.fictif.invalid";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
      message: "Si cette adresse est disponible, un code vous sera envoyé.",
    }), { status: 202, headers: { "Content-Type": "application/json" } }));
    await expect(signup("membre@fictif.local")).resolves.toEqual({
      message: "Si cette adresse est disponible, un code vous sera envoyé.",
    });
  });

  it("confirme seulement un rôle member", async () => {
    process.env.ESTM_BLOG_API_URL = "https://api.fictif.invalid";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ role: "member" }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    }));
    await expect(signupConfirm("membre@fictif.local", "CODE-FICTIF", "Membre Fictif", "MotDePasse-Fictif-123"))
      .resolves.toEqual({ role: "member" });

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({ role: "super_admin" }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    }));
    await expect(signupConfirm("membre@fictif.local", "CODE-FICTIF", "Membre Fictif", "MotDePasse-Fictif-123"))
      .rejects.toMatchObject({ code: "internal-server-error" });
  });

  it("distingue code invalide, 422, 429, 502, 503 et réseau", async () => {
    process.env.ESTM_BLOG_API_URL = "https://api.fictif.invalid";
    const cases = [
      [400, "invalid-code"], [422, "invalid"], [429, "rate-limited"],
      [502, "bad-gateway"], [503, "service-unavailable"],
    ] as const;
    for (const [status, code] of cases) {
      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({
        error: { code: "fixture", fieldErrors: status === 422 ? { password: ["Mot de passe invalide"] } : {} },
      }), { status, headers: { "Content-Type": "application/json" } }));
      await expect(signupConfirm("membre@fictif.local", "CODE-FICTIF", "Membre Fictif", "MotDePasse-Fictif-123"))
        .rejects.toMatchObject({ code });
    }
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("offline"));
    await expect(signupConfirm("membre@fictif.local", "CODE-FICTIF", "Membre Fictif", "MotDePasse-Fictif-123"))
      .rejects.toMatchObject({ code: "network" });
  });
  it("traduit une réponse 401 de login", async () => {
    process.env.ESTM_BLOG_API_URL = "https://api.fictif.invalid";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 401 }));
    await expect(login("membre@fictif.local", "MotDePasse-Test-123"))
      .rejects.toMatchObject({ code: "unauthorized" });
  });

  it("normalise le profil me sans exposer le jeton", async () => {
    process.env.ESTM_BLOG_API_URL = "https://api.fictif.invalid";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
      id: 1,
      email: "membre@fictif.local",
      display_name: "Membre Fictif",
      role: "member",
    }), { status: 200, headers: { "Content-Type": "application/json" } }));

    await expect(me("jeton-fictif")).resolves.toEqual({
      id: 1,
      email: "membre@fictif.local",
      displayName: "Membre Fictif",
      role: "member",
    });
    expect(vi.mocked(globalThis.fetch)).toHaveBeenCalledWith(
      "https://api.fictif.invalid/api/v1/auth/me",
      expect.objectContaining({
        headers: { Authorization: "Bearer jeton-fictif" },
        cache: "no-store",
      }),
    );
  });

  it.each([403, 500, 502, 503])("traduit une réponse login %i", async (status) => {
    process.env.ESTM_BLOG_API_URL = "https://api.fictif.invalid";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status }));
    await expect(login("membre@fictif.local", "MotDePasse-Test-123"))
      .rejects.toMatchObject({
        code: status === 403 ? "forbidden"
          : status === 500 ? "internal-server-error"
          : status === 502 ? "bad-gateway"
          : "service-unavailable",
      });
  });

  it("conserve distinctes les erreurs réseau et 403 de logout", async () => {
    process.env.ESTM_BLOG_API_URL = "https://api.fictif.invalid";
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("offline"));
    await expect(logout("jeton-fictif")).rejects.toMatchObject({ code: "network" });
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(null, { status: 403 }));
    await expect(logout("jeton-fictif")).rejects.toMatchObject({ code: "forbidden" });
  });
});
