// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { SettlementObligation } from "@/lib/settlements-types";
import {
  defaultLedgerFilters,
  directionTotal,
  filterOpenObligations,
  oneCReconciliationSummary,
  settlementPendingSum,
  settlementConfirmedDebt,
} from "./ledger";

const row = (overrides: Partial<SettlementObligation>): SettlementObligation => ({
  id: "b1",
  orderId: "o1",
  accrualType: "bonus",
  counterpartyId: "p1",
  counterpartyName: "Alpha",
  amount: 100,
  basis: "Сертификат RC-1",
  status: "CONFIRMED",
  createdAt: "2026-10-01T10:00:00.000Z",
  ...overrides,
});

describe("oneCReconciliationSummary pending and confirmed", () => {
  it("keeps confirmed equal to open registry totals and pending from wallet pendingAmount", () => {
    const receivable = [
      row({ id: "r1", counterpartyId: "A", counterpartyName: "A", amount: 300, pendingAmount: 50 }),
      row({
        id: "r2",
        counterpartyId: "B",
        counterpartyName: "B",
        amount: 80,
        pendingAmount: 20,
        counterpartyInn: "7707083893",
      }),
      row({
        id: "r3",
        counterpartyId: "C",
        counterpartyName: "C",
        amount: 10,
        status: "CANCELLED",
        pendingAmount: 999,
      }),
    ];
    const payable = [row({ id: "p1", counterpartyId: "B", counterpartyName: "B", amount: 40 })];

    const summary = oneCReconciliationSummary(receivable, payable);
    expect(summary.totals.receivableConfirmed).toBe(380);
    expect(summary.totals.receivablePending).toBe(70);
    expect(summary.totals.payableConfirmed).toBe(40);
    expect(summary.totals.payablePending).toBe(0);
    expect(directionTotal(receivable, payable, "receivable")).toBe(380);
    expect(directionTotal(receivable, payable, "payable")).toBe(40);

    const partnerB = summary.rows.find((r) => r.counterpartyId === "B");
    expect(partnerB?.counterpartyInn).toBe("7707083893");
    expect(partnerB?.receivableConfirmed).toBe(80);
    expect(partnerB?.receivablePending).toBe(20);
    expect(partnerB?.payableConfirmed).toBe(40);

    expect(settlementPendingSum(row({ status: "CANCELLED", pendingAmount: 5 }))).toBe(0);
    expect(settlementConfirmedDebt(row({ status: "CANCELLED", amount: 5 }))).toBe(0);
  });

  it("totals row sums each column", () => {
    const receivable = [
      row({ id: "a", counterpartyId: "A", amount: 100, pendingAmount: 10 }),
      row({ id: "b", counterpartyId: "B", amount: 50, pendingAmount: 5 }),
    ];
    const { rows, totals } = oneCReconciliationSummary(receivable, []);
    const sumConfirmed = rows.reduce((n, r) => n + r.receivableConfirmed, 0);
    const sumPending = rows.reduce((n, r) => n + r.receivablePending, 0);
    expect(totals.receivableConfirmed).toBe(sumConfirmed);
    expect(totals.receivablePending).toBe(sumPending);
    const open = filterOpenObligations(receivable, { ...defaultLedgerFilters(), status: "open" });
    expect(totals.receivableConfirmed).toBe(open.reduce((n, r) => n + r.amount, 0));
  });
});