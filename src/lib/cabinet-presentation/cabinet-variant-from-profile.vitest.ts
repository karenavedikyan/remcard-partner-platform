// @vitest-environment node
import { describe, expect, it } from "vitest";
import { resolveCabinetVariantFromProfileResponse } from "@/lib/cabinet-presentation/cabinet-variant-from-profile";
import { partnerOrdersCabinetVariantFromEffective } from "@/lib/partner-orders/resolve-variant";
import type { AuthUser, ProProfileResponse, WorkingProfileDto } from "@/lib/types";

function minimalUser(partnerType: AuthUser["partnerType"]): AuthUser {
  return {
    id: "u-1",
    displayName: "Тест",
    role: "PRO",
    partnerType,
    partnerActivities: partnerType ? [partnerType] : [],
    staffRole: null,
    isBlocked: false,
  };
}

function minimalProfile(
  userPatch: Partial<ProProfileResponse["user"]>,
  workingPatch: Partial<WorkingProfileDto> = {},
): ProProfileResponse {
  const base = {
    organization: null,
    programs: [],
    workingProfile: {
      productCategoryIds: [],
      serviceSpecializationIds: [],
      navigatorStageIds: [],
      primaryDirection: null,
      effectiveProductCategoryIds: [],
      effectiveServiceSpecializationIds: [],
      effectiveNavigatorStageIds: [],
      partnerSearchVisible: false,
      partnerSearchOptIn: false,
      partnerSearchOptInExplicit: false,
      workingDirectionsTouched: false,
      partnerWorkMode: null,
      areas: [],
      partnershipContactName: null,
      partnershipContactPhone: null,
      partnershipContactEmail: null,
      ...workingPatch,
    },
    user: {
      id: "u1",
      publicId: "RC1",
      displayName: "Тест",
      city: null,
      specializations: [],
      role: "PRO",
      partnerType: "MASTER",
      description: null,
      catalogStatus: "APPROVED",
      isPublic: false,
      rejectionReason: null,
      badges: [],
      photoUrl: null,
      storeCategories: [],
      areas: [],
      website: null,
      telegram: null,
      whatsapp: null,
      instagram: null,
      vk: null,
      max: null,
      yandex: null,
      publicEmail: null,
      publicPhone: null,
      showFullName: false,
      ...userPatch,
    },
  } satisfies ProProfileResponse;
  return base;
}

describe("resolveCabinetVariantFromProfileResponse — заказы и главная", () => {
  it("мастер: user.specializations пусто, направления в workingProfile → экран заказов (С-3)", () => {
    const user = minimalUser("MASTER");
    const profile = minimalProfile({ partnerType: "MASTER", specializations: [] }, {
      effectiveServiceSpecializationIds: ["tiles", "doors"],
    });
    const { cabinetVariant } = resolveCabinetVariantFromProfileResponse({
      user,
      workplacePartnerType: null,
      profile,
    });
    expect(partnerOrdersCabinetVariantFromEffective(cabinetVariant)?.id).toBe("c3");
  });

  it("магазин: user.specializations пусто, категории в workingProfile → экран заказов (М-3)", () => {
    const user = minimalUser("STORE");
    const profile = minimalProfile({ partnerType: "STORE", specializations: [] }, {
      productCategoryIds: ["doors", "tiles"],
    });
    const { cabinetVariant } = resolveCabinetVariantFromProfileResponse({
      user,
      workplacePartnerType: "STORE",
      profile,
    });
    expect(partnerOrdersCabinetVariantFromEffective(cabinetVariant)?.id).toBe("m3");
  });

  it("ручной выбор варианта перекрывает пустые specializations", () => {
    const user = minimalUser("MASTER");
    const profile = minimalProfile(
      { partnerType: "MASTER", specializations: [], cabinetVariantOverride: "c4" },
      { effectiveServiceSpecializationIds: [] },
    );
    const { cabinetVariant, cabinetVariantOverride } = resolveCabinetVariantFromProfileResponse({
      user,
      workplacePartnerType: null,
      profile,
    });
    expect(cabinetVariantOverride).toBe("c4");
    expect(partnerOrdersCabinetVariantFromEffective(cabinetVariant)?.id).toBe("c4");
  });

  it("агент: экран заказов недоступен", () => {
    const user = minimalUser("AGENT");
    const profile = minimalProfile({ partnerType: "AGENT", specializations: ["tiles"] }, {
      effectiveServiceSpecializationIds: ["tiles"],
    });
    const { cabinetVariant } = resolveCabinetVariantFromProfileResponse({
      user,
      workplacePartnerType: null,
      profile,
    });
    expect(partnerOrdersCabinetVariantFromEffective(cabinetVariant)).toBeNull();
  });
});