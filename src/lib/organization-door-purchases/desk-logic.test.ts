import { describe, expect, it } from "vitest";
import {
  DOOR_PURCHASE_SELLER_FILTER_UNSET,
  doorPurchaseDeskBuyWhoLabel,
  doorPurchaseDeskCardHeadTitle,
  doorPurchaseLinesCountLabel,
  doorPurchasesDeskFilterItems,
  doorPurchasesDeskPresentStatuses,
  doorPurchasesDeskSellerFilterKeys,
  doorPurchasesDeskStatusFilterCount,
} from "@/lib/organization-door-purchases/desk-logic";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";

const base = (
  id: string,
  status: OrganizationDoorPurchaseListItem["status"],
  seller = "",
): OrganizationDoorPurchaseListItem => ({
  id,
  quoteId: "q1",
  quoteIds: ["q1"],
  orderNo: null,
  client: "Клиент",
  seller,
  status,
  title: "Двери",
  lines: [{ k: "box", name: "Короб", unit: "шт", qty: 1, est: 100 }],
  total: 100,
  date: "2026-01-01",
  token: null,
  answer: null,
  invoice: null,
});

describe("doorPurchasesDeskFilterItems", () => {
  const items = [
    base("1", "sent", "Оптовик"),
    base("2", "received", "Оптовик"),
    base("3", "off", "Другой"),
    base("4", "draft", ""),
  ];

  it("filters by status and seller", () => {
    expect(doorPurchasesDeskFilterItems(items, "sent", "").map((x) => x.id)).toEqual(["1"]);
    expect(doorPurchasesDeskFilterItems(items, "all", "Оптовик").map((x) => x.id)).toEqual([
      "1",
      "2",
    ]);
    expect(doorPurchasesDeskFilterItems(items, "draft", DOOR_PURCHASE_SELLER_FILTER_UNSET).map((x) => x.id)).toEqual([
      "4",
    ]);
  });

  it("lists seller keys and statuses for seller", () => {
    expect(doorPurchasesDeskSellerFilterKeys(items)).toEqual([
      "Другой",
      "Оптовик",
      DOOR_PURCHASE_SELLER_FILTER_UNSET,
    ]);
    expect(doorPurchasesDeskPresentStatuses(items.filter((x) => x.seller === "Оптовик"))).toEqual([
      "sent",
      "received",
    ]);
  });

  it("counts status filters for seller scope", () => {
    expect(doorPurchasesDeskStatusFilterCount(items, "received", "")).toBe(1);
    expect(doorPurchasesDeskStatusFilterCount(items, "off", "")).toBe(1);
    expect(doorPurchasesDeskStatusFilterCount(items, "all", "Оптовик")).toBe(2);
  });

  it("pluralizes line count and card title", () => {
    expect(doorPurchaseLinesCountLabel(1)).toBe("1 позиция");
    expect(doorPurchaseLinesCountLabel(2)).toBe("2 позиции");
    expect(doorPurchaseLinesCountLabel(5)).toBe("5 позиций");
    expect(doorPurchaseDeskCardHeadTitle(base("x", "draft", ""))).toBe(
      "Заявка · продавец не указан",
    );
    expect(doorPurchaseDeskCardHeadTitle(base("x", "draft", "Оптовик"))).toBe("Заявка · Оптовик");
  });

  it("buyWho: several orders with numbers", () => {
    const quotes = new Map<string, OrganizationDoorQuoteListItem>([
      [
        "qa",
        {
          id: "qa",
          client: "Иван",
          phone: "",
          title: "",
          meta: "",
          total: 0,
          noCalc: false,
          status: "order",
          orderNo: 5,
          createdAt: "",
          updatedAt: "",
        },
      ],
      [
        "qb",
        {
          id: "qb",
          client: "Пётр",
          phone: "",
          title: "",
          meta: "",
          total: 0,
          noCalc: false,
          status: "order",
          orderNo: 7,
          createdAt: "",
          updatedAt: "",
        },
      ],
    ]);
    const item = {
      ...base("m", "draft"),
      quoteId: null,
      quoteIds: ["qa", "qb"],
    };
    expect(doorPurchaseDeskBuyWhoLabel(item, quotes)).toBe("заказы № 5, № 7");
  });

  it("buyWho: single quote via quoteIds when quoteId null", () => {
    const quotes = new Map<string, OrganizationDoorQuoteListItem>([
      [
        "q1",
        {
          id: "q1",
          client: "Мария",
          phone: "",
          title: "",
          meta: "",
          total: 0,
          noCalc: false,
          status: "order",
          orderNo: 12,
          createdAt: "",
          updatedAt: "",
        },
      ],
    ]);
    const item = { ...base("m", "draft"), quoteId: null, quoteIds: ["q1"] };
    expect(doorPurchaseDeskBuyWhoLabel(item, quotes)).toBe("заказ № 12 · Мария");
  });
});