import { describe, expect, it } from "vitest";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";
import {
  loadOf,
  memberStageItems,
  stageLoadBusy,
} from "@/lib/repair-projects/load-logic";
import type {
  RepairProjectDetailResponse,
  RepairProjectRouteStage,
  RepairProjectRouteTask,
} from "@/lib/repair-projects/detail-types";

const leadId = "cmxdibkpf0003215rx8uyizh3";
const execId = "exec-1";

function stageWithTasks(
  stages: RepairProjectRouteStage[],
): RepairProjectDetailResponse["r"] {
  return { ...DETAIL_FIXTURE_ACTIVE.r, stages };
}

describe("load-logic", () => {
  it("memberStageItems counts unassigned tasks toward the lead", () => {
    const stages: RepairProjectRouteStage[] = [
      {
        ...DETAIL_FIXTURE_ACTIVE.r.stages[0]!,
        tasks: [
          {
            id: "t-lead",
            title: "Без ответственного",
            done: false,
            skipped: false,
            responsibleMemberId: null,
            dueDate: null,
            workId: null,
            sum: null,
            note: null,
            stepId: null,
            nestedSubStageId: null,
          } as RepairProjectRouteTask,
        ],
      },
    ];
    const project = stageWithTasks(stages);
    const items = memberStageItems(project, leadId, leadId);
    expect(items).toHaveLength(1);
    expect(items[0]?.tasks.map((t) => t.id)).toEqual(["t-lead"]);
    expect(memberStageItems(project, execId, leadId)).toHaveLength(0);
  });

  it("memberStageItems splits stages by responsible member", () => {
    const stages: RepairProjectRouteStage[] = [
      {
        ...DETAIL_FIXTURE_ACTIVE.r.stages[0]!,
        id: "st-active",
        status: "active",
        tasks: [
          {
            id: "t1",
            title: "У ведущего",
            done: false,
            skipped: false,
            responsibleMemberId: leadId,
            dueDate: null,
            workId: null,
            sum: null,
            note: null,
            stepId: null,
            nestedSubStageId: null,
          },
          {
            id: "t2",
            title: "У исполнителя",
            done: true,
            skipped: false,
            responsibleMemberId: execId,
            dueDate: null,
            workId: null,
            sum: null,
            note: null,
            stepId: null,
            nestedSubStageId: null,
          },
        ],
      },
      {
        ...DETAIL_FIXTURE_ACTIVE.r.stages[1]!,
        id: "st-todo",
        status: "todo",
        tasks: [
          {
            id: "t3",
            title: "Впереди у исполнителя",
            done: false,
            skipped: false,
            responsibleMemberId: execId,
            dueDate: null,
            workId: null,
            sum: null,
            note: null,
            stepId: null,
            nestedSubStageId: null,
          },
        ],
      },
      {
        ...DETAIL_FIXTURE_ACTIVE.r.stages[1]!,
        id: "st-done",
        stageL1Id: "L1-9",
        name: "Сдача",
        status: "done",
        tasks: [
          {
            id: "t4",
            title: "Принято",
            done: true,
            skipped: false,
            responsibleMemberId: execId,
            dueDate: null,
            workId: null,
            sum: null,
            note: null,
            stepId: null,
            nestedSubStageId: null,
          },
        ],
      },
    ];
    const project = stageWithTasks(stages);
    const execItems = memberStageItems(project, execId, leadId);
    expect(execItems).toHaveLength(3);
    const load = loadOf(execItems);
    expect(load).toEqual({
      stages: 3,
      active: 1,
      todo: 1,
      done: 1,
      tasks: 3,
      left: 1,
    });
  });

  it("ignores skipped tasks when building member stages", () => {
    const stages: RepairProjectRouteStage[] = [
      {
        ...DETAIL_FIXTURE_ACTIVE.r.stages[0]!,
        tasks: [
          {
            id: "skip",
            title: "Пропуск",
            done: false,
            skipped: true,
            responsibleMemberId: execId,
            dueDate: null,
            workId: null,
            sum: null,
            note: null,
            stepId: null,
            nestedSubStageId: null,
          },
        ],
      },
    ];
    expect(memberStageItems(stageWithTasks(stages), execId, leadId)).toHaveLength(0);
  });

  it("stageLoadBusy matches active and review", () => {
    expect(stageLoadBusy("active")).toBe(true);
    expect(stageLoadBusy("review")).toBe(true);
    expect(stageLoadBusy("todo")).toBe(false);
  });
});