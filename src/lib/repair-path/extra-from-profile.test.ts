import { describe, expect, it } from "vitest";
import { QA_REPAIR_PATH_TAXONOMY } from "@/test-data/repair-path/partner-taxonomy-fixture";
import {
  repairPathExtraFromProfile,
  repairPathPersistedIdsFromChange,
} from "./extra-from-profile";

describe("repairPathExtraFromProfile", () => {
  it("moves legacy and offered:false ids into extra tags", () => {
    const taxonomy = {
      ...QA_REPAIR_PATH_TAXONOMY,
      services: [
        ...QA_REPAIR_PATH_TAXONOMY.services,
        {
          kind: "service" as const,
          id: "legacy",
          label: "Старый вид",
          offered: false,
          stageIds: ["L1-7"],
        },
      ],
    };
    const split = repairPathExtraFromProfile(taxonomy, {
      productCategoryIds: [],
      serviceSpecializationIds: ["electrical", "legacy"],
    });
    expect(split.serviceSpecializationIds).toEqual(["electrical"]);
    expect(split.extra).toEqual([{ id: "service:legacy", label: "Старый вид" }]);
  });

  it("omits own-direction ids from extra (pending ids absent from taxonomy)", () => {
    const taxonomy = {
      ...QA_REPAIR_PATH_TAXONOMY,
      services: [...QA_REPAIR_PATH_TAXONOMY.services],
    };
    const ownPending = "own-5eb27d00-bbbb-4ccc-dddd-eeeeffff0002";
    const split = repairPathExtraFromProfile(taxonomy, {
      productCategoryIds: [],
      serviceSpecializationIds: ["electrical", ownPending],
      ownDirections: [
        {
          id: ownPending,
          kind: "SERVICE",
          name: "Монтаж фонтанов",
          status: "pending",
          stageId: null,
        },
      ],
    });
    expect(split.serviceSpecializationIds).toEqual(["electrical"]);
    expect(split.extra).toEqual([]);
  });

  it("round-trips extra ids into persisted lists", () => {
    const merged = repairPathPersistedIdsFromChange({
      productCategoryIds: ["doors"],
      serviceSpecializationIds: ["electrical"],
      extra: [{ id: "service:legacy", label: "Старый вид" }],
    });
    expect(merged.productCategoryIds).toEqual(["doors"]);
    expect(merged.serviceSpecializationIds.sort()).toEqual(["electrical", "legacy"].sort());
  });
});