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
  "src/components/repair-projects/purchases/MaterialRequestReplyForm.tsx",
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

  it("scopes kp tokens and container queries on public sheet and reply form", () => {
    expect(css).toMatch(/\.rt-mr-sheet\.panel\.stack\{[^}]*--kp-ink:var\(--ink\)/);
    expect(css).toMatch(/\.rt-mr-sheet \.rt-kp-logo:not\(\.is-file\)\{background:var\(--kp-ink\);color:var\(--surface\)/);
    expect(css).not.toMatch(/\.rt-worker-public[^{]*\{[^}]*--ink:var\(--text\)/);
    expect(css).toMatch(/container-name:rt-mr-sheet-host/);
    expect(css).toMatch(/@container rt-mr-form-host \(max-width:640px\)\{\.rt-mr-fields\{grid-template-columns:minmax\(0,1fr\)\}/);
  });

  it("keeps public sheet qty on one line and page title number tied to №", () => {
    expect(css).toMatch(
      /\.rt-mr-sheet \.rt-req-table tr:not\(\.rt-req-group\) td:last-child\{[^}]*white-space:nowrap/,
    );
    const viewPath = join(
      process.cwd(),
      "src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx",
    );
    const view = readFileSync(viewPath, "utf8");
    expect(view).toMatch(/Заявка на материалы №\{"\\u00a0"\}/);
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