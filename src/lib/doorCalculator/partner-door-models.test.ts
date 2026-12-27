import { describe, expect, it } from "vitest";
import { newOpening } from "./calc";
import {
  filterDoorCatalogForOpenings,
  parsePartnerDoorModelsResponse,
} from "./partner-door-models";
import type { DoorCatalogModel } from "./types";

const sample: DoorCatalogModel[] = [
  {
    id: "a",
    name: "Inter",
    maker: "M",
    price: 100,
    blades: null,
    section: "inter",
  },
  {
    id: "b",
    name: "Entry",
    maker: "M",
    price: 200,
    blades: null,
    section: "entry",
  },
];

describe("parsePartnerDoorModelsResponse", () => {
  it("maps wire models and resolves relative photo URLs", () => {
    const models = parsePartnerDoorModelsResponse({
      models: [
        {
          id: "p1",
          name: "Эра",
          maker: "Тандор",
          color: "#ccc",
          colors: ["Серый"],
          photoUrl: "/api/catalog-media/x/preview",
          price: 12600,
          purchasePrice: 8200,
          blades: [{ w: 800, from: 851, to: 940 }],
          dobors: [100, 150],
          section: "inter",
        },
      ],
    });
    expect(models).toHaveLength(1);
    expect(models[0]?.photoUrl).toMatch(/\/api\/catalog-media\/x\/preview$/);
    expect(models[0]?.section).toBe("inter");
    expect(models[0]?.blades).toEqual([{ w: 800, from: 851, to: 940 }]);
    expect(models[0]?.purchasePrice).toBe(8200);
  });

  it("returns empty list for invalid payload", () => {
    expect(parsePartnerDoorModelsResponse(null)).toEqual([]);
    expect(parsePartnerDoorModelsResponse({ models: undefined as unknown as [] })).toEqual([]);
  });
});

describe("filterDoorCatalogForOpenings", () => {
  it("keeps only inter models for межкомнатных проёмов", () => {
    const openings = [{ ...newOpening(1), type: "inter" as const }];
    expect(filterDoorCatalogForOpenings(sample, openings).map((m) => m.id)).toEqual(["a"]);
  });

  it("keeps only entry models for входных проёмов", () => {
    const openings = [{ ...newOpening(1), type: "entry" as const }];
    expect(filterDoorCatalogForOpenings(sample, openings).map((m) => m.id)).toEqual(["b"]);
  });

  it("shows both sections when project mixes opening types", () => {
    const openings = [
      { ...newOpening(1), type: "inter" as const },
      { ...newOpening(2), type: "entry" as const },
    ];
    expect(filterDoorCatalogForOpenings(sample, openings).map((m) => m.id)).toEqual(["a", "b"]);
  });
});