import {
  businessDirectionChipLabel,
  buildBusinessDirectionLabelMap,
} from "@/lib/business-profile/wizard-facts";
import type { ProfileDraft } from "@/lib/profile-save";
import type { PartnerSearchResult, PartnerTaxonomyItem } from "@/lib/types";
import { masterDirectionLabel } from "@/lib/master-direction-label";
import { displayCategoryLabel } from "@/lib/category-display";
import { partnerPublicFactsLine } from "./fields";

function directionLabelsFromDraft(
  draft: ProfileDraft,
  labelByKey?: Map<string, string>,
): { services: string[]; products: string[]; stages: string[] } {
  const products = draft.productCategoryIds.map((id) =>
    labelByKey
      ? businessDirectionChipLabel("product", id, labelByKey).replace(/^Товар: /, "")
      : displayCategoryLabel(id, id),
  );
  const services = draft.serviceSpecializationIds.map((id) =>
    labelByKey
      ? businessDirectionChipLabel("service", id, labelByKey).replace(/^Услуга: /, "")
      : masterDirectionLabel(id),
  );
  const stages = draft.navigatorStageIds.map((id) =>
    labelByKey
      ? businessDirectionChipLabel("stage", id, labelByKey).replace(/^Этап: /, "")
      : masterDirectionLabel(id),
  );
  return { products, services, stages };
}

export function buildPartnerSearchPreviewFromDraft(input: {
  draft: ProfileDraft;
  partnerType: "STORE" | "COMPANY" | "MASTER";
  labelByKey?: Map<string, string>;
  portfolioCount?: number;
  portfolioCoverUrl?: string | null;
  taxonomy?: {
    products?: PartnerTaxonomyItem[];
    services?: PartnerTaxonomyItem[];
    stages?: PartnerTaxonomyItem[];
  };
}): PartnerSearchResult {
  const { draft, partnerType } = input;
  const labelByKey =
    input.labelByKey ??
    (input.taxonomy ? buildBusinessDirectionLabelMap(input.taxonomy) : undefined);
  const { products, services, stages } = directionLabelsFromDraft(draft, labelByKey);

  const isStore = partnerType === "STORE";
  const isCompany = partnerType === "COMPANY";
  const title =
    isStore || isCompany
      ? draft.organizationName.trim() || draft.displayName.trim() || "Ваше название"
      : draft.displayName.trim() || "Ваше название";

  const facts = partnerPublicFactsLine({
    experience: draft.experience,
    team: draft.team,
    segment: draft.segment,
  });

  const terms = { ...draft.partnerPublicTerms };

  return {
    id: "wizard-preview",
    displayName: title,
    city: draft.city.trim() || null,
    photoUrl: draft.catalogImageUrl.trim() || null,
    description: draft.description.trim() || null,
    specializations: [],
    badges: [],
    storeCategories: [],
    partnerType,
    organizationName: isStore || isCompany ? draft.organizationName.trim() || null : null,
    branches: [],
    rating: null,
    ratingCount: 0,
    partnershipStatus: null,
    workingProductLabels: products,
    workingServiceLabels: services,
    workingStageLabels: stages,
    registeredAt: new Date().toISOString(),
    portfolioCount: input.portfolioCount ?? 0,
    recommendedByCount: 0,
    tagline: draft.tagline.trim() || null,
    experience: draft.experience.trim() || null,
    team: draft.team.trim() || null,
    segment: draft.segment.trim() || null,
    brands: draft.brands,
    workingHours: draft.partnerWorkingHours.trim() || null,
    terms,
    partnerTypeLabel: isStore ? "Магазин" : isCompany ? "Компания" : "Специалист",
    // Stable placeholder for preview trust line (`partnerPublicFactsLine` shown via terms block in card)
    ...(facts ? {} : {}),
  };
}