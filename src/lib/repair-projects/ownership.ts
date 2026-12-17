import type {
  RepairProjectRoute,
  RepairProjectRouteStage,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import { activeTasks } from "@/lib/repair-projects/project-route-logic";
import { pluralRu } from "@/lib/repair-projects/format";

export type StageOwnKind = "me" | "mix" | "team";

export const OWN_RU: Record<StageOwnKind, string> = {
  me: "Делаю я",
  mix: "Я и другие",
  team: "Делают другие",
};

export function shortWho(name: string): string {
  const m = /^([А-ЯЁA-Z][а-яёa-z-]+) ([А-ЯЁA-Z])[а-яёa-z-]+$/.exec(name.trim());
  return m ? `${m[1]} ${m[2]}.` : name.trim();
}

function memberLabel(
  memberId: string,
  members: RepairProjectRoute["members"],
  viewerMemberId: string | null,
): string {
  if (viewerMemberId && memberId === viewerMemberId) return "Я";
  const m = members.find((x) => x.id === memberId);
  return m?.displayName?.trim() ?? "";
}

/** Исполнитель задачи: явный ответственный или ведущий. */
export function taskExecutorMemberId(
  task: { responsibleMemberId: string | null },
  leadMemberId: string | null,
): string | null {
  return task.responsibleMemberId ?? leadMemberId;
}

/** Участники-исполнители этапа (id), без пропущенных задач; пустой этап — ведущий. */
export function stageExecutorMemberIds(
  stage: RepairProjectRouteStage,
  leadMemberId: string | null,
): string[] {
  const tasks = activeTasks(stage);
  if (!tasks.length) {
    return leadMemberId ? [leadMemberId] : [];
  }
  const ids = [
    ...new Set(
      tasks
        .map((t) => taskExecutorMemberId(t, leadMemberId))
        .filter((id): id is string => !!id),
    ),
  ];
  return ids;
}

export function stageOwn(
  stage: RepairProjectRouteStage,
  viewerMemberId: string | null,
  leadMemberId: string | null,
): StageOwnKind {
  const executors = stageExecutorMemberIds(stage, leadMemberId);
  const others = executors.filter((id) => !viewerMemberId || id !== viewerMemberId);
  if (!others.length) return "me";
  if (viewerMemberId && executors.includes(viewerMemberId)) return "mix";
  return "team";
}

export function projectShared(
  project: Pick<RepairProjectRoute, "stages">,
  viewerMemberId: string | null,
  leadMemberId: string | null,
): boolean {
  return project.stages.some((st) => stageOwn(st, viewerMemberId, leadMemberId) !== "me");
}

/** Чужой этап ведущего: делает только команда, без смотрящего. */
export function stageForeign(
  viewer: RepairProjectViewer,
  stage: RepairProjectRouteStage,
  leadMemberId: string | null,
): boolean {
  return !!viewer.isLead && stageOwn(stage, viewer.memberId, leadMemberId) === "team";
}

export function stageOwnOthersLabel(
  stage: RepairProjectRouteStage,
  members: RepairProjectRoute["members"],
  viewerMemberId: string | null,
  leadMemberId: string | null,
): string {
  const executors = stageExecutorMemberIds(stage, leadMemberId);
  const otherIds = executors.filter((id) => !viewerMemberId || id !== viewerMemberId);
  if (!otherIds.length) return "";
  if (otherIds.length > 1) {
    return `${otherIds.length}\u00a0${pluralRu(otherIds.length, "человек", "человека", "человек")}`;
  }
  const name = memberLabel(otherIds[0]!, members, viewerMemberId);
  return shortWho(name);
}

export function stageOwnExecutorNames(
  stage: RepairProjectRouteStage,
  members: RepairProjectRoute["members"],
  viewerMemberId: string | null,
  leadMemberId: string | null,
): string {
  const executors = stageExecutorMemberIds(stage, leadMemberId);
  return executors
    .map((id) => memberLabel(id, members, viewerMemberId))
    .filter(Boolean)
    .join(", ");
}

/** Подпись «делает …» для блока «Сейчас» — только чужие исполнители. */
export function stageDelegatedWhoLine(
  stage: RepairProjectRouteStage,
  members: RepairProjectRoute["members"],
  viewerMemberId: string | null,
  leadMemberId: string | null,
): string {
  const executors = stageExecutorMemberIds(stage, leadMemberId);
  const otherIds = executors.filter((id) => !viewerMemberId || id !== viewerMemberId);
  return otherIds
    .map((id) => shortWho(memberLabel(id, members, viewerMemberId)))
    .filter(Boolean)
    .join(", ");
}

export function countStagesByOwn(
  stages: RepairProjectRouteStage[],
  viewerMemberId: string | null,
  leadMemberId: string | null,
): Record<StageOwnKind, number> {
  const cnt: Record<StageOwnKind, number> = { me: 0, mix: 0, team: 0 };
  for (const st of stages) {
    cnt[stageOwn(st, viewerMemberId, leadMemberId)] += 1;
  }
  return cnt;
}