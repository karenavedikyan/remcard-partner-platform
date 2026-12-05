import { displayCategoryLabel } from "@/lib/category-display";
import { formatPhoneForDisplay } from "@/lib/contact-phone-display";
import { masterDirectionLabel } from "@/lib/master-direction-label";
import { emptyPartnerPublicDraftSlice, type ProfileDraft } from "@/lib/profile-save";
import type { ProProfileResponse } from "@/lib/types";
import {
  moderationCatalogStatusLabel,
  moderationSubmittedStageLabels,
  moderationSubmittedString,
  partnerTypeLabel,
} from "@/lib/prof-admin-moderation-org-display";

function moderationStringIds(ids: string[] | undefined): string[] {
  return (ids ?? []).filter((id): id is string => typeof id === "string");
}

export type ModerationPartnerSubmitted = {
  displayName?: string | null;
  city?: string | null;
  description?: string | null;
  photoUrl?: string | null;
  specializations?: string[];
  storeCategories?: string[];
  website?: string | null;
  telegram?: string | null;
  whatsapp?: string | null;
  instagram?: string | null;
  vk?: string | null;
  max?: string | null;
  yandex?: string | null;
  publicEmail?: string | null;
  publicPhone?: string | null;
  navigatorStageIds?: string[];
};

export type ModerationPartnerLive = {
  displayName?: string | null;
  city?: string | null;
  description?: string | null;
  photoUrl?: string | null;
  isPublic?: boolean;
  storeCategories?: { key: string; label: string }[];
  specializations?: { key: string; label: string }[];
};

/** Working-profile directions from registration (optional — older backends omit this). */
export type ModerationPartnerWorking = {
  productCategoryIds: string[];
  serviceSpecializationIds: string[];
};

export type ModerationPartnerDetail = {
  id: string;
  publicId: string;
  partnerType: string | null;
  catalogStatus: string;
  isPublic: boolean;
  isTestPartner: boolean;
  profTestPublicCatalogAllowed: boolean | null;
  rejectionReason: string | null;
  hasSubmittedDiff: boolean;
  fieldDiffs?: string[];
  revisionToken: string;
  updatedAt?: string;
  submitted: ModerationPartnerSubmitted;
  live: ModerationPartnerLive;
  /** Directions chosen in the working profile at registration. Optional for backward compatibility. */
  working?: ModerationPartnerWorking | null;
  portfolioItems: { id: string; title: string | null; description: string | null; images: string[] }[];
  services: {
    id: string;
    title: string;
    description: string | null;
    itemKind: string;
    city: string;
    images: string[];
  }[];
  moderationNotes: { id: string; comment: string; createdAt: string; resolvedAt: string | null }[];
};

export function moderationPartnerSubmittedStageLabels(ids: string[] | undefined): string[] {
  return moderationSubmittedStageLabels(ids);
}

export {
  moderationCatalogStatusLabel,
  moderationSubmittedString,
  partnerTypeLabel,
};

export function moderationPartnerSubmittedCategoryLabels(partner: ModerationPartnerDetail): string[] {
  const s = partner.submitted;
  if (partner.partnerType === "MASTER") {
    return (s.specializations ?? []).map((k) => masterDirectionLabel(k) || displayCategoryLabel(k));
  }
  return (s.storeCategories ?? []).map((k) => displayCategoryLabel(k));
}

/** Product + service labels from optional `partner.working`; empty when missing or both lists empty. */
export function moderationPartnerWorkingDirectionLabels(
  partner: Pick<ModerationPartnerDetail, "working">,
): string[] {
  const w = partner.working;
  if (!w) return [];
  const products = moderationStringIds(w.productCategoryIds).map((id) => displayCategoryLabel(id));
  const services = moderationStringIds(w.serviceSpecializationIds).map((id) => masterDirectionLabel(id));
  return [...products, ...services];
}

/** Display line for the admin card: joined labels, or «Не указаны» when absent/empty. */
export function moderationPartnerWorkingDirectionsDisplay(
  partner: Pick<ModerationPartnerDetail, "working">,
): string {
  const labels = moderationPartnerWorkingDirectionLabels(partner);
  return labels.length > 0 ? labels.join(", ") : "Не указаны";
}

export function moderationPartnerChangeBlock(partner: ModerationPartnerDetail): string | null {
  if (!partner.hasSubmittedDiff) return "Изменений относительно опубликованной версии нет.";
  const fields = partner.fieldDiffs ?? [];
  if (fields.length === 0) return "Есть отличия отправленной заявки от текущей опубликованной версии.";
  return `Изменённые поля: ${fields.join(", ")}`;
}

export type ModerationPartnerVisibilityState = {
  /** Last approved live snapshot stored on user (isPublic, not REJECTED). */
  liveSnapshotPublished: boolean;
  /** Visible on public remcard.ru catalog (live snapshot + test opt-in + status gates). */
  catalogPubliclyVisible: boolean;
  testOptIn: boolean | null;
  catalogVisibilityHeadline: string;
  catalogVisibilityDetail: string;
};

function partnerLiveSnapshotPublished(partner: ModerationPartnerDetail): boolean {
  return Boolean(partner.live.isPublic) && partner.catalogStatus !== "REJECTED";
}

function partnerTestBlockedFromPublicCatalog(partner: ModerationPartnerDetail): boolean {
  if (!partner.isTestPartner) return false;
  return !partner.profTestPublicCatalogAllowed;
}

/** Aligns with navigator `userPublishedInCatalogWhere` / `profTestOwnerPublicCatalogWhere`. */
export function moderationPartnerPublicVisibility(
  partner: ModerationPartnerDetail,
): ModerationPartnerVisibilityState {
  const liveSnapshotPublished = partnerLiveSnapshotPublished(partner);
  const testOptIn = partner.isTestPartner ? Boolean(partner.profTestPublicCatalogAllowed) : null;
  const catalogPubliclyVisible =
    liveSnapshotPublished && !partnerTestBlockedFromPublicCatalog(partner);

  if (partner.isTestPartner && testOptIn === false && liveSnapshotPublished) {
    return {
      liveSnapshotPublished,
      catalogPubliclyVisible: false,
      testOptIn,
      catalogVisibilityHeadline: "Скрыта",
      catalogVisibilityDetail:
        "Live-версия сохранена, но тестовый партнёр скрыт из каталога до явного opt-in.",
    };
  }
  if (!liveSnapshotPublished) {
    return {
      liveSnapshotPublished,
      catalogPubliclyVisible: false,
      testOptIn,
      catalogVisibilityHeadline: "Не в каталоге",
      catalogVisibilityDetail:
        partner.catalogStatus === "REJECTED"
          ? "Карточка отклонена или не опубликована."
          : "Опубликованная live-версия ещё не включена (isPublic).",
    };
  }
  if (catalogPubliclyVisible) {
    return {
      liveSnapshotPublished,
      catalogPubliclyVisible: true,
      testOptIn,
      catalogVisibilityHeadline: "Видна",
      catalogVisibilityDetail:
        "Текущая одобренная версия доступна в публичном каталоге (кэш до ~360 с).",
    };
  }
  return {
    liveSnapshotPublished,
    catalogPubliclyVisible: false,
    testOptIn,
    catalogVisibilityHeadline: "Скрыта",
    catalogVisibilityDetail: "Публикация заблокирована правилами каталога.",
  };
}

export function buildModerationPartnerCatalogPreviewInput(partner: ModerationPartnerDetail): {
  profile: ProProfileResponse;
  draft: ProfileDraft;
} {
  const s = partner.submitted;
  const city = moderationSubmittedString(s.city);
  const displayName = moderationSubmittedString(s.displayName) || partner.publicId;
  const draft: ProfileDraft = {
    displayName,
    catalogCity: city,
    city,
    description: moderationSubmittedString(s.description),
    partnerType: partner.partnerType ?? "MASTER",
    specializations: moderationStringIds(s.specializations),
    storeCategories: moderationStringIds(s.storeCategories),
    organizationName: "",
    branchAddress: "",
    website: moderationSubmittedString(s.website),
    telegram: moderationSubmittedString(s.telegram),
    publicEmail: moderationSubmittedString(s.publicEmail),
    publicPhone: moderationSubmittedString(s.publicPhone),
    catalogPublicName: displayName,
    showFullName: false,
    catalogImageUrl: moderationSubmittedString(s.photoUrl),
    productCategoryIds: [],
    serviceSpecializationIds: [],
    navigatorStageIds: moderationStringIds(s.navigatorStageIds),
    primaryDirection: null,
    partnerSearchOptIn: false,
    partnerWorkMode: "",
    areas: [],
    partnershipContactName: "",
    partnershipContactPhone: "",
    partnershipContactEmail: "",
    partnerActivities: [],
    ...emptyPartnerPublicDraftSlice(),
  };

  const profile = {
    user: {
      partnerType: partner.partnerType,
      displayName,
      city,
      photoUrl: s.photoUrl ?? null,
    },
  } as ProProfileResponse;

  return { profile, draft };
}

export { formatPhoneForDisplay as moderationFormatPublicPhone };

const PARTNER_ITEM_KIND_RU: Record<string, string> = {
  SERVICE: "Услуга",
  PRODUCT: "Товар",
  PROMOTION: "Акция",
};

export function moderationPartnerItemKindLabel(itemKind: string): string {
  return PARTNER_ITEM_KIND_RU[itemKind] ?? itemKind;
}
