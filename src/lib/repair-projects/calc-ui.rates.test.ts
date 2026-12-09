import { describe, expect, it } from "vitest";
import { sayAfterCalcApplyRates } from "@/lib/repair-projects/calc-ui";

describe("sayAfterCalcApplyRates", () => {
  it("reports matches and empty state", () => {
    expect(sayAfterCalcApplyRates(2)).toContain("2 строки");
    expect(sayAfterCalcApplyRates(0)).toContain("Совпадений");
  });
});