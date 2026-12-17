import { describe, expect, it } from "vitest";
import {
  mergeSettlementPeriodResponses,
  reconciliationPresets,
  settlementPeriodNetBalance,
  validateReconciliationPeriod,
  type SettlementPeriodResponse,
} from "./period";

function periodChunk(
  receivableClosing: number,
  payableClosing: number,
  events: SettlementPeriodResponse["events"],
  counterpartyId: string,
): SettlementPeriodResponse {
  const flow = (closing: number) => ({
    opening: 0,
    obligations: closing,
    payments: 0,
    cancellations: 0,
    closing,
  });
  return {
    from: "2026-10-01",
    to: "2026-10-14",
    receivable: flow(receivableClosing),
    payable: flow(payableClosing),
    byCounterparty: [
      {
        counterpartyId,
        counterpartyName: counterpartyId,
        receivable: flow(receivableClosing),
        payable: flow(payableClosing),
      },
    ],
    events,
    excluded: { count: 0, reasons: [] },
  };
}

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

  it("merges branch period responses with cent-precise sums and event order", () => {
    const a = periodChunk(
      10.1,
      1.01,
      [
        {
          obligationId: "b1",
          orderId: "o1",
          counterpartyId: "c1",
          counterpartyName: "C1",
          direction: "receivable",
          type: "obligation",
          at: "2026-10-05T10:00:00.000Z",
          amount: 10.1,
        },
      ],
      "c1",
    );
    const b = periodChunk(
      0.4,
      2.22,
      [
        {
          obligationId: "b2",
          orderId: "o2",
          counterpartyId: "c2",
          counterpartyName: "C2",
          direction: "payable",
          type: "payment",
          at: "2026-10-06T12:00:00.000Z",
          amount: 2.22,
        },
        {
          obligationId: "b3",
          orderId: "o3",
          counterpartyId: "c1",
          counterpartyName: "C1",
          direction: "receivable",
          type: "obligation",
          at: "2026-10-04T08:00:00.000Z",
          amount: 0.4,
        },
      ],
      "c2",
    );
    const merged = mergeSettlementPeriodResponses([a, b]);
    expect(merged.receivable.closing).toBe(10.5);
    expect(merged.payable.closing).toBe(3.23);
    expect(merged.byCounterparty).toHaveLength(2);
    expect(merged.events.map((e) => e.obligationId)).toEqual(["b2", "b1", "b3"]);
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