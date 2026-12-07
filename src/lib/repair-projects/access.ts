import type { CabinetPresentationSnapshot } from "@/lib/cabinet-presentation/types";
import type { MasterNavItem } from "@/lib/master-nav/sections";
import { REPAIR_PROJECTS_HREF } from "@/lib/repair-projects/routes";

export { REPAIR_PROJECTS_HREF };

export function repairProjectsNavVisible(
  presentation: Pick<CabinetPresentationSnapshot, "navMode">,
): boolean {
  return presentation.navMode === "master" || presentation.navMode === "business-company";
}

export function filterNavForRepairProjects(
  items: readonly MasterNavItem[],
  presentation: Pick<CabinetPresentationSnapshot, "navMode">,
): MasterNavItem[] {
  if (repairProjectsNavVisible(presentation)) return [...items];
  return items.filter((item) => item.href !== REPAIR_PROJECTS_HREF);
}