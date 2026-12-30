// @vitest-environment node
import { describe, expect, it } from "vitest";
import { doorCalculatorCabinetSectionTitle } from "@/lib/door-calculator/cabinet-section-title";

describe("doorCalculatorCabinetSectionTitle", () => {
  it("uses direction label for a single calculator category", () => {
    expect(doorCalculatorCabinetSectionTitle(["doors"])).toBe("Калькулятор дверей");
  });

  it("uses repair hub title when several directions apply", () => {
    expect(doorCalculatorCabinetSectionTitle(["doors", "tiles"])).toBe("Калькулятор ремонта");
  });
});