import { describe, expect, it } from "vitest";
import { serializeOwnDirectionsPatch } from "@/lib/own-directions";
import type { ProfileDraft } from "@/lib/profile-save";
import { QA_REPAIR_PATH_TAXONOMY } from "@/test-data/repair-path/partner-taxonomy-fixture";
import {
  deriveNavigatorStageIds,
  emitRepairPathChange,
  repairPathSelectionFromDraft,
  repairPathSelectionTotal,
  repairPathSetsForPartnerType,
  tryAddOwnDirection,
  createRepairPathIndex,
} from "./selection";

describe("repair-path selection", () => {
  const index = createRepairPathIndex(QA_REPAIR_PATH_TAXONOMY);

  it("picks partner-type sets", () => {
    expect(repairPathSetsForPartnerType("MASTER")).toEqual(["services"]);
    expect(repairPathSetsForPartnerType("STORE")).toEqual(["products", "services"]);
    expect(repairPathSetsForPartnerType("COMPANY")).toEqual(["services", "products"]);
  });

  it("derives navigator stages from service selection", () => {
    const selection = repairPathSelectionFromDraft({
      productCategoryIds: [],
      serviceSpecializationIds: ["electrical"],
      ownDirections: [],
    });
    expect(deriveNavigatorStageIds(index, selection)).toEqual([
      "L1-0",
      "L1-4",
      "L1-7",
      "L1-10",
    ]);
  });

  it("maps master-universal service to all path stages", () => {
    const selection = repairPathSelectionFromDraft({
      productCategoryIds: [],
      serviceSpecializationIds: ["r-32"],
      ownDirections: [],
    });
    expect(emitRepairPathChange(index, selection).navigatorStageIds).toEqual(
      index.stageOrder,
    );
  });

  it("maps prorab renovation to its contract stage set", () => {
    const selection = repairPathSelectionFromDraft({
      productCategoryIds: [],
      serviceSpecializationIds: ["renovation"],
      ownDirections: [],
    });
    expect(emitRepairPathChange(index, selection).navigatorStageIds).toEqual([
      "L1-0",
      "L1-1",
      "L1-4",
      "L1-5",
      "L1-8",
      "L1-9",
      "L1-10",
      "L1-11",
    ]);
  });

  it("does not double-count pending own ids in UI selection but keeps them on emit", () => {
    const ownDirections = [
      {
        id: "own-x",
        kind: "SERVICE" as const,
        name: "Монтаж купелей",
        status: "pending",
        stageId: null,
      },
    ];
    const selection = repairPathSelectionFromDraft({
      productCategoryIds: [],
      serviceSpecializationIds: ["electrical", "own-x"],
      ownDirections,
    });
    expect(selection.serviceSpecializationIds).toEqual(["electrical"]);
    expect(repairPathSelectionTotal(selection)).toBe(2);
    const change = emitRepairPathChange(index, selection);
    expect(change.serviceSpecializationIds).toEqual(["electrical", "own-x"]);
    expect(change.ownDirections).toEqual(ownDirections);
    const draft: ProfileDraft = {
      city: "",
      productCategoryIds: change.productCategoryIds,
      serviceSpecializationIds: change.serviceSpecializationIds,
      navigatorStageIds: change.navigatorStageIds,
      ownDirections: change.ownDirections,
      primaryDirection: null,
      partnerSearchOptIn: false,
      partnerWorkMode: "BOTH",
      areas: [],
      partnershipContactName: null,
      partnershipContactPhone: null,
      partnershipContactEmail: null,
    };
    expect(serializeOwnDirectionsPatch(draft)).toEqual([
      { id: "own-x", kind: "SERVICE", name: "Монтаж купелей", stageId: null },
    ]);
  });

  it("reuses taxonomy row when own label matches", () => {
    const selection = repairPathSelectionFromDraft({
      productCategoryIds: [],
      serviceSpecializationIds: [],
      ownDirections: [],
    });
    const res = tryAddOwnDirection({
      index,
      selection,
      name: "электрик",
      kind: "SERVICE",
      stageId: "L1-7",
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.selection.serviceSpecializationIds).toEqual(["electrical"]);
  });
});