import {
  buildTermsPatchBody,
  clampText,
  PARTNER_ABOUT_MAX,
  PARTNER_HOURS_MAX,
  PARTNER_TAGLINE_MAX,
} from "@/lib/partner-public-profile/fields";
import type { ProfileDraft } from "@/lib/profile-save";
import { profileDraftFromProfile } from "@/lib/profile-draft-sync";
import { organizationWorkingCatalogEntityForDraft } from "@/lib/profile-org-catalog";
import { ownDirectionsEqual, serializeOwnDirectionsPatch } from "@/lib/own-directions";
import type { ProProfileResponse } from "@/lib/types";

function arraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((v, i) => v === sb[i]);
}

function primaryEqual(
  a: ProfileDraft["primaryDirection"],
  b: ProfileDraft["primaryDirection"],
): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return a.kind === b.kind && a.id === b.id;
}

export type WorkingProfileValidationIntent = "cabinet" | "activation";

/** Which wizard slice is being saved (local validation only; never sent on PATCH). */
export type WorkingProfileValidationScope =
  | "basics"
  | "directions"
  | "partnerPublic"
  | "contacts"
  | "full";

export type WorkingSaveOptions = {
  /** User explicitly changed partner search visibility checkbox this session. */
  partnerSearchTouched?: boolean;
  /**
   * cabinet — wizard intermediate steps.
   * activation — final profile save or ProfileEditor: enforce search-direction rules.
   */
  validationIntent?: WorkingProfileValidationIntent;
  validationScope?: WorkingProfileValidationScope;
};

export function buildWorkingProfilePatchBody(
  profile: ProProfileResponse,
  draft: ProfileDraft,
  options: WorkingSaveOptions = {},
): Record<string, unknown> {
  const saved = profileDraftFromProfile(profile);
  const body: Record<string, unknown> = {};

  if (draft.city.trim() !== saved.city.trim()) {
    body.city = draft.city.trim();
  }
  if (draft.partnerType !== saved.partnerType) {
    body.partnerType = draft.partnerType;
  }

  if (!arraysEqual(draft.productCategoryIds, saved.productCategoryIds)) {
    body.productCategoryIds = draft.productCategoryIds;
  }
  if (!arraysEqual(draft.serviceSpecializationIds, saved.serviceSpecializationIds)) {
    body.serviceSpecializationIds = draft.serviceSpecializationIds;
  }
  const draftOwn = draft.ownDirections ?? [];
  const savedOwn = saved.ownDirections ?? [];
  if (!ownDirectionsEqual(draftOwn, savedOwn)) {
    body.ownDirections = serializeOwnDirectionsPatch(draft);
  }
  if (!primaryEqual(draft.primaryDirection, saved.primaryDirection)) {
    body.primaryDirection = draft.primaryDirection;
  }

  if (options.partnerSearchTouched && draft.partnerSearchOptIn !== saved.partnerSearchOptIn) {
    body.partnerSearchOptIn = draft.partnerSearchOptIn;
  }

  if (!arraysEqual(draft.areas, saved.areas)) {
    body.areas = draft.areas;
  }

  const workMode = draft.partnerWorkMode.trim();
  const savedMode = saved.partnerWorkMode.trim();
  if (workMode !== savedMode) {
    body.partnerWorkMode = workMode || null;
  }

  if (draft.partnershipContactName.trim() !== saved.partnershipContactName.trim()) {
    body.partnershipContactName = draft.partnershipContactName.trim() || null;
  }
  if (draft.partnershipContactPhone.trim() !== saved.partnershipContactPhone.trim()) {
    body.partnershipContactPhone = draft.partnershipContactPhone.trim() || null;
  }
  if (draft.partnershipContactEmail.trim() !== saved.partnershipContactEmail.trim()) {
    body.partnershipContactEmail = draft.partnershipContactEmail.trim() || null;
  }

  if (!arraysEqual(draft.partnerActivities, saved.partnerActivities)) {
    body.partnerActivities = draft.partnerActivities;
  }

  const orgCatalog = organizationWorkingCatalogEntityForDraft(profile, draft);
  if (!orgCatalog) {
    if (draft.website.trim() !== saved.website.trim()) {
      body.website = draft.website.trim() || null;
    }
    if (draft.telegram.trim() !== saved.telegram.trim()) {
      body.telegram = draft.telegram.trim() || null;
    }
  }

  const tagline = clampText(draft.tagline.trim(), PARTNER_TAGLINE_MAX);
  if (tagline !== saved.tagline.trim()) {
    body.tagline = tagline || null;
  }

  const about = clampText(draft.description.trim(), PARTNER_ABOUT_MAX);
  if (about !== saved.description.trim()) {
    body.about = about || null;
  }

  if (draft.experience.trim() !== saved.experience.trim()) {
    body.experience = draft.experience.trim() || null;
  }
  if (draft.team.trim() !== saved.team.trim()) {
    body.team = draft.team.trim() || null;
  }
  if (draft.segment.trim() !== saved.segment.trim()) {
    body.segment = draft.segment.trim() || null;
  }

  if (!arraysEqual(draft.brands, saved.brands)) {
    body.brands = draft.brands;
  }

  const hours = clampText(draft.partnerWorkingHours.trim(), PARTNER_HOURS_MAX);
  if (hours !== saved.partnerWorkingHours.trim()) {
    body.hours = hours || null;
  }

  const termsDelta = buildTermsPatchBody(saved.partnerPublicTerms, draft.partnerPublicTerms);
  if (termsDelta) {
    body.terms = {
      ...(profile.workingProfile?.terms ?? {}),
      ...termsDelta,
    };
  }

  return body;
}