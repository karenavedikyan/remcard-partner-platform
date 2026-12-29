import { remcardFetch, RemcardApiError } from "@/lib/api-client";
import {
  assertOrganizationDoorQuoteDetailResponse,
  assertOrganizationDoorQuoteSaveResponse,
  assertOrganizationDoorQuoteStatusResponse,
  assertOrganizationDoorQuoteOrderResponse,
  assertOrganizationDoorQuotesListResponse,
} from "@/lib/organization-door-quotes/contract";
import {
  rememberDoorQuotesMineList,
  rememberDoorQuotesProbe,
} from "@/lib/organization-door-quotes/lk-page-memory";
import type {
  DoorQuotesProbe,
  OrganizationDoorQuoteDetailResponse,
  OrganizationDoorQuoteSaveBody,
  OrganizationDoorQuoteSaveResponse,
  OrganizationDoorQuoteStatusAction,
  OrganizationDoorQuoteStatusResponse,
  OrganizationDoorQuoteOrderBody,
  OrganizationDoorQuoteOrderResponse,
  OrganizationDoorQuotesListResponse,
} from "@/lib/organization-door-quotes/types";

export const ORGANIZATION_DOOR_QUOTES_PATH = "/api/pro/organization/door-quotes";

export async function fetchOrganizationDoorQuotes(): Promise<OrganizationDoorQuotesListResponse> {
  const res = await remcardFetch<OrganizationDoorQuotesListResponse>(ORGANIZATION_DOOR_QUOTES_PATH);
  assertOrganizationDoorQuotesListResponse(res);
  rememberDoorQuotesProbe("allowed");
  return res;
}

export async function fetchOrganizationDoorQuotesMine(): Promise<OrganizationDoorQuotesListResponse> {
  const res = await remcardFetch<OrganizationDoorQuotesListResponse>(
    `${ORGANIZATION_DOOR_QUOTES_PATH}?mine=1`,
  );
  assertOrganizationDoorQuotesListResponse(res);
  rememberDoorQuotesMineList(res);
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
    body,
  });
  assertOrganizationDoorQuoteSaveResponse(res);
  return res;
}

export async function postOrganizationDoorQuoteOrder(
  body: OrganizationDoorQuoteOrderBody,
): Promise<OrganizationDoorQuoteOrderResponse> {
  const res = await remcardFetch<OrganizationDoorQuoteOrderResponse>(
    `${ORGANIZATION_DOOR_QUOTES_PATH}/orders`,
    { method: "POST", body },
  );
  assertOrganizationDoorQuoteOrderResponse(res);
  return res;
}

export async function patchOrganizationDoorQuoteOrder(
  id: string,
  body: OrganizationDoorQuoteOrderBody,
): Promise<OrganizationDoorQuoteOrderResponse> {
  const res = await remcardFetch<OrganizationDoorQuoteOrderResponse>(
    `${ORGANIZATION_DOOR_QUOTES_PATH}/${encodeURIComponent(id)}`,
    { method: "PATCH", body },
  );
  assertOrganizationDoorQuoteOrderResponse(res);
  return res;
}

export async function postOrganizationDoorQuoteStatus(
  id: string,
  action: OrganizationDoorQuoteStatusAction,
): Promise<OrganizationDoorQuoteStatusResponse> {
  const res = await remcardFetch<OrganizationDoorQuoteStatusResponse>(
    `${ORGANIZATION_DOOR_QUOTES_PATH}/${encodeURIComponent(id)}/status`,
    { method: "POST", body: { action } },
  );
  assertOrganizationDoorQuoteStatusResponse(res);
  return res;
}

export type { DoorQuotesProbe } from "@/lib/organization-door-quotes/types";

/** GET list: 200 → allowed; 403/404 → hide UI; other → error. */
export async function probeOrganizationDoorQuotes(): Promise<DoorQuotesProbe> {
  try {
    await fetchOrganizationDoorQuotes();
    rememberDoorQuotesProbe("allowed");
    return "allowed";
  } catch (e) {
    let probe: DoorQuotesProbe = "error";
    if (e instanceof RemcardApiError) {
      if (e.status === 403) probe = "forbidden";
      else if (e.status === 404) probe = "missing";
    }
    rememberDoorQuotesProbe(probe);
    return probe;
  }
}