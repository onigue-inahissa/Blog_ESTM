import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const dynamicPages = [
  "src/app/layout.tsx",
  "src/app/page.tsx",
  "src/app/topics/new/page.tsx",
  "src/app/topics/[slug]/page.tsx",
] as const;

describe("pages sensibles à l’authentification", () => {
  it.each(dynamicPages)("déclare force-dynamic dans %s", (file) => {
    const source = readFileSync(resolve(process.cwd(), file), "utf8");
    expect(source).toMatch(/export const dynamic\s*=\s*["']force-dynamic["']/);
  });

  it("ne fournit aucun fallback membre fictif dans les surfaces dynamiques", () => {
    for (const file of dynamicPages) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source).not.toMatch(/fallback.*(?:fictif|dummy|fake)|(?:fictif|dummy|fake).*authenticated/i);
    }
  });
});
