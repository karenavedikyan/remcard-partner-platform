import { remcardFetch } from "@/lib/api-client";
import { profileDraftFromProfile } from "@/lib/profile-draft-sync";
import type { ProfileDraft } from "@/lib/profile-save";
import { buildWorkingProfilePatchBody } from "@/lib/working-profile-patch";
import type { ProProfileResponse } from "@/lib/types";
import { partnerPublicFieldsFromProfile } from "./from-profile";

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