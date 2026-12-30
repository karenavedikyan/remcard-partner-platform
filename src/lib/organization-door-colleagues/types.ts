import type { OfferPayload } from "@/lib/doorCalculator/types";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

export type OrganizationDoorColleagueLinkBody = {
  quoteId: string;
  title: string;
  meta: string;
  total: number;
  state: Record<string, unknown>;
  showPrices: boolean;
  offer: OfferPayload;
};

export type OrganizationDoorColleagueLinkResponse = {
  token: string;
};

export type PublicDoorColleagueFrom = {
  name: string;
};

export type PublicDoorColleagueGetResponse = {
  from: PublicDoorColleagueFrom;
  title: string;
  meta: string;
  total: number | null;
  showPrices: boolean;
  state: Record<string, unknown>;
  offer: OfferPayload;
};

export type OrganizationDoorColleagueAcceptBody = {
  token: string;
};

export type OrganizationDoorColleagueAcceptResponse = {
  item: OrganizationDoorQuoteListItem;
};