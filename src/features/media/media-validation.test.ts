import { describe, expect, it } from "vitest";
import { mediaErrorFromStatus, mediaErrorMessage } from "./media-validation";

describe("helpers de validation média futurs", () => {
  it.each([
    [413, "payload-too-large"],
    [415, "unsupported-media"],
    [422, "invalid"],
    [429, "rate-limited"],
  ] as const)("mappe %i vers %s", (status, error) => {
    expect(mediaErrorFromStatus(status)).toBe(error);
  });

  it("ne produit aucun succès pour le réseau", () => {
    expect(mediaErrorFromStatus(503)).toBeNull();
    expect(mediaErrorMessage("network")).toMatch(/joindre/i);
  });
});
