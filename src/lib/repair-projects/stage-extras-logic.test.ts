import { describe, expect, it } from "vitest";
import { RemcardApiError } from "@/lib/api-client";
import type { RepairProjectRouteStage, RepairProjectViewer } from "@/lib/repair-projects/detail-types";
import {
  canMutateStageExtras,
  formatDayMonthRu,
  parseExpenseSum,
  planFactShare,
  stageExtrasApiMessage,
  stagePlanFactRows,
} from "@/lib/repair-projects/stage-extras-logic";

const leadViewer: RepairProjectViewer = {
  userId: "u1",
  memberId: "m1",
  role: "lead",
  isLead: true,
};

const stageBase = (): RepairProjectRouteStage => ({
  id: "s1",
  stageL1Id: "L1-1",
  name: "Тест",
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
      responsibleMemberId: "m2",
      dueDate: null,
      workId: null,
      sum: null,
      note: null,
      stepId: null,
      nestedSubStageId: null,
    },
  ],
  planFact: {
    plan: { m: 1000, w: 2000, total: 3000 },
    fact: { m: 500, w: 2500, total: 3000 },
    diff: { kind: "none", value: 0 },
    planBy: "hand",
  },
});

describe("stage-extras-logic", () => {
  it("parses expense sum", () => {
    expect(parseExpenseSum("12 500")).toBe(12500);
    expect(parseExpenseSum("0")).toBeNull();
  });

  it("formats day-month for expense rows", () => {
    expect(formatDayMonthRu("2026-12-08")).toBe("08.12");
    expect(formatDayMonthRu("2026-12-08T10:00:00Z")).toBe("08.12");
  });

  it("builds plan-fact rows", () => {
    const rows = stagePlanFactRows(stageBase(), false);
    expect(rows?.find((r) => r.key === "all")?.plan).toBe(3000);
  });

  it("computes share", () => {
    expect(planFactShare(100_000, 40_000)).toBe(40);
    expect(planFactShare(0, 1)).toBe(0);
  });

  it("maps locked stage error", () => {
    const err = new RemcardApiError(409, "locked", { errorCode: "repair_stage_locked" });
    expect(stageExtrasApiMessage(err)).toContain("сдан");
  });

  it("allows lead to mutate extras", () => {
    expect(canMutateStageExtras(leadViewer, stageBase())).toBe(true);
  });

  it("denies observer", () => {
    expect(
      canMutateStageExtras(
        { userId: "u2", memberId: "m2", role: "observer", isLead: false },
        stageBase(),
      ),
    ).toBe(false);
  });
});