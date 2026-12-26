import { describe, expect, it } from "vitest";
import { formatMissingTrimLinksNotice } from "./copy";

describe("formatMissingTrimLinksNotice", () => {
  it("склоняет связь и глагол", () => {
    expect(formatMissingTrimLinksNotice(1)).toContain("1 связь");
    expect(formatMissingTrimLinksNotice(1)).toContain("ведёт");
    expect(formatMissingTrimLinksNotice(2)).toContain("2 связи");
    expect(formatMissingTrimLinksNotice(2)).toContain("ведут");
    expect(formatMissingTrimLinksNotice(5)).toContain("5 связей");
    expect(formatMissingTrimLinksNotice(5)).toContain("ведут");
  });
});