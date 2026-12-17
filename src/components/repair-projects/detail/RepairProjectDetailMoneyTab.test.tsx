import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { RepairProjectDetailMoneyTab } from "@/components/repair-projects/detail/RepairProjectDetailMoneyTab";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";
import { fetchRepairProjectMoney } from "@/lib/repair-projects/api";
import type { RepairProjectMoneyResponse } from "@/lib/repair-projects/money-types";

vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return { ...actual, fetchRepairProjectMoney: vi.fn() };
});

const moneyFixture: RepairProjectMoneyResponse = {
  summary: {
    plan: 120_000,
    planLabel: "Мой расчёт",
    received: null,
    receivedRemaining: null,
    spent: 3_000,
    fundAssigned: null,
    fundPaid: null,
    fundRemaining: null,
    myAssigned: 58_000,
    myPaid: 0,
    myRemainder: 58_000,
  },
  expenses: [],
  myPay: { rows: [] },
  customerPayments: [],
  fund: null,
};

describe("RepairProjectDetailMoneyTab executor sees", () => {
  beforeEach(() => {
    vi.mocked(fetchRepairProjectMoney).mockResolvedValue(moneyFixture);
  });

  it("shows rt-pay-closed and hides assigned stat cards when amount hidden", async () => {
    render(
      <RepairProjectDetailMoneyTab
        projectId="pr-money"
        detail={{
          viewer: {
            userId: "u",
            memberId: "m",
            role: "executor",
            isLead: false,
            sees: { customer: true, amount: false },
          },
          r: { ...DETAIL_FIXTURE_ACTIVE.r, state: "active" },
        }}
        onSay={() => {}}
      />,
    );
    await waitFor(() => expect(screen.getByTestId("rt-pay-closed")).toBeInTheDocument());
    expect(screen.queryByText("Назначено мне")).toBeNull();
    expect(screen.queryByText("Получено мной")).toBeNull();
    expect(screen.getByText("Мой расчёт")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Мои расходы" })).toBeInTheDocument();
  });

  it("shows my pay panel when amount visible", async () => {
    render(
      <RepairProjectDetailMoneyTab
        projectId="pr-money"
        detail={{
          viewer: {
            userId: "u",
            memberId: "m",
            role: "executor",
            isLead: false,
            sees: { customer: true, amount: true },
          },
          r: { ...DETAIL_FIXTURE_ACTIVE.r, state: "active" },
        }}
        onSay={() => {}}
      />,
    );
    await waitFor(() => expect(screen.getByText("Моя оплата")).toBeInTheDocument());
    expect(screen.queryByTestId("rt-pay-closed")).toBeNull();
    expect(screen.getByText("Назначено мне")).toBeInTheDocument();
  });
});