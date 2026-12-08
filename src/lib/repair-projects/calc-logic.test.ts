import { describe, expect, it } from "vitest";
import { calcLineRowSum, calcSum } from "@/lib/repair-projects/calc-logic";

describe("calc-logic", () => {
  it("calcLineRowSum rounds like server", () => {
    expect(calcLineRowSum(2.3, 100.4)).toBe(Math.round(2.3 * 100.4));
  });

  it("calcSum aggregates line rows", () => {
    const lines = [
      { k: "m" as const, qty: 2, price: 100 },
      { k: "w" as const, qty: 1, price: 500 },
    ];
    expect(calcSum(lines)).toBe(700);
    expect(calcSum(lines, "m")).toBe(200);
  });
});