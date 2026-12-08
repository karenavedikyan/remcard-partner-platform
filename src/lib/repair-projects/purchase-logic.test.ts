import { describe, expect, it } from "vitest";
import {
  canMutatePurchasesOnStage,
  purchaseRowSubtitle,
} from "@/lib/repair-projects/purchase-logic";
import type {
  RepairProjectRouteStage,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import type { PurchaseRow } from "@/lib/repair-projects/purchase-types";

const baseStage = (): RepairProjectRouteStage => ({
  id: "st1",
  stageL1Id: "L2-0-1",
  name: "Этап",
  status: "active",
  workIds: [],
  sortOrder: 0,
  startDate: null,
  finishDate: null,
  progress: 0,
  tasks: [
    {
      id: "t1",
      title: "Задача",
      done: false,
      skipped: false,
      responsibleMemberId: "m-exec",
      dueDate: null,
      workId: null,
      sum: null,
      note: null,
      stepId: null,
      nestedSubStageId: null,
    },
  ],
});

const viewer = (role: RepairProjectViewer["role"], memberId: string | null): RepairProjectViewer => ({
  userId: "u1",
  memberId,
  role,
  isLead: role === "lead",
});

describe("canMutatePurchasesOnStage", () => {
  it("allows lead on active stage", () => {
    expect(canMutatePurchasesOnStage(viewer("lead", "m-lead"), baseStage())).toBe(true);
  });

  it("allows executor with task on stage", () => {
    expect(canMutatePurchasesOnStage(viewer("executor", "m-exec"), baseStage())).toBe(true);
  });

  it("denies observer", () => {
    expect(canMutatePurchasesOnStage(viewer("observer", "m-obs"), baseStage())).toBe(false);
  });

  it("denies when stage done", () => {
    const st = { ...baseStage(), status: "done" as const };
    expect(canMutatePurchasesOnStage(viewer("lead", "m-lead"), st)).toBe(false);
  });
});

describe("purchaseRowSubtitle", () => {
  it("formats calc row", () => {
    const row: PurchaseRow = {
      key: "c1",
      id: null,
      source: "calc",
      calcId: "x",
      calcTitle: "Смета 1",
      lineKey: null,
      memoMaterialId: null,
      title: "Краска",
      unit: "л",
      qty: "10",
      qtyNumber: 10,
      priceHint: 5000,
      bought: false,
      boughtAt: null,
      editable: false,
    };
    expect(purchaseRowSubtitle(row)).toContain("Смета 1");
    expect(purchaseRowSubtitle(row)).toContain("5");
  });
});