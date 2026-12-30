import type { DoorWizardSessionPayload } from "@/lib/doorCalculator/wizardSession";
import {
  DOOR_QUOTE_TITLE,
  doorQuoteOpeningsMeta,
} from "@/lib/organization-door-quotes/copy";
import type { OrganizationDoorColleagueLinkBody } from "@/lib/organization-door-colleagues/types";
import type { DoorQuoteStateCrewLine } from "@/lib/organization-door-quotes/quote-crew-lines";
import type { DoorQuoteStateCrewTaskRef } from "@/lib/organization-door-quotes/quote-crew-lines";
import type { DoorQuoteStatePurchaseLine } from "@/lib/organization-door-purchases/quote-purchase-lines";
import { doorWizardSessionToSaveState } from "@/lib/organization-door-quotes/wizard-state";

/** Снимок state для ссылки коллеге: без закупки, заданий, клиента и телефона. */
export function doorColleagueStateForLink(session: DoorWizardSessionPayload): Record<string, unknown> {
  const base = { ...doorWizardSessionToSaveState(session) } as Record<string, unknown>;
  delete base.purchaseLines;
  delete base.crewLines;
  delete base.crewTask;
  const obj = base.obj;
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    base.obj = { ...(obj as Record<string, unknown>), client: "", phone: "", address: "" };
  }
  return base;
}

export function buildDoorColleagueLinkBody(input: {
  session: DoorWizardSessionPayload;
  grandTotal: number;
  showPrices: boolean;
  purchaseLines?: DoorQuoteStatePurchaseLine[] | null;
  crewLines?: DoorQuoteStateCrewLine[] | null;
  crewTask?: DoorQuoteStateCrewTaskRef | null;
}): OrganizationDoorColleagueLinkBody {
  return {
    title: DOOR_QUOTE_TITLE,
    meta: doorQuoteOpeningsMeta(input.session.openings.length),
    total: Math.round(input.grandTotal),
    state: doorColleagueStateForLink(input.session),
    showPrices: input.showPrices,
  };
}