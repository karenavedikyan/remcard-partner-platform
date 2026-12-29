import { UNKNOWN_CATEGORY_DISPLAY_LABEL } from "@/lib/category-display";
import { masterDirectionLabel } from "@/lib/master-direction-label";

function hasCyrillic(text: string): boolean {
  return /[а-яА-ЯёЁ]/.test(text);
}

function siteClientLeadStagePartLabel(part: string): string {
  const trimmed = part.trim();
  if (!trimmed) return "";
  let label = masterDirectionLabel(trimmed);
  if (label === UNKNOWN_CATEGORY_DISPLAY_LABEL && trimmed !== trimmed.toLowerCase()) {
    label = masterDirectionLabel(trimmed.toLowerCase());
  }
  if (label !== UNKNOWN_CATEGORY_DISPLAY_LABEL) return label;
  if (hasCyrillic(trimmed)) return trimmed;
  return "";
}

/** Russian labels for site lead `stage` (comma-separated trade / L1 codes from remcard.ru). */
export function siteClientLeadStageDisplay(stage: string | null | undefined): string {
  const raw = (stage ?? "").trim();
  if (!raw) return "";
  const labels = raw
    .split(",")
    .map((part) => siteClientLeadStagePartLabel(part))
    .filter(Boolean);
  return labels.join(", ");
}