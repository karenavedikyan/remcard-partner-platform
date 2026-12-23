import type { WorkplacePartnerType } from "@/lib/cabinet-presentation/types";
import type { AuthUser, ProProfileResponse } from "@/lib/types";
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
  const partnerType = partnerTypeForCabinetVariant(input.user, input.workplacePartnerType);
  const working = profile?.workingProfile;
  const fromUser = profile?.user?.specializations;
  const fromOrg = profile?.organization?.specializations;

  let specializations: readonly string[];
  if (partnerType === "STORE") {
    const fromProducts =
      working?.effectiveProductCategoryIds?.length
        ? working.effectiveProductCategoryIds
        : working?.productCategoryIds;
    specializations = (
      fromProducts?.length ? fromProducts : fromUser?.length ? fromUser : fromOrg ?? []
    ) as readonly string[];
  } else {
    const fromWorking = working?.effectiveServiceSpecializationIds;
    specializations = (
      fromWorking?.length ? fromWorking : fromUser?.length ? fromUser : fromOrg ?? []
    ) as readonly string[];
  }

  return {
    partnerType,
    specializations,
  };
}