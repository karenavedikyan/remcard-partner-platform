import { describe, expect, it } from "vitest";
import {
  DETAIL_FIXTURE_APP_B,
  DETAIL_FIXTURE_STAGE_TASKS,
  NAVIGATOR_FIXTURE_APP_B,
  NAVIGATOR_FIXTURE_STAGE_TASKS,
} from "@/lib/repair-projects/detail-fixtures";
import { mapNavigatorWire } from "@/lib/repair-projects/wizard-api";
import {
  buildBulkBody,
  buildPatchStageBody,
  buildPatchTaskBody,
  buildPostSubBody,
  buildPostTaskBody,
  diffTaskPatch,
  isReadOnlyStage,
  shouldDeleteSubImmediately,
  nodePlanSum,
  skippedNavigatorSteps,
  skippedTasksForNode,
  stagePathHint,
  stageTasksPathHint,
  stepGroups,
  stepWhoLabel,
  taskMetaLine,
  taskSum,
  tasksHeadCopy,
  formatWorkAddAfterResponse,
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

  it("groups APP_B engineering stage with L2-7 ids and top sub by stepId", () => {
    const engStage = DETAIL_FIXTURE_APP_B.r.stages[0]!;
    const groups = stepGroups(engStage, NAVIGATOR_FIXTURE_APP_B, "L1-7");
    expect(groups.map((g) => g.id)).toEqual(["L2-7-1", "sub-top-custom", "__own__"]);
    const elec = groups[0]!;
    expect(elec.tasks.map((t) => t.id)).toEqual(["b-t1", "b-t2"]);
    expect(elec.subs[0]!.tasks.map((t) => t.id)).toEqual(["b-t3"]);
    const topSub = groups[1]!;
    expect(topSub.tasks.map((t) => t.id)).toEqual(["b-t6"]);
    expect(topSub.subs[0]!.tasks.map((t) => t.id)).toEqual(["b-t7"]);
    const own = groups[2]!;
    expect(own.tasks.map((t) => t.id)).toEqual(["b-own"]);
  });

  it("lists navigator steps skipped entirely on APP_B", () => {
    const engStage = DETAIL_FIXTURE_APP_B.r.stages[0]!;
    const groups = stepGroups(engStage, NAVIGATOR_FIXTURE_APP_B, "L1-7");
    const skipped = skippedNavigatorSteps(engStage, NAVIGATOR_FIXTURE_APP_B, "L1-7", groups);
    expect(skipped).toEqual([
      { stepId: "L2-7-2", title: "Водоснабжение (ХВС/ГВС)", count: 2 },
    ]);
  });

  it("sums plan amounts and skips skipped tasks in counters", () => {
    const active = stage.tasks.filter((t) => !t.skipped);
    expect(taskSum(active)).toBe(5_000 + 12_000 + 3_000 + 8_000 + 2_000);
    expect(taskSum(stage.tasks)).toBe(taskSum(active));
    expect(nodePlanSum(stage.tasks)).toBe(30_000);
    const skipped = skippedTasksForNode(stage.tasks);
    expect(skipped.map((t) => t.id)).toEqual(["st-skip"]);
  });

  it("builds path hints and tasks head copy from stage status", () => {
    expect(stagePathHint({ ...stage, status: "todo", tasks: [] })).toMatch(/после старта/i);
    expect(stagePathHint(stage)).toMatch(/из 5/);
    const groups = stepGroups(stage, NAVIGATOR_FIXTURE_STAGE_TASKS, "L1-0");
    const head = tasksHeadCopy(groups, stage);
    expect(head.substagesCount).toBe(2);
    expect(head.done).toBe(1);
    expect(head.total).toBe(5);
    expect(head.planLabel?.replace(/\u00a0/g, " ")).toBe("30 000 ₽");
    expect(stageTasksPathHint({ ...stage, status: "todo" })).toMatch(/начните этап/i);
    expect(stageTasksPathHint(stage)).toMatch(/отмечайте задачи ниже/);
  });

  it("formats task meta and step who labels", () => {
    const task = stage.tasks.find((t) => t.id === "st-t2")!;
    const line = taskMetaLine(task, members, viewer);
    expect(line).toContain("Вы");
    expect(line).toContain("до 09.12");
    expect(line.replace(/\u00a0/g, " ")).toContain("план 12 000 ₽");
    expect(line).toContain("есть заметка");
    const who = stepWhoLabel(stage.tasks, members, viewer, members[0]!.id);
    expect(who).toBe("отвечаете вы");
  });

  it("builds mutation request bodies for API", () => {
    expect(buildPatchStageBody({ start: true, workIds: ["survey"] })).toEqual({
      start: true,
      workIds: ["survey"],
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
      buildPostTaskBody({
        title: "Новая",
        stageId: "stg-1",
        stepId: "L2-7-1",
        sum: 1000,
      }),
    ).toEqual({
      title: "Новая",
      stageId: "stg-1",
      stepId: "L2-7-1",
      sum: 1000,
    });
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

  it("diffTaskPatch sends only changed fields and skips title for navigator tasks", () => {
    const navTask = stage.tasks.find((t) => t.id === "st-t1")!;
    expect(diffTaskPatch(navTask, {
      title: "Новое имя",
      note: navTask.note ?? "",
      dueDate: navTask.dueDate?.slice(0, 10) ?? "",
      sum: navTask.sum != null ? String(navTask.sum) : "",
      place: navTask.stepId ?? "",
    })).toEqual({});

    const custom = stage.tasks.find((t) => t.id === "st-own")!;
    expect(
      diffTaskPatch(custom, {
        title: "Своя переименованная",
        note: "заметка",
        dueDate: "",
        sum: "1000",
        place: "",
      }),
    ).toEqual({
      title: "Своя переименованная",
      note: "заметка",
      sum: 1000,
    });

    const t2 = stage.tasks.find((t) => t.id === "st-t2")!;
    expect(
      diffTaskPatch(t2, {
        title: t2.title,
        note: t2.note ?? "",
        dueDate: "2026-12-15",
        sum: String(t2.sum),
        place: "L2-survey",
      }),
    ).toEqual({ dueDate: "2026-12-15" });
  });

  it("formatWorkAddAfterResponse counts new L2 steps and tasks from server diff", () => {
    const before = DETAIL_FIXTURE_APP_B.r.stages[0]!;
    const tpl = before.tasks[0]!;
    const extra = (id: string, title: string): (typeof before.tasks)[number] => ({
      ...tpl,
      id,
      title,
      stepId: "L2-7-3",
      workId: "plumbing",
      nestedSubStageId: null,
    });
    const after = {
      ...before,
      tasks: [...before.tasks, extra("new-1", "Новая из навигатора"), extra("new-2", "Ещё задача L2-7-3")],
    };
    const msg = formatWorkAddAfterResponse(
      before,
      after,
      null,
      NAVIGATOR_FIXTURE_APP_B,
      "L1-7",
    );
    expect(msg).toBe("Добавлено: 1 подэтап · 2 задачи.");
    const withOwn = formatWorkAddAfterResponse(
      before,
      after,
      "Мой узел",
      NAVIGATOR_FIXTURE_APP_B,
      "L1-7",
    );
    expect(withOwn).toBe("Добавлено: 2 подэтапа · 2 задачи.");
  });

  it("shouldDeleteSubImmediately for nested or empty top-level subs", () => {
    const engStage = DETAIL_FIXTURE_APP_B.r.stages[0]!;
    const nested = engStage.subs!.find((s) => s.id === "sub-nested-custom")!;
    const top = engStage.subs!.find((s) => s.id === "sub-top-custom")!;
    expect(shouldDeleteSubImmediately(nested, engStage)).toBe(true);
    expect(shouldDeleteSubImmediately(top, engStage)).toBe(false);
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

  it("prefers stagesL1 steps over rtStages.stages when both are present", () => {
    const ref = mapNavigatorWire({
      objectType: "apartment-new",
      roomType: null,
      rtStages: [
        {
          id: "L1-7",
          name: "Инженерия",
          icon: "zap",
          works: [],
          stages: [{ id: "rt-wrong", title: "Из rtStages" }],
        },
      ],
      stagesL1: [
        {
          id: "L1-7",
          title: "Инженерия",
          stages: [{ id: "L2-7-1", title: "Электромонтаж (скрытый)", duration: "5" }],
        },
      ],
    });
    expect(ref.stages[0]!.steps?.map((s) => s.id)).toEqual(["L2-7-1"]);
  });
});