import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

export type OrganizationDoorColleagueLinkBody = {
  title: string;
  meta: string;
  total: number;
  state: Record<string, unknown>;
  showPrices: boolean;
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
};

export type OrganizationDoorColleagueAcceptBody = {
  token: string;
};

export type OrganizationDoorColleagueAcceptResponse = {
  item: OrganizationDoorQuoteListItem;
};