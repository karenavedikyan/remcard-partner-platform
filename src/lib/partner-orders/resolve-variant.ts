import { resolveCabinetVariant } from "@/lib/cabinet-variants/resolve";
import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { isPartnerOrderVariantId, type PartnerOrderVariantId } from "@/lib/partner-orders/types";

export type PartnerOrdersCabinetVariant = CabinetVariant & { id: PartnerOrderVariantId };

export function partnerOrdersCabinetVariantFromEffective(
  cabinetVariant: CabinetVariant | null | undefined,
): PartnerOrdersCabinetVariant | null {
  if (!cabinetVariant || !isPartnerOrderVariantId(cabinetVariant.id)) return null;
  return cabinetVariant as PartnerOrdersCabinetVariant;
}

export function resolvePartnerOrdersCabinetVariant(input: {
  partnerType: string | null;
  specializations: readonly string[];
}): CabinetVariant | null {
  const resolved = resolveCabinetVariant({
    partnerType: input.partnerType,
    specializations: [...input.specializations],
  });
  return partnerOrdersCabinetVariantFromEffective(resolved);
}