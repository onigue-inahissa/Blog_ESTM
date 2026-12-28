import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { demoTopics } from "@/data/demo-content";
import { TopicCard } from "./topic-card";

describe("TopicCard", () => {
  it.each([
    [0, "0 commentaire"],
    [1, "1 commentaire"],
    [2, "2 commentaires"],
  ])("affiche correctement %i commentaires", (commentCount, label) => {
    render(<TopicCard topic={{ ...demoTopics[0], commentCount }} />);

    expect(screen.getByText(new RegExp(label, "i"))).toBeInTheDocument();
  });

  it("n’affiche pas zéro lorsque le compteur est indisponible", () => {
    render(<TopicCard topic={{ ...demoTopics[0], commentCount: null }} />);

    expect(screen.getByText(/Nombre de commentaires indisponible/i)).toBeInTheDocument();
    expect(screen.queryByText(/0 commentaire/i)).not.toBeInTheDocument();
  });
});
