import { remcardFetch, RemcardApiError } from "@/lib/api-client";
import {
  assertOrganizationDoorQuoteDetailResponse,
  assertOrganizationDoorQuoteSaveResponse,
  assertOrganizationDoorQuoteStatusResponse,
  assertOrganizationDoorQuotesListResponse,
} from "@/lib/organization-door-quotes/contract";
import type {
  OrganizationDoorQuoteDetailResponse,
  OrganizationDoorQuoteSaveBody,
  OrganizationDoorQuoteSaveResponse,
  OrganizationDoorQuoteStatusAction,
  OrganizationDoorQuoteStatusResponse,
  OrganizationDoorQuotesListResponse,
} from "@/lib/organization-door-quotes/types";

export const ORGANIZATION_DOOR_QUOTES_PATH = "/api/pro/organization/door-quotes";

export async function fetchOrganizationDoorQuotes(): Promise<OrganizationDoorQuotesListResponse> {
  const res = await remcardFetch<OrganizationDoorQuotesListResponse>(ORGANIZATION_DOOR_QUOTES_PATH);
  assertOrganizationDoorQuotesListResponse(res);
  return res;
}

export async function fetchOrganizationDoorQuotesMine(): Promise<OrganizationDoorQuotesListResponse> {
  const res = await remcardFetch<OrganizationDoorQuotesListResponse>(
    `${ORGANIZATION_DOOR_QUOTES_PATH}?mine=1`,
  );
  assertOrganizationDoorQuotesListResponse(res);
  return res;
}

export async function fetchOrganizationDoorQuote(
  id: string,
): Promise<OrganizationDoorQuoteDetailResponse> {
  const res = await remcardFetch<OrganizationDoorQuoteDetailResponse>(
    `${ORGANIZATION_DOOR_QUOTES_PATH}/${encodeURIComponent(id)}`,
  );
  assertOrganizationDoorQuoteDetailResponse(res);
  return res;
}

export async function postOrganizationDoorQuote(
  body: OrganizationDoorQuoteSaveBody,
): Promise<OrganizationDoorQuoteSaveResponse> {
  const res = await remcardFetch<OrganizationDoorQuoteSaveResponse>(ORGANIZATION_DOOR_QUOTES_PATH, {
    method: "POST",
    body: JSON.stringify(body),
  });
  assertOrganizationDoorQuoteSaveResponse(res);
  return res;
}

export async function postOrganizationDoorQuoteStatus(
  id: string,
  action: OrganizationDoorQuoteStatusAction,
): Promise<OrganizationDoorQuoteStatusResponse> {
  const res = await remcardFetch<OrganizationDoorQuoteStatusResponse>(
    `${ORGANIZATION_DOOR_QUOTES_PATH}/${encodeURIComponent(id)}/status`,
    { method: "POST", body: JSON.stringify({ action }) },
  );
  assertOrganizationDoorQuoteStatusResponse(res);
  return res;
}

export type DoorQuotesProbe = "allowed" | "forbidden" | "missing" | "error";

/** GET list: 200 → allowed; 403/404 → hide UI; other → error. */
export async function probeOrganizationDoorQuotes(): Promise<DoorQuotesProbe> {
  try {
    await fetchOrganizationDoorQuotes();
    return "allowed";
  } catch (e) {
    if (e instanceof RemcardApiError) {
      if (e.status === 403) return "forbidden";
      if (e.status === 404) return "missing";
    }
    return "error";
  }
}