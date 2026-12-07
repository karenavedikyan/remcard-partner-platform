import { describe, expect, it } from "vitest";
import {
  DETAIL_FIXTURE_STAGE_TASKS,
  NAVIGATOR_FIXTURE_STAGE_TASKS,
} from "@/lib/repair-projects/detail-fixtures";
import { mapNavigatorWire } from "@/lib/repair-projects/wizard-api";
import {
  buildBulkBody,
  buildPatchStageBody,
  buildPatchTaskBody,
  buildPostSubBody,
  buildPostTaskBody,
  isReadOnlyStage,
  nodePlanSum,
  skippedStepsList,
  skippedTasksForNode,
  stagePathHint,
  stageTasksPathHint,
  stepGroups,
  stepWhoLabel,
  taskMetaLine,
  taskSum,
  tasksHeadCopy,
} from "@/lib/repair-projects/stage-tasks-logic";

describe("stage-tasks-logic", () => {
  const stage = DETAIL_FIXTURE_STAGE_TASKS.r.stages[0]!;
  const viewer = DETAIL_FIXTURE_STAGE_TASKS.viewer;
  const members = DETAIL_FIXTURE_STAGE_TASKS.r.members;

  it("groups tasks by navigator step and nested sub", () => {
    const groups = stepGroups(stage, NAVIGATOR_FIXTURE_STAGE_TASKS, "L1-0");
    expect(groups.map((g) => g.id)).toEqual(["L2-survey", "L2-report", "__own__"]);
    const survey = groups[0]!;
    expect(survey.tasks.map((t) => t.id)).toEqual(["st-t1", "st-t2"]);
    expect(survey.subs[0]!.id).toBe("sub-vents");
    expect(survey.subs[0]!.tasks.map((t) => t.id)).toEqual(["st-t3"]);
    const own = groups[2]!;
    expect(own.isOwn).toBe(true);
    expect(own.tasks.map((t) => t.id)).toEqual(["st-own"]);
  });

  it("sums plan amounts and skips skipped tasks in counters", () => {
    const active = stage.tasks.filter((t) => !t.skipped);
    expect(taskSum(active)).toBe(5_000 + 12_000 + 3_000 + 8_000 + 2_000);
    expect(taskSum(stage.tasks)).toBe(taskSum(active));
    expect(nodePlanSum(stage.tasks)).toBe(30_000);
    const skipped = skippedTasksForNode(stage.tasks);
    expect(skipped.map((t) => t.id)).toEqual(["st-skip"]);
  });

  it("lists template steps whose tasks are all skipped", () => {
    const onlySkipped = {
      ...stage,
      tasks: stage.tasks.map((t) =>
        t.stepId === "L2-report" && t.id !== "st-skip" ? { ...t, skipped: true } : t,
      ),
    };
    const groups = stepGroups(onlySkipped, NAVIGATOR_FIXTURE_STAGE_TASKS, "L1-0");
    expect(groups.map((g) => g.id)).not.toContain("L2-report");
    expect(skippedStepsList(groups)).toEqual([]);
  });

  it("builds path hints and tasks head copy from stage status", () => {
    expect(stagePathHint({ ...stage, status: "todo", tasks: [] })).toMatch(/после старта/i);
    expect(stagePathHint(stage)).toMatch(/из 5/);
    const groups = stepGroups(stage, NAVIGATOR_FIXTURE_STAGE_TASKS, "L1-0");
    const head = tasksHeadCopy(groups, stage);
    expect(head.substagesCount).toBe(2);
    expect(head.done).toBe(1);
    expect(head.total).toBe(5);
    expect(head.planLabel).toBe("30 тыс. ₽");
    expect(stageTasksPathHint({ ...stage, status: "todo" }, viewer)).toMatch(/начните этап/i);
    expect(stageTasksPathHint(stage, viewer)).toMatch(/Осмотреть вводы/);
  });

  it("formats task meta and step who labels", () => {
    const task = stage.tasks.find((t) => t.id === "st-t2")!;
    const line = taskMetaLine(task, members, viewer);
    expect(line).toContain("Вы");
    expect(line).toContain("до 09.12.2026");
    expect(line.replace(/\u00a0/g, " ")).toContain("план 12 000 ₽");
    expect(line).toContain("есть заметка");
    const who = stepWhoLabel(stage.tasks, members, viewer, members[0]!.id);
    expect(who).toBe("отвечаете вы");
  });

  it("builds mutation request bodies for API", () => {
    expect(buildPatchStageBody({ status: "review", start: true })).toEqual({
      status: "review",
      start: true,
    });
    expect(
      buildPostSubBody({ title: "Узел", parentStepL2Id: "L2-survey" }),
    ).toEqual({
      title: "Узел",
      parentStepL2Id: "L2-survey",
    });
    expect(
      buildPatchTaskBody({ done: true, responsibleMemberId: null, note: "ok" }),
    ).toEqual({ done: true, responsibleMemberId: null, note: "ok" });
    expect(
      buildPostTaskBody({ title: "Новая", stepId: "L2-survey", sum: 1000 }),
    ).toEqual({ title: "Новая", stepId: "L2-survey", sum: 1000 });
    expect(
      buildBulkBody({
        action: "complete",
        taskIds: ["st-t1", "st-t2"],
      }),
    ).toEqual({
      action: "complete",
      taskIds: ["st-t1", "st-t2"],
    });
  });

  it("treats non-lead viewer as read-only", () => {
    expect(isReadOnlyStage({ ...viewer, isLead: true })).toBe(false);
    expect(isReadOnlyStage({ ...viewer, isLead: false, role: "lead" })).toBe(true);
    expect(isReadOnlyStage({ ...viewer, isLead: false, role: "observer" })).toBe(true);
    expect(isReadOnlyStage({ ...viewer, isLead: false, memberId: null, role: null })).toBe(
      true,
    );
  });

  it("maps navigator wire L2 stages onto steps", () => {
    const ref = mapNavigatorWire({
      objectType: "apartment-new",
      roomType: null,
      rtStages: [
        {
          id: "L1-0",
          name: "Диагностика",
          icon: "search",
          works: [],
          stages: [{ id: "L2-a", title: "Шаг", description: "d", duration: 3 }],
        },
      ],
    });
    expect(ref.stages[0]!.steps?.[0]).toEqual({
      id: "L2-a",
      title: "Шаг",
      description: "d",
      duration: "3",
    });
  });
});