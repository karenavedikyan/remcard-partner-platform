import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BusinessWorkingProfileFacts } from "./BusinessWorkingProfileFacts";
import { businessWizardCopy } from "@/lib/business-profile/wizard-copy";
import { profileDraftFromProfile } from "@/lib/profile-draft-sync";
import { QA_REPAIR_PATH_TAXONOMY } from "@/test-data/repair-path/partner-taxonomy-fixture";
import type { ProProfileResponse } from "@/lib/types";

const OWN_STORE_PRODUCT = "own-4320aaaa-bbbb-4ccc-dddd-eeee00000001";
const OWN_STORE_SERVICE = "own-legacy00-bbbb-4ccc-dddd-eeee00000002";
const OWN_COMPANY_SERVICE = "own-31d7cccc-dddd-4eee-ffff-000000000003";

function baseUser(over: Partial<ProProfileResponse["user"]>): ProProfileResponse["user"] {
  return {
    id: "u1",
    publicId: "RC1",
    displayName: "Представитель",
    city: "Краснодар",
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
    ...over,
  };
}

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
    partnershipContactName: "Мария",
    partnershipContactPhone: "+79001234567",
    partnershipContactEmail: "shop@example.com",
  };
}

function directionChipTexts(testId: string): string[] {
  const root = screen.getByTestId(testId);
  const row = root.parentElement?.querySelector('[class*="reviewChipRow"]');
  expect(row).toBeTruthy();
  return [...(row?.querySelectorAll('[class*="reviewChip"]') ?? [])].map(
    (el) => el.textContent?.trim() ?? "",
  );
}

describe("BusinessWorkingProfileFacts direction chips", () => {
  it("store overview shows taxonomy product and pending own names (not «Категория»)", () => {
    const profile: ProProfileResponse = {
      organization: {
        id: "o1",
        name: "Строймаркет",
        catalogStatus: "DRAFT",
        partnerType: "STORE",
        branchCount: 1,
      },
      programs: [],
      ownDirections: [
        {
          id: OWN_STORE_PRODUCT,
          kind: "PRODUCT",
          name: "Печи и камины",
          status: "pending",
          stageId: null,
        },
        {
          id: OWN_STORE_SERVICE,
          kind: "SERVICE",
          name: "Установка печей",
          status: "pending",
          stageId: null,
        },
      ],
      workingProfile: workingProfile(
        ["construction", OWN_STORE_PRODUCT],
        [OWN_STORE_SERVICE],
      ),
      user: baseUser({ partnerType: "STORE" }),
    };
    const draft = profileDraftFromProfile(profile);
    render(
      <BusinessWorkingProfileFacts
        draft={draft}
        copy={businessWizardCopy("STORE")}
        profile={profile}
        taxonomy={QA_REPAIR_PATH_TAXONOMY}
        testId="business-summary-facts"
        directionsHeading="Ассортимент"
      />,
    );
    expect(screen.getByText("Ассортимент")).toBeInTheDocument();
    const labels = directionChipTexts("business-summary-facts");
    expect(labels).toEqual([
      "Товар: Стройматериалы",
      "Товар: Печи и камины · на проверке",
      "Услуга: Установка печей · на проверке",
    ]);
    expect(labels.join(" ")).not.toMatch(/Категория/);
    expect(labels.join(" ")).not.toMatch(/own-/);
  });

  it("company overview shows renovation and pending own service", () => {
    const profile: ProProfileResponse = {
      organization: {
        id: "o2",
        name: "Стройсервис",
        catalogStatus: "DRAFT",
        partnerType: "COMPANY",
        branchCount: 1,
      },
      programs: [],
      ownDirections: [
        {
          id: OWN_COMPANY_SERVICE,
          kind: "SERVICE",
          name: "Монтаж саун",
          status: "pending",
          stageId: null,
        },
      ],
      workingProfile: workingProfile([], ["renovation", OWN_COMPANY_SERVICE]),
      user: baseUser({ partnerType: "COMPANY" }),
    };
    const draft = profileDraftFromProfile(profile);
    render(
      <BusinessWorkingProfileFacts
        draft={draft}
        copy={businessWizardCopy("COMPANY")}
        profile={profile}
        taxonomy={QA_REPAIR_PATH_TAXONOMY}
        testId="business-summary-facts"
      />,
    );
    const labels = directionChipTexts("business-summary-facts");
    expect(labels).toEqual([
      "Услуга: Прораб",
      "Услуга: Монтаж саун · на проверке",
    ]);
    expect(labels.join(" ")).not.toMatch(/Категория/);
  });
});