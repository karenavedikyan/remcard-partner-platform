import { remcardFetch } from "@/lib/api-client";
import {
  assertOrganizationDoorQuoteOfferLinkResponse,
  assertPublicDoorOfferGetResponse,
} from "@/lib/organization-door-offers/contract";
import type {
  OrganizationDoorQuoteOfferLinkBody,
  OrganizationDoorQuoteOfferLinkResponse,
  PublicDoorOfferGetResponse,
} from "@/lib/organization-door-offers/types";

export async function postOrganizationDoorQuoteOfferLink(
  quoteId: string,
  body: OrganizationDoorQuoteOfferLinkBody,
): Promise<OrganizationDoorQuoteOfferLinkResponse> {
  const res = await remcardFetch<OrganizationDoorQuoteOfferLinkResponse>(
    `/api/pro/organization/door-quotes/${encodeURIComponent(quoteId)}/offer-link`,
    { method: "POST", body },
  );
  return assertOrganizationDoorQuoteOfferLinkResponse(res);
}

export async function fetchPublicDoorOffer(token: string): Promise<PublicDoorOfferGetResponse> {
  const res = await remcardFetch<PublicDoorOfferGetResponse>(
    `/api/public/door-offers/${encodeURIComponent(token)}`,
    { method: "GET" },
  );
  return assertPublicDoorOfferGetResponse(res);
}