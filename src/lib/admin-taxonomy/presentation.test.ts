import { describe, expect, it } from "vitest";
import {
  taxonomyKindRowHint,
  taxonomyStageLabel,
} from "@/lib/admin-taxonomy/presentation";
import type { PartnerTaxonomyPath } from "@/lib/types";

const path: PartnerTaxonomyPath = {
  stages: [{ id: "L1-7", n: 4, title: "Инженерия", hint: "" }],
  serviceBlocks: [],
  productBlocks: [],
};

describe("taxonomyKindRowHint", () => {
  it("uses plural «товары» for products", () => {
    expect(taxonomyKindRowHint("PRODUCT")).toBe("товары");
    expect(taxonomyKindRowHint("SERVICE")).toBe("виды работ");
  });
});

describe("taxonomyStageLabel", () => {
  it("returns empty when stage is missing from taxonomy", () => {
    expect(taxonomyStageLabel("L1-99", path)).toBe("");
    expect(taxonomyStageLabel("unknown", path)).toBe("");
  });

  it("maps known stage ids from path", () => {
    expect(taxonomyStageLabel("L1-7", path)).toBe("4 · Инженерия");
    expect(taxonomyStageLabel("all", path)).toBe("На всех этапах");
  });
});