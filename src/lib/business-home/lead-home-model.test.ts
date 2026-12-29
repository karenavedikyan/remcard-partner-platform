// @vitest-environment node
import { describe, expect, it } from "vitest";
import { COMPANY_DESKTOP_NAV, STORE_DESKTOP_NAV } from "@/lib/business-nav/sections";
import { buildLeadHomeSections } from "@/lib/business-home/lead-home-model";

describe("buildLeadHomeSections", () => {
  it("orders store tiles without projects and omits order/request chips", () => {
    const { tiles, rest } = buildLeadHomeSections({
      partnerType: "STORE",
      visibleNav: STORE_DESKTOP_NAV,
      metricsPrimary: { state: "ok", value: 2 },
      tileMetrics: {
        activeProjects: null,
        catalogPositions: 12,
        appeals: [],
        appealsListComplete: true,
        materialRequestsNewCount: null,
        siteClientLeadsNewCount: null,
      },
    });
    expect(tiles.map((t) => t.key)).toEqual(["clients", "goods", "wallet"]);
    expect(tiles.find((t) => t.key === "wallet")?.value).toBe("2");
    expect(tiles.find((t) => t.key === "goods")?.value).toBe("12");
    expect(rest.map((r) => r.key)).toEqual([
      "scanner",
      "recommendations",
      "partners",
      "calc",
      "profile",
    ]);
  });

  it("shows company projects count and clients fresh figure", () => {
    const { tiles } = buildLeadHomeSections({
      partnerType: "COMPANY",
      visibleNav: COMPANY_DESKTOP_NAV,
      metricsPrimary: { state: "empty" },
      tileMetrics: {
        activeProjects: 3,
        catalogPositions: null,
        appeals: [
          { id: "a", fresh: true, stageId: "sys_new" } as never,
          { id: "b", fresh: false, stageId: "sys_work" } as never,
        ],
        appealsListComplete: true,
        appealsFreshCount: 1,
        materialRequestsNewCount: null,
        siteClientLeadsNewCount: null,
      },
    });
    expect(tiles.map((t) => t.key)).toEqual(["routes", "clients", "goods", "wallet"]);
    expect(tiles.find((t) => t.key === "routes")?.value).toBe("3");
    expect(tiles.find((t) => t.key === "clients")?.value).toBe("1");
  });

  it("shows freshCount on clients tile when the appeals list has another page", () => {
    const { tiles } = buildLeadHomeSections({
      partnerType: "STORE",
      visibleNav: STORE_DESKTOP_NAV,
      metricsPrimary: { state: "empty" },
      tileMetrics: {
        activeProjects: null,
        catalogPositions: null,
        appeals: null,
        appealsListComplete: false,
        appealsFreshCount: 3,
        materialRequestsNewCount: null,
        siteClientLeadsNewCount: null,
      },
    });
    expect(tiles.find((t) => t.key === "clients")?.value).toBe("3");
  });

  it("omits «в работе» on clients tile when the appeals list has another page and freshCount is zero", () => {
    const { tiles } = buildLeadHomeSections({
      partnerType: "STORE",
      visibleNav: STORE_DESKTOP_NAV,
      metricsPrimary: { state: "empty" },
      tileMetrics: {
        activeProjects: null,
        catalogPositions: null,
        appeals: [{ id: "a", fresh: false, stageId: "sys_work" } as never],
        appealsListComplete: false,
        appealsFreshCount: 0,
        materialRequestsNewCount: null,
        siteClientLeadsNewCount: null,
      },
    });
    expect(tiles.find((t) => t.key === "clients")?.value).toBeUndefined();
  });

  it("company clients tile links to requests when there are new site leads", () => {
    const { tiles } = buildLeadHomeSections({
      partnerType: "COMPANY",
      visibleNav: COMPANY_DESKTOP_NAV,
      metricsPrimary: { state: "empty" },
      tileMetrics: {
        activeProjects: null,
        catalogPositions: null,
        appeals: [],
        appealsListComplete: true,
        materialRequestsNewCount: null,
        siteClientLeadsNewCount: 1,
      },
    });
    expect(tiles.find((t) => t.key === "clients")?.href).toBe("/clients?desk=requests");
  });

  it("store clients tile links to requests when there are new material requests", () => {
    const { tiles } = buildLeadHomeSections({
      partnerType: "STORE",
      visibleNav: STORE_DESKTOP_NAV,
      metricsPrimary: { state: "empty" },
      tileMetrics: {
        activeProjects: null,
        catalogPositions: null,
        appeals: [],
        appealsListComplete: true,
        materialRequestsNewCount: 2,
        siteClientLeadsNewCount: null,
      },
    });
    expect(tiles.find((t) => t.key === "clients")?.href).toBe("/clients?desk=requests");
  });

  it("uses catalog live count only for the goods tile caption", () => {
    const { tiles } = buildLeadHomeSections({
      partnerType: "STORE",
      visibleNav: STORE_DESKTOP_NAV,
      metricsPrimary: { state: "empty" },
      tileMetrics: {
        activeProjects: null,
        catalogPositions: 7,
        appeals: [],
        appealsListComplete: true,
        materialRequestsNewCount: null,
        siteClientLeadsNewCount: null,
      },
    });
    const goods = tiles.find((t) => t.key === "goods");
    expect(goods?.value).toBe("7");
    expect(goods?.unit).toBe("товаров на сайте");
  });

  it("pluralizes goods and wallet tile units", () => {
    const base = {
      partnerType: "STORE" as const,
      visibleNav: STORE_DESKTOP_NAV,
      appeals: [] as never[],
      appealsListComplete: true,
      activeProjects: null,
      materialRequestsNewCount: null as number | null,
      siteClientLeadsNewCount: null as number | null,
    };
    const oneGoods = buildLeadHomeSections({
      ...base,
      metricsPrimary: { state: "empty" },
      tileMetrics: { ...base, catalogPositions: 1 },
    }).tiles.find((t) => t.key === "goods");
    expect(oneGoods?.unit).toBe("товар на сайте");

    const twoGoods = buildLeadHomeSections({
      ...base,
      metricsPrimary: { state: "empty" },
      tileMetrics: { ...base, catalogPositions: 2 },
    }).tiles.find((t) => t.key === "goods");
    expect(twoGoods?.unit).toBe("товара на сайте");

    const fiveGoods = buildLeadHomeSections({
      ...base,
      metricsPrimary: { state: "empty" },
      tileMetrics: { ...base, catalogPositions: 5 },
    }).tiles.find((t) => t.key === "goods");
    expect(fiveGoods?.unit).toBe("товаров на сайте");

    const oneSale = buildLeadHomeSections({
      ...base,
      metricsPrimary: { state: "ok", value: 1 },
      tileMetrics: { ...base, catalogPositions: null },
    }).tiles.find((t) => t.key === "wallet");
    expect(oneSale?.unit).toBe("продажа сегодня");

    const twoSales = buildLeadHomeSections({
      ...base,
      metricsPrimary: { state: "ok", value: 2 },
      tileMetrics: { ...base, catalogPositions: null },
    }).tiles.find((t) => t.key === "wallet");
    expect(twoSales?.unit).toBe("продажи сегодня");

    const fiveSales = buildLeadHomeSections({
      ...base,
      metricsPrimary: { state: "ok", value: 5 },
      tileMetrics: { ...base, catalogPositions: null },
    }).tiles.find((t) => t.key === "wallet");
    expect(fiveSales?.unit).toBe("продаж сегодня");
  });
});