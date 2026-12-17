import { describe, expect, it } from "vitest";
import {
  reconciliationPresets,
  settlementPeriodNetBalance,
  validateReconciliationPeriod,
} from "./period";

describe("settlement period reconciliation helpers", () => {
  it("validates reconciliation period with prototype copy", () => {
    expect(validateReconciliationPeriod("", "2026-10-01")).toMatch(/обе даты/i);
    expect(validateReconciliationPeriod("2026-10-20", "2026-10-01")).toMatch(/обе даты/i);
    expect(validateReconciliationPeriod("2026-10-01", "2026-10-14")).toBeNull();
  });

  it("computes net balance like prototype netBalance", () => {
    const positive = settlementPeriodNetBalance(110, 40, true);
    expect(positive.net).toBe(70);
    expect(positive.tone).toBe("in");
    expect(positive.text).toMatch(/Партнёры должны вам/);
    expect(positive.short).toMatch(/Вам должны/);

    const negative = settlementPeriodNetBalance(10, 25, false);
    expect(negative.net).toBe(-15);
    expect(negative.tone).toBe("out");
    expect(negative.text).toMatch(/Вы должны партнёру/);

    const zero = settlementPeriodNetBalance(5, 5);
    expect(zero.tone).toBe("zero");
    expect(zero.text).toMatch(/в расчёте/);
  });

  it("builds month presets for fixed demo day", () => {
    const presets = reconciliationPresets("2026-10-14");
    expect(presets.find(([id]) => id === "month")?.[2]).toEqual({
      from: "2026-10-01",
      to: "2026-10-14",
    });
    expect(presets.find(([id]) => id === "prev")?.[2]).toEqual({
      from: "2026-09-01",
      to: "2026-09-30",
    });
  });
});