import { fetchRepairProjectWizardDraft } from "@/lib/repair-projects/draft-api";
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

/** Контрактный fallback: GET /drafts/:id (200 = черновик мастера). */
export async function probeWizardDraftProject(projectId: string): Promise<boolean> {
  try {
    await fetchRepairProjectWizardDraft(projectId);
    return true;
  } catch {
    return false;
  }
}

export async function resolveWizardDraftActive(
  projectId: string,
  hints?: {
    detail?: RepairProjectDetailResponse | null;
    offer?: RepairProjectOfferResponse | null;
  },
): Promise<boolean> {
  if (wizardDraftFromDetail(hints?.detail)) return true;
  if (wizardDraftFromOffer(hints?.offer)) return true;
  return probeWizardDraftProject(projectId);
}