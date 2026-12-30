import type { DoorWizardSessionPayload } from "@/lib/doorCalculator/wizardSession";
import { isDoorWizardSessionPayload } from "@/lib/doorCalculator/wizardSession";
import {
  DOOR_QUOTE_TITLE,
  doorQuoteClientsMatch,
  doorQuoteOpeningsMeta,
  resolveDoorQuoteClient,
} from "@/lib/organization-door-quotes/copy";
import type {
  OrganizationDoorQuoteSaveBody,
  OrganizationDoorQuoteStatus,
} from "@/lib/organization-door-quotes/types";
import type { DoorQuoteStateCrewTaskRef } from "@/lib/organization-door-quotes/quote-crew-lines";
import type { DoorQuoteStateCrewLine } from "@/lib/organization-door-quotes/quote-crew-lines";
import type { DoorQuoteStatePurchaseLine } from "@/lib/organization-door-purchases/quote-purchase-lines";

export function doorWizardSessionToSaveState(
  payload: DoorWizardSessionPayload,
): Record<string, unknown> {
  return payload as unknown as Record<string, unknown>;
}

export function parseDoorWizardSessionState(
  state: Record<string, unknown>,
): DoorWizardSessionPayload | null {
  return isDoorWizardSessionPayload(state) ? state : null;
}

export function doorQuotePersistId(
  quoteId: string | null,
  boundClient: string | null,
  saveClient: string,
  quoteStatus?: OrganizationDoorQuoteStatus | null,
): string | null {
  if (!quoteId) return null;
  if (quoteStatus === "draft") return quoteId;
  if (boundClient !== null && !doorQuoteClientsMatch(boundClient, saveClient)) return null;
  return quoteId;
}

export function draftQuoteStateSignature(
  session: DoorWizardSessionPayload,
  grandTotal: number,
): string {
  return JSON.stringify({ session, grandTotal: Math.round(grandTotal) });
}

export function buildDoorQuoteSaveBody(input: {
  id?: string | null;
  appealId?: string | null;
  session: DoorWizardSessionPayload;
  grandTotal: number;
  sent: boolean;
  draft?: boolean;
  clientOverride?: string;
  purchaseLines?: DoorQuoteStatePurchaseLine[] | null;
  crewLines?: DoorQuoteStateCrewLine[] | null;
  crewTask?: DoorQuoteStateCrewTaskRef | null;
}): OrganizationDoorQuoteSaveBody {
  const client =
    (input.clientOverride ?? "").trim() ||
    resolveDoorQuoteClient(input.session.obj);
  const baseState = doorWizardSessionToSaveState(input.session);
  let state: Record<string, unknown> = { ...baseState };
  if (input.purchaseLines != null) state = { ...state, purchaseLines: input.purchaseLines };
  if (input.crewLines != null) state = { ...state, crewLines: input.crewLines };
  if (input.crewTask != null) state = { ...state, crewTask: input.crewTask };
  const appealId = input.appealId?.trim() || "";
  return {
    ...(input.id ? { id: input.id } : {}),
    ...(appealId ? { appealId } : {}),
    client,
    title: DOOR_QUOTE_TITLE,
    meta: doorQuoteOpeningsMeta(input.session.openings.length),
    total: Math.round(input.grandTotal),
    sent: input.sent,
    ...(input.draft ? { draft: true } : {}),
    state,
  };
}