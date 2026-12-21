import { cabinetVariantNavItem } from "@/lib/cabinet-variants/nav-keys";
import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import type { PartnerOrderWire } from "@/lib/partner-orders/types";

const MATERIALS_PATH_LABEL = "Материалы";

/** Ссылка на экран заявок на материалы в кабинете (покупки по проектам), только шаг «Материалы» у С-3. */
export function partnerOrderMaterialsStepHref(
  variant: CabinetVariant,
  order: Pick<PartnerOrderWire, "variantId" | "stageIndex" | "closedAt">,
): string | null {
  if (order.variantId !== "c3" || order.closedAt) return null;
  const materialsIndex = variant.path.indexOf(MATERIALS_PATH_LABEL);
  if (materialsIndex < 0 || order.stageIndex !== materialsIndex) return null;
  if (!variant.pins?.includes("mat")) return null;
  return cabinetVariantNavItem("mat", variant).href;
}