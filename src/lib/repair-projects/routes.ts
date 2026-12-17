import type { RepairProjectDetailTab } from "@/lib/repair-projects/detail-types";

export const REPAIR_PROJECTS_HREF = "/projects";

export function repairProjectNewWizardPath(
  draftProjectId?: string,
  opts?: { continueStages?: boolean },
): string {
  const base = `${REPAIR_PROJECTS_HREF}/new`;
  const params = new URLSearchParams();
  if (draftProjectId) params.set("draft", draftProjectId);
  if (opts?.continueStages) params.set("continue", "stages");
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

export type RepairProjectStageTab = "tasks" | "photos" | "expenses" | "extras" | "buy";

export const REPAIR_PROJECTS_PURCHASES_HREF = `${REPAIR_PROJECTS_HREF}/purchases`;
export const REPAIR_PROJECTS_PEOPLE_HREF = `${REPAIR_PROJECTS_HREF}/people`;
export const REPAIR_PROJECTS_TASKS_HREF = `${REPAIR_PROJECTS_HREF}/tasks`;
export const REPAIR_PROJECTS_RATES_HREF = `${REPAIR_PROJECTS_HREF}/rates`;

export function repairProjectPersonPath(personKey: string): string {
  return `${REPAIR_PROJECTS_PEOPLE_HREF}/${encodeURIComponent(personKey)}`;
}

export function repairProjectPath(
  projectId: string,
  tab?: RepairProjectDetailTab,
): string {
  const base = `${REPAIR_PROJECTS_HREF}/${encodeURIComponent(projectId)}`;
  if (!tab || tab === "overview") return base;
  return `${base}?tab=${encodeURIComponent(tab)}`;
}

export function repairProjectPathWithSay(projectId: string, say: string): string {
  const base = repairProjectPath(projectId);
  return `${base}?say=${encodeURIComponent(say)}`;
}

/** Экран добавления заказчика (view cust) на карточке проекта. */
export function repairProjectCustomerViewPath(
  projectId: string,
  fromTab: RepairProjectDetailTab = "overview",
): string {
  const qs = new URLSearchParams({ view: "cust" });
  if (fromTab !== "overview") qs.set("from", fromTab);
  return `${repairProjectPath(projectId)}?${qs.toString()}`;
}

export function repairProjectCustomerReturnTab(from: string | null): RepairProjectDetailTab {
  if (from === "stages") return "stages";
  if (from === "calcs") return "calcs";
  if (from === "buy") return "buy";
  if (from === "team") return "team";
  if (from === "money") return "money";
  if (from === "files") return "files";
  return "overview";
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

export function repairProjectMaterialRequestPath(
  projectId: string,
  stageL1Id: string,
  options?: { from?: string; view?: "replies" },
): string {
  const base = `${REPAIR_PROJECTS_HREF}/${encodeURIComponent(projectId)}/stages/${encodeURIComponent(stageL1Id)}/request`;
  const qs = new URLSearchParams();
  if (options?.from) qs.set("from", options.from);
  if (options?.view === "replies") qs.set("view", "replies");
  const tail = qs.toString();
  return tail ? `${base}?${tail}` : base;
}

export function materialRequestPublicPath(token: string): string {
  return `/m/${encodeURIComponent(token)}`;
}