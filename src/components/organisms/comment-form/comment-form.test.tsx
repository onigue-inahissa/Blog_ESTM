import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CommentForm } from "./comment-form";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));

describe("CommentForm", () => {
  it("bloque une double soumission et conserve le texte", async () => {
    let resolve!: (response: Response) => void;
    vi.spyOn(globalThis, "fetch").mockImplementation(() => new Promise((done) => { resolve = done; }));
    render(<CommentForm topicId="12" authenticated />);
    fireEvent.change(screen.getByLabelText(/commentaire/i), { target: { value: "Bonjour" } });
    fireEvent.click(screen.getByRole("button", { name: /publier le commentaire/i }));
    fireEvent.click(screen.getByRole("button", { name: /commentaire en cours/i }));

    expect(fetch).toHaveBeenCalledTimes(1);
    resolve(new Response(JSON.stringify({ id: 8 }), { status: 201, headers: { "Content-Type": "application/json" } }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(screen.getByLabelText(/commentaire/i)).toHaveValue("");
  });

  it("affiche un conflit 409 sans vider le brouillon", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(
      JSON.stringify({ error: { code: "conflict" } }),
      { status: 409, headers: { "Content-Type": "application/json" } },
    ));
    render(<CommentForm topicId="12" authenticated />);
    fireEvent.change(screen.getByLabelText(/commentaire/i), { target: { value: "Brouillon conservé" } });
    fireEvent.click(screen.getByRole("button", { name: /publier le commentaire/i }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/contenu différent/i));
    expect(screen.getByLabelText(/commentaire/i)).toHaveValue("Brouillon conservé");
  });

  it("conserve le texte pour les reprises réseau et erreurs", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("timeout"));
    render(<CommentForm topicId="12" authenticated />);
    fireEvent.change(screen.getByLabelText(/commentaire/i), { target: { value: "À reprendre" } });
    fireEvent.click(screen.getByRole("button", { name: /publier le commentaire/i }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/impossible de joindre/i));
    expect(screen.getByLabelText(/commentaire/i)).toHaveValue("À reprendre");
  });

  it("redirige une personne non authentifiée", () => {
    render(<CommentForm topicId="12" authenticated={false} />);
    fireEvent.change(screen.getByLabelText(/commentaire/i), { target: { value: "Texte" } });
    fireEvent.click(screen.getByRole("button", { name: /publier le commentaire/i }));
    expect(push).toHaveBeenCalledWith("/login?next=%2Ftopics%2F12");
  });
});
