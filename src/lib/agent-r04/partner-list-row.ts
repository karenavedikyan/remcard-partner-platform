import { displayCategoryLabel } from "@/lib/category-display";
import { masterDirectionLabel } from "@/lib/master-direction-label";
import {
  partnershipPartnerUser,
  partnerDisplayTitle,
  resolvePublicPartnerType,
  type PartnershipPartnerProfile,
} from "@/lib/agent-r04/partner-filters";
import type { Partnership } from "@/lib/types";

const TYPE_LABELS: Record<string, string> = {
  store: "Магазин",
  specialist: "Специалист",
  company: "Компания",
  agent: "Агент",
};

export function partnerTypeLabel(user: PartnershipPartnerProfile): string {
  const t = resolvePublicPartnerType(user);
  return t ? TYPE_LABELS[t] ?? t : "Партнёр";
}

function labelSpecializationId(id: string): string {
  const trimmed = id.trim();
  if (!trimmed) return "";
  const fromMaster = masterDirectionLabel(trimmed);
  if (fromMaster !== "Категория") return fromMaster;
  const fromCategory = displayCategoryLabel(trimmed, "");
  return fromCategory && fromCategory !== "Категория" ? fromCategory : "";
}

function partnerProductIds(user: PartnershipPartnerProfile): string[] {
  if (user.workingProductCategoryIds?.length) return user.workingProductCategoryIds;
  return user.storeCategories ?? [];
}

function partnerServiceIds(user: PartnershipPartnerProfile): string[] {
  if (user.workingServiceSpecializationIds?.length) return user.workingServiceSpecializationIds;
  return user.specializations ?? [];
}

function idsToLabels(ids: string[]): string[] {
  const labels: string[] = [];
  for (const id of ids) {
    const label = labelSpecializationId(id);
    if (label) labels.push(label);
  }
  return [...new Set(labels)];
}

export function partnerProductLabels(user: PartnershipPartnerProfile): string[] {
  return idsToLabels(partnerProductIds(user));
}

export function partnerServiceLabels(user: PartnershipPartnerProfile): string[] {
  return idsToLabels(partnerServiceIds(user));
}

export function partnerRenovationStageLabels(user: PartnershipPartnerProfile): string[] {
  return idsToLabels(user.workingNavigatorStageIds ?? []);
}

function partnerSpecializationLabels(user: PartnershipPartnerProfile): string[] {
  return [...new Set([...partnerProductLabels(user), ...partnerServiceLabels(user)])];
}

export function partnerSpecializationHint(user: PartnershipPartnerProfile): string {
  return partnerSpecializationLabels(user).slice(0, 3).join(", ");
}

export function partnerSpecializationFull(user: PartnershipPartnerProfile): string {
  const labels = partnerSpecializationLabels(user);
  return labels.length ? labels.join(", ") : "";
}

export function partnerListSubtitle(partner: PartnershipPartnerProfile): string {
  const city = partner.city?.trim() || "Город не указан";
  const type = partnerTypeLabel(partner);
  return `${type} · ${city}`;
}

export function partnerListSpecOnly(partner: PartnershipPartnerProfile): string {
  const spec = partnerSpecializationHint(partner);
  return spec || "Специализация не указана";
}

export function partnerListDetail(partnership: Partnership, meId: string): string {
  const partner = partnershipPartnerUser(partnership, meId);
  const spec = partnerSpecializationHint(partner);
  const city = partner.city?.trim();
  if (spec && city) return `${city} · ${spec}`;
  if (spec) return spec;
  if (city) return city;
  return "Специализация не указана";
}

/**
 * Collection-only details line: always city (or existing city fallback) and
 * specialization (or existing spec fallback). Does not change `partnerListDetail`.
 */
export function partnerCollectionListDetail(partnership: Partnership, meId: string): string {
  const partner = partnershipPartnerUser(partnership, meId);
  const city = partner.city?.trim() || "Город не указан";
  const spec = partnerSpecializationHint(partner) || "Специализация не указана";
  return `${city} · ${spec}`;
}

export function partnerActiveTerms(partnership: Partnership) {
  return partnership.terms.filter((t) => !t.isExcluded);
}

export function partnerTermsDetail(partnership: Partnership): string {
  const activeTerms = partnerActiveTerms(partnership);
  if (!activeTerms.length) return "";
  return activeTerms
    .slice(0, 3)
    .map((t) => `${displayCategoryLabel(t.category, t.categoryLabel)} ${t.storePercent}%`)
    .join(" · ");
}

const TERMS_PREVIEW_LIMIT = 3;

/** Row preview parts: agreed rates (including an explicit 0%), how many more, and categories that do not take part. */
export function partnerTermsPreview(partnership: Partnership): {
  rates: string;
  moreCount: number;
  excluded: string;
} {
  const active = partnerActiveTerms(partnership);
  return {
    rates: active
      .slice(0, TERMS_PREVIEW_LIMIT)
      .map((t) => `${displayCategoryLabel(t.category, t.categoryLabel)} ${t.storePercent}%`)
      .join(" · "),
    moreCount: Math.max(0, active.length - TERMS_PREVIEW_LIMIT),
    excluded: partnership.terms
      .filter((t) => t.isExcluded)
      .map((t) => displayCategoryLabel(t.category, t.categoryLabel))
      .join(", "),
  };
}

export function partnerTermsFullDetail(partnership: Partnership): string[] {
  return partnerActiveTerms(partnership).map(
    (t) => `${displayCategoryLabel(t.category, t.categoryLabel)} — ${t.storePercent}%`,
  );
}

export function partnerRowTitle(partnership: Partnership, meId: string): string {
  const { alias, official } = partnerDisplayTitle(partnership, meId);
  return alias ?? official;
}

/** Creator-only caption when the partnership came from a numbered invite link. */
export function partnerLinkCodeCaption(partnership: Partnership): string | null {
  const code = partnership.linkCode?.trim();
  if (!code) return null;
  return `Ссылка №${code}`;
}

export function partnerRowOfficialLine(partnership: Partnership, meId: string): string | null {
  const { alias, official } = partnerDisplayTitle(partnership, meId);
  return alias ? official : null;
}

/**
 * Collection-only: hide the official secondary line when it would duplicate the
 * primary title. Shared `partnerRowOfficialLine` keeps returning official for any alias.
 */
export function partnerCollectionOfficialLine(
  partnership: Partnership,
  meId: string,
): string | null {
  const { alias, official } = partnerDisplayTitle(partnership, meId);
  if (!alias || alias === official) return null;
  return official;
}

export function partnershipPartnerProfile(partnership: Partnership, meId: string) {
  return partnershipPartnerUser(partnership, meId);
}
