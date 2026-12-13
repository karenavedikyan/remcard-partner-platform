import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const cssPath = join(dirname(fileURLToPath(import.meta.url)), "repair-path.global.css");
const css = readFileSync(cssPath, "utf8");

describe("repair-path own variant field @390px", () => {
  it("matches prototype role-map.css: row layout and 44px field, no 680px column override", () => {
    expect(css).not.toMatch(
      /@media \(max-width: 680px\)[\s\S]*\.rm-own-row\s*\{[^}]*flex-direction:\s*column/,
    );
    expect(css).toMatch(/\.rm-own input\s*\{[^}]*min-height:\s*44px/);
    expect(css).not.toMatch(/\.rm-own-row button\s*\{[^}]*width:\s*100%/);
  });
});