import { CABINET_VARIANTS, DRAWN_CABINET_VARIANT_IDS } from "./variants";
import type { CabinetVariant, CabinetVariantId, CabinetVariantRole } from "./types";

const DRAWN_SET = new Set<string>(DRAWN_CABINET_VARIANT_IDS);

export function isCabinetVariantId(value: unknown): value is CabinetVariantId {
  return typeof value === "string" && DRAWN_SET.has(value);
}

export function cabinetVariantRoleForPartnerType(
  partnerType: string | null | undefined,
): CabinetVariantRole | null {
  switch (partnerType) {
    case "MASTER":
      return "specialist";
    case "STORE":
      return "store";
    case "COMPANY":
      return "company";
    default:
      return null;
  }
}

export function cabinetVariantsForPartnerType(
  partnerType: string | null | undefined,
): CabinetVariant[] {
  const role = cabinetVariantRoleForPartnerType(partnerType);
  if (!role) return [];
  return DRAWN_CABINET_VARIANT_IDS.filter((id) => CABINET_VARIANTS[id].role === role).map(
    (id) => CABINET_VARIANTS[id],
  );
}