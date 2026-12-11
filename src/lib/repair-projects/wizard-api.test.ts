// @vitest-environment node
import { describe, expect, it } from "vitest";
import { validateApiPlanAgainstNavigator } from "@/lib/repair-projects/plan-validate-contract";
import { toApiPlan } from "@/lib/repair-projects/wizard-api";
import type { RepairPlanEdits } from "@/lib/repair-projects/wizard-types";

const discountPlan: RepairPlanEdits = {
  own: { "L1-0": 500_000 },
  items: {
    "L1-0": [{ id: "pi-1", label: "Ниша", sum: 25_000 }],
  },
  conds: {
    wet_walls: {
      id: "wet_walls",
      on: true,
      value: 5,
      unit: "pct",
      off: true,
    },
    ceiling_low: {
      id: "ceiling_low",
      on: false,
      value: 10_000,
      unit: "rub",
      off: false,
    },
  },
  condsOwn: [
    {
      id: "co-rub-off",
      label: "Скидка за объём",
      on: true,
      value: 50_000,
      unit: "rub",
      off: true,
      own: true,
    },
    {
      id: "co-pct-add",
      label: "Сложный доступ",
      on: true,
      value: 3,
      unit: "pct",
      off: false,
      own: true,
    },
    {
      id: "co-pct-off",
      label: "Акция",
      on: true,
      value: 7,
      unit: "pct",
      off: true,
      own: true,
    },
  ],
  exclOff: ["Мебель заказчика"],
  exclOwn: ["Своё исключение"],
};

describe("toApiPlan navigator contract", () => {
  it("omits off from built-in conds and passes planValidate key rules", () => {
    const wire = toApiPlan(discountPlan);
    const err = validateApiPlanAgainstNavigator(wire);
    expect(err).toBeNull();

    const wet = (wire.conds as Record<string, Record<string, unknown>>).wet_walls;
    expect(wet).toEqual({ on: true, value: 5 });
    expect("off" in wet).toBe(false);
    expect("unit" in wet).toBe(false);

    const ownOff = (wire.condsOwn as Record<string, unknown>[])[0];
    expect(ownOff).toMatchObject({
      id: "co-rub-off",
      label: "Скидка за объём",
      unit: "rub",
      value: 50_000,
      on: true,
      off: true,
    });

    const ownPctOff = (wire.condsOwn as Record<string, unknown>[])[2];
    expect(ownPctOff).toMatchObject({ off: true, unit: "pct", value: 7 });
  });

  it("catalog discount id sends only on and value (wizard create / КП)", () => {
    const plan: RepairPlanEdits = {
      ...discountPlan,
      conds: {
        discount: {
          id: "discount",
          on: true,
          value: 5,
          unit: "pct",
          off: true,
        },
      },
    };
    const wire = toApiPlan(plan);
    expect(wire.conds).toEqual({ discount: { on: true, value: 5 } });
    expect(validateApiPlanAgainstNavigator(wire)).toBeNull();
  });

  it("matches patchBodyFromPlan used on detail and offer flows", () => {
    const fromDetail = toApiPlan(discountPlan);
    expect(validateApiPlanAgainstNavigator(fromDetail)).toBeNull();
    expect(Object.keys(fromDetail)).toEqual([
      "own",
      "items",
      "conds",
      "condsOwn",
      "exclOff",
      "exclOwn",
    ]);
  });
});