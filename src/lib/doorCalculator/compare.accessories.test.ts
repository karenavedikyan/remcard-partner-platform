import { describe, expect, it } from "vitest";
import { newOpening } from "./calc";
import { COMPARE_ROW_GROUPS } from "./constants";
import { compareVariants, enrichVariantSnapshotPricing } from "./compare";
import type { DoorAccessoryCatalogItem } from "./door-accessories";
import type { DoorCatalogModel, ModelVariantSnapshot } from "./types";

const catalogModel: DoorCatalogModel = {
  id: "m-d7-rows",
  doorKey: "m-d7-rows-key",
  name: "М-36",
  maker: "Т",
  colors: ["Белый"],
  coat: "ЭВО ПЭТ",
  price: 10_000,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

const accessories: DoorAccessoryCatalogItem[] = [
  {
    kind: "d100",
    name: "Добор 100 Белый ЭВО ПЭТ",
    price: 890,
    doorKeys: ["m-d7-rows-key"],
    lengthMm: 2100,
  },
];

describe("enrichVariantSnapshotPricing", () => {
  it("добавляет цену d100 в сохранённый вариант после изменения проёма", () => {
    const snapshot: ModelVariantSnapshot = {
      modelId: "m-d7-rows",
      manual: { on: false, name: "", maker: "" },
      prices: { blade: 10_000 },
      pricesFor: "m-d7-rows",
      accessoryPicks: {},
      bl: {},
    };
    const openings = [
      {
        ...newOpening(1),
        w: "900",
        h: "2050",
        depth: "170",
        type: "inter" as const,
      },
    ];
    const enriched = enrichVariantSnapshotPricing(
      snapshot,
      openings,
      [catalogModel],
      accessories,
      true,
    );
    expect(enriched.prices.d100).toBe(890);
  });
});

describe("compareVariants — комплектующие", () => {
  it("не оставляет добор без цены в таблице сравнения", () => {
    const snapshot: ModelVariantSnapshot = {
      modelId: "m-d7-rows",
      manual: { on: false, name: "", maker: "" },
      prices: { blade: 10_000 },
      pricesFor: "m-d7-rows",
      accessoryPicks: {},
      bl: {},
    };
    const openings = [
      {
        ...newOpening(1),
        w: "900",
        h: "2050",
        depth: "170",
        type: "inter" as const,
      },
    ];
    const rows = compareVariants(
      openings,
      [snapshot],
      [catalogModel],
      0,
      true,
      accessories,
    );
    const doborIdx = COMPARE_ROW_GROUPS.findIndex(([label]) => label === "Добор");
    expect(doborIdx).toBeGreaterThanOrEqual(0);
    expect(rows[0]?.g[doborIdx]?.none).toBe(0);
    const entryIdx = COMPARE_ROW_GROUPS.findIndex(([label]) => label === "Входная дверь");
    expect(entryIdx).toBeGreaterThanOrEqual(0);
    expect(rows[0]?.g[entryIdx]?.n).toBe(0);
  });
});