import { describe, expect, it } from "vitest";
import {
  doorPurchasesDeskFilterItems,
  doorPurchasesDeskStatusFilterCount,
} from "@/lib/organization-door-purchases/desk-logic";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";

const base = (id: string, status: OrganizationDoorPurchaseListItem["status"], seller = ""): OrganizationDoorPurchaseListItem => ({
  id,
  quoteId: "q1",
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
  ];

  it("filters by status and seller", () => {
    expect(doorPurchasesDeskFilterItems(items, "active", "").map((x) => x.id)).toEqual(["1"]);
    expect(doorPurchasesDeskFilterItems(items, "all", "Оптовик").map((x) => x.id)).toEqual(["1", "2"]);
  });

  it("counts status filters", () => {
    expect(doorPurchasesDeskStatusFilterCount(items, "received")).toBe(1);
    expect(doorPurchasesDeskStatusFilterCount(items, "off")).toBe(1);
  });
});