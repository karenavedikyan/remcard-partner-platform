import { remcardFetch } from "@/lib/api-client";
import { profileDraftFromProfile } from "@/lib/profile-draft-sync";
import type { ProfileDraft } from "@/lib/profile-save";
import { buildWorkingProfilePatchBody } from "@/lib/working-profile-patch";
import type { ProProfileResponse } from "@/lib/types";
import { partnerPublicFieldsFromProfile } from "./from-profile";

/** Partner-search logo: solo `photoUrl`, organization `logoUrl` (saved with wizard, not on pick). */
export async function persistPartnerPublicLogoIfDirty(
  profile: ProProfileResponse,
  catalogImageUrl: string,
): Promise<ProProfileResponse> {
  const saved = profileDraftFromProfile(profile);
  const next = catalogImageUrl.trim() || null;
  const prev = saved.catalogImageUrl.trim() || null;
  if (next === prev) return profile;

  const partnerType = saved.partnerType || profile.user.partnerType;
  if (partnerType === "STORE" || partnerType === "COMPANY") {
    await remcardFetch("/api/pro/organization", {
      method: "PATCH",
      body: { logoUrl: next },
    });
  } else {
    await remcardFetch<{ user: ProProfileResponse["user"] }>("/api/pro/profile", {
      method: "PATCH",
      body: { photoUrl: next },
    });
  }
  return remcardFetch<ProProfileResponse>("/api/pro/profile", { method: "GET" });
}

export function mergePartnerPublicIntoDraft(
  profile: ProProfileResponse,
  slice: ReturnType<typeof partnerPublicFieldsFromProfile>,
): ProfileDraft {
  return {
    ...profileDraftFromProfile(profile),
    ...slice,
  };
}

export async function patchPartnerPublicFieldsIfDirty(
  profile: ProProfileResponse,
  slice: ReturnType<typeof partnerPublicFieldsFromProfile>,
): Promise<ProProfileResponse> {
  const saved = mergePartnerPublicIntoDraft(profile, partnerPublicFieldsFromProfile(profile));
  const draft = mergePartnerPublicIntoDraft(profile, slice);
  const body = buildWorkingProfilePatchBody(profile, draft);
  if (Object.keys(body).length === 0) {
    return profile;
  }
  await remcardFetch("/api/pro/profile", { method: "PATCH", body });
  return remcardFetch<ProProfileResponse>("/api/pro/profile", { method: "GET" });
}