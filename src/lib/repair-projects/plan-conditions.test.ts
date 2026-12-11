// @vitest-environment node
import { describe, expect, it } from "vitest";
import { validateApiPlanAgainstNavigator } from "@/lib/repair-projects/plan-validate-contract";
import {
  wizardCondRows,
  wizardCondSum,
  wizardDisplayTotal,
} from "@/lib/repair-projects/plan-conditions";
import { toApiPlan } from "@/lib/repair-projects/wizard-api";
import type { RepairEstimateResponse, RepairPlanEdits } from "@/lib/repair-projects/wizard-types";

const basePlan: RepairPlanEdits = {
  own: {},
  items: {},
  conds: {},
  condsOwn: [],
  exclOff: [],
  exclOwn: [],
};

function discountEstimate(overrides?: Partial<RepairEstimateResponse>): RepairEstimateResponse {
  return {
    total: 1_147_500,
    works: 687_500,
    stageDelta: 0,
    condSum: 0,
    displayTotal: 1_147_500,
    condRows: [
      {
        id: "discount",
        label: "Скидка заказчику",
        hint: "5 % от стоимости",
        unit: "pct",
        value: 5,
        off: true,
        on: false,
        sum: 0,
        would: -57_375,
      },
    ],
  } as RepairEstimateResponse;
}

describe("wizard discount conditions", () => {
  it("shows negative sum and lowers total when discount is enabled", () => {
    const estimate = discountEstimate();
    const plan: RepairPlanEdits = {
      ...basePlan,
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
    const row = wizardCondRows(estimate, plan).find((c) => c.id === "discount")!;
    expect(row.sum).toBe(-57_375);
    expect(wizardCondSum(estimate, plan)).toBe(-57_375);
    expect(wizardDisplayTotal(estimate, plan)).toBe(1_090_125);
  });

  it("keeps catalog off when plan patch omits off (stale API plan echo)", () => {
    const estimate = discountEstimate();
    const plan: RepairPlanEdits = {
      ...basePlan,
      conds: {
        discount: { id: "discount", on: true, value: 5, unit: "pct" },
      },
    };
    const row = wizardCondRows(estimate, plan).find((c) => c.id === "discount")!;
    expect(row.off).toBe(true);
    expect(row.sum).toBe(-57_375);
  });

  it("enabled discount -> toApiPlan passes navigator validator (create / КП)", () => {
    const plan: RepairPlanEdits = {
      ...basePlan,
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
});