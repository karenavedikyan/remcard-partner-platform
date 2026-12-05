import type { BusinessFactRow } from "@/lib/business-profile/wizard-facts";
import type { ProfileDraft } from "@/lib/profile-save";
import {
  formatBrandsForTextField,
  partnerExperienceLabel,
  partnerPublicTermFields,
  partnerSegmentLabel,
  partnerTeamLabel,
  type PartnerPublicRoleKind,
} from "./fields";

export function partnerPublicReviewFactRows(
  draft: ProfileDraft,
  role: PartnerPublicRoleKind,
): BusinessFactRow[] {
  const rows: BusinessFactRow[] = [];
  const tagline = draft.tagline.trim();
  if (tagline) rows.push({ term: "Строка о себе", value: tagline });

  const about = draft.description.trim();
  if (about) rows.push({ term: "О себе подробно", value: about });

  const experience = partnerExperienceLabel(draft.experience);
  if (experience) rows.push({ term: "Опыт", value: experience });

  const team = partnerTeamLabel(draft.team);
  if (team) rows.push({ term: "Команда", value: team });

  const segment = partnerSegmentLabel(draft.segment);
  if (segment) rows.push({ term: "Ценовой сегмент", value: segment });

  const hours = draft.partnerWorkingHours.trim();
  if (hours) rows.push({ term: "Часы работы", value: hours });

  if (role === "store" && draft.brands.length) {
    rows.push({ term: "Бренды", value: formatBrandsForTextField(draft.brands) });
  }

  for (const field of partnerPublicTermFields(role)) {
    const value = (draft.partnerPublicTerms[field.key] ?? "").trim();
    if (value) rows.push({ term: field.label, value });
  }

  return rows;
}