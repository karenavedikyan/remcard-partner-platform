import type { ProfileDraft } from "@/lib/profile-save";
import type { ProProfileResponse } from "@/lib/types";
import { normalizePartnerPublicTerms, type PartnerPublicTerms } from "./fields";

function readAbout(profile: ProProfileResponse): string {
  const w = profile.workingProfile;
  if (w?.about?.trim()) return w.about.trim();
  const catalogOnOrg = profile.catalogPublication?.catalogEntity === "organization";
  if (catalogOnOrg) {
    return profile.organization?.description?.trim() ?? "";
  }
  return profile.user.description?.trim() ?? "";
}

function readTerms(profile: ProProfileResponse): PartnerPublicTerms {
  return normalizePartnerPublicTerms(profile.workingProfile?.terms ?? null);
}

/** Map GET /api/pro/profile into public-field slice (safe when BE omits fields). */
const EMPTY_PUBLIC_SLICE = {
  tagline: "",
  description: "",
  experience: "",
  team: "",
  segment: "",
  brands: [] as string[],
  partnerWorkingHours: "",
  partnerPublicTerms: {},
};

export function partnerPublicFieldsFromProfile(
  profile: ProProfileResponse,
): Pick<
  ProfileDraft,
  | "tagline"
  | "description"
  | "experience"
  | "team"
  | "segment"
  | "brands"
  | "partnerWorkingHours"
  | "partnerPublicTerms"
> {
  if (!profile?.user) {
    return { ...EMPTY_PUBLIC_SLICE, partnerPublicTerms: {} };
  }
  const w = profile.workingProfile;
  return {
    tagline: w?.tagline?.trim() ?? "",
    description: readAbout(profile),
    experience: w?.experience?.trim() ?? "",
    team: w?.team?.trim() ?? "",
    segment: w?.segment?.trim() ?? "",
    brands: [...(w?.brands ?? [])].map((b) => b.trim()).filter(Boolean),
    partnerWorkingHours: w?.hours?.trim() ?? "",
    partnerPublicTerms: readTerms(profile),
  };
}