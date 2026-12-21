// @vitest-environment node
import { describe, expect, it } from "vitest";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants/variants";
import {
  partnerOrderFixtureC2,
  partnerOrderFixtureC4,
  partnerOrderFixtureC5,
} from "@/lib/partner-orders/fixtures";
import {
  aggregateOpenOrderMoney,
  homeMainListOrders,
  homeTodayOrders,
} from "@/lib/partner-orders/home-select";

const today = new Date(2026, 11, 21);

describe("partner-orders home-select", () => {
  it("homeTodayOrders для c2 — выезды на календарный день", () => {
    const onToday = partnerOrderFixtureC2({ id: "a", visitAt: "2026-12-21T10:00:00.000Z" });
    const other = partnerOrderFixtureC2({ id: "b", visitAt: "2026-12-22T10:00:00.000Z" });
    expect(homeTodayOrders([onToday, other], CABINET_VARIANTS.c2, today)).toEqual([onToday]);
  });

  it("homeTodayOrders для c4 — до трёх открытых по updatedAt", () => {
    const items = [
      partnerOrderFixtureC4({ id: "a", updatedAt: "2026-12-20T09:00:00.000Z" }),
      partnerOrderFixtureC4({ id: "b", updatedAt: "2026-12-21T09:00:00.000Z" }),
    ];
    expect(homeTodayOrders(items, CABINET_VARIANTS.c4, today).map((x) => x.id)).toEqual(["b", "a"]);
  });

  it("homeMainListOrders фильтрует день и обрезает до трёх", () => {
    const day = new Date(2026, 11, 21);
    const rows = [
      partnerOrderFixtureC5({ id: "1", visitAt: "2026-12-21T08:00:00.000Z" }),
      partnerOrderFixtureC5({ id: "2", visitAt: "2026-12-21T12:00:00.000Z" }),
      partnerOrderFixtureC5({ id: "3", visitAt: "2026-12-22T12:00:00.000Z" }),
      partnerOrderFixtureC5({ id: "4", visitAt: "2026-12-21T14:00:00.000Z", updatedAt: "2026-12-21T15:00:00.000Z" }),
    ];
    expect(homeMainListOrders(rows, day, 3).map((x) => x.id)).toEqual(["4", "1", "2"]);
  });

  it("aggregateOpenOrderMoney суммирует только открытые", () => {
    const open = partnerOrderFixtureC2({ sumRub: 10_000, paidRub: 2_000 });
    const closed = partnerOrderFixtureC2({
      id: "closed",
      closedAt: "2026-12-20T00:00:00.000Z",
      sumRub: 99_000,
      paidRub: 99_000,
    });
    expect(aggregateOpenOrderMoney([open, closed])).toEqual({ sumRub: 10_000, paidRub: 2_000 });
  });
});