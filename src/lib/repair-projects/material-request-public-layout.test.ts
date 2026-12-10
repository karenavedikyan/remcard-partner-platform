// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const CSS_PATH = join(
  process.cwd(),
  "src/components/repair-projects/repair-projects.global.css",
);
const VIEW_PATH = join(
  process.cwd(),
  "src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx",
);

describe("material request public page layout CSS", () => {
  const css = readFileSync(CSS_PATH, "utf8");
  const view = readFileSync(VIEW_PATH, "utf8");

  it("keeps reply rows stacked with a fields grid (no single-line 4-column row)", () => {
    expect(css).toMatch(/\.rt-mr-fields\{[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
    expect(css).not.toMatch(
      /\.rt-mr-row\{[^}]*grid-template-columns:minmax\(0,1\.4fr\) repeat\(3,minmax\(0,1fr\)\)/,
    );
  });

  it("aligns specialist sheet to start and tightens definition list pairs", () => {
    expect(css).toMatch(/\.rt-mr-public-grid\{[^}]*align-items:start/);
    expect(css).toMatch(/\.rt-mr-dl>div\{[^}]*grid-template-columns:minmax\(100px,9rem\) minmax\(0,1fr\)/);
  });

  it("marks reply price and stock as shared .field controls", () => {
    expect(view).toMatch(/className="field rt-mr-price"/);
    expect(view).toMatch(/className="field rt-mr-stock"/);
    expect(view).toMatch(/className="rt-mr-fields"/);
  });
});