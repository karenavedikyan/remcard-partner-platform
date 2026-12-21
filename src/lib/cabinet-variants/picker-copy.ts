import type { CabinetVariant } from "./types";

/** Visible title in profile picker (prototype `format`). */
export function cabinetVariantPickerTitle(variant: CabinetVariant): string {
  return variant.format;
}

/** Hint for which work the drawn variant is for (`muted`, then `drawnFor`, then list label). */
export function cabinetVariantPickerHint(variant: CabinetVariant): string {
  if (variant.muted?.trim()) return variant.muted.trim();
  if (variant.drawnFor?.trim()) return `Для направления: ${variant.drawnFor.trim()}`;
  return variant.list;
}