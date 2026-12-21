import type { WorkplacePartnerType } from "@/lib/cabinet-presentation/types";
import type { AuthUser, ProProfileResponse } from "@/lib/types";
import type { CabinetVariantId } from "./types";
import type { CabinetVariantProfile } from "./types";

function partnerTypeForCabinetVariant(
  user: Pick<AuthUser, "partnerType">,
  workplacePartnerType: WorkplacePartnerType | null,
): string | null {
  if (workplacePartnerType === "STORE") return "STORE";
  if (workplacePartnerType === "COMPANY") return "COMPANY";
  const personal = user.partnerType?.trim();
  if (personal === "MASTER" || personal === "STORE" || personal === "COMPANY") {
    return personal;
  }
  return personal ?? null;
}

export function cabinetVariantProfileFromProfileResponse(input: {
  user: AuthUser;
  workplacePartnerType: WorkplacePartnerType | null;
  profile: ProProfileResponse | null;
}): CabinetVariantProfile {
  const { profile } = input;
  const fromWorking = profile?.workingProfile?.effectiveServiceSpecializationIds;
  const fromUser = profile?.user.specializations;
  const fromOrg = profile?.organization?.specializations;
  const specializations = (
    fromWorking?.length ? fromWorking : fromUser?.length ? fromUser : fromOrg ?? []
  ) as readonly string[];

  return {
    partnerType: partnerTypeForCabinetVariant(input.user, input.workplacePartnerType),
    specializations,
  };
}

export function cabinetVariantManualIdFromProfile(
  profile: ProProfileResponse | null | undefined,
): CabinetVariantId | null {
  const raw = profile?.workingProfile?.cabinetVariantManualId?.trim();
  if (!raw) return null;
  return raw as CabinetVariantId;
}