import { describe, expect, it, vi } from "vitest";
import {
  createParticipationRepository,
  ParticipationRepositoryError,
} from "./participation-repository";

describe("createParticipationRepository", () => {
  it("envoie l’en-tête Idempotency-Key et les champs confirmés", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      id: 10,
      title: "Sujet",
      body: "Corps",
      category: { id: 2, code: "tech", name: "Technologie", color_hex: "#000", sort_order: 1 },
      author: { id: 3, username: "membre", display_name: "Membre fictif" },
      created_at: "2026-12-26T00:00:00Z",
      updated_at: "2026-12-26T00:00:00Z",
    }), { status: 201, headers: { "Content-Type": "application/json" } }));
    const repository = createParticipationRepository("https://api.fictif.local", fetchMock);

    await repository.createTopic("secret-token-test", "11111111-1111-4111-8111-111111111111", {
      title: "Sujet",
      body: "Corps",
      category_id: 2,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.fictif.local/api/v1/topics",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer secret-token-test",
          "Idempotency-Key": "11111111-1111-4111-8111-111111111111",
        }),
      }),
    );
  });

  it.each([
    [401, "unauthorized"],
    [403, "forbidden"],
    [404, "not-found"],
    [409, "conflict"],
    [422, "invalid"],
    [429, "rate-limited"],
    [500, "internal-server-error"],
    [502, "bad-gateway"],
    [503, "service-unavailable"],
  ])("normalise le statut %i", async (status, code) => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ error: { code, fieldErrors: { title: ["Titre invalide"] } } }),
      { status, headers: { "Content-Type": "application/json" } },
    ));
    const repository = createParticipationRepository("https://api.fictif.local", fetchMock);

    await expect(repository.createTopic("token", "key", {
      title: "", body: "", category_id: 0,
    })).rejects.toMatchObject(
      expect.objectContaining({ code, fieldErrors: { title: ["Titre invalide"] } }),
    );
  });

  it("normalise une coupure réseau", async () => {
    const repository = createParticipationRepository(
      "https://api.fictif.local",
      vi.fn().mockRejectedValue(new Error("timeout")),
    );
    await expect(repository.createComment("12", "token", "key", { body: "Bonjour" }))
      .rejects.toBeInstanceOf(ParticipationRepositoryError);
  });

  it("relie les erreurs 422 du format OpenAPI aux champs", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({
        detail: [
          { loc: ["body", "title"], msg: "Title trop court", type: "string_too_short" },
        ],
      }),
      { status: 422, headers: { "Content-Type": "application/json" } },
    ));
    const repository = createParticipationRepository("https://api.fictif.local", fetchMock);

    await expect(repository.createTopic("token", "key", {
      title: "court", body: "Corps suffisamment long", category_id: 2,
    })).rejects.toMatchObject({
      code: "invalid",
      fieldErrors: { title: ["Title trop court"] },
    });
  });
});
