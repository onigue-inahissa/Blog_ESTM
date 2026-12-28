import type { ApiComment, ApiTopic } from "@/features/topics/api-types";
import { getApiUrl } from "@/features/api-config";

export type ParticipationErrorCode =
  | "unauthorized" | "forbidden" | "not-found" | "conflict" | "invalid"
  | "rate-limited" | "internal-server-error" | "bad-gateway"
  | "service-unavailable" | "network";

export class ParticipationRepositoryError extends Error {
  constructor(
    public readonly code: ParticipationErrorCode,
    public readonly fieldErrors: Record<string, string[]> = {},
  ) {
    super(code);
  }
}

export type CreateTopicInput = {
  title: string;
  body: string;
  category_id: number;
};

export type CreateCommentInput = {
  body: string;
  parent_id?: number | null;
};

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

function mapStatus(status: number): ParticipationErrorCode {
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 404) return "not-found";
  if (status === 409) return "conflict";
  if (status === 422) return "invalid";
  if (status === 429) return "rate-limited";
  if (status === 500) return "internal-server-error";
  if (status === 502) return "bad-gateway";
  if (status === 503) return "service-unavailable";
  return "internal-server-error";
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function mapFieldErrors(body: unknown): Record<string, string[]> {
  if (!body || typeof body !== "object") return {};
  const record = body as {
    error?: { fieldErrors?: Record<string, string[]>; details?: unknown };
    detail?: unknown;
  };
  if (record.error?.fieldErrors) return record.error.fieldErrors;

  const details = Array.isArray(record.detail)
    ? record.detail
    : record.error?.details && Array.isArray(record.error.details)
      ? record.error.details
      : [];
  const fieldErrors: Record<string, string[]> = {};
  for (const item of details) {
    if (!item || typeof item !== "object") continue;
    const detail = item as { loc?: unknown[]; msg?: unknown; message?: unknown };
    if (!Array.isArray(detail.loc) || typeof (detail.msg ?? detail.message) !== "string") continue;
    const field = detail.loc.find((part): part is string =>
      typeof part === "string" && part !== "body" && part !== "query",
    );
    if (!field) continue;
    const message = String(detail.msg ?? detail.message);
    fieldErrors[field] = [...(fieldErrors[field] ?? []), message];
  }
  return fieldErrors;
}

export function createParticipationRepository(
  baseUrl: string = getApiUrl(),
  fetchImpl: FetchLike = fetch,
) {
  const normalizedBase = baseUrl.replace(/\/$/, "");

  async function mutate<T>(path: string, bearer: string, key: string, payload: object): Promise<T> {
    let response: Response;
    try {
      response = await fetchImpl(`${normalizedBase}${path}`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${bearer}`,
          "Idempotency-Key": key,
        },
        body: JSON.stringify(payload),
        cache: "no-store",
      });
    } catch {
      throw new ParticipationRepositoryError("network");
    }

    const body = await readJson(response);
    if (!response.ok) {
      throw new ParticipationRepositoryError(mapStatus(response.status), mapFieldErrors(body));
    }
    return body as T;
  }

  return {
    async createTopic(bearer: string, key: string, payload: CreateTopicInput): Promise<ApiTopic> {
      return mutate<ApiTopic>("/api/v1/topics", bearer, key, payload);
    },
    async createComment(topicId: string, bearer: string, key: string, payload: CreateCommentInput): Promise<ApiComment> {
      return mutate<ApiComment>(`/api/v1/topics/${encodeURIComponent(topicId)}/comments`, bearer, key, payload);
    },
  };
}
