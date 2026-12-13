import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const cssPath = path.join(
  import.meta.dirname,
  "../../app/admin/taxonomy/AdminTaxonomy.module.css",
);
const css = readFileSync(cssPath, "utf8");

describe("AdminTaxonomy page CSS (mobile / table scroll)", () => {
  it("keeps page and table inside viewport with scrollable table wrap", () => {
    expect(css).toMatch(/\.page\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/s);
    expect(css).toMatch(/\.page\s*\{[^}]*min-width:\s*0/s);
    expect(css).toMatch(/\.panel\s*\{[^}]*min-width:\s*0/s);
    expect(css).toMatch(/\.tableWrap\s*\{[^}]*overflow-x:\s*auto/s);
    expect(css).toMatch(/\.tableWrap\s*\{[^}]*min-width:\s*0/s);
  });

  it("uses two KPI columns on narrow screens (max-width 680px)", () => {
    expect(css).toMatch(
      /@media\s*\(max-width:\s*680px\)\s*\{[\s\S]*\.kpis\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/,
    );
  });
});