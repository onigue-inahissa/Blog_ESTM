import { describe, expect, it, vi } from "vitest";

const getPolicy = vi.fn();

vi.mock("@/features/media/media-repository", () => ({
  MediaRepositoryError: class MediaRepositoryError extends Error {},
  createMediaRepository: vi.fn(() => ({ getPolicy })),
}));

import { GET } from "./route";

describe("GET /api/media/policy", () => {
  it("retourne la policy normalisée", async () => {
    getPolicy.mockResolvedValue({
      status: "not_implemented",
      imageMaxBytes: 10485760,
      documentedErrors: [413, 415, 422, 429],
    });
    const response = await GET();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      status: "not_implemented",
      imageMaxBytes: 10485760,
    });
  });
});
