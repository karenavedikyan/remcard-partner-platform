import { describe, expect, it } from "vitest";
import {
  PARTNER_TAXONOMY_CONTRACT,
  partnerTaxonomyResponseFromContract,
} from "@/test-data/repair-path/partner-taxonomy-fixture";
import profileOwnDirectionsWire from "@/test-data/repair-path/profile-own-directions-response.json";
import profilePatchOwnMatchedWire from "@/test-data/repair-path/profile-patch-own-matched.json";
import apiErrorOwnRejected from "@/test-data/repair-path/api-error-own-rejected.json";
import {
  normalizeOwnDirection,
  normalizeOwnDirections,
  normalizeOwnMatched,
  pickOwnMatchedFromWire,
} from "@/lib/own-directions";
import type {
  OwnDirection,
  OwnMatchedItem,
  PartnerTaxonomyPath,
  PartnerTaxonomyResponse,
} from "@/lib/types";
import { buildRepairPathIndex } from "./taxonomy-index";

function assertTaxonomyPath(path: PartnerTaxonomyPath): void {
  expect(path.stages.length).toBeGreaterThan(0);
  for (const stage of path.stages) {
    expect(stage).toMatchObject({
      id: expect.any(String),
      n: expect.any(Number),
      title: expect.any(String),
      hint: expect.any(String),
    });
    expect(stage).not.toHaveProperty("ordinal");
    expect(stage).not.toHaveProperty("label");
  }
  for (const block of [...path.serviceBlocks, ...path.productBlocks]) {
    expect(block.itemIds.length).toBeGreaterThan(0);
    expect(block).not.toHaveProperty("set");
  }
}

describe("repair-path contract adapters", () => {
  it("maps partner-taxonomy-contract.json to PartnerTaxonomyResponse", () => {
    const taxonomy: PartnerTaxonomyResponse = partnerTaxonomyResponseFromContract();
    expect(taxonomy.products.length).toBe(PARTNER_TAXONOMY_CONTRACT.products.length);
    expect(taxonomy.path).toBeDefined();
    assertTaxonomyPath(taxonomy.path!);
    const index = buildRepairPathIndex(taxonomy);
    expect(index.stages[0]?.icon).toBeTruthy();
    expect(index.stages[0]?.label).toBe(index.stages[0]?.title);
  });

  it("normalizes profile own-direction wire to contract OwnDirection", () => {
    const row = normalizeOwnDirection(profileOwnDirectionsWire.ownDirections[0]);
    expect(row).toMatchObject({
      kind: "SERVICE",
      name: "Монтаж перегородок",
      stageId: "L1-5",
      status: expect.any(String),
    } satisfies Partial<OwnDirection>);
  });

  it("reads ownMatched from profile patch wire", () => {
    const matched = pickOwnMatchedFromWire(
      profilePatchOwnMatchedWire as unknown as Record<string, unknown>,
    );
    expect(matched).toEqual([
      {
        name: "Мастер ГКЛ",
        kind: "SERVICE",
        id: "r-12",
        label: "Мастер ГКЛ",
      },
    ] satisfies OwnMatchedItem[]);
    expect(normalizeOwnMatched(profilePatchOwnMatchedWire.ownMatched)).toEqual(matched);
  });

  it("accepts profile top-level ownDirections on wire", () => {
    const fromTop = normalizeOwnDirections(profileOwnDirectionsWire.ownDirections);
    expect(fromTop[0]?.kind).toBe("SERVICE");
    expect(fromTop[0]?.id).toBe("own-partitions");
  });

  it("api-error-own-rejected exposes contract error shape", () => {
    expect(apiErrorOwnRejected).toEqual({
      error: expect.any(String),
      code: "OWN_REJECTED",
    });
    expect(apiErrorOwnRejected).not.toHaveProperty("fields");
  });
});