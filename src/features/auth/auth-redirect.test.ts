import { describe, expect, it } from "vitest";
import { safeLoginRedirect } from "./auth-redirect";

describe("safeLoginRedirect", () => {
  it("accepte uniquement une destination interne", () => {
    expect(safeLoginRedirect("/topics/1")).toBe("/topics/1");
    expect(safeLoginRedirect("https://example.com/")).toBe("/");
    expect(safeLoginRedirect("//example.com")).toBe("/");
  });
});
