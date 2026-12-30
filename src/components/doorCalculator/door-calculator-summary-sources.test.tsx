// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DoorCalculatorSummaryPanel } from "./DoorCalculatorSummaryPanel";
import type { DoorCalcSummaryResponse } from "@/lib/organization-door-calc-summary/types";

const { summaryFixture } = vi.hoisted(() => {
  const summaryFixture: DoorCalcSummaryResponse = {
    period: "all",
    appeals: {
      total: 12,
      new: 3,
      appealsWithCalculation: 6,
      appealsWithCalculationShare: 0.5,
    },
    calculations: {
      count: 8,
      sum: 240_000,
      clientThinking: 2,
      lost: 1,
      quoteToOrderShare: 0.5,
    },
    orders: {
      count: 4,
      sum: 120_000,
      inWork: 2,
      completed: 2,
      withoutCalc: 0,
    },
    documents: {
      proposalsToClients: 5,
      proposalsFromCalcShare: 0.375,
      sellerRequests: { count: 2, sum: 30_000, waiting: 1 },
      crewTasks: { count: 1, sum: 15_000, unassigned: 0, inWork: 1 },
    },
    employees: [],
    bySources: [
      { source: "site", appeals: 4, calculations: 3, orders: 2, ordersSum: 80_000 },
      { source: "none", appeals: 0, calculations: 1, orders: 0, ordersSum: 0 },
      { source: "manual", appeals: 0, calculations: 0, orders: 0, ordersSum: 0 },
    ],
  };
  return { summaryFixture };
});

vi.mock("@/lib/organization-door-calc-summary/api", () => ({
  fetchOrganizationDoorCalcSummary: vi.fn().mockResolvedValue(summaryFixture),
}));

describe("DoorCalculatorSummaryPanel bySources", () => {
  it("shows appeals funnel share and По источникам table", async () => {
    render(<DoorCalculatorSummaryPanel active reloadToken={0} />);
    const embed = await screen.findByTestId("calc-stats-embed");
    expect(embed).toHaveTextContent("50 %");
    expect(embed).toHaveTextContent("обращений дошло до просчёта");
    const table = screen.getByTestId("cd-st-src");
    expect(table).toHaveTextContent("По источникам");
    expect(table).toHaveTextContent("Сайт");
    expect(table).toHaveTextContent("Без обращения");
    expect(table).toHaveTextContent("80 000 ₽");
    expect(screen.queryByText("manual")).not.toBeInTheDocument();
  });
});