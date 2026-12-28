import { demoTopics } from "@/data/demo-content";
import type { Topic } from "@/domain/blog";
import type { Category, Comment, Topic as DomainTopic } from "@/domain/blog";
import type { ApiCategory, ApiComment, ApiCommentList, ApiTopic, ApiTopicList } from "./api-types";
import { getApiUrl } from "@/features/api-config";

export interface TopicRepository {
  list(): Promise<Topic[]>;
  listCategories(): Promise<Category[]>;
  findBySlug(slug: string): Promise<Topic | undefined>;
  listComments(topicId: string): Promise<Comment[]>;
}

export type RepositoryErrorCode =
  | "network"
  | "unavailable"
  | "not-found"
  | "invalid-parameter"
  | "rate-limited"
  | "internal-server-error"
  | "bad-gateway"
  | "service-unavailable"
  | "http";

export class TopicRepositoryError extends Error {
  constructor(
    public readonly code: RepositoryErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "TopicRepositoryError";
  }
}

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

const excerptFromBody = (body: string) =>
  body.length <= 180 ? body : `${body.slice(0, 177).trimEnd()}…`;

const mapCategory = (category: ApiCategory): Category => ({
  id: String(category.id),
  slug: category.code,
  name: category.name,
  color: category.color_hex,
});

const mapTopic = (topic: ApiTopic, commentCount: number | null = null): DomainTopic => ({
  id: String(topic.id),
  slug: String(topic.id),
  title: topic.title,
  excerpt: excerptFromBody(topic.body),
  body: topic.body,
  author: {
    id: String(topic.author.id),
    displayName: topic.author.display_name,
  },
  category: mapCategory(topic.category),
  publishedAt: topic.created_at,
  commentCount,
});

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const code =
      response.status === 404 ? "not-found"
      : response.status === 422 ? "invalid-parameter"
      : response.status === 429 ? "rate-limited"
      : response.status === 500 ? "internal-server-error"
      : response.status === 502 ? "bad-gateway"
      : response.status === 503 ? "service-unavailable"
      : response.status >= 500 ? "unavailable"
      : "http";
    const messages: Record<number, string> = {
      422: "Le paramètre demandé est invalide.",
      429: "Le service limite actuellement les demandes. Nouvelle tentative plus tard.",
      500: "Le service public rencontre une erreur interne.",
      502: "Le service public est momentanément inaccessible depuis sa passerelle.",
      503: "Le service public est momentanément indisponible.",
    };
    throw new TopicRepositoryError(
      code,
      messages[response.status] ?? `La requête publique a échoué (${response.status}).`,
    );
  }
  return response.json() as Promise<T>;
}

export const demoTopicRepository: TopicRepository = {
  async list() { return demoTopics; },
  async listCategories() { return demoTopics.map((topic) => topic.category); },
  async findBySlug(slug) { return demoTopics.find((topic) => topic.slug === slug); },
  async listComments() { return []; },
};

export function createApiTopicRepository(
  baseUrl: string = getApiUrl(),
  fetchImpl: FetchLike = fetch,
): TopicRepository {
  const normalizedBase = baseUrl.replace(/\/$/, "");

  const normalizeComments = (result: ApiCommentList): ApiComment[] =>
    Array.isArray(result)
      ? result
      : ("value" in result
        ? result.value
        : [result]);

  const mapComment = (comment: ApiComment): Comment => ({
    id: String(comment.id),
    topicId: String(comment.topic_id),
    author: {
      id: String(comment.author.id),
      displayName: comment.author.display_name,
    },
    body: comment.body,
    parentId: comment.parent_id === null ? null : String(comment.parent_id),
    publishedAt: comment.created_at,
  });

  const request = async <T>(path: string): Promise<T> => {
    if (!normalizedBase) {
      throw new TopicRepositoryError(
        "service-unavailable",
        "Le service public est momentanément indisponible.",
      );
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetchImpl(`${normalizedBase}${path}`, {
        cache: "no-store",
        headers: { accept: "application/json" },
        signal: controller.signal,
      });
      return await readJson<T>(response);
    } catch (error) {
      if (error instanceof TopicRepositoryError) throw error;
      throw new TopicRepositoryError("network", "L’API publique est actuellement inaccessible.");
    } finally {
      clearTimeout(timeout);
    }
  };

  return {
    async listCategories() {
      const categories = await request<ApiCategory[]>("/api/v1/categories");
      return categories.map(mapCategory);
    },
    async list() {
      const result = await request<ApiTopicList>("/api/v1/topics");
      const topics = result.items ?? [];
      const counts = await Promise.allSettled(
        topics.map(async (topic) =>
          normalizeComments(
            await request<ApiCommentList>(`/api/v1/topics/${topic.id}/comments`),
          ).length,
        ),
      );
      return topics.map((topic, index) => {
        const count = counts[index];
        return mapTopic(topic, count?.status === "fulfilled" ? count.value : null);
      });
    },
    async findBySlug(slug) {
      if (!/^\d+$/.test(slug)) return undefined;
      const id = slug;
      try {
        const topic = await request<ApiTopic>(`/api/v1/topics/${id}`);
        if (String(topic.id) !== id) return undefined;
        return mapTopic(topic);
      } catch (error) {
        if (error instanceof TopicRepositoryError && error.code === "not-found") return undefined;
        throw error;
      }
    },
    async listComments(topicId) {
      const result = await request<ApiCommentList>(`/api/v1/topics/${topicId}/comments`);
      return normalizeComments(result).map(mapComment);
    },
  };
}

export const apiTopicRepository: TopicRepository = createApiTopicRepository(
  getApiUrl(),
);
