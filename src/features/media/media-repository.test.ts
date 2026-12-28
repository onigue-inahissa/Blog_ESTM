import { describe, expect, it, vi } from "vitest";
import { createMediaRepository, MediaRepositoryError } from "./media-repository";

const audit = {
  status: "not_implemented",
  image_input_formats: ["image/jpeg", "image/png", "image/webp"],
  image_output_format: "image/webp",
  image_max_bytes: 10485760,
  image_max_pixels: 24000000,
  video_input_formats: ["video/mp4", "video/webm", "video/quicktime"],
  video_output_format: "video/webm",
  video_source_max_seconds: 60,
  video_final_clip_seconds: 30,
  video_max_bytes: 104857600,
  processing_states: ["pending", "ready", "failed"],
  documented_errors: [413, 415, 422, 429],
};

describe("createMediaRepository", () => {
  it("normalise l’audit live de la policy", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify(audit), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }));
    const repository = createMediaRepository("https://fixture.local", fetchImpl);
    await expect(repository.getPolicy()).resolves.toMatchObject({
      status: "not_implemented",
      imageMaxBytes: 10485760,
      imageMaxPixels: 24000000,
      videoMaxBytes: 104857600,
      videoSourceMaxSeconds: 60,
      videoFinalClipSeconds: 30,
      documentedErrors: [413, 415, 422, 429],
    });
  });

  it.each([413, 415, 422, 429])("mappe le statut %i", async (status) => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(null, { status }));
    const repository = createMediaRepository("https://fixture.local", fetchImpl);
    await expect(repository.getPolicy()).rejects.toBeInstanceOf(MediaRepositoryError);
  });
});
