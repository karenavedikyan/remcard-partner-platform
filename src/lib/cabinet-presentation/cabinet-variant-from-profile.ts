import {
  cabinetVariantProfileFromProfileResponse,
  normalizeCabinetVariantOverride,
  resolveEffectiveCabinetVariant,
} from "@/lib/cabinet-variants";
import type { CabinetVariant, CabinetVariantId } from "@/lib/cabinet-variants/types";
import type { AuthUser, ProProfileResponse } from "@/lib/types";
import type { WorkplacePartnerType } from "./types";

export type CabinetVariantFromProfileResult = {
  cabinetVariant: CabinetVariant | null;
  cabinetVariantPartnerType: string | null;
  cabinetVariantSpecializations: readonly string[];
  cabinetVariantOverride: CabinetVariantId | null;
};

/** Тот же расчёт варианта кабинета, что на главной и в меню (workingProfile, организация, ручной выбор). */
export function resolveCabinetVariantFromProfileResponse(input: {
  user: AuthUser;
  workplacePartnerType: WorkplacePartnerType | null;
  profile: ProProfileResponse;
}): CabinetVariantFromProfileResult {
  const slice = cabinetVariantProfileFromProfileResponse({
    user: input.user,
    workplacePartnerType: input.workplacePartnerType,
    profile: input.profile,
  });
  const cabinetVariantOverride = normalizeCabinetVariantOverride(
    slice.partnerType,
    input.profile.user?.cabinetVariantOverride ?? null,
  );
  const cabinetVariant = resolveEffectiveCabinetVariant({
    partnerType: slice.partnerType,
    specializations: slice.specializations,
    override: cabinetVariantOverride,
  });
  return {
    cabinetVariant,
    cabinetVariantPartnerType: slice.partnerType,
    cabinetVariantSpecializations: slice.specializations,
    cabinetVariantOverride,
  };
}