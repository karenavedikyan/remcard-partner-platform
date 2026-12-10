import { describe, expect, it } from "vitest";
import type { RepairProjectRouteStage } from "@/lib/repair-projects/detail-types";
import { RemcardApiError } from "@/lib/api-client";
import {
  buildStageSubmitBody,
  canRecallStage,
  canSubmitStage,
  extraStatusPill,
  openTasksCount,
  stageSubmitApiMessage,
  submitChecklist,
  sumAcceptedExtras,
} from "@/lib/repair-projects/stage-submit-logic";

const stage = (
  partial: Partial<RepairProjectRouteStage>,
): RepairProjectRouteStage => ({
  id: "st1",
  stageL1Id: "L1-0",
  name: "Диагностика",
  status: "active",
  workIds: [],
  sortOrder: 0,
  startDate: null,
  finishDate: null,
  progress: 0,
  tasks: [],
  ...partial,
});

describe("stage-submit-logic", () => {
  it("builds submit checklist with task and photo warnings", () => {
    const rows = submitChecklist(
      stage({
        tasks: [
          {
            id: "t1",
            title: "A",
            done: false,
            skipped: false,
            responsibleMemberId: null,
            dueDate: null,
            workId: null,
            sum: null,
            note: null,
            stepId: "L2-1",
            nestedSubStageId: null,
          },
        ],
        photos: [],
      }),
    );
    expect(rows.find((r) => r.id === "tasks")?.tone).toBe("warn");
    expect(rows.find((r) => r.id === "photos")?.tone).toBe("warn");
    expect(rows.some((r) => r.id === "hidden")).toBe(true);
  });

  it("buildStageSubmitBody adds confirmOpenTasks when tasks are open", () => {
    const withOpen = stage({
      tasks: [
        {
          id: "t1",
          title: "",
          done: false,
          skipped: false,
          responsibleMemberId: null,
          dueDate: null,
          workId: null,
          sum: null,
          note: null,
          stepId: null,
          nestedSubStageId: null,
        },
      ],
    });
    expect(buildStageSubmitBody(withOpen, "коммент")).toEqual({
      comment: "коммент",
      confirmOpenTasks: true,
    });
    expect(buildStageSubmitBody(stage({ tasks: [] }), null)).toEqual({ comment: null });
  });

  it("stageSubmitApiMessage surfaces backend text on 400", () => {
    const msg = stageSubmitApiMessage(
      new RemcardApiError(400, "На этапе 2 незакрытых задач — подтвердите сдачу", {
        errorCode: "repair_stage_open_tasks",
      }),
    );
    expect(msg).toContain("незакрытых задач");
  });

  it("counts open tasks", () => {
    expect(
      openTasksCount(
        stage({
          tasks: [
            {
              id: "t1",
              title: "",
              done: true,
              skipped: false,
              responsibleMemberId: null,
              dueDate: null,
              workId: null,
              sum: null,
              note: null,
              stepId: null,
              nestedSubStageId: null,
            },
            {
              id: "t2",
              title: "",
              done: false,
              skipped: false,
              responsibleMemberId: null,
              dueDate: null,
              workId: null,
              sum: null,
              note: null,
              stepId: null,
              nestedSubStageId: null,
            },
          ],
        }),
      ),
    ).toBe(1);
  });

  it("gates submit and recall by status", () => {
    const viewer = { userId: "u", memberId: "m", role: "lead" as const, isLead: true };
    expect(canSubmitStage(viewer, stage({ status: "active" }))).toBe(true);
    expect(canSubmitStage(viewer, stage({ status: "review" }))).toBe(false);
    expect(canRecallStage(viewer, stage({ status: "review" }))).toBe(true);
    expect(canRecallStage(viewer, stage({ status: "active" }))).toBe(false);
  });

  it("sums accepted extras and labels status", () => {
    expect(
      sumAcceptedExtras([
        { id: "1", title: "A", sum: 1000, status: "accepted", sentAt: "", respondedAt: null },
        { id: "2", title: "B", sum: 500, status: "sent", sentAt: "", respondedAt: null },
      ]),
    ).toBe(1000);
    expect(extraStatusPill("sent")[0]).toContain("Ждёт ответа");
    expect(extraStatusPill("accepted")[0]).toBe("Согласовано");
  });
});