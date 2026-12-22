import type { NavIconKey } from "@/components/layout/NavIcons";
import type { CabinetVariant } from "./types";

/** Maps prototype `sectionIcon` (lucide id) to shell nav icons. */
export function cabinetVariantSectionNavIcon(variant: CabinetVariant): NavIconKey {
  switch (variant.sectionIcon) {
    case "clipboard-list":
      return "clipboardList";
    case "map-pin":
      return "mapPin";
    case "file-text":
      return "fileText";
    case "route":
    default:
      return "route";
  }
}