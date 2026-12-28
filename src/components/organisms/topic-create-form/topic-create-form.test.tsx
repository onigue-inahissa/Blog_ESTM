import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TopicCreateForm } from "./topic-create-form";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const categories = [{
  id: "2", slug: "technologie", name: "Technologie", color: "#246bce",
}];

function policyResponse() {
  return new Response(JSON.stringify({
    status: "not_implemented",
    imageInputFormats: ["image/jpeg"],
    imageOutputFormat: "image/webp",
    imageMaxBytes: 10485760,
    imageMaxPixels: 24000000,
    videoInputFormats: ["video/mp4"],
    videoOutputFormat: "video/webm",
    videoSourceMaxSeconds: 60,
    videoFinalClipSeconds: 30,
    videoMaxBytes: 104857600,
    processingStates: ["pending", "ready", "failed"],
    documentedErrors: [413, 415, 422, 429],
  }), { status: 200, headers: { "Content-Type": "application/json" } });
}

describe("TopicCreateForm", () => {
  beforeEach(() => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      if (String(input) === "/api/media/policy") {
        return new Response(JSON.stringify({
          status: "not_implemented",
          imageInputFormats: ["image/jpeg"],
          imageOutputFormat: "image/webp",
          imageMaxBytes: 10485760,
          imageMaxPixels: 24000000,
          videoInputFormats: ["video/mp4"],
          videoOutputFormat: "video/webm",
          videoSourceMaxSeconds: 60,
          videoFinalClipSeconds: 30,
          videoMaxBytes: 104857600,
          processingStates: ["pending", "ready", "failed"],
          documentedErrors: [413, 415, 422, 429],
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      throw new Error("Fixture fetch non configuré");
    });
  });
  it("associe les erreurs et conserve une saisie après 422", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
      String(input) === "/api/media/policy"
        ? policyResponse()
        : new Response(
            JSON.stringify({ error: { code: "invalid", fieldErrors: { title: ["Titre invalide"] } } }),
            { status: 422, headers: { "Content-Type": "application/json" } },
          ),
    );
    render(<TopicCreateForm categories={categories} />);
    fireEvent.change(screen.getByLabelText("Titre"), { target: { value: "Titre fictif" } });
    fireEvent.change(screen.getByLabelText("Contenu"), { target: { value: "Corps fictif" } });
    fireEvent.click(screen.getByRole("button", { name: /publier le sujet/i }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/corrigez les champs/i));
    expect(screen.getByLabelText("Titre")).toHaveValue("Titre fictif");
    expect(screen.getByLabelText("Contenu")).toHaveValue("Corps fictif");
  });

  it.each([
    [401, "Reconnectez-vous"],
    [403, "refusée"],
    [404, "n’est plus disponible"],
    [409, "contenu différent"],
    [429, "temporairement limitée"],
    [500, "momentanément indisponible"],
    [502, "momentanément indisponible"],
    [503, "momentanément indisponible"],
  ])("distingue le statut %i", async (status, message) => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
      String(input) === "/api/media/policy"
        ? policyResponse()
        : new Response(
            JSON.stringify({ error: { code: "service-error" } }),
            { status, headers: { "Content-Type": "application/json" } },
          ),
    );
    render(<TopicCreateForm categories={categories} />);
    fireEvent.change(screen.getByLabelText("Titre"), { target: { value: "Titre fictif" } });
    fireEvent.change(screen.getByLabelText("Contenu"), { target: { value: "Corps fictif" } });
    fireEvent.click(screen.getByRole("button", { name: /publier le sujet/i }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(new RegExp(message, "i")));
  });

  it("bloque la double soumission", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      if (String(input) === "/api/media/policy") {
        return new Response(JSON.stringify({
          status: "not_implemented",
          imageInputFormats: ["image/jpeg"],
          imageOutputFormat: "image/webp",
          imageMaxBytes: 10485760,
          imageMaxPixels: 24000000,
          videoInputFormats: ["video/mp4"],
          videoOutputFormat: "video/webm",
          videoSourceMaxSeconds: 60,
          videoFinalClipSeconds: 30,
          videoMaxBytes: 104857600,
          processingStates: ["pending", "ready", "failed"],
          documentedErrors: [413, 415, 422, 429],
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Promise<Response>(() => {});
    });
    render(<TopicCreateForm categories={categories} />);
    fireEvent.change(screen.getByLabelText("Titre"), { target: { value: "Titre" } });
    fireEvent.change(screen.getByLabelText("Contenu"), { target: { value: "Corps" } });
    fireEvent.click(screen.getByRole("button", { name: /publier le sujet/i }));
    fireEvent.click(screen.getByRole("button", { name: /publication en cours/i }));
    expect(vi.mocked(fetch).mock.calls.filter(([input]) => String(input) === "/api/topics")).toHaveLength(1);
  });
});
