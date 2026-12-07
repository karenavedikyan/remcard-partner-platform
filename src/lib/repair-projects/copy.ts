import type { CabinetNavMode } from "@/lib/cabinet-nav/mode";

export const REPAIR_PROJECTS_PAGE_TITLE = "Проекты";

export const REPAIR_PROJECTS_PAGE_DESCRIPTION =
  "Ремонт объекта от старта до финиша: этапы, расчёты, команда и деньги.";

export function repairProjectsPageEyebrow(navMode: CabinetNavMode): string {
  if (navMode === "business-company") return "Компания";
  if (navMode === "business-store") return "Магазин";
  return "Специалист";
}
