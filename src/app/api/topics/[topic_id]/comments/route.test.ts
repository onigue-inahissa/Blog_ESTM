import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const createComment = vi.fn();
const headerMocks = vi.hoisted(() => ({
  sessionCookie: undefined as string | undefined,
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: vi.fn((name: string) => name === "estm_session" && headerMocks.sessionCookie
      ? { name, value: headerMocks.sessionCookie }
      : undefined),
  })),
}));

vi.mock("@/features/participation/participation-repository", () => ({
  ParticipationRepositoryError: class ParticipationRepositoryError extends Error {},
  createParticipationRepository: vi.fn(() => ({ createComment })),
}));

import { POST } from "./route";

describe("POST commentaire", () => {
  beforeEach(() => {
    createComment.mockReset();
    headerMocks.sessionCookie = undefined;
  });

  it("retourne 401 sans cookie estm_session", async () => {
    const request = new NextRequest("http://localhost/api/topics/12/comments", {
      method: "POST",
      headers: {
        origin: "http://localhost",
        "x-estm-csrf": "1",
        "idempotency-key": "lot04-sans-cookie",
        "content-type": "application/json",
      },
      body: JSON.stringify({ body: "Commentaire fictif" }),
    });

    const response = await POST(request, { params: Promise.resolve({ topic_id: "12" }) });

    expect(response.status).toBe(401);
    expect(createComment).not.toHaveBeenCalled();
  });

  it("transmet la session côté serveur et retourne 201 avec la réponse API", async () => {
    headerMocks.sessionCookie = "fixture-estm-session";
    createComment.mockResolvedValue({
      id: 321,
      body: "Commentaire fictif",
      author: { display_name: "Membre fictif" },
    });

    const request = new NextRequest("http://localhost/api/topics/12/comments", {
      method: "POST",
      headers: {
        origin: "http://localhost",
        "x-estm-csrf": "1",
        "idempotency-key": "lot04-commentaire-nominal",
        "content-type": "application/json",
      },
      body: JSON.stringify({ body: "Commentaire fictif", parent_id: null }),
    });

    const response = await POST(request, { params: Promise.resolve({ topic_id: "12" }) });

    expect(createComment).toHaveBeenCalledWith(
      "12",
      "fixture-estm-session",
      "lot04-commentaire-nominal",
      { body: "Commentaire fictif", parent_id: null },
    );
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({
      id: 321,
      body: "Commentaire fictif",
      author: { display_name: "Membre fictif" },
    });
  });
});
