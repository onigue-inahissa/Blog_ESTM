import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import TopicError from "./error";

describe("TopicError", () => {
  it.each([
    ["Le paramètre demandé est invalide.", "paramètre demandé est invalide"],
    ["Le service limite actuellement les demandes.", "Trop de demandes"],
    ["Le service public rencontre une erreur interne.", "erreur interne"],
    ["Le service public est momentanément inaccessible depuis sa passerelle.", "passerelle"],
    ["Le service public est momentanément indisponible.", "momentanément indisponible"],
  ])("affiche un état distinct pour %s", (message, expected) => {
    render(<TopicError error={new Error(message)} reset={vi.fn()} />);
    expect(screen.getByRole("alert")).toHaveTextContent(expected);
  });

  it("affiche l’erreur réseau distinctement", () => {
    render(<TopicError error={new Error("L’API publique est actuellement inaccessible.")} reset={vi.fn()} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Impossible de joindre");
  });

  it("appelle reset lors du retry", () => {
    const reset = vi.fn();
    render(<TopicError error={new Error("L’API publique est actuellement inaccessible.")} reset={reset} />);
    screen.getByRole("button", { name: "Réessayer" }).click();
    expect(reset).toHaveBeenCalledOnce();
  });
});
