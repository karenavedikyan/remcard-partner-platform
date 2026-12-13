import { describe, expect, it } from "vitest";
import { QA_REPAIR_PATH_TAXONOMY } from "@/test-data/repair-path/partner-taxonomy-fixture";
import { buildRepairPathIndex, repairPathItem } from "./taxonomy-index";

describe("repair-path taxonomy index", () => {
  it("builds blocks and item stage lists", () => {
    const index = buildRepairPathIndex(QA_REPAIR_PATH_TAXONOMY);
    expect(index.blocksBySet.services.length).toBeGreaterThan(0);
    const electrical = repairPathItem(index, "services", "electrical");
    expect(electrical?.stageIds).toEqual(["L1-0", "L1-4", "L1-7", "L1-10"]);
    expect(electrical?.blockId).toBe("svc-engineering");
  });
});