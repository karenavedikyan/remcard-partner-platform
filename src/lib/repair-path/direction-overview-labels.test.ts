import { describe, expect, it } from "vitest";
import { workingDirectionOverviewEntries } from "./direction-overview-labels";
import { QA_REPAIR_PATH_TAXONOMY } from "@/test-data/repair-path/partner-taxonomy-fixture";
import type { ProProfileResponse } from "@/lib/types";

function workingProfile(
  products: string[],
  services: string[],
): NonNullable<ProProfileResponse["workingProfile"]> {
  return {
    productCategoryIds: products,
    serviceSpecializationIds: services,
    navigatorStageIds: [],
    primaryDirection: null,
    effectiveProductCategoryIds: products,
    effectiveServiceSpecializationIds: services,
    effectiveNavigatorStageIds: [],
    partnerSearchVisible: true,
    partnerSearchOptIn: true,
    partnerSearchOptInExplicit: true,
    workingDirectionsTouched: true,
    partnerWorkMode: "BOTH",
    areas: [],
    partnershipContactName: null,
    partnershipContactPhone: null,
    partnershipContactEmail: null,
  };
}

describe("workingDirectionOverviewEntries", () => {
  it("uses distinct product: and service: keys when the same id appears in both lists", () => {
    const profile: ProProfileResponse = {
      organization: null,
      programs: [],
      workingProfile: workingProfile(["electrical"], ["electrical"]),
      user: {
        id: "u1",
        publicId: "RC1",
        displayName: "Shop",
        city: "Москва",
        specializations: [],
        role: "PRO",
        partnerType: "STORE",
        description: null,
        catalogStatus: "DRAFT",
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
      },
    };

    const entries = workingDirectionOverviewEntries(profile, QA_REPAIR_PATH_TAXONOMY);
    expect(entries).toHaveLength(2);
    expect(entries.map((e) => e.id)).toEqual(["product:electrical", "service:electrical"]);
    expect(entries.map((e) => e.label)).toEqual([
      "Товар: Электротовары",
      "Услуга: Электрик",
    ]);
  });
});