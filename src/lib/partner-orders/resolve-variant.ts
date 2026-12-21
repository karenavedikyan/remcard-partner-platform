import { resolveCabinetVariant } from "@/lib/cabinet-variants/resolve";
import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { isPartnerOrderVariantId } from "@/lib/partner-orders/types";

export function resolvePartnerOrdersCabinetVariant(input: {
  partnerType: string | null;
  specializations: readonly string[];
}): CabinetVariant | null {
  const resolved = resolveCabinetVariant({
    partnerType: input.partnerType,
    specializations: [...input.specializations],
  });
  if (!resolved || !isPartnerOrderVariantId(resolved.id)) return null;
  return resolved;
}