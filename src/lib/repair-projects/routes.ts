import type { RepairProjectDetailTab } from "@/lib/repair-projects/detail-types";

export const REPAIR_PROJECTS_HREF = "/projects";

export type RepairProjectStageTab = "tasks" | "photos" | "expenses";

export function repairProjectPath(
  projectId: string,
  tab?: RepairProjectDetailTab,
): string {
  const base = `${REPAIR_PROJECTS_HREF}/${encodeURIComponent(projectId)}`;
  if (!tab || tab === "overview") return base;
  return `${base}?tab=${encodeURIComponent(tab)}`;
}

export function repairProjectCalcPath(projectId: string, calcId: string): string {
  return `${REPAIR_PROJECTS_HREF}/${encodeURIComponent(projectId)}/calcs/${encodeURIComponent(calcId)}`;
}

export function repairProjectOfferPath(projectId: string): string {
  return `${REPAIR_PROJECTS_HREF}/${encodeURIComponent(projectId)}/offer`;
}

export function repairProjectStagePath(
  projectId: string,
  stageL1Id: string,
  tab?: RepairProjectStageTab,
): string {
  const base = `${REPAIR_PROJECTS_HREF}/${encodeURIComponent(projectId)}/stages/${encodeURIComponent(stageL1Id)}`;
  if (!tab || tab === "tasks") return base;
  return `${base}?tab=${encodeURIComponent(tab)}`;
}

export function repairProjectAfterCreatePath(projectId: string): string {
  return repairProjectPath(projectId);
}