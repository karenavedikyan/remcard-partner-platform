import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(path.join(__dirname, "PartnerSearchResultCard.module.css"), "utf8");

/** Cover band removed in partner profile redesign; legacy cover rules may remain for reference CSS only. */
describe("PartnerSearchResultCard P19a cover band removed", () => {
  it("uses pc-card shell without requiring modalResultCover in the component tree", () => {
    expect(css).toContain(".pcCard");
    expect(css).toContain(".pcHead");
  });
});