import { resolveCabinetVariant } from "./resolve";
import { cabinetVariantsForPartnerType, isCabinetVariantId } from "./role-filter";
import { CABINET_VARIANTS } from "./variants";
import type { CabinetVariant, CabinetVariantId } from "./types";

export function normalizeCabinetVariantOverride(
  partnerType: string | null | undefined,
  raw: unknown,
): CabinetVariantId | null {
  if (raw === null || raw === undefined) return null;
  if (!isCabinetVariantId(raw)) return null;
  const allowed = cabinetVariantsForPartnerType(partnerType).map((v) => v.id);
  return allowed.includes(raw) ? raw : null;
}

export function resolveEffectiveCabinetVariant(input: {
  partnerType: string | null | undefined;
  specializations: readonly string[];
  override: CabinetVariantId | null;
}): CabinetVariant | null {
  const allowedIds = new Set(
    cabinetVariantsForPartnerType(input.partnerType).map((variant) => variant.id),
  );
  if (input.override && allowedIds.has(input.override)) {
    return CABINET_VARIANTS[input.override];
  }
  return resolveCabinetVariant({
    partnerType: input.partnerType ?? null,
    specializations: input.specializations,
  });
}

export function resolveEffectiveCabinetVariantId(input: {
  partnerType: string | null | undefined;
  specializations: readonly string[];
  override: CabinetVariantId | null;
}): CabinetVariantId | null {
  return resolveEffectiveCabinetVariant(input)?.id ?? null;
}