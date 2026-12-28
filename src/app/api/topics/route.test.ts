import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const createTopic = vi.fn();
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
  createParticipationRepository: vi.fn(() => ({ createTopic })),
}));

import { POST } from "./route";

describe("POST sujet", () => {
  beforeEach(() => {
    createTopic.mockReset();
    headerMocks.sessionCookie = undefined;
  });

  it("retourne 401 sans cookie estm_session", async () => {
    const request = new NextRequest("http://localhost/api/topics", {
      method: "POST",
      headers: {
        origin: "http://localhost",
        "x-estm-csrf": "1",
        "idempotency-key": "lot04-sans-cookie",
        "content-type": "application/json",
      },
      body: JSON.stringify({ title: "Titre fictif", body: "Corps fictif", category_id: 2 }),
    });

    const response = await POST(request);

    expect(response.status).toBe(401);
    expect(createTopic).not.toHaveBeenCalled();
  });

  it("transmet Bearer côté serveur avec les champs confirmés", async () => {
    headerMocks.sessionCookie = "fixture-estm-session";
    createTopic.mockResolvedValue({
      id: 321,
      title: "Titre fictif",
      body: "Corps fictif",
      author: { display_name: "Membre fictif" },
    });

    const request = new NextRequest("http://localhost/api/topics", {
      method: "POST",
      headers: {
        origin: "http://localhost",
        "x-estm-csrf": "1",
        "idempotency-key": "lot04-sujet-bearer",
        "content-type": "application/json",
      },
      body: JSON.stringify({ title: "Titre fictif", body: "Corps fictif", category_id: 2 }),
    });

    const response = await POST(request);

    expect(createTopic).toHaveBeenCalledWith(
      "fixture-estm-session",
      "lot04-sujet-bearer",
      { title: "Titre fictif", body: "Corps fictif", category_id: 2 },
    );
    expect(response.status).toBe(201);
  });
});
