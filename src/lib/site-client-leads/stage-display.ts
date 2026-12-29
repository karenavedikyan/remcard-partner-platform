import { siteAdminStagePartLabel } from "@/lib/site-client-leads/admin-stage-labels";

/** Russian labels for site lead `stage` (comma-separated codes from remcard.ru). */
export function siteClientLeadStageDisplay(stage: string | null | undefined): string {
  const raw = (stage ?? "").trim();
  if (!raw) return "";
  return raw
    .split(",")
    .map((part) => siteAdminStagePartLabel(part))
    .filter(Boolean)
    .join(", ");
}