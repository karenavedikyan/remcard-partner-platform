import type {
  RepairProjectRoute,
  RepairProjectRouteStage,
  RepairProjectRouteTask,
  RepairProjectStageStatus,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import { activeTasks, trackStationSubtitle } from "@/lib/repair-projects/project-route-logic";

export type MemberStageItem = {
  stage: RepairProjectRouteStage;
  tasks: RepairProjectRouteTask[];
};

export type LoadQuantities = {
  stages: number;
  active: number;
  todo: number;
  done: number;
  tasks: number;
  left: number;
};

function taskResponsibleMemberId(
  task: RepairProjectRouteTask,
  leadMemberId: string | null,
): string | null {
  return task.responsibleMemberId ?? leadMemberId;
}

export function memberStageItems(
  project: RepairProjectRoute,
  memberId: string | null,
  leadMemberId: string | null,
): MemberStageItem[] {
  if (!memberId) return [];
  const out: MemberStageItem[] = [];
  for (const stage of project.stages) {
    const tasks = activeTasks(stage).filter(
      (t) => taskResponsibleMemberId(t, leadMemberId) === memberId,
    );
    if (!tasks.length) continue;
    out.push({ stage, tasks });
  }
  return out;
}

export function stageLoadBusy(status: RepairProjectStageStatus): boolean {
  return status === "active" || status === "review";
}

export function loadOf(items: MemberStageItem[]): LoadQuantities {
  const tasks = items.flatMap((i) => i.tasks);
  const n = (f: (st: RepairProjectRouteStage) => boolean) =>
    items.filter((i) => f(i.stage)).length;
  return {
    stages: items.length,
    active: n((st) => stageLoadBusy(st.status)),
    todo: n((st) => st.status === "todo"),
    done: n((st) => st.status === "done"),
    tasks: tasks.length,
    left: tasks.filter((t) => !t.done).length,
  };
}

export function leadReviewGenitive(project: RepairProjectRoute): string {
  if (project.scope === "whole") return "прораба";
  const role = project.role?.toLowerCase() ?? "";
  if (role.includes("дизайн")) return "дизайнера";
  return "ведущего проекта";
}

export function stageExecStatusLabel(
  stage: RepairProjectRouteStage,
  viewer: RepairProjectViewer,
  project: RepairProjectRoute,
): string {
  if (stage.status === "review" && !viewer.isLead) {
    return `На приёмке у ${leadReviewGenitive(project)}`;
  }
  return trackStationSubtitle(stage);
}