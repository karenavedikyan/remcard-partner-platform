import { describe, expect, it } from "vitest";
import {
  canMutatePurchasesOnStage,
  materialRequestPickSummary,
  purchaseRowSubtitle,
} from "@/lib/repair-projects/purchase-logic";
import type {
  RepairProjectRouteStage,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import type { MaterialRequestDto, PurchaseRow } from "@/lib/repair-projects/purchase-types";

const baseRequest = (status: MaterialRequestDto["status"], lineKeys: string[]): MaterialRequestDto => ({
  id: "req1",
  number: "ЗМ-1",
  sender: { name: "ООО «Демо Ремонт»", logoUrl: null },
  status,
  fulfillment: "delivery",
  touched: status !== "draft",
  brief: "",
  needDate: null,
  comment: null,
  lines: lineKeys.map((key) => ({ key })),
  sentSellerIds: [],
  eventLog: [],
  replies: [],
  chosenReplyId: null,
  sentAt: status === "draft" ? null : "2026-01-01T00:00:00.000Z",
  publicToken: null,
  linkRevoked: false,
});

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

describe("materialRequestPickSummary", () => {
  it("draft shows selected count out of open purchases", () => {
    const req = baseRequest("draft", ["a", "b", "c", "d", "e", "f"]);
    expect(materialRequestPickSummary(req, 12)).toBe("Позиции: 6 из 12");
  });

  it("sent and later statuses show line count in the request only", () => {
    const req = baseRequest("bought", ["a", "b", "c", "d", "e", "f"]);
    expect(materialRequestPickSummary(req, 1)).toBe("6 позиций в заявке");
    expect(materialRequestPickSummary(baseRequest("sent", ["x"]), 0)).toBe("1 позиция в заявке");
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