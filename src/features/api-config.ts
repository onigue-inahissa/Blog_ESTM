import "server-only";

export const DEFAULT_API_URL = "https://api-blog-estm.artist-dev.com";

export function getApiUrl(path = ""): string {
  const override = process.env.ESTM_BLOG_API_URL?.trim();
  const base = (override || DEFAULT_API_URL).replace(/\/+$/, "");

  if (!path) return base;
  return `${base}/${path.replace(/^\/+/, "")}`;
}
