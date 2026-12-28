import { describe, expect, it, vi } from "vitest";
import { OperationKeyManager, createUuid } from "./operation-key";

describe("OperationKeyManager", () => {
  it("réutilise la clé pour le même payload", () => {
    const uuid = vi.fn().mockReturnValueOnce("11111111-1111-4111-8111-111111111111");
    const manager = new OperationKeyManager(uuid);
    const payload = { title: "Sujet", body: "Texte", category_id: 2 };

    expect(manager.keyFor(payload)).toBe(manager.keyFor(payload));
    expect(uuid).toHaveBeenCalledTimes(1);
  });

  it("crée une nouvelle clé quand le payload change", () => {
    const uuids = [
      "11111111-1111-4111-8111-111111111111",
      "22222222-2222-4222-8222-222222222222",
    ];
    const manager = new OperationKeyManager(() => uuids.shift()!);

    const first = manager.keyFor({ body: "Première version", parent_id: null });
    const second = manager.keyFor({ body: "Version corrigée", parent_id: null });
    expect(first).not.toBe(second);
  });

  it("crée une nouvelle clé pour une nouvelle création explicite", () => {
    const uuids = [
      "11111111-1111-4111-8111-111111111111",
      "22222222-2222-4222-8222-222222222222",
    ];
    const manager = new OperationKeyManager(() => uuids.shift()!);
    manager.keyFor({ body: "Ancien brouillon" });
    manager.reset();
    expect(manager.keyFor({ body: "Nouveau brouillon" })).toBe(
      "22222222-2222-4222-8222-222222222222",
    );
  });

  it("produit un UUID utilisable", () => {
    expect(createUuid()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });
});
