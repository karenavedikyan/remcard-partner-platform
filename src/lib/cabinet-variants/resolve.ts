import {
  companyPlanVariantForSpecialization,
  storePlanVariantForSpecialization,
} from "./plan";
import { CABINET_VARIANTS } from "./variants";
import {
  cabinetVariantIdForSpecKey,
  platformSpecializationToSpecKey,
} from "./spec";
import type { CabinetVariant, CabinetVariantProfile, CabinetVariantRole } from "./types";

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

function partnerTypeMatchesVariant(
  partnerType: string | null,
  role: CabinetVariantRole,
): boolean {
  if (!partnerType) return false;
  return partnerType === partnerTypeForVariantRole(role);
}

function resolveStoreCabinetVariant(profile: CabinetVariantProfile): CabinetVariant | null {
  for (const raw of profile.specializations) {
    const variantId = storePlanVariantForSpecialization(raw);
    if (variantId) return CABINET_VARIANTS[variantId];
  }
  return null;
}

function resolveCompanyCabinetVariant(profile: CabinetVariantProfile): CabinetVariant | null {
  for (const raw of profile.specializations) {
    const match = companyPlanVariantForSpecialization(raw);
    if (match === "ambiguous" || match === null) continue;
    return CABINET_VARIANTS[match];
  }
  return null;
}

function resolveSpecialistCabinetVariant(profile: CabinetVariantProfile): CabinetVariant | null {
  for (const raw of profile.specializations) {
    const specKey = platformSpecializationToSpecKey(raw);
    if (specKey === null) continue;
    const variantId = cabinetVariantIdForSpecKey(specKey);
    if (!variantId) continue;
    const variant = CABINET_VARIANTS[variantId];
    if (!partnerTypeMatchesVariant(profile.partnerType, variant.role)) continue;
    return variant;
  }
  return null;
}

/**
 * Picks a drawn cabinet variant from profile specializations (prototype `SPEC` / `ORDER`, store/company `PLAN`).
 * Returns null when nothing matches — the live cabinet stays unchanged.
 */
export function resolveCabinetVariant(profile: CabinetVariantProfile): CabinetVariant | null {
  const partnerType = profile.partnerType?.trim() ?? null;
  if (partnerType === "STORE") return resolveStoreCabinetVariant(profile);
  if (partnerType === "COMPANY") return resolveCompanyCabinetVariant(profile);
  return resolveSpecialistCabinetVariant(profile);
}