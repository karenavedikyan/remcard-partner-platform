import { describe, expect, it } from "vitest";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import { doorPurchaseDeskListApplyToolsFilters } from "./desk-list-filters";
import type { OrganizationDoorPurchaseListItem } from "./types";

const item = {
  id: "p1",
  quoteId: null,
  quoteIds: ["a", "b"],
  orderNo: null,
  client: "",
  seller: "Склад",
  title: "Сборная заявка · 2 заказа",
  date: "2026-12-30T10:00:00.000Z",
} as unknown as OrganizationDoorPurchaseListItem;

const quotesById = new Map(
  [
    ["a", 5],
    ["b", 7],
  ].map(([id, orderNo]) => [
    id as string,
    { id, orderNo, client: "" } as unknown as OrganizationDoorQuoteListItem,
  ]),
);

describe("поиск закупки по номеру заказа", () => {
  it("находит сборную заявку по номеру любого из заказов", () => {
    const found = doorPurchaseDeskListApplyToolsFilters([item], {
      query: "№ 7",
      period: "all",
      quotesById,
    });
    expect(found).toHaveLength(1);
  });
});
