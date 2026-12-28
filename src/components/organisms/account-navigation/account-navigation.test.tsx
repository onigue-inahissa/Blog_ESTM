import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccountNavigation } from "./account-navigation";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("AccountNavigation", () => {
  beforeEach(() => vi.restoreAllMocks());

  it.each([403, 500, 502, 503])("n’annonce pas une déconnexion réussie pour %i", async (status) => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "logout-failed" } }), {
        status,
        headers: { "Content-Type": "application/json" },
      }),
    );
    render(<AccountNavigation user={{
      id: 1,
      email: "membre@fictif.local",
      displayName: "Membre Fictif",
      role: "member",
    }} />);
    fireEvent.click(screen.getByRole("button", { name: /se déconnecter/i }));

    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(screen.getByText("Membre Fictif")).toBeInTheDocument();
  });

  it("affiche une erreur réseau sans annoncer la déconnexion", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("offline"));
    render(<AccountNavigation user={{
      id: 1,
      email: "membre@fictif.local",
      displayName: "Membre Fictif",
      role: "member",
    }} />);
    fireEvent.click(screen.getByRole("button", { name: /se déconnecter/i }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/session reste active/i));
  });
});
