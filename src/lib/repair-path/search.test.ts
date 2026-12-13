import { describe, expect, it } from "vitest";
import { normRepairPathSearch, repairPathSearchHit } from "./search";

describe("repair-path search", () => {
  it("normalizes ё and case", () => {
    expect(normRepairPathSearch("  ПлИтЁчник ")).toBe("плитечник");
  });

  it("matches word starts, not substrings inside words", () => {
    expect(repairPathSearchHit("плиточник кафель", "плит")).toBe(true);
    expect(repairPathSearchHit("утеплитель", "плит")).toBe(false);
  });
});