import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import type { RepairProjectOfferResponse } from "@/lib/repair-projects/offer-types";

/** Явные флаги бэкенда (feat/repair-projects-draft-backend). */
export function wizardDraftFromDetail(
  detail: RepairProjectDetailResponse | null | undefined,
): boolean {
  return detail?.r.wizardIncomplete === true;
}

export function wizardDraftFromOffer(
  offer: RepairProjectOfferResponse | null | undefined,
): boolean {
  return offer?.wizardDraft === true;
}

export function resolveWizardDraftActive(hints?: {
  detail?: RepairProjectDetailResponse | null;
  offer?: RepairProjectOfferResponse | null;
}): boolean {
  return wizardDraftFromDetail(hints?.detail) || wizardDraftFromOffer(hints?.offer);
}