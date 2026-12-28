import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MediaPolicySection } from "./media-policy-section";

describe("MediaPolicySection", () => {
  it("affiche loading puis une policy not implemented sans fichier", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
      status: "not_implemented",
      imageInputFormats: ["image/jpeg", "image/png", "image/webp"],
      imageOutputFormat: "image/webp",
      imageMaxBytes: 10485760,
      imageMaxPixels: 24000000,
      videoInputFormats: ["video/mp4", "video/webm", "video/quicktime"],
      videoOutputFormat: "video/webm",
      videoSourceMaxSeconds: 60,
      videoFinalClipSeconds: 30,
      videoMaxBytes: 104857600,
      processingStates: ["pending", "ready", "failed"],
      documentedErrors: [413, 415, 422, 429],
    }), { status: 200, headers: { "Content-Type": "application/json" } }));
    render(<MediaPolicySection />);
    expect(screen.getByRole("status")).toHaveTextContent(/chargement/i);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/pas encore disponible/i));
    expect(screen.queryByRole("button", { name: /ajouter|télévers|upload/i })).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.querySelector("input")).toBeNull();
    expect(screen.getByText(/aucun fichier ne peut être choisi ni envoyé/i)).toBeVisible();
    expect(screen.getByText(/endpoint api sécurisé/i)).toBeVisible();
    expect(screen.getByText(/10 MiB/i)).toBeInTheDocument();
    expect(screen.getByText(/24M pixels/i)).toBeInTheDocument();
    expect(screen.getByText(/100 MiB/i)).toBeInTheDocument();
    expect(document.querySelector("input[type=file]")).toBeNull();
  });

  it("affiche une erreur sans succès", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 503 }));
    render(<MediaPolicySection />);
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/momentanément/i));
  });

  it("reste sans upload si la policy indique implemented sans endpoint de téléversement", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
      status: "implemented",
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
    }), { status: 200, headers: { "Content-Type": "application/json" } }));

    render(<MediaPolicySection />);
    await waitFor(() => expect(screen.getByText(/sélection de média non disponible/i)).toBeVisible());
    expect(screen.getByText(/aucun fichier ne peut être choisi ni envoyé/i)).toBeVisible();
    expect(document.querySelector("input[type=file]")).toBeNull();
    expect(screen.queryByRole("button", { name: /télévers|upload/i })).toBeNull();
  });
});
