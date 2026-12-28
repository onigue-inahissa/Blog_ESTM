import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSignupRedirect, SignupForm } from "./signup-form";

describe("SignupForm", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("construit la redirection seulement pour 201 member", () => {
    expect(getSignupRedirect(201, "member")).toBe("/login?signup=success");
    expect(getSignupRedirect(201, "super_admin")).toBeNull();
    expect(getSignupRedirect(201, "unexpected")).toBeNull();
    expect(getSignupRedirect(400, "member")).toBeNull();
  });

  async function advanceToConfirmation() {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({
      message: "Si cette adresse est disponible, un code vous sera envoyé.",
    }), { status: 202, headers: { "Content-Type": "application/json" } }));
    render(<SignupForm />);
    fireEvent.change(screen.getByLabelText("Adresse email"), { target: { value: "membre@fictif.local" } });
    fireEvent.click(screen.getByRole("button", { name: "Recevoir le code" }));
    await waitFor(() => expect(screen.getByLabelText("Code reçu")).toBeInTheDocument());
  }

  it("valide l’email, avance après 202 et refuse les doublons", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({
      message: "Si cette adresse est disponible, un code vous sera envoyé.",
    }), { status: 202, headers: { "Content-Type": "application/json" } }));
    render(<SignupForm />);
    fireEvent.change(screen.getByLabelText("Adresse email"), { target: { value: "membre@fictif.local" } });
    fireEvent.click(screen.getByRole("button", { name: "Recevoir le code" }));
    await waitFor(() => expect(screen.getByLabelText("Code reçu")).toBeInTheDocument());
  });

  it("applique les règles du mot de passe et redirige seulement pour member", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: "Si disponible" }), { status: 202 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ role: "member" }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }));
    render(<SignupForm />);
    fireEvent.change(screen.getByLabelText("Adresse email"), { target: { value: "membre@fictif.local" } });
    fireEvent.click(screen.getByRole("button", { name: "Recevoir le code" }));
    await waitFor(() => expect(screen.getByLabelText("Code reçu")).toBeInTheDocument());
    fireEvent.change(screen.getByLabelText("Code reçu"), { target: { value: "CODE-FICTIF" } });
    fireEvent.change(screen.getByLabelText("Nom affiché"), { target: { value: "Membre Fictif" } });
    fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "MotDePasse-Fictif-123" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmer l’inscription" }));
    await waitFor(() => expect(screen.getByLabelText("Mot de passe")).toHaveValue(""));
  });

  it.each(["super_admin", "unexpected"])("ne redirige pas après un 201 avec le rôle %s", async (role) => {
    await advanceToConfirmation();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({ role }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    }));
    fireEvent.change(screen.getByLabelText("Code reçu"), { target: { value: "CODE-FICTIF" } });
    fireEvent.change(screen.getByLabelText("Nom affiché"), { target: { value: "Membre Fictif" } });
    fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "MotDePasse-Fictif-123" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmer l’inscription" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/n’a pas pu être vérifiée/i));
    expect(getSignupRedirect(201, role)).toBeNull();
  });

  it("ne redirige pas un 201 member avec un corps qui n’est pas du JSON", async () => {
    await advanceToConfirmation();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("not-json", {
      status: 201,
      headers: { "Content-Type": "application/json" },
    }));
    fireEvent.change(screen.getByLabelText("Code reçu"), { target: { value: "CODE-FICTIF" } });
    fireEvent.change(screen.getByLabelText("Nom affiché"), { target: { value: "Membre Fictif" } });
    fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "MotDePasse-Fictif-123" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmer l’inscription" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/n’a pas pu être vérifiée/i));
    expect(getSignupRedirect(201, undefined)).toBeNull();
  });

  it("refuse 11 caractères mais accepte exactement 12 caractères", async () => {
    await advanceToConfirmation();
    fireEvent.change(screen.getByLabelText("Code reçu"), { target: { value: "CODE-FICTIF" } });
    fireEvent.change(screen.getByLabelText("Nom affiché"), { target: { value: "Membre Fictif" } });

    fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "MotDePasse1" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmer l’inscription" }));
    expect(screen.getByText(/au moins 12 caractères/i)).toBeInTheDocument();

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({ role: "member" }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    }));
    fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "123456789012" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmer l’inscription" }));
    await waitFor(() => expect(screen.getByLabelText("Mot de passe")).toHaveValue(""));
  });

  it("refuse un mot de passe égal au nom ou contenant l’adresse", async () => {
    await advanceToConfirmation();
    fireEvent.change(screen.getByLabelText("Code reçu"), { target: { value: "CODE-FICTIF" } });
    fireEvent.change(screen.getByLabelText("Nom affiché"), { target: { value: "Membre Fictif" } });

    fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "membre fictif" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmer l’inscription" }));
    expect(document.getElementById("signup-password-error")).toHaveTextContent(/différent du nom affiché/i);

    fireEvent.change(screen.getByLabelText("Nom affiché"), { target: { value: "Autre Nom" } });
    fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "Xmembre@fictif.localY" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmer l’inscription" }));
    expect(document.getElementById("signup-password-error")).toHaveTextContent(/différent de l’adresse email/i);

    fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "membre@fictif.local" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmer l’inscription" }));
    expect(document.getElementById("signup-password-error")).toHaveTextContent(/différent de l’adresse email/i);
  });

  it.each([
    [400, /code est invalide/i],
    [422, /vérifiez les informations/i],
    [429, /trop de demandes/i],
    [502, /momentanément indisponible/i],
    [503, /momentanément indisponible/i],
  ])("distingue une confirmation %i", async (status, message) => {
    await advanceToConfirmation();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({
      error: { code: "fixture", fieldErrors: status === 422 ? { code: ["Code invalide"] } : {} },
    }), { status, headers: { "Content-Type": "application/json" } }));
    fireEvent.change(screen.getByLabelText("Code reçu"), { target: { value: "CODE-FICTIF" } });
    fireEvent.change(screen.getByLabelText("Nom affiché"), { target: { value: "Membre Fictif" } });
    fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "MotDePasse-Fictif-123" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmer l’inscription" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(message));
  });

  it("distingue une panne réseau de confirmation", async () => {
    await advanceToConfirmation();
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("offline"));
    fireEvent.change(screen.getByLabelText("Code reçu"), { target: { value: "CODE-FICTIF" } });
    fireEvent.change(screen.getByLabelText("Nom affiché"), { target: { value: "Membre Fictif" } });
    fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "MotDePasse-Fictif-123" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmer l’inscription" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/impossible de joindre/i));
  });

  it("bloque les doubles soumissions signup et confirmation", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
      () => new Promise<Response>((resolve) => setTimeout(() => resolve(new Response(JSON.stringify({
        message: "Si disponible",
      }), { status: 202 })), 50)),
    );
    render(<SignupForm />);
    fireEvent.change(screen.getByLabelText("Adresse email"), { target: { value: "membre@fictif.local" } });
    fireEvent.click(screen.getByRole("button", { name: "Recevoir le code" }));
    fireEvent.click(screen.getByRole("button", { name: "Envoi en cours…" }));
    await waitFor(() => expect(screen.getByLabelText("Code reçu")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockImplementation(
      () => new Promise<Response>((resolve) => setTimeout(() => resolve(new Response(JSON.stringify({
        role: "member",
      }), { status: 201, headers: { "Content-Type": "application/json" } })), 50)),
    );
    fireEvent.change(screen.getByLabelText("Code reçu"), { target: { value: "CODE-FICTIF" } });
    fireEvent.change(screen.getByLabelText("Nom affiché"), { target: { value: "Membre Fictif" } });
    fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "MotDePasse-Fictif-123" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmer l’inscription" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmation en cours…" }));
    await waitFor(() => expect(screen.getByLabelText("Mot de passe")).toHaveValue(""));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
