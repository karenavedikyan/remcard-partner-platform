import type { ProfileDraft } from "@/lib/profile-save";
import type { ProProfileResponse } from "@/lib/types";
import { normalizePartnerPublicTerms, type PartnerPublicTerms } from "./fields";

/** BE returns public fields at the response root; older shape nested them in workingProfile. */
function publicSource(profile: ProProfileResponse) {
  const root = profile as unknown as Record<string, unknown>;
  const nested = (profile.workingProfile ?? {}) as Record<string, unknown>;
  const pick = (key: string) => (root[key] !== undefined ? root[key] : nested[key]);
  return {
    tagline: pick("tagline") as string | null | undefined,
    about: pick("about") as string | null | undefined,
    experience: pick("experience") as string | null | undefined,
    team: pick("team") as string | null | undefined,
    segment: pick("segment") as string | null | undefined,
    brands: pick("brands") as string[] | null | undefined,
    hours: pick("hours") as string | null | undefined,
    terms: pick("terms") as Record<string, unknown> | null | undefined,
  };
}

function readAbout(profile: ProProfileResponse): string {
  const w = publicSource(profile);
  if (w?.about?.trim()) return w.about.trim();
  const catalogOnOrg = profile.catalogPublication?.catalogEntity === "organization";
  if (catalogOnOrg) {
    return profile.organization?.description?.trim() ?? "";
  }
  return profile.user.description?.trim() ?? "";
}

function readTerms(profile: ProProfileResponse): PartnerPublicTerms {
  return normalizePartnerPublicTerms((publicSource(profile).terms ?? null) as never);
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
  const w = publicSource(profile);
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