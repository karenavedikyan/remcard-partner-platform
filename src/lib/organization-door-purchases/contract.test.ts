import { describe, expect, it } from "vitest";
import {
  assertOrganizationDoorPurchaseSaveResponse,
  assertOrganizationDoorPurchasesListResponse,
} from "@/lib/organization-door-purchases/contract";

describe("organization door-purchases contract", () => {
  it("asserts save response", () => {
    const res = assertOrganizationDoorPurchaseSaveResponse({
      item: {
        id: "dp-1",
        quoteId: "dq-1",
        quoteIds: ["dq-1"],
        orderNo: null,
        client: "Клиент",
        seller: "Опт",
        status: "sent",
        title: "Двери",
        lines: [{ k: "box", name: "Короб", unit: "шт", qty: 2, est: 100 }],
        total: 200,
        date: "2026-01-01",
        token: "tok",
        answer: null,
        invoice: null,
      },
    });
    expect(res.item.id).toBe("dp-1");
  });

  it("asserts list with quoteId null (blank and merged purchases)", () => {
    const res = assertOrganizationDoorPurchasesListResponse({
      items: [
        {
          id: "dp-blank",
          quoteId: null,
          quoteIds: [],
          orderNo: null,
          client: "",
          seller: "Поставщик",
          status: "draft",
          title: "Сборная заявка",
          lines: [{ k: "m1", name: "Позиция", unit: "шт", qty: 1, est: null }],
          total: null,
          date: "2026-01-01",
          token: null,
          answer: null,
          invoice: null,
        },
        {
          id: "dp-merge",
          quoteId: null,
          quoteIds: ["dq-a", "dq-b"],
          orderNo: null,
          client: "Клиент",
          seller: "Поставщик",
          status: "draft",
          title: "Сборная заявка · 2 заказа",
          lines: [
            {
              k: "m1",
              name: "Позиция",
              unit: "шт",
              qty: 5,
              est: null,
              parts: [
                { quoteId: "dq-a", qty: 2 },
                { quoteId: "dq-b", qty: 3 },
              ],
            },
          ],
          total: null,
          date: "2026-01-02",
          token: null,
          answer: null,
          invoice: null,
        },
      ],
    });
    expect(res.items[0]!.quoteId).toBeNull();
    expect(res.items[1]!.quoteIds).toEqual(["dq-a", "dq-b"]);
  });
});