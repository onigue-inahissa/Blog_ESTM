import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LoginForm } from "./login-form";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("LoginForm", () => {
  it("associe les champs aux erreurs et bloque une soumission vide", () => {
    render(<LoginForm />);

    fireEvent.submit(screen.getByRole("button", { name: /se connecter/i }).closest("form")!);

    expect(screen.getByLabelText(/adresse/i)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/mot de passe/i)).toHaveAttribute("aria-invalid", "true");
  });

  it("empêche la double soumission puis affiche une erreur 401", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "invalid_credentials", message: "Refusé" } }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );

    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText(/adresse/i), { target: { value: "membre@fictif.local" } });
    fireEvent.change(screen.getByLabelText(/mot de passe/i), { target: { value: "MotDePasse-Test-123" } });
    fireEvent.click(screen.getByRole("button", { name: /se connecter/i }));

    expect(screen.getByRole("button", { name: /connexion en cours/i })).toBeDisabled();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/adresse ou mot de passe/i));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText(/adresse/i)).toHaveValue("membre@fictif.local");
    expect(screen.getByLabelText(/mot de passe/i)).toHaveValue("");
  });

  it("efface le mot de passe après un 422", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "invalid" } }), {
        status: 422,
        headers: { "Content-Type": "application/json" },
      }),
    );
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText(/adresse/i), { target: { value: "membre@fictif.local" } });
    fireEvent.change(screen.getByLabelText(/mot de passe/i), { target: { value: "MotDePasse-Test-123" } });
    fireEvent.click(screen.getByRole("button", { name: /se connecter/i }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/informations saisies/i));
    expect(screen.getByLabelText(/adresse/i)).toHaveValue("membre@fictif.local");
    expect(screen.getByLabelText(/mot de passe/i)).toHaveValue("");
  });

  it("programme une vraie reprise après 429", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "rate-limited" } }), {
        status: 429,
        headers: { "Content-Type": "application/json", "Retry-After": "2" },
      }),
    );
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText(/adresse/i), { target: { value: "membre@fictif.local" } });
    fireEvent.change(screen.getByLabelText(/mot de passe/i), { target: { value: "MotDePasse-Test-123" } });
    fireEvent.click(screen.getByRole("button", { name: /se connecter/i }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/2 secondes/i));
    expect(screen.getByRole("button", { name: /réessayer dans/i })).toBeDisabled();
  });

  it.each([
    [403, "interdite"],
    [500, "erreur"],
    [502, "indisponible"],
    [503, "indisponible"],
  ])("distingue une erreur login %i", async (status, message) => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "service-error" } }), {
        status,
        headers: { "Content-Type": "application/json" },
      }),
    );
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText(/adresse/i), { target: { value: "membre@fictif.local" } });
    fireEvent.change(screen.getByLabelText(/mot de passe/i), { target: { value: "MotDePasse-Test-123" } });
    fireEvent.click(screen.getByRole("button", { name: /se connecter/i }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(new RegExp(message, "i")));
    expect(screen.getByRole("button", { name: /se connecter/i })).toBeEnabled();
  });
});
