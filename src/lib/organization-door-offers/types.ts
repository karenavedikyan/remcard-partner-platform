import type { DoorOfferPartnerFields } from "@/lib/door-calculator/partner-offer";
import type { OfferPayload } from "@/lib/doorCalculator/types";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

export type OrganizationDoorQuoteOfferLinkBody = {
  offer: OfferPayload;
};

export type OrganizationDoorQuoteOfferLinkResponse = {
  token: string;
  item: OrganizationDoorQuoteListItem;
};

export type PublicDoorOfferGetResponse = {
  offer: OfferPayload;
  partner?: DoorOfferPartnerFields | null;
};