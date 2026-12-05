import {
  partnerPublicTermFields,
  partnerExperienceLabel,
  partnerTeamLabel,
  partnerSegmentLabel,
} from "@/lib/partner-public-profile/fields";
import type { PartnerSearchResult } from "@/lib/types";
import { searchResultPublicKind } from "@/lib/agent-r04/partner-search-meta";

export function partnerPlural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 10;
  const b = Math.abs(n) % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}

const MONTHS_GENITIVE = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
] as const;

/** «марта 2026» from ISO date; null when unparsable. */
export function formatPartnerRegisteredMonthYear(iso: string | undefined | null): string | null {
  if (!iso?.trim()) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const month = MONTHS_GENITIVE[date.getUTCMonth()];
  const year = date.getUTCFullYear();
  if (!month || !year) return null;
  return `${month} ${year}`;
}

export function formatPartnerRatingDisplay(rating: number): string {
  return rating.toFixed(1).replace(".", ",");
}

export function searchResultIsPureAgent(partner: PartnerSearchResult): boolean {
  return partner.canReceiveCertificates === false;
}

export function searchResultHasVerifiedBadge(partner: PartnerSearchResult): boolean {
  return (partner.badges ?? []).some((badge) => badge.trim().toLowerCase() === "verified");
}

export function searchResultLogoUrl(partner: PartnerSearchResult): string | null {
  const logo = partner.organizationLogoUrl?.trim();
  if (logo) return logo;
  const photo = partner.photoUrl?.trim();
  return photo || null;
}

function firstSentence(text: string): string {
  const match = text.match(/^[^.!?]+[.!?]?/);
  return (match?.[0] ?? text).trim();
}

function truncateAtWord(text: string, maxLen: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxLen) return trimmed;
  const slice = trimmed.slice(0, maxLen);
  const lastSpace = slice.lastIndexOf(" ");
  if (lastSpace > 20) return `${slice.slice(0, lastSpace).trim()}…`;
  return `${slice.trim()}…`;
}

/** Tagline, else first sentence of description (≤80), else null. */
export function searchResultShortBio(partner: PartnerSearchResult): string | null {
  const tagline = partner.tagline?.trim();
  if (tagline) return tagline;
  const description = partner.description?.trim();
  if (!description) return null;
  return truncateAtWord(firstSentence(description), 80);
}

export type TrustLineSegment =
  | { kind: "rating"; rating: string; reviewCount: number }
  | { kind: "no-reviews"; since: string | null }
  | { kind: "agent-since"; since: string }
  | { kind: "recommended"; count: number }
  | { kind: "portfolio"; count: number };

export function searchResultTrustLineSegments(partner: PartnerSearchResult): TrustLineSegment[] {
  const pureAgent = searchResultIsPureAgent(partner);
  const since = formatPartnerRegisteredMonthYear(partner.registeredAt);
  const recommendedBy = partner.recommendedByCount ?? 0;
  const portfolioCount = partner.portfolioCount ?? 0;
  const rating = partner.rating;
  const ratingCount = partner.ratingCount ?? 0;
  const segments: TrustLineSegment[] = [];

  if (!pureAgent && rating != null && ratingCount > 0) {
    segments.push({
      kind: "rating",
      rating: formatPartnerRatingDisplay(rating),
      reviewCount: ratingCount,
    });
  } else if (pureAgent) {
    if (since) segments.push({ kind: "agent-since", since });
  } else {
    segments.push({ kind: "no-reviews", since });
  }

  if (recommendedBy > 0) {
    segments.push({ kind: "recommended", count: recommendedBy });
  }
  if (portfolioCount > 0) {
    segments.push({ kind: "portfolio", count: portfolioCount });
  }

  return segments;
}

export function searchResultDirectionChipLabels(partner: PartnerSearchResult): {
  shown: string[];
  moreCount: number;
} {
  const services = [...new Set((partner.workingServiceLabels ?? []).map((l) => l.trim()).filter(Boolean))];
  const products = [...new Set((partner.workingProductLabels ?? []).map((l) => l.trim()).filter(Boolean))];
  const combined = [...services, ...products];
  const unique = [...new Set(combined)];
  return { shown: unique.slice(0, 3), moreCount: Math.max(0, unique.length - 3) };
}

export function searchResultCardStagesSnippet(partner: PartnerSearchResult): string | null {
  const stages = [...new Set((partner.workingStageLabels ?? []).map((l) => l.trim()).filter(Boolean))];
  if (!stages.length) return null;
  const head = stages.slice(0, 2).join(" · ");
  return stages.length > 2 ? `${head} и ещё ${stages.length - 2}` : head;
}

export function searchResultPartnerMetaLine(partner: PartnerSearchResult): string | null {
  return (
    partnerPublicFactsLineFromSearch(partner) ||
    null
  );
}

function partnerPublicFactsLineFromSearch(partner: PartnerSearchResult): string {
  const parts: string[] = [];
  const exp = partnerExperienceLabel(partner.experience);
  if (exp) parts.push(`Опыт ${exp}`);
  const team = partnerTeamLabel(partner.team);
  if (team) parts.push(team);
  const seg = partnerSegmentLabel(partner.segment);
  if (seg) parts.push(seg);
  return parts.join(" · ");
}

export function searchResultPublicWorkTerms(
  partner: PartnerSearchResult,
): { label: string; value: string }[] {
  const terms = partner.terms;
  if (!terms) return [];
  const role = partnerIsStoreKind(partner) ? "store" : "specialist";
  const fields = partnerPublicTermFields(role);
  const out: { label: string; value: string }[] = [];
  for (const field of fields) {
    const value = terms[field.key]?.trim();
    if (value) out.push({ label: field.label, value });
  }
  return out;
}

export function partnerIsStoreKind(partner: PartnerSearchResult): boolean {
  const kind = searchResultPublicKind(partner);
  if (kind === "store") return true;
  return (partner.partnerType ?? partner.organizationPartnerType ?? "").toUpperCase() === "STORE";
}

export function legalFormLabel(form: PartnerPublicProfileLegalForm | null | undefined): string | null {
  if (!form) return null;
  if (form === "IP") return "ИП";
  if (form === "OOO") return "ООО";
  if (form === "SELF_EMPLOYED") return "Самозанятый";
  return null;
}

type PartnerPublicProfileLegalForm = "IP" | "OOO" | "SELF_EMPLOYED";

export function formatReviewMonthYear(iso: string): string | null {
  return formatPartnerRegisteredMonthYear(iso);
}

export function mergeAreasWithCity(areas: readonly string[], city: string | null | undefined): string[] {
  const cityTrim = city?.trim() ?? "";
  const fromAreas = areas.map((a) => a.trim()).filter(Boolean);
  const unique = [...new Set(fromAreas)];
  if (cityTrim && !unique.some((a) => a.toLowerCase() === cityTrim.toLowerCase())) {
    unique.push(cityTrim);
  }
  return unique;
}