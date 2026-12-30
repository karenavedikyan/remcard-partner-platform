import type { DoorOfferPartnerFields } from "@/lib/door-calculator/partner-offer";
import type { OfferPayload } from "@/lib/doorCalculator/types";
import { assertOrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/contract";
import type {
  OrganizationDoorQuoteOfferLinkResponse,
  PublicDoorOfferGetResponse,
} from "@/lib/organization-door-offers/types";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function assertOfferPayload(raw: unknown, label: string): OfferPayload {
  if (!isRecord(raw)) throw new Error(`${label}.offer`);
  if (!isRecord(raw.obj)) throw new Error(`${label}.offer.obj`);
  return raw as OfferPayload;
}

function readOptionalPartner(raw: unknown): DoorOfferPartnerFields | null | undefined {
  if (raw === null || raw === undefined) return raw;
  if (!isRecord(raw)) throw new Error("doorOffers.public.partner");
  return raw as DoorOfferPartnerFields;
}

export function assertOrganizationDoorQuoteOfferLinkResponse(
  raw: unknown,
): OrganizationDoorQuoteOfferLinkResponse {
  if (!isRecord(raw)) throw new Error("doorOffers.offerLink");
  if (typeof raw.token !== "string" || !raw.token.trim()) throw new Error("doorOffers.offerLink.token");
  const item = assertOrganizationDoorQuoteListItem(raw.item);
  return { token: raw.token.trim(), item };
}

export function assertPublicDoorOfferGetResponse(raw: unknown): PublicDoorOfferGetResponse {
  if (!isRecord(raw)) throw new Error("doorOffers.public");
  const offer = assertOfferPayload(raw.offer, "doorOffers.public");
  const partner = readOptionalPartner(raw.partner);
  return { offer, partner };
}