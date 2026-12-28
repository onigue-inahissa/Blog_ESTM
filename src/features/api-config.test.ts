import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_API_URL, getApiUrl } from "./api-config";

const originalApiUrl = process.env.ESTM_BLOG_API_URL;

afterEach(() => {
  if (originalApiUrl === undefined) {
    delete process.env.ESTM_BLOG_API_URL;
  } else {
    process.env.ESTM_BLOG_API_URL = originalApiUrl;
  }
});

describe("getApiUrl", () => {
  it("utilise l’URL publique par défaut", () => {
    delete process.env.ESTM_BLOG_API_URL;
    expect(getApiUrl()).toBe(DEFAULT_API_URL);
  });

  it("ignore un override vide ou composé uniquement d’espaces", () => {
    process.env.ESTM_BLOG_API_URL = "   ";
    expect(getApiUrl()).toBe(DEFAULT_API_URL);
  });

  it("conserve un override serveur après suppression du slash final", () => {
    process.env.ESTM_BLOG_API_URL = "  https://api.override.test///  ";
    expect(getApiUrl()).toBe("https://api.override.test");
  });

  it("assemble un chemin sans double slash", () => {
    process.env.ESTM_BLOG_API_URL = "https://api.override.test/";
    expect(getApiUrl("/api/v1/topics")).toBe("https://api.override.test/api/v1/topics");
  });
});
