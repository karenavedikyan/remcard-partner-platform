import { doorClientOfferSnapshotForApi } from "@/lib/doorCalculator/door-client-offer";
import type { DoorOfferPartnerFields } from "@/lib/door-calculator/partner-offer";
import type { OfferPayload } from "@/lib/doorCalculator/types";
import type { DoorWizardSessionPayload } from "@/lib/doorCalculator/wizardSession";
import {
  DOOR_QUOTE_TITLE,
  doorQuoteOpeningsMeta,
} from "@/lib/organization-door-quotes/copy";
import type { OrganizationDoorColleagueLinkBody } from "@/lib/organization-door-colleagues/types";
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
  quoteId: string;
  session: DoorWizardSessionPayload;
  grandTotal: number;
  showPrices: boolean;
  offer: OfferPayload;
  partner?: DoorOfferPartnerFields | null;
}): OrganizationDoorColleagueLinkBody {
  const offer = doorClientOfferSnapshotForApi(input.offer);
  return {
    quoteId: input.quoteId.trim(),
    title: DOOR_QUOTE_TITLE,
    meta: doorQuoteOpeningsMeta(input.session.openings.length),
    total: Math.round(input.grandTotal),
    state: doorColleagueStateForLink(input.session),
    showPrices: input.showPrices,
    offer: input.partner ? { ...offer, partner: input.partner } : offer,
  };
}