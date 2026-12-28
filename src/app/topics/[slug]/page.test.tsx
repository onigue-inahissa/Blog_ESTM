import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const me = vi.fn();

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: vi.fn((name: string) => name === "estm_session" ? { value: "cookie-valide-fictive" } : undefined),
  })),
}));

vi.mock("@/features/auth/auth-repository", () => ({
  me,
}));

vi.mock("@/features/topics/topic-repository", () => ({
  TopicRepositoryError: class TopicRepositoryError extends Error {},
  apiTopicRepository: {
    findBySlug: vi.fn(async () => ({
      id: "12",
      title: "Sujet fictif",
      body: "Corps fictif",
      category: { name: "Actualités ESTM", color: "#123456" },
      author: { displayName: "Membre fictif" },
    })),
    listComments: vi.fn(async () => []),
  },
}));

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => { throw new Error("notFound"); }),
}));

vi.mock("@/components/organisms/comment-form/comment-form", () => ({
  CommentForm: ({ authenticated }: { authenticated: boolean }) => (
    <button type="button" data-authenticated={String(authenticated)}>Commentaire fictif</button>
  ),
}));

import TopicPage from "./page";

describe("TopicPage", () => {
  beforeEach(() => {
    me.mockReset();
  });

  it("conserve authenticated=true avec un cookie sans attendre me", async () => {
    me.mockImplementation(() => new Promise((resolve) => setTimeout(resolve, 1500)));
    const page = await TopicPage({ params: Promise.resolve({ slug: "sujet-fictif" }) });
    await act(async () => {
      render(page);
      await Promise.resolve();
    });

    expect(screen.getByRole("heading", { level: 1, name: "Sujet fictif" })).toBeVisible();
    expect(await screen.findByRole("button", { name: "Commentaire fictif" })).toHaveAttribute("data-authenticated", "true");
    expect(me).not.toHaveBeenCalled();
  });

  it("garde le sujet lisible si les commentaires échouent", async () => {
    const repository = await import("@/features/topics/topic-repository");
    vi.mocked(repository.apiTopicRepository.listComments).mockRejectedValueOnce(
      new (repository.TopicRepositoryError)("network", "L’API publique est actuellement inaccessible."),
    );
    const page = await TopicPage({ params: Promise.resolve({ slug: "12" }) });
    await act(async () => {
      render(page);
      await Promise.resolve();
    });

    expect(screen.getByRole("heading", { level: 1, name: "Sujet fictif" })).toBeVisible();
    expect(screen.getByText("Corps fictif")).toBeVisible();
    expect(await screen.findByRole("alert")).toHaveTextContent("Commentaires indisponibles");
  });
});
