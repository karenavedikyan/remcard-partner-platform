import { describe, expect, it } from "vitest";
import { buildWorkingProfilePatchBody } from "@/lib/working-profile-patch";
import { emptyPartnerPublicDraftSlice } from "@/lib/profile-save";
import type { ProProfileResponse } from "@/lib/types";
import { parseBrandsFromText, PARTNER_TAGLINE_MAX } from "./fields";

const profile: ProProfileResponse = {
  organization: null,
  programs: [],
  workingProfile: {
    productCategoryIds: [],
    serviceSpecializationIds: [],
    navigatorStageIds: [],
    primaryDirection: null,
    effectiveProductCategoryIds: [],
    effectiveServiceSpecializationIds: [],
    partnerSearchVisible: false,
    partnerSearchOptIn: false,
    partnerSearchOptInExplicit: false,
    workingDirectionsTouched: false,
    partnerWorkMode: null,
    areas: [],
    partnershipContactName: null,
    partnershipContactPhone: null,
    partnershipContactEmail: null,
    tagline: null,
    about: null,
  },
  user: {
    id: "u1",
    publicId: "RC1",
    displayName: "Иван",
    city: "Краснодар",
    specializations: [],
    role: "PRO",
    partnerType: "MASTER",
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

function baseDraft() {
  return {
    displayName: "Иван",
    city: "Краснодар",
    description: "",
    partnerType: "MASTER",
    specializations: [],
    storeCategories: [],
    organizationName: "",
    branchAddress: "",
    website: "",
    telegram: "",
    publicEmail: "",
    publicPhone: "",
    catalogPublicName: "Иван",
    showFullName: false,
    catalogImageUrl: "",
    productCategoryIds: [],
    serviceSpecializationIds: [],
    navigatorStageIds: [],
    primaryDirection: null,
    partnerSearchOptIn: false,
    partnerWorkMode: "",
    areas: [],
    partnershipContactName: "",
    partnershipContactPhone: "",
    partnershipContactEmail: "",
    partnerActivities: [],
    catalogCity: "",
    ...emptyPartnerPublicDraftSlice(),
  };
}

describe("partner public fields", () => {
  it("parses brands with limits", () => {
    const brands = parseBrandsFromText(" A, B, C, D, E, F, G, H, I , extra");
    expect(brands).toHaveLength(8);
    expect(brands[0]).toBe("A");
  });

  it("PATCH sends only changed tagline", () => {
    const body = buildWorkingProfilePatchBody(profile, {
      ...baseDraft(),
      tagline: "Со склада",
    });
    expect(body.tagline).toBe("Со склада");
    expect(body.about).toBeUndefined();
  });

  it("clamps tagline via patch builder", () => {
    const long = "x".repeat(PARTNER_TAGLINE_MAX + 10);
    const body = buildWorkingProfilePatchBody(profile, { ...baseDraft(), tagline: long });
    expect((body.tagline as string).length).toBe(PARTNER_TAGLINE_MAX);
  });
});