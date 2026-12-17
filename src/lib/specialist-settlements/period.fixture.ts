import type { SettlementPeriodResponse } from "./period";

/** Acceptance fixture: server period reconciliation payload. */
export function settlementPeriodAcceptanceFixture(): SettlementPeriodResponse {
  return {
    from: "2026-10-01",
    to: "2026-10-14",
    receivable: {
      opening: 50,
      obligations: 100,
      payments: 30,
      cancellations: 10,
      closing: 110,
    },
    payable: {
      opening: 20,
      obligations: 40,
      payments: 15,
      cancellations: 5,
      closing: 40,
    },
    byCounterparty: [
      {
        counterpartyId: "store-1",
        counterpartyName: "Alpha Shop",
        receivable: {
          opening: 50,
          obligations: 100,
          payments: 30,
          cancellations: 10,
          closing: 110,
        },
        payable: {
          opening: 0,
          obligations: 0,
          payments: 0,
          cancellations: 0,
          closing: 0,
        },
      },
      {
        counterpartyId: "pro-1",
        counterpartyName: "Beta Pro",
        receivable: {
          opening: 0,
          obligations: 0,
          payments: 0,
          cancellations: 0,
          closing: 0,
        },
        payable: {
          opening: 20,
          obligations: 40,
          payments: 15,
          cancellations: 5,
          closing: 40,
        },
      },
    ],
    events: [
      {
        obligationId: "b1",
        orderId: "o1",
        counterpartyId: "store-1",
        counterpartyName: "Alpha Shop",
        direction: "receivable",
        type: "obligation",
        at: "2026-10-05T10:00:00.000Z",
        amount: 100,
      },
      {
        obligationId: "b2",
        orderId: "o2",
        counterpartyId: "pro-1",
        counterpartyName: "Beta Pro",
        direction: "payable",
        type: "payment",
        at: "2026-10-06T12:00:00.000Z",
        amount: 15,
      },
    ],
    excluded: { count: 0, reasons: [] },
  };
}