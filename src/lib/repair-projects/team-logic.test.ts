import { describe, expect, it } from "vitest";
import {
  assignWorkOptions,
  buildAssignRequestBody,
  dueMatchesFilter,
  isNavigatorTechnicalLabel,
  memberInitials,
  openTasksInAssignScope,
  resolveStepDisplayLabel,
  taskBoardRowMetaParts,
} from "@/lib/repair-projects/team-logic";
import type { RepairProjectRouteStage } from "@/lib/repair-projects/detail-types";
import type { StageTaskStepGroup } from "@/lib/repair-projects/stage-tasks-logic";

describe("team-logic", () => {
  it("builds member initials without legal prefixes", () => {
    expect(memberInitials("Иван Петров")).toBe("ИП");
  });

  it("lists assign work options with whole stage", () => {
    const groups = [
      { id: "s1", title: "Штробление", tasks: [{ id: "t1" }], subs: [] },
    ] as unknown as StageTaskStepGroup[];
    const opts = assignWorkOptions(groups);
    expect(opts.at(-1)?.id).toBe("*");
    expect(opts[0]?.label).toMatch(/^1\./);
  });

  it("filters open tasks by step", () => {
    const stage = {
      tasks: [
        { id: "a", done: false, skipped: false, stepId: "s1", nestedSubStageId: null },
        { id: "b", done: false, skipped: false, stepId: "s2", nestedSubStageId: null },
        { id: "c", done: true, skipped: false, stepId: "s1", nestedSubStageId: null },
      ],
    } as RepairProjectRouteStage;
    expect(openTasksInAssignScope(stage, "s1").map((t) => t.id)).toEqual(["a"]);
  });

  it("builds assign body with employeePublicId", () => {
    const body = buildAssignRequestBody({
      stageRowId: "st-1",
      workKey: "*",
      checkedTaskIds: ["t1"],
      allOpenInScope: ["t1"],
      target: { kind: "employee", employeePublicId: "emp-42" },
      dueDate: "",
    });
    expect(body.employeePublicId).toBe("emp-42");
    expect(body.memberId).toBeUndefined();
  });

  it("builds assign body for partial task selection", () => {
    const body = buildAssignRequestBody({
      stageRowId: "st-1",
      workKey: "step-a",
      checkedTaskIds: ["t1"],
      allOpenInScope: ["t1", "t2"],
      target: { kind: "member", memberId: "m1" },
      dueDate: "2026-12-15",
    });
    expect(body.stepId).toBe("step-a");
    expect(body.taskIds).toEqual(["t1"]);
    expect(body.memberId).toBe("m1");
    expect(body.dueDate).toBe("2026-12-15");
  });

  it("includes sees when provided", () => {
    const body = buildAssignRequestBody({
      stageRowId: "st-1",
      workKey: "*",
      checkedTaskIds: ["t1"],
      allOpenInScope: ["t1"],
      target: { kind: "link", displayName: "Сергей" },
      dueDate: "",
      sees: { customer: false, amount: false },
    });
    expect(body.sees).toEqual({ customer: false, amount: false });
    expect(body.linkMaster).toEqual({ displayName: "Сергей" });
  });

  it("includes fundSum when provided", () => {
    const body = buildAssignRequestBody({
      stageRowId: "st-1",
      workKey: "*",
      checkedTaskIds: ["t1", "t2"],
      allOpenInScope: ["t1", "t2"],
      target: { kind: "member", memberId: "m1" },
      dueDate: "",
      fundSum: "25 000",
    });
    expect(body.wholeStage).toBe(true);
    expect(body.fundSum).toBe(25_000);
  });

  it("hides navigator technical step ids from meta", () => {
    expect(isNavigatorTechnicalLabel("L2-0-1")).toBe(true);
    expect(resolveStepDisplayLabel("L2-0-1", { "L2-0-1": "Осмотр объекта" })).toBe(
      "Осмотр объекта",
    );
    expect(
      taskBoardRowMetaParts({
        scope: "mine",
        groupMode: "route",
        showProjectName: false,
        projectName: "Квартира",
        stageName: "Диагностика",
        stepLabel: "L2-0-1",
        who: null,
        stepTitleById: { "L2-0-1": "Осмотр объекта" },
      }),
    ).toEqual(["Диагностика", "Осмотр объекта"]);
    expect(
      taskBoardRowMetaParts({
        scope: "mine",
        groupMode: "route",
        showProjectName: false,
        projectName: "Квартира",
        stageName: "Диагностика",
        stepLabel: "L2-0-1",
        who: null,
      }),
    ).toEqual(["Диагностика"]);
  });

  it("matches due filters", () => {
    const today = "2026-12-09";
    const weekEnd = "2026-12-16";
    expect(
      dueMatchesFilter("over", { due: "2026-12-01", done: false, overdue: true }, today, weekEnd),
    ).toBe(true);
    expect(
      dueMatchesFilter("none", { due: null, done: false, overdue: false }, today, weekEnd),
    ).toBe(true);
  });
});