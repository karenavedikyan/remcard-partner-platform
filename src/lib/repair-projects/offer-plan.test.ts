import { describe, expect, it } from "vitest";
import { offerExclusionLines } from "@/lib/repair-projects/offer-plan";
import type { OfferSheetEstimate, OfferSheetPlan } from "@/lib/repair-projects/offer-types";

const estimate: OfferSheetEstimate = {
  total: 1_000_000,
  min: 900_000,
  max: 1_100_000,
  works: 600_000,
  materials: 400_000,
  furniture: 0,
  appliance: 0,
  turnkey: 1_000_000,
  reservePercent: 10,
  dmin: 30,
  dmax: 60,
  segment: "Комфорт",
  breakdown: [],
  input: { area: 60 },
  exclusions: ["Мебель", "Техника"],
};

describe("offerExclusionLines", () => {
  it("filters exclusions by plan.exclOff and appends exclOwn", () => {
    const plan: OfferSheetPlan = {
      own: {},
      items: {},
      conds: {},
      condsOwn: [],
      exclOff: ["Мебель"],
      exclOwn: ["Дизайн-проект"],
    };
    expect(offerExclusionLines(plan, estimate)).toEqual(["Техника", "Дизайн-проект"]);
  });
});