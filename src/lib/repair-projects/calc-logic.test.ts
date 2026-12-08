import { describe, expect, it } from "vitest";
import {
  applyLineFieldPatch,
  calcSum,
  parseCalcDecimal,
  sayAfterCalcVersion,
} from "@/lib/repair-projects/calc-logic";
import type { RepairProjectCalcDto } from "@/lib/repair-projects/calc-types";

describe("calc-logic", () => {
  it("parseCalcDecimal accepts comma and dot", () => {
    expect(parseCalcDecimal("12,5")).toBe(12.5);
    expect(parseCalcDecimal("3.14")).toBe(3.14);
    expect(parseCalcDecimal("")).toBe(0);
  });

  it("calcSum matches server rounding", () => {
    const lines = [
      { k: "m" as const, qty: 2.3, price: 100.4 },
      { k: "w" as const, qty: 1, price: 500 },
    ];
    expect(calcSum(lines)).toBe(Math.round(2.3 * 100.4) + 500);
    expect(calcSum(lines, "m")).toBe(Math.round(2.3 * 100.4));
  });

  it("applyLineFieldPatch updates over by template index", () => {
    const calc: RepairProjectCalcDto = {
      id: "c1",
      stageL1Id: "st1",
      workId: "w1",
      calcId: "electrical",
      title: "Электрика",
      source: "own",
      replaced: false,
      version: 1,
      status: "draft",
      show: true,
      customerComment: null,
      inputs: {},
      over: {},
      extra: [],
      lines: [
        { k: "m", name: "Кабель", unit: "м", base: 10, basePrice: 50, qty: 10, price: 50, n: 0 },
      ],
      sums: { total: 500, work: 0, material: 500 },
      createdAt: "",
      updatedAt: "",
    };
    const patch = applyLineFieldPatch(calc, 0, "qty", 12);
    expect(patch.over["0"]).toEqual({ qty: 12 });
  });

  it("sayAfterCalcVersion matches prototype wording", () => {
    expect(sayAfterCalcVersion(2, 3)).toBe(
      "Сохранена версия 2. Сейчас вы работаете с версией 3.",
    );
  });
});