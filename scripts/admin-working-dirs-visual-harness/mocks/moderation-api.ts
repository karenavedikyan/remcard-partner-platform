import type { ModerationPartnerDetail } from "@/lib/prof-admin-moderation-partner-display";

export const samplePartnerDetail: ModerationPartnerDetail = {
  id: "u-pending",
  publicId: "RC-PEND",
  partnerType: "COMPANY",
  catalogStatus: "PENDING",
  isPublic: false,
  isTestPartner: false,
  profTestPublicCatalogAllowed: null,
  rejectionReason: null,
  hasSubmittedDiff: true,
  fieldDiffs: ["displayName", "city"],
  revisionToken: "rev-partner-working",
  updatedAt: "2026-10-28T08:00:00.000Z",
  submitted: {
    displayName: "ООО «Южный берег» — направления рабочего профиля",
    city: "Краснодар",
    description: "Заявка партнёра для проверки блока направлений из рабочего профиля.",
    specializations: ["plumbing"],
    storeCategories: ["wallpaper"],
    website: "https://example.test",
    telegram: "@demo",
    navigatorStageIds: [],
  },
  working: {
    productCategoryIds: ["doors", "flooring"],
    serviceSpecializationIds: ["plumbing", "tiles"],
  },
  live: { displayName: "Старое имя", city: "Краснодар", isPublic: false },
  portfolioItems: [],
  services: [],
  moderationNotes: [],
};

export function moderationPartnerPreviewRevisionFetchKey(p: { revisionToken: string }) {
  return p.revisionToken;
}

export async function fetchModerationPartner(_userId: string) {
  return { partner: samplePartnerDetail };
}

export async function fetchModerationPartnerPublicPreview() {
  return {
    partnerRevisionToken: samplePartnerDetail.revisionToken,
    partner: { publicContacts: [] },
    services: [],
    portfolioItems: [],
  };
}

export async function moderationPartnerAction() {
  return { ok: true };
}
