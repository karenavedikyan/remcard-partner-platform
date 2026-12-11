/**
 * Контракт черновика мастера ↔ navigator.
 * Пути и формы сверять с feat/repair-projects-draft-backend route.ts.
 */
import { remcardFetch } from "@/lib/api-client";
import type {
  GetWizardDraftResponse,
  PostWizardCompleteResponse,
  PostWizardOfferResponse,
  RepairProjectWizardSnapshot,
} from "@/lib/repair-projects/draft-types";
import type { CreateRepairProjectBody } from "@/lib/repair-projects/wizard-types";

export const DRAFT_API = {
  wizardOffer: "/api/pro/repair-projects/wizard/offer",
  wizardComplete: "/api/pro/repair-projects/wizard/complete",
  wizardGet: (projectId: string) =>
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/wizard`,
  wizardDelete: (projectId: string) =>
    `/api/pro/repair-projects/${encodeURIComponent(projectId)}/wizard-draft`,
} as const;

export type PostWizardOfferBody = {
  draftProjectId?: string;
  create: CreateRepairProjectBody;
  wizard: RepairProjectWizardSnapshot;
};

export type PostWizardCompleteBody = {
  draftProjectId: string;
  create: CreateRepairProjectBody;
  wizard: RepairProjectWizardSnapshot;
};

export async function postWizardOfferFromMaster(
  body: PostWizardOfferBody,
): Promise<PostWizardOfferResponse> {
  return remcardFetch<PostWizardOfferResponse>(DRAFT_API.wizardOffer, {
    method: "POST",
    body,
  });
}

export async function postWizardCompleteFromMaster(
  body: PostWizardCompleteBody,
): Promise<PostWizardCompleteResponse> {
  return remcardFetch<PostWizardCompleteResponse>(DRAFT_API.wizardComplete, {
    method: "POST",
    body,
  });
}

export async function fetchRepairProjectWizardDraft(
  projectId: string,
): Promise<GetWizardDraftResponse> {
  return remcardFetch<GetWizardDraftResponse>(DRAFT_API.wizardGet(projectId));
}

export async function deleteRepairProjectWizardDraft(projectId: string): Promise<void> {
  await remcardFetch<{ ok?: boolean }>(DRAFT_API.wizardDelete(projectId), {
    method: "DELETE",
  });
}