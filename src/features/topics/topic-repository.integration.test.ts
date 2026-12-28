import { describe, expect, it, vi } from "vitest";
import { createApiTopicRepository, demoTopicRepository } from "./topic-repository";

describe("demoTopicRepository", () => {
  it("relie la liste et le detail a la meme source", async () => {
    const topics = await demoTopicRepository.list();
    await expect(demoTopicRepository.findBySlug(topics[0].slug)).resolves.toEqual(topics[0]);
  });

  it("ne fabrique pas de sujet pour un slug inconnu", async () => {
    await expect(demoTopicRepository.findBySlug("sujet-inconnu")).resolves.toBeUndefined();
  });
});

describe("createApiTopicRepository", () => {
  const fetchJson = (body: unknown, status = 200) =>
    vi.fn(async () => new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    }));

  it("mappe les catégories et les sujets publics sans données fictives", async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify([
        { id: 1, code: "actualites-estm", name: "Actualités ESTM", color_hex: "#1D4ED8", sort_order: 1 },
      ]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        items: [{
          id: 20,
          title: "Journal de l’ESTM",
          body: "Vivez ici l’actualité",
          category: { id: 1, code: "actualites-estm", name: "Actualités ESTM", color_hex: "#1D4ED8", sort_order: 1 },
          author: { id: 44, username: "account-test", display_name: "Auteur public" },
          created_at: "2026-12-26T15:00:01Z",
          updated_at: "2026-12-26T15:00:01Z",
        }],
        offset: 0,
        limit: 20,
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([
        { id: 28, topic_id: 20, parent_id: null, body: "Premier commentaire", author: { id: 51, username: "account-test", display_name: "Commentatrice" }, created_at: "2026-12-26T20:50:23Z" },
        { id: 29, topic_id: 20, parent_id: null, body: "Deuxième commentaire", author: { id: 52, username: "account-test-2", display_name: "Autre membre" }, created_at: "2026-12-26T20:51:23Z" },
      ]), { status: 200 }));
    const repository = createApiTopicRepository("https://api.example.test", fetchImpl);

    await expect(repository.listCategories()).resolves.toMatchObject([
      { id: "1", slug: "actualites-estm", name: "Actualités ESTM", color: "#1D4ED8" },
    ]);
    await expect(repository.list()).resolves.toMatchObject([
      { id: "20", slug: "20", title: "Journal de l’ESTM", commentCount: 2 },
    ]);
  });

  it("conserve les sujets lorsque le compteur de commentaires est indisponible", async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        items: [{
          id: 20,
          title: "Journal de l’ESTM",
          body: "Vivez ici l’actualité",
          category: { id: 1, code: "actualites-estm", name: "Actualités ESTM", color_hex: "#1D4ED8", sort_order: 1 },
          author: { id: 44, username: "account-test", display_name: "Auteur public" },
          created_at: "2026-12-26T15:00:01Z",
          updated_at: "2026-12-26T15:00:01Z",
        }],
        offset: 0,
        limit: 20,
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ detail: "indisponible" }), { status: 503 }));
    const repository = createApiTopicRepository("https://api.example.test", fetchImpl);

    await expect(repository.list()).resolves.toMatchObject([
      { id: "20", slug: "20", title: "Journal de l’ESTM", commentCount: null },
    ]);
  });

  it("résout uniquement un identifiant numérique exact", async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        id: 20,
        title: "Journal de l’ESTM",
        body: "Texte",
        category: { id: 1, code: "actualites-estm", name: "Actualités ESTM", color_hex: "#1D4ED8", sort_order: 1 },
        author: { id: 44, username: "account-test", display_name: "Auteur public" },
        created_at: "2026-12-26T15:00:01Z",
        updated_at: "2026-12-26T15:00:01Z",
      }), { status: 200 }));
    const repository = createApiTopicRepository("https://api.example.test", fetchImpl);

    await expect(repository.findBySlug("20")).resolves.toMatchObject({
      id: "20",
      commentCount: null,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.example.test/api/v1/topics/20",
      expect.any(Object),
    );
    await expect(repository.findBySlug("slug-inconnu")).resolves.toBeUndefined();
  });

  it("normalise les erreurs HTTP et réseau sans fallback", async () => {
    const network = createApiTopicRepository(
      "https://api.example.test",
      vi.fn(async () => { throw new Error("DNS"); }),
    );
    await expect(network.list()).rejects.toMatchObject({ code: "network" });
  });

  it("normalise explicitement 404 sans créer un sujet fictif", async () => {
    const repository = createApiTopicRepository(
      "https://api.example.test",
      fetchJson({ detail: "introuvable" }, 404),
    );
    await expect(repository.list()).rejects.toMatchObject({ code: "not-found" });
  });

  it("termine une réponse publique suspendue par une erreur réseau bornée", async () => {
    vi.useFakeTimers();
    try {
      const suspended = createApiTopicRepository(
        "https://api.example.test",
        vi.fn((_input, init) => new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new Error("aborted"));
          });
        })),
      );

      const pending = suspended.list();
      const outcome = expect(pending).rejects.toMatchObject({ code: "network" });
      await vi.advanceTimersByTimeAsync(3000);
      await outcome;
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    [422, "invalid-parameter"],
    [429, "rate-limited"],
    [500, "internal-server-error"],
    [502, "bad-gateway"],
    [503, "service-unavailable"],
  ])("normalise le statut HTTP %i en %s", async (status, code) => {
    const repository = createApiTopicRepository(
      "https://api.example.test",
      fetchJson({ detail: "erreur" }, status),
    );
    await expect(repository.list()).rejects.toMatchObject({ code });
  });

  it("mappe directement un tableau de commentaires public", async () => {
    const repository = createApiTopicRepository(
      "https://api.example.test",
      fetchJson([{
        id: 28,
        topic_id: 20,
        parent_id: null,
        body: "2 commentaire",
        author: { id: 51, username: "account-test", display_name: "Commentatrice" },
        created_at: "2026-12-26T20:50:23Z",
      }]),
    );

    await expect(repository.listComments("20")).resolves.toMatchObject([
      { id: "28", topicId: "20", body: "2 commentaire" },
    ]);
  });

  it("mappe la réponse publique directe d’un seul commentaire", async () => {
    const repository = createApiTopicRepository(
      "https://api.example.test",
      fetchJson({
        id: 28,
        topic_id: 20,
        parent_id: null,
        body: "Commentaire observé",
        author: { id: 51, username: "account-test", display_name: "Commentatrice" },
        created_at: "2026-12-26T20:50:23Z",
      }),
    );

    await expect(repository.listComments("20")).resolves.toMatchObject([
      { id: "28", topicId: "20", body: "Commentaire observé" },
    ]);
  });

  it("conserve temporairement la compatibilité avec l’ancien objet value", async () => {
    const repository = createApiTopicRepository(
      "https://api.example.test",
      fetchJson({
        value: [{
          id: 28,
          topic_id: 20,
          parent_id: null,
          body: "Ancienne réponse",
          author: { id: 51, username: "account-test", display_name: "Commentatrice" },
          created_at: "2026-12-26T20:50:23Z",
        }],
        Count: 1,
      }),
    );

    await expect(repository.listComments("20")).resolves.toMatchObject([
      { id: "28", topicId: "20", body: "Ancienne réponse" },
    ]);
  });
});
