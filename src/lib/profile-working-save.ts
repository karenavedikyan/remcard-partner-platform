import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import { saveDisplayNameViaAuthMe } from "@/lib/onboarding-save";
import { profileDraftFromProfile } from "@/lib/profile-draft-sync";
import type { ProfileDraft } from "@/lib/profile-save";
import type { ProProfileResponse } from "@/lib/types";
import {
  mergeProfileAfterOwnMatched,
  ownMatchedSaveNotice,
  ownDirectionsFromProfile,
  pickOwnMatchedFromWire,
} from "@/lib/own-directions";
import {
  buildWorkingProfilePatchBody,
  type WorkingProfileValidationIntent,
  type WorkingProfileValidationScope,
  type WorkingSaveOptions,
} from "@/lib/working-profile-patch";
import { persistPartnerPublicLogoIfDirty } from "@/lib/partner-public-profile/persist";

export type WorkingProfileValidationContext = {
  profile: ProProfileResponse;
  partnerSearchTouched?: boolean;
  validationIntent?: WorkingProfileValidationIntent;
  validationScope?: WorkingProfileValidationScope;
};

export type WorkingProfilePersistOutcome = {
  profile: ProProfileResponse;
  /** Proto notice when PATCH matched a custom direction to catalog. */
  notice?: string;
};

export function profileDraftHasWorkingDirections(draft: ProfileDraft): boolean {
  return (
    draft.productCategoryIds.length > 0 ||
    draft.serviceSpecializationIds.length > 0 ||
    (draft.ownDirections?.length ?? 0) > 0
  );
}

function workingDirectionsRegressed(saved: ProfileDraft, draft: ProfileDraft): boolean {
  const savedHad = profileDraftHasWorkingDirections(saved);
  const draftHas = profileDraftHasWorkingDirections(draft);
  return savedHad && !draftHas;
}

/** Strict when enabling search or stripping directions; not for untouched incomplete explicit ON. */
function requiresSearchDirectionsOnSave(
  draft: ProfileDraft,
  context: WorkingProfileValidationContext | undefined,
  intent: WorkingProfileValidationIntent,
): boolean {
  if (intent === "cabinet") return false;
  if (!context) return true;
  if (context.partnerSearchTouched === true) return true;
  const saved = profileDraftFromProfile(context.profile);
  if (workingDirectionsRegressed(saved, draft)) {
    const w = context.profile.workingProfile;
    return Boolean(w?.partnerSearchOptInExplicit && w.partnerSearchOptIn);
  }
  return false;
}

export function validateWorkingProfileDraft(
  draft: ProfileDraft,
  context?: WorkingProfileValidationContext,
): string | null {
  const name = draft.displayName.trim();
  if (name.length < 2 || name === "Пользователь") {
    return "Укажите имя представителя (минимум 2 символа, не «Пользователь»).";
  }
  if (!draft.city.trim()) return "Укажите город.";
  if (!draft.partnerType) return "Выберите тип партнёра.";
  if (
    (draft.partnerType === "STORE" || draft.partnerType === "COMPANY") &&
    draft.organizationName.trim().length < 2
  ) {
    return "Укажите название организации (минимум 2 символа).";
  }
  const hasDirections = profileDraftHasWorkingDirections(draft);
  const intent: WorkingProfileValidationIntent = context?.validationIntent ?? "activation";
  if (
    draft.partnerSearchOptIn &&
    !hasDirections &&
    requiresSearchDirectionsOnSave(draft, context, intent)
  ) {
    return "Для видимости в поиске укажите хотя бы одну категорию товаров или услуг.";
  }
  const scope: WorkingProfileValidationScope = context?.validationScope ?? "full";
  const scopeAllowsPrimary =
    scope === "directions" || scope === "partnerPublic" || scope === "contacts" || scope === "full";
  if (scopeAllowsPrimary && draft.primaryDirection) {
    const inProducts =
      draft.primaryDirection.kind === "product" &&
      draft.productCategoryIds.includes(draft.primaryDirection.id);
    const inServices =
      draft.primaryDirection.kind === "service" &&
      draft.serviceSpecializationIds.includes(draft.primaryDirection.id);
    if (!inProducts && !inServices) {
      return "Основное направление должно быть среди выбранных товаров или услуг.";
    }
  }
  const scopeAllowsContacts = scope === "contacts" || scope === "full";
  if (scopeAllowsContacts) {
    const hasContactPhone = draft.partnershipContactPhone.trim().length > 0;
    const hasContactEmail = draft.partnershipContactEmail.trim().length > 0;
    if ((hasContactPhone || hasContactEmail) && !draft.partnershipContactName.trim()) {
      return "Укажите контактное лицо для сотрудничества.";
    }
  }
  return null;
}

/** Cabinet minimum without requiring search directions. */
export function workingProfileCabinetReady(draft: ProfileDraft): boolean {
  const name = draft.displayName.trim();
  if (name.length < 2 || name === "Пользователь") return false;
  if (!draft.city.trim()) return false;
  if (!draft.partnerType) return false;
  if (
    (draft.partnerType === "STORE" || draft.partnerType === "COMPANY") &&
    draft.organizationName.trim().length < 2
  ) {
    return false;
  }
  return true;
}

export function workingProfileComplete(draft: ProfileDraft): boolean {
  return workingProfileCabinetReady(draft);
}

export function workingProfileMissingFields(draft: ProfileDraft): string[] {
  const issues: string[] = [];
  const name = draft.displayName.trim();
  if (name.length < 2 || name === "Пользователь") {
    issues.push("Укажите имя представителя (минимум 2 символа, не «Пользователь»).");
  }
  if (!draft.city.trim()) issues.push("Укажите город.");
  if (!draft.partnerType) issues.push("Выберите тип партнёра.");
  if (
    (draft.partnerType === "STORE" || draft.partnerType === "COMPANY") &&
    draft.organizationName.trim().length < 2
  ) {
    issues.push("Укажите название организации (минимум 2 символа).");
  }
  return issues;
}

async function persistOrganizationFromDraft(
  draft: ProfileDraft,
  profile: ProProfileResponse,
): Promise<void> {
  if (draft.partnerType !== "STORE" && draft.partnerType !== "COMPANY") return;

  const saved = profileDraftFromProfile(profile);
  const body: Record<string, unknown> = {};

  const orgName = draft.organizationName.trim();
  const savedOrgName = profile.organization?.name?.trim() ?? "";
  if (orgName && orgName !== savedOrgName) {
    body.name = orgName;
    body.partnerType = draft.partnerType;
  }

  if (profile.organization) {
    if (draft.website.trim() !== saved.website.trim()) {
      body.website = draft.website.trim() || null;
    }
    if (draft.telegram.trim() !== saved.telegram.trim()) {
      body.telegram = draft.telegram.trim() || null;
    }
  }

  if (Object.keys(body).length === 0) return;

  const existing = await remcardFetch<{ organization: { id: string } | null }>(
    "/api/pro/organization",
    { method: "GET" },
  );
  if (existing.organization) {
    await remcardFetch("/api/pro/organization", { method: "PATCH", body });
    return;
  }
  if (!orgName) return;
  const createBody = { name: orgName, partnerType: draft.partnerType, ...body };
  try {
    await remcardFetch("/api/pro/organization", { method: "POST", body: createBody });
  } catch (caught) {
    if (caught instanceof RemcardApiError && caught.status === 409) {
      await remcardFetch("/api/pro/organization", { method: "PATCH", body });
    } else {
      throw caught;
    }
  }
}

function hydrateProfileFromPatchWire(
  base: ProProfileResponse,
  patchWire: Record<string, unknown>,
): ProProfileResponse {
  let next = { ...base };
  const matched = pickOwnMatchedFromWire(patchWire);
  if (matched.length) {
    next = mergeProfileAfterOwnMatched(next, matched);
  }
  if (Array.isArray(patchWire.ownDirections)) {
    next = { ...next, ownDirections: ownDirectionsFromProfile({ ...next, ownDirections: patchWire.ownDirections as ProProfileResponse["ownDirections"] }) };
  }
  const wp = patchWire.workingProfile;
  if (wp && typeof wp === "object") {
    const w = wp as ProProfileResponse["workingProfile"];
    next = {
      ...next,
      workingProfile: {
        ...(next.workingProfile ?? (w as NonNullable<typeof w>)),
        ...w,
      },
    };
  }
  return next;
}

export async function persistWorkingProfileDraft(
  profile: ProProfileResponse,
  draft: ProfileDraft,
  options: WorkingSaveOptions = {},
): Promise<WorkingProfilePersistOutcome> {
  const validationError = validateWorkingProfileDraft(draft, {
    profile,
    partnerSearchTouched: options.partnerSearchTouched,
    validationIntent: options.validationIntent,
    validationScope: options.validationScope,
  });
  if (validationError) {
    throw new RemcardApiError(400, validationError, null);
  }

  const trimmedName = draft.displayName.trim();
  if (trimmedName !== (profile.user.displayName ?? "").trim()) {
    await saveDisplayNameViaAuthMe(trimmedName);
  }

  const needsOrg = draft.partnerType === "STORE" || draft.partnerType === "COMPANY";
  const orgBeforeProfile =
    needsOrg && Boolean(options.partnerSearchTouched && draft.partnerSearchOptIn);
  if (orgBeforeProfile) {
    await persistOrganizationFromDraft(draft, profile);
  }

  const patchBody = buildWorkingProfilePatchBody(profile, draft, options);
  let ownMatchedNotice: string | undefined;

  if (Object.keys(patchBody).length > 0) {
    const patchWire = await remcardFetch<Record<string, unknown>>("/api/pro/profile", {
      method: "PATCH",
      body: patchBody,
    });
    const matched = pickOwnMatchedFromWire(patchWire);
    if (matched.length) {
      ownMatchedNotice = ownMatchedSaveNotice(matched);
    }
    profile = hydrateProfileFromPatchWire(profile, patchWire);
  }

  if (needsOrg && !orgBeforeProfile) {
    await persistOrganizationFromDraft(draft, profile);
  }

  let refreshed = await remcardFetch<ProProfileResponse>("/api/pro/profile", { method: "GET" });
  const matchedOnGet = pickOwnMatchedFromWire(refreshed as unknown as Record<string, unknown>);
  if (matchedOnGet.length) {
    refreshed = mergeProfileAfterOwnMatched(refreshed, matchedOnGet);
    ownMatchedNotice = ownMatchedNotice ?? ownMatchedSaveNotice(matchedOnGet);
  }
  refreshed = await persistPartnerPublicLogoIfDirty(refreshed, draft.catalogImageUrl);
  const profileOut: ProProfileResponse = {
    ...refreshed,
    user: { ...refreshed.user, displayName: trimmedName },
    ownDirections: ownDirectionsFromProfile(refreshed),
  };
  return { profile: profileOut, notice: ownMatchedNotice };
}