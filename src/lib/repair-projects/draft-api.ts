/**
 * Черновик мастера ↔ navigator (`docs/repair-projects/DRAFT-WIZARD-API.md`).
 */
import { remcardFetch } from "@/lib/api-client";
import type {
  GetWizardDraftResponse,
  PostWizardOfferResponse,
  RepairProjectWizardSnapshot,
} from "@/lib/repair-projects/draft-types";
import { wizardSnapshotFromWire } from "@/lib/repair-projects/wizard-draft-serialize";
import {
  buildWizardWorkerLinkWireBody,
  type PostWizardWorkerLinkResponse,
  type WizardWorkerLinkSees,
} from "@/lib/repair-projects/wizard-worker-link-logic";
import type { CreateRepairProjectBody } from "@/lib/repair-projects/wizard-types";

export const DRAFT_API = {
  wizardOffer: "/api/pro/repair-projects/wizard/offer",
  wizardWorkerLink: "/api/pro/repair-projects/wizard/worker-link",
  draft: (projectId: string) =>
    `/api/pro/repair-projects/drafts/${encodeURIComponent(projectId)}`,
} as const;

/** Пути, которые кабинет больше не использует (запрещены в прокси). */
export const DRAFT_API_LEGACY_FORBIDDEN = [
  "/api/pro/repair-projects/wizard/complete",
  "/api/pro/repair-projects/pr-abc/wizard",
  "/api/pro/repair-projects/pr-abc/wizard-draft",
] as const;

export type PostWizardOfferInput = {
  draftProjectId?: string;
  create: CreateRepairProjectBody;
  wizard: RepairProjectWizardSnapshot;
};

function roomScopeFromCalculatorAnswers(
  calculatorAnswers: Record<string, unknown>,
): "whole" | "room" {
  return calculatorAnswers.scope === "room" ? "room" : "whole";
}

/** Тело POST wizard/offer — плоское, как в `wizard/offer/route.ts`. */
export function buildWizardOfferWireBody(input: PostWizardOfferInput): Record<string, unknown> {
  const { create, wizard, draftProjectId } = input;
  const body: Record<string, unknown> = {
    calculatorAnswers: create.calculatorAnswers,
    scope: create.scope,
    roomScope: roomScopeFromCalculatorAnswers(create.calculatorAnswers),
    specializationKind: create.specializationKind,
    kind: create.specializationKind,
    wizard: {
      step: wizard.step,
      answers: wizard.answers as unknown as Record<string, unknown>,
    },
  };
  if (create.plan) body.plan = create.plan;
  if (create.customer) body.customer = create.customer;
  if (create.address) body.address = create.address;
  if (create.name) body.name = create.name;
  if (draftProjectId?.trim()) body.draftProjectId = draftProjectId.trim();
  return body;
}

export async function postWizardOfferFromMaster(
  input: PostWizardOfferInput,
): Promise<PostWizardOfferResponse> {
  return remcardFetch<PostWizardOfferResponse>(DRAFT_API.wizardOffer, {
    method: "POST",
    body: buildWizardOfferWireBody(input),
  });
}

export type PostWizardWorkerLinkInput = PostWizardOfferInput & {
  linkMaster: { displayName: string };
  sees: WizardWorkerLinkSees;
};

export async function postWizardWorkerLinkFromMaster(
  input: PostWizardWorkerLinkInput,
): Promise<PostWizardWorkerLinkResponse> {
  return remcardFetch<PostWizardWorkerLinkResponse>(DRAFT_API.wizardWorkerLink, {
    method: "POST",
    body: buildWizardWorkerLinkWireBody(input),
  });
}

export type RepairProjectWizardDraftLoaded = GetWizardDraftResponse & {
  wizard: RepairProjectWizardSnapshot;
};

export async function fetchRepairProjectWizardDraft(
  projectId: string,
): Promise<RepairProjectWizardDraftLoaded> {
  const wire = await remcardFetch<GetWizardDraftResponse>(DRAFT_API.draft(projectId));
  return { ...wire, wizard: wizardSnapshotFromWire(wire.wizard) };
}

export async function deleteRepairProjectWizardDraft(projectId: string): Promise<{ ok: true }> {
  return remcardFetch<{ ok: true }>(DRAFT_API.draft(projectId), {
    method: "DELETE",
  });
}

export type PutWizardDraftInput = Omit<PostWizardOfferInput, "draftProjectId">;

export type PutWizardDraftResponse = {
  projectId: string;
  wizard: RepairProjectWizardSnapshot;
};

export async function putRepairProjectWizardDraft(
  projectId: string,
  input: PutWizardDraftInput,
): Promise<PutWizardDraftResponse> {
  const wire = await remcardFetch<{
    projectId: string;
    wizard: { step: number; answers: Record<string, unknown> };
  }>(DRAFT_API.draft(projectId), {
    method: "PUT",
    body: buildWizardOfferWireBody({ ...input, draftProjectId: undefined }),
  });
  return { ...wire, wizard: wizardSnapshotFromWire(wire.wizard) };
}