import { CABINET_VARIANTS, DRAWN_CABINET_VARIANT_IDS } from "./variants";
import { resolveCabinetVariant } from "./resolve";
import type { CabinetVariant, CabinetVariantId, CabinetVariantProfile, CabinetVariantRole } from "./types";

function partnerTypeForVariantRole(role: CabinetVariantRole): string {
  switch (role) {
    case "specialist":
      return "MASTER";
    case "store":
      return "STORE";
    case "company":
      return "COMPANY";
  }
}

function isDrawnVariantId(value: string | null | undefined): value is CabinetVariantId {
  return Boolean(value && (DRAWN_CABINET_VARIANT_IDS as readonly string[]).includes(value));
}

function variantAllowedForPartnerType(
  variant: CabinetVariant,
  partnerType: string | null,
): boolean {
  if (!partnerType) return false;
  return partnerType === partnerTypeForVariantRole(variant.role);
}

/**
 * Manual profile selection wins over {@link resolveCabinetVariant}; null keeps the legacy shell.
 */
export function resolveEffectiveCabinetVariant(input: {
  manualVariantId: CabinetVariantId | string | null | undefined;
  profile: CabinetVariantProfile;
}): CabinetVariant | null {
  const { manualVariantId, profile } = input;
  const manualTrimmed = manualVariantId?.trim() ?? null;
  if (isDrawnVariantId(manualTrimmed)) {
    const manual = CABINET_VARIANTS[manualTrimmed];
    if (variantAllowedForPartnerType(manual, profile.partnerType)) {
      return manual;
    }
  }
  return resolveCabinetVariant(profile);
}