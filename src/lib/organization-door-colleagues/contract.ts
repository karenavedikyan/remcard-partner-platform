import { assertOfferPayload } from "@/lib/organization-door-offers/contract";
import { assertOrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/contract";
import type {
  OrganizationDoorColleagueAcceptResponse,
  OrganizationDoorColleagueLinkResponse,
  PublicDoorColleagueGetResponse,
} from "@/lib/organization-door-colleagues/types";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function assertOrganizationDoorColleagueLinkResponse(
  raw: unknown,
): OrganizationDoorColleagueLinkResponse {
  if (!isRecord(raw)) throw new Error("doorColleague.link");
  if (typeof raw.token !== "string" || !raw.token.trim()) {
    throw new Error("doorColleague.link.token");
  }
  return { token: raw.token.trim() };
}

export function assertPublicDoorColleagueGetResponse(raw: unknown): PublicDoorColleagueGetResponse {
  if (!isRecord(raw)) throw new Error("doorColleague.public");
  if (!isRecord(raw.from)) throw new Error("doorColleague.public.from");
  if (typeof raw.from.name !== "string") throw new Error("doorColleague.public.from.name");
  if (typeof raw.title !== "string") throw new Error("doorColleague.public.title");
  if (typeof raw.meta !== "string") throw new Error("doorColleague.public.meta");
  if (raw.total !== null && (typeof raw.total !== "number" || !Number.isFinite(raw.total))) {
    throw new Error("doorColleague.public.total");
  }
  if (typeof raw.showPrices !== "boolean") throw new Error("doorColleague.public.showPrices");
  if (!isRecord(raw.state)) throw new Error("doorColleague.public.state");
  const offer = assertOfferPayload(raw.offer, "doorColleague.public");
  return {
    from: { name: raw.from.name },
    title: raw.title,
    meta: raw.meta,
    total: raw.total === null ? null : Math.round(raw.total),
    showPrices: raw.showPrices,
    state: raw.state,
    offer,
  };
}

export function assertOrganizationDoorColleagueAcceptResponse(
  raw: unknown,
): OrganizationDoorColleagueAcceptResponse {
  if (!isRecord(raw)) throw new Error("doorColleague.accept");
  const item = assertOrganizationDoorQuoteListItem(raw.item);
  return { item };
}