import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import GlobalError from "./error";

describe("GlobalError", () => {
  it("affiche l’erreur réseau et permet retry/reset", () => {
    const reset = vi.fn();
    render(<GlobalError error={new Error("L’API publique est actuellement inaccessible.")} reset={reset} />);

    expect(screen.getByRole("heading", { level: 1, name: "Impossible de charger les sujets" })).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent("Impossible de joindre");
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(reset).toHaveBeenCalledOnce();
  });
});
