import type {
  RepairProjectRoute,
  RepairProjectRouteStage,
  RepairProjectViewer,
  TeamRights,
} from "@/lib/repair-projects/detail-types";
import { activeTasks } from "@/lib/repair-projects/project-route-logic";
import { stageForeign, stageOwnExecutorNames } from "@/lib/repair-projects/ownership";

export type { TeamRights };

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
  return r.teamRights ?? null;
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
  if (!rights) return false;
  return !rights.edit;
}

export function stageTeamMode(
  viewer: RepairProjectViewer,
  stage: RepairProjectRouteStage,
  leadMemberId: string | null,
  rights: TeamRights | null,
): TeamMode | null {
  if (!stageForeign(viewer, stage, leadMemberId)) return null;
  if (!rights) return null;
  if (stageTeamHidden(viewer, stage, leadMemberId, rights)) return "hidden";
  if (rights.edit) return "edit";
  return "view";
}

export function teamModeIcon(mode: TeamMode): "eye" | "pencil" | "lock" {
  const icon = TEAM_MODE[mode][0];
  if (icon === "pencil") return "pencil";
  if (icon === "lock") return "lock";
  return "eye";
}

/** Значок режима для «Делают другие»: этап, иначе проект. */
export function teamOwnTagIcon(
  stageMode: TeamMode | null,
  projectMode: TeamMode | null,
): "eye" | "pencil" | "lock" {
  if (stageMode) return teamModeIcon(stageMode);
  if (projectMode) return teamModeIcon(projectMode);
  return "eye";
}

const TEAM_STAGES_SUB_VIEW =
  "Эти этапы вы поручили. Они открываются только для просмотра.";
const TEAM_STAGES_SUB_EDIT =
  "Эти этапы вы поручили. Вы можете их менять; о каждом изменении исполнитель получит уведомление.";

export function teamStagesListSub(rights: TeamRights): string | null {
  if (!rights.view) return null;
  return rights.edit ? TEAM_STAGES_SUB_EDIT : TEAM_STAGES_SUB_VIEW;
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

/** Блокировка правок на чужом этапе ведущего (режим только просмотра). */
export function isStageContentReadOnly(
  viewer: RepairProjectViewer,
  stage: RepairProjectRouteStage,
  r: Pick<RepairProjectRoute, "members" | "teamRights">,
): boolean {
  const leadId = r.members.find((m) => m.role === "lead")?.id ?? null;
  const rights = resolvedTeamRights(r, viewer.isLead);
  return stageViewOnly(viewer, stage, leadId, rights);
}