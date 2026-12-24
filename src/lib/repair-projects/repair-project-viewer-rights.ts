import type { RepairProjectDetailTab, RepairProjectViewer } from "@/lib/repair-projects/detail-types";
import { repairProjectCanDownloadFull } from "@/lib/repair-projects/lifecycle-logic";
import type { RepairProjectViewerRole } from "@/lib/repair-projects/types";

export function repairProjectShowCalcsTab(viewer: Pick<RepairProjectViewer, "isLead" | "canViewQuotes">): boolean {
  return viewer.isLead && viewer.canViewQuotes;
}

export function repairProjectShowMoneyTab(viewer: Pick<RepairProjectViewer, "canSeeMoney">): boolean {
  return viewer.canSeeMoney;
}

export function repairProjectDetailTabAllowed(
  tab: RepairProjectDetailTab,
  viewer: RepairProjectViewer,
): boolean {
  if (tab === "money") return repairProjectShowMoneyTab(viewer);
  if (tab === "calcs") return repairProjectShowCalcsTab(viewer);
  return true;
}

export function repairProjectRouteActionAllowed(
  act: string,
  viewer: Pick<RepairProjectViewer, "canSeeMoney" | "canViewQuotes">,
): boolean {
  if (!viewer.canSeeMoney && (act === "tab:money" || act.startsWith("money"))) {
    return false;
  }
  if (
    !viewer.canViewQuotes &&
    (act === "tab:calcs" ||
      act === "calc-add" ||
      act === "view:cust" ||
      act.startsWith("calc:") ||
      act.startsWith("offer"))
  ) {
    return false;
  }
  return true;
}

export function repairProjectExportAllowsFull(
  viewerRole: RepairProjectViewerRole | null,
  viewer: Pick<RepairProjectViewer, "canSeeMoney">,
): boolean {
  const role = viewerRole ?? "observer";
  return repairProjectCanDownloadFull(role) && viewer.canSeeMoney;
}