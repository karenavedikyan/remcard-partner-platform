import { describe, expect, it } from "vitest";
import type { RepairProjectCard } from "@/lib/repair-projects/types";
import type { RepairProjectTaskBoardRow } from "@/lib/repair-projects/team-types";
import {
  repairProjectsHomeLatest,
  repairProjectsHomeTodayTasks,
} from "@/lib/repair-projects/home-snapshot";

function project(id: string): RepairProjectCard {
  return {
    id,
    name: id,
    state: "active",
    scope: "whole",
    viewerRole: "lead",
    roleLabel: "Веду",
    leadName: null,
    customerTitle: null,
    currentStage: null,
    progress: 0,
    total: null,
    totalKind: null,
    estimateRange: null,
    finishDate: null,
    finishLabel: null,
    doneAt: null,
    myMoves: 0,
    plan: 0,
    spent: 0,
  };
}

function task(
  partial: Partial<RepairProjectTaskBoardRow> & Pick<RepairProjectTaskBoardRow, "taskId">,
): RepairProjectTaskBoardRow {
  return {
    title: "Дело",
    projectId: "p1",
    projectName: "Проект",
    stageId: "st1",
    stageName: "Этап",
    stepLabel: null,
    due: null,
    overdue: false,
    who: null,
    whoMemberId: null,
    done: false,
    skipped: false,
    ...partial,
  };
}

describe("repairProjectsHomeLatest", () => {
  it("returns at most three projects in list order", () => {
    const list = ["a", "b", "c", "d"].map(project);
    expect(repairProjectsHomeLatest(list).map((p) => p.id)).toEqual(["a", "b", "c"]);
  });
});

describe("repairProjectsHomeTodayTasks", () => {
  const today = "2026-12-21";

  it("prefers overdue then nearest due within a week", () => {
    const rows = [
      task({ taskId: "t1", due: "2026-12-28", overdue: false }),
      task({ taskId: "t2", due: "2026-12-20", overdue: true }),
      task({ taskId: "t3", due: "2026-12-22", overdue: false }),
      task({ taskId: "t4", due: "2027-01-01", overdue: false }),
    ];
    expect(repairProjectsHomeTodayTasks(rows, today).map((t) => t.taskId)).toEqual([
      "t2",
      "t3",
      "t1",
    ]);
  });

  it("drops done and skipped", () => {
    const rows = [
      task({ taskId: "t1", done: true, due: today }),
      task({ taskId: "t2", skipped: true, due: today }),
      task({ taskId: "t3", due: today }),
    ];
    expect(repairProjectsHomeTodayTasks(rows, today)).toHaveLength(1);
    expect(repairProjectsHomeTodayTasks(rows, today)[0]?.taskId).toBe("t3");
  });
});