import { describe, expect, it } from "vitest";
import { emptyPartnerPublicDraftSlice } from "./profile-save";
import { buildWorkingProfilePatchBody } from "./working-profile-patch";
import type { ProProfileResponse } from "./types";

const publicSlice = emptyPartnerPublicDraftSlice();

const profile: ProProfileResponse = {
  organization: null,
  programs: [],
  workingProfile: {
    productCategoryIds: [],
    serviceSpecializationIds: [],
    navigatorStageIds: [],
    primaryDirection: null,
    effectiveProductCategoryIds: ["doors"],
    effectiveServiceSpecializationIds: ["tiles"],
    effectiveNavigatorStageIds: ["L1-7"],
    partnerSearchVisible: true,
    partnerSearchOptIn: false,
    partnerSearchOptInExplicit: false,
    workingProductDirectionsTouched: false,
    workingServiceDirectionsTouched: false,
    workingNavigatorStagesTouched: false,
    partnerWorkMode: null,
    areas: [],
    partnershipContactName: null,
    partnershipContactPhone: null,
    partnershipContactEmail: null,
  },
  user: {
    id: "u1",
    publicId: "RC1",
    displayName: "Иван",
    city: "Краснодар",
    specializations: ["tiles", "L1-7"],
    role: "PRO",
    partnerType: "MASTER",
    description: null,
    catalogStatus: "APPROVED",
    isPublic: true,
    rejectionReason: null,
    badges: [],
    photoUrl: null,
    storeCategories: ["doors"],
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
    partnerActivities: [],
  },
};

describe("buildWorkingProfilePatchBody", () => {
  it("omits directions and visibility when only contact changes", () => {
    const body = buildWorkingProfilePatchBody(profile, {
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
      productCategoryIds: ["doors"],
      serviceSpecializationIds: ["tiles"],
      navigatorStageIds: ["L1-7"],
      ownDirections: [],
      primaryDirection: null,
      partnerSearchOptIn: true,
      partnerWorkMode: "",
      areas: [],
      partnershipContactName: "Мария",
      partnershipContactPhone: "",
      partnershipContactEmail: "",
      partnerActivities: [],
      catalogCity: "",
      ...publicSlice,
    });
    expect(body.productCategoryIds).toBeUndefined();
    expect(body.partnerSearchOptIn).toBeUndefined();
    expect(body.partnershipContactName).toBe("Мария");
  });

  it("sends partnerSearchOptIn only when touched", () => {
    const body = buildWorkingProfilePatchBody(
      profile,
      {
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
        productCategoryIds: ["doors"],
        serviceSpecializationIds: ["tiles"],
        navigatorStageIds: ["L1-7"],
        ownDirections: [],
        primaryDirection: null,
        partnerSearchOptIn: false,
        partnerWorkMode: "",
        areas: [],
        partnershipContactName: "",
        partnershipContactPhone: "",
        partnershipContactEmail: "",
        partnerActivities: [],
        catalogCity: "",
        ...publicSlice,
      },
      { partnerSearchTouched: true },
    );
    expect(body.partnerSearchOptIn).toBe(false);
  });

  it("includes ownDirections when custom labels change", () => {
    const body = buildWorkingProfilePatchBody(profile, {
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
      productCategoryIds: ["doors"],
      serviceSpecializationIds: ["tiles"],
      navigatorStageIds: ["L1-7"],
      ownDirections: [
        { name: "Мастер по бассейнам", stageId: "L1-9", kind: "SERVICE", status: "pending" },
      ],
      primaryDirection: null,
      partnerSearchOptIn: true,
      partnerWorkMode: "",
      areas: [],
      partnershipContactName: "",
      partnershipContactPhone: "",
      partnershipContactEmail: "",
      partnerActivities: [],
      catalogCity: "",
      ...publicSlice,
    });
    expect(body.ownDirections).toEqual([
      { kind: "SERVICE", name: "Мастер по бассейнам", stageId: "L1-9" },
    ]);
  });

  it("does not emit client-only markers on cabinet incremental PATCH", () => {
    const body = buildWorkingProfilePatchBody(
      profile,
      {
        displayName: "Иван",
        city: "Сочи",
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
        productCategoryIds: ["doors"],
        serviceSpecializationIds: ["tiles"],
        navigatorStageIds: ["L1-7"],
        ownDirections: [],
        primaryDirection: null,
        partnerSearchOptIn: true,
        partnerWorkMode: "",
        areas: [],
        partnershipContactName: "",
        partnershipContactPhone: "",
        partnershipContactEmail: "",
        partnerActivities: [],
        catalogCity: "",
        ...publicSlice,
      },
      { validationIntent: "cabinet" },
    );
    expect(body).toEqual({ city: "Сочи" });
    expect(body).not.toHaveProperty("workingProfileSaveIntent");
    expect(body.partnerSearchOptIn).toBeUndefined();
    expect(body.productCategoryIds).toBeUndefined();
  });
});
