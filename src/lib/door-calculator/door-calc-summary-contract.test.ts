import { describe, expect, it } from "vitest";
import { assertDoorCalcSummaryResponse } from "@/lib/organization-door-calc-summary/contract";

describe("assertDoorCalcSummaryResponse bySources", () => {
  it("parses appeals funnel share and bySources rows", () => {
    const res = assertDoorCalcSummaryResponse({
      period: "30",
      appeals: { total: 10, new: 2, appealsWithCalculation: 4, appealsWithCalculationShare: 0.4 },
      calculations: {
        count: 5,
        sum: 100,
        clientThinking: 1,
        lost: 0,
        quoteToOrderShare: 0.2,
      },
      orders: { count: 1, sum: 50, inWork: 1, completed: 0, withoutCalc: 0 },
      documents: {
        proposalsToClients: 0,
        sellerRequests: { count: 0, sum: 0, waiting: 0 },
        crewTasks: { count: 0, sum: 0, unassigned: 0, inWork: 0 },
      },
      employees: [],
      bySources: [
        { source: "site", appeals: 3, calculations: 2, orders: 1, ordersSum: 50 },
        { source: "none", appeals: 0, calculations: 1, orders: 0, ordersSum: 0 },
      ],
    });
    expect(res.appeals.appealsWithCalculation).toBe(4);
    expect(res.appeals.appealsWithCalculationShare).toBe(0.4);
    expect(res.bySources).toHaveLength(2);
    expect(res.bySources[0]).toMatchObject({
      source: "site",
      appeals: 3,
      calculations: 2,
      orders: 1,
      ordersSum: 50,
    });
  });
});