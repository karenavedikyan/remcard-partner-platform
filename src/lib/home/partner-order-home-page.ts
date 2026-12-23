import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { isPartnerOrderVariantId } from "@/lib/partner-orders/types";

/** Общий заголовок «Ваш кабинет» на `/` не показываем — в шапке главной варианта свои «Сегодня…». */
export function shouldOmitGenericHomePageHeading(
  cabinetVariant: CabinetVariant | null | undefined,
): boolean {
  return cabinetVariant != null && isPartnerOrderVariantId(cabinetVariant.id);
}