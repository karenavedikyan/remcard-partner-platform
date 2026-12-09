import { describe, expect, it } from "vitest";
import {
  executorMoneyStatCards,
  myPayStatusLabel,
  parseMoneyInput,
} from "@/lib/repair-projects/money-logic";
import type { RepairProjectMoneyResponse } from "@/lib/repair-projects/money-types";

const execMoney: RepairProjectMoneyResponse = {
  disclaimer: "",
  summary: {
    plan: null,
    planLabel: "Мой расчёт",
    received: null,
    receivedRemaining: null,
    spent: 100,
    fundAssigned: null,
    fundPaid: null,
    fundRemaining: null,
    myAssigned: 10_000,
    myPaid: 2_000,
    myRemainder: 8_000,
  },
  expenses: [],
  myPay: { rows: [], totals: { assigned: 0, paid: 0, remainder: 0 } },
};

describe("money-logic", () => {
  it("builds executor stat cards", () => {
    const cards = executorMoneyStatCards(execMoney);
    expect(cards).toHaveLength(4);
    expect(cards[2]?.hint).toContain("осталось");
  });

  it("labels pay status", () => {
    expect(myPayStatusLabel(10_000, 10_000)).toBe("Выплачено");
    expect(myPayStatusLabel(10_000, 1)).toBe("Выплачено частично");
  });

  it("parses fund input", () => {
    expect(parseMoneyInput("12 500")).toBe(12_500);
    expect(parseMoneyInput("-1")).toBe(0);
  });
});