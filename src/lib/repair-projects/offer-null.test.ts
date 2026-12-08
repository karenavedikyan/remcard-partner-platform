import { describe, expect, it } from "vitest";
import { offerStr, offerTrimmed } from "@/lib/repair-projects/offer-null";

describe("offer-null", () => {
  it("offerStr coalesces null and undefined", () => {
    expect(offerStr(null)).toBe("");
    expect(offerStr(undefined)).toBe("");
    expect(offerStr("a")).toBe("a");
  });

  it("offerTrimmed trims safely", () => {
    expect(offerTrimmed(null)).toBe("");
    expect(offerTrimmed("  x  ")).toBe("x");
  });
});