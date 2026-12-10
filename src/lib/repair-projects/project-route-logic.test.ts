import { describe, expect, it } from "vitest";
import { DETAIL_FIXTURE_ACTIVE, DETAIL_FIXTURE_FRESH } from "@/lib/repair-projects/detail-fixtures";
import {
  activeTasks,
  countTasksProgress,
  currentProjectStage,
  repairProjectActionHref,
  repairProjectTabFromParam,
  routeMilestones,
  routeNowCta,
  routeNowEyebrow,
  routePace,
  stagePathSteps,
  visibleRouteActions,
} from "@/lib/repair-projects/project-route-logic";
import { repairProjectStageProgressPercent } from "@/lib/repair-projects/repair-project-progress-logic";

describe("project-route-logic", () => {
  it("resolves tab param with overview default", () => {
    expect(repairProjectTabFromParam(null)).toBe("overview");
    expect(repairProjectTabFromParam("stages")).toBe("stages");
    expect(repairProjectTabFromParam("calcs")).toBe("calcs");
    expect(repairProjectTabFromParam("unknown")).toBe("overview");
  });

  it("builds action hrefs for stage and tabs only", () => {
    expect(repairProjectActionHref("p1", "stage:L1-0:tasks")).toBe(
      "/projects/p1/stages/L1-0",
    );
    expect(repairProjectActionHref("p1", "stage:L1-0:photos")).toBe(
      "/projects/p1/stages/L1-0?tab=photos",
    );
    expect(repairProjectActionHref("p1", "tab:overview")).toBe("/projects/p1");
    expect(repairProjectActionHref("p1", "tab:team")).toBe("/projects/p1?tab=team");
  });

  it("picks current stage and path from fixture", () => {
    const st = currentProjectStage(DETAIL_FIXTURE_ACTIVE.r.stages);
    expect(st?.stageL1Id).toBe("L1-0");
    const path = stagePathSteps(st!);
    expect(path.at).toBe(0);
    expect(path.fillPercent).toBe(repairProjectStageProgressPercent(st!));
    expect(path.steps[0]!.subtitle).toBe("1 из 3");
  });

  it("counts tasks without skipped", () => {
    const withSkip = {
      ...DETAIL_FIXTURE_ACTIVE.r.stages[0]!,
      tasks: [
        ...DETAIL_FIXTURE_ACTIVE.r.stages[0]!.tasks,
        {
          id: "skip",
          title: "skip",
          done: false,
          skipped: true,
          responsibleMemberId: null,
          dueDate: null,
          workId: null,
          sum: null,
          note: null,
          stepId: null,
          nestedSubStageId: null,
        },
      ],
    };
    const { total } = countTasksProgress([withSkip]);
    expect(total).toBe(activeTasks(withSkip).length);
    expect(total).toBe(3);
  });

  it("computes route pace with fixed now and server progress", () => {
    const r = DETAIL_FIXTURE_ACTIVE.r;
    const now = new Date("2027-03-01T12:00:00");
    const pace = routePace(r, r.progress, now);
    expect(pace?.label).toBeTruthy();
    expect(pace?.total).toBeGreaterThan(0);
  });

  it("filters duplicate task actions from overview list", () => {
    const acts = visibleRouteActions(DETAIL_FIXTURE_ACTIVE.r.actions);
    expect(acts).toHaveLength(0);
    const freshActs = visibleRouteActions(DETAIL_FIXTURE_FRESH.r.actions);
    expect(freshActs).toHaveLength(1);
    expect(repairProjectActionHref("p1", freshActs[0]!.act)).toBe("/projects/p1?view=cust");
  });

  it("routeNowEyebrow always includes stage index for lead view", () => {
    const st = DETAIL_FIXTURE_ACTIVE.r.stages[0]!;
    expect(routeNowEyebrow(st, 0, 1)).toBe("Сейчас в работе · этап 1 из 1");
  });

  it("routeNowCta uses secondary open when all tasks done", () => {
    const st = {
      ...DETAIL_FIXTURE_ACTIVE.r.stages[0]!,
      status: "active" as const,
      tasks: DETAIL_FIXTURE_ACTIVE.r.stages[0]!.tasks.map((t) => ({ ...t, done: true })),
    };
    const cta = routeNowCta(st);
    expect(cta.label).toBe("Открыть этап");
    expect(cta.primary).toBe(false);
  });

  it("marks milestone flags on fresh project", () => {
    const miles = routeMilestones(DETAIL_FIXTURE_FRESH.r);
    expect(miles.find((m) => m.label === "Проект создан")?.got).toBe(true);
    expect(miles.find((m) => m.label === "Заказчик в проекте")?.got).toBe(false);
  });
});