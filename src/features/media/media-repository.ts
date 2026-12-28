import type { MediaPolicy } from "./media-types";
import { getApiUrl } from "@/features/api-config";

export type MediaRepositoryErrorCode =
  | "network"
  | "payload-too-large"
  | "unsupported-media"
  | "invalid"
  | "rate-limited"
  | "unavailable";

export class MediaRepositoryError extends Error {
  constructor(
    public readonly code: MediaRepositoryErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "MediaRepositoryError";
  }
}

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

interface ApiMediaPolicy {
  status: "not_implemented" | "implemented";
  image_input_formats: string[];
  image_output_format: string;
  image_max_bytes: number;
  image_max_pixels: number;
  video_input_formats: string[];
  video_output_format: string;
  video_source_max_seconds: number;
  video_final_clip_seconds: number;
  video_max_bytes: number;
  processing_states: string[];
  documented_errors: number[];
}

export interface MediaRepository {
  getPolicy(): Promise<MediaPolicy>;
}

export function createMediaRepository(
  baseUrl: string = getApiUrl(),
  fetchImpl: FetchLike = fetch,
): MediaRepository {
  const normalizedBase = baseUrl.replace(/\/$/, "");

  return {
    async getPolicy() {
      if (!normalizedBase) {
        throw new MediaRepositoryError("unavailable", "La politique des médias est indisponible.");
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      try {
        const response = await fetchImpl(`${normalizedBase}/api/v1/media/policy`, {
          cache: "no-store",
          headers: { accept: "application/json" },
          signal: controller.signal,
        });
        if (!response.ok) {
          const code =
            response.status === 413 ? "payload-too-large"
            : response.status === 415 ? "unsupported-media"
            : response.status === 422 ? "invalid"
            : response.status === 429 ? "rate-limited"
            : "unavailable";
          throw new MediaRepositoryError(code, "La politique des médias n’a pas pu être chargée.");
        }
        const data = await response.json() as ApiMediaPolicy;
        return {
          status: data.status,
          imageInputFormats: data.image_input_formats,
          imageOutputFormat: data.image_output_format,
          imageMaxBytes: data.image_max_bytes,
          imageMaxPixels: data.image_max_pixels,
          videoInputFormats: data.video_input_formats,
          videoOutputFormat: data.video_output_format,
          videoSourceMaxSeconds: data.video_source_max_seconds,
          videoFinalClipSeconds: data.video_final_clip_seconds,
          videoMaxBytes: data.video_max_bytes,
          processingStates: data.processing_states,
          documentedErrors: data.documented_errors,
        };
      } catch (error) {
        if (error instanceof MediaRepositoryError) throw error;
        throw new MediaRepositoryError("network", "L’API des médias est inaccessible.");
      } finally {
        clearTimeout(timeout);
      }
    },
  };
}
