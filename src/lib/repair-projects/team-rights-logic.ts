import type {
  RepairProjectRoute,
  RepairProjectRouteStage,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import { activeTasks } from "@/lib/repair-projects/project-route-logic";
import { stageForeign, stageOwnExecutorNames } from "@/lib/repair-projects/ownership";

export type TeamRights = { view: boolean; edit: boolean };

export type TeamMode = "hidden" | "edit" | "view";

export const TEAM_MODE: Record<TeamMode, readonly [icon: string, label: string]> = {
  hidden: ["lock", "просмотр отключён"],
  edit: ["pencil", "изменения включены"],
  view: ["eye", "только просмотр"],
};

export const REPAIR_STAGE_TEAM_VIEW_ONLY_CODE = "repair_stage_team_view_only";

export const STAGE_VIEW_ONLY_MESSAGE =
  "Этап только для просмотра. Менять его можно после включения в настройках проекта.";

export function resolvedTeamRights(
  r: Pick<RepairProjectRoute, "teamRights">,
  isLead: boolean,
): TeamRights | null {
  if (!isLead) return null;
  return r.teamRights ?? { view: true, edit: false };
}

export function projectTeamMode(
  rights: TeamRights | null,
  isLead: boolean,
): TeamMode | null {
  if (!isLead || !rights) return null;
  if (!rights.view) return "hidden";
  if (rights.edit) return "edit";
  return "view";
}

export function stageTeamHidden(
  viewer: RepairProjectViewer,
  stage: RepairProjectRouteStage,
  leadMemberId: string | null,
  rights: TeamRights | null,
): boolean {
  if (!rights || rights.view) return false;
  return stageForeign(viewer, stage, leadMemberId);
}

export function stageViewOnly(
  viewer: RepairProjectViewer,
  stage: RepairProjectRouteStage,
  leadMemberId: string | null,
  rights: TeamRights | null,
): boolean {
  if (!stageForeign(viewer, stage, leadMemberId)) return false;
  return !rights?.edit;
}

export function stageTeamMode(
  viewer: RepairProjectViewer,
  stage: RepairProjectRouteStage,
  leadMemberId: string | null,
  rights: TeamRights | null,
): TeamMode | null {
  if (!stageForeign(viewer, stage, leadMemberId)) return null;
  if (stageTeamHidden(viewer, stage, leadMemberId, rights)) return "hidden";
  if (rights?.edit) return "edit";
  return "view";
}

export function teamModeIcon(mode: TeamMode): "eye" | "pencil" | "lock" {
  const icon = TEAM_MODE[mode][0];
  if (icon === "pencil") return "pencil";
  if (icon === "lock") return "lock";
  return "eye";
}

export function teamStagesListSub(rights: TeamRights | null, isLead: boolean): string | null {
  const mode = projectTeamMode(rights, isLead);
  if (!mode) return null;
  if (mode === "hidden") {
    return "Просмотр работы исполнителей отключён: в карточке этапа видно только, кто делает и сколько выполнено.";
  }
  if (mode === "edit") {
    return "Вы можете менять порученные этапы. О каждом изменении исполнители получат уведомление.";
  }
  return "Порученные этапы открываются только для просмотра. Менять их можно в настройках проекта.";
}

export function stageDoneMetaLine(stage: RepairProjectRouteStage): string | null {
  const tasks = activeTasks(stage);
  if (!tasks.length) return null;
  const done = tasks.filter((t) => t.done).length;
  return `выполнено ${done} из ${tasks.length}`;
}

export function foreignStagePathHint(
  stage: RepairProjectRouteStage,
  members: RepairProjectRoute["members"],
  viewerMemberId: string | null,
  leadMemberId: string | null,
): string | null {
  const who = stageOwnExecutorNames(stage, members, viewerMemberId, leadMemberId);
  if (stage.status === "todo") {
    return who ? `этап начнёт ${who}.` : null;
  }
  if (stage.status !== "active") return null;
  const left = activeTasks(stage).filter((t) => !t.done).length;
  if (!left) return null;
  return who
    ? `задачи отмечает ${who}. Когда все будут закрыты — этап сдаётся заказчику.`
    : null;
}

export function formatForeignStageEditNotice(
  stage: RepairProjectRouteStage,
  members: RepairProjectRoute["members"],
  viewerMemberId: string | null,
  leadMemberId: string | null,
): string {
  const names = stageOwnExecutorNames(stage, members, viewerMemberId, leadMemberId)
    .split(", ")
    .map((n) => n.trim())
    .filter(Boolean);
  const who = names.length ? names.join(", ") : "исполнитель";
  const verb = names.length > 1 ? "получат" : "получит";
  return `${who} ${verb} уведомление: вы изменили этап «${stage.name}».`;
}

export function taskBoardViewOnly(
  detail: {
    viewer: RepairProjectViewer;
    r: Pick<RepairProjectRoute, "members" | "teamRights" | "stages">;
  },
  stageRowId: string,
): boolean {
  const leadId = detail.r.members.find((m) => m.role === "lead")?.id ?? null;
  const stage = detail.r.stages.find((s) => s.id === stageRowId);
  if (!stage) return false;
  const rights = resolvedTeamRights(detail.r, detail.viewer.isLead);
  return stageViewOnly(detail.viewer, stage, leadId, rights);
}

/** Блокировка правок содержимого этапа (исполнитель или ведущий в режиме просмотра). */
export function isStageContentReadOnly(
  viewer: RepairProjectViewer,
  stage: RepairProjectRouteStage,
  r: Pick<RepairProjectRoute, "members" | "teamRights">,
): boolean {
  if (!viewer.isLead) return true;
  const leadId = r.members.find((m) => m.role === "lead")?.id ?? null;
  const rights = resolvedTeamRights(r, viewer.isLead);
  return stageViewOnly(viewer, stage, leadId, rights);
}

export function repairStageTeamViewOnlyMessage(err: unknown): string | null {
  if (typeof err !== "object" || err === null) return null;
  const body = "body" in err ? (err as { body?: { errorCode?: string; code?: string } }).body : null;
  const code = body?.errorCode ?? body?.code;
  if (code === REPAIR_STAGE_TEAM_VIEW_ONLY_CODE) return STAGE_VIEW_ONLY_MESSAGE;
  return null;
}