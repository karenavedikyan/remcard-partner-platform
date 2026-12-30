import type { ApiErrorBody } from "@/lib/api-client";
import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import {
  assertOrganizationDoorPurchaseFromQuotesPlanResponse,
  assertOrganizationDoorPurchaseFromQuotesResponse,
  assertOrganizationDoorPurchaseMergeResponse,
  assertOrganizationDoorPurchaseSaveResponse,
  assertOrganizationDoorPurchaseStatusResponse,
  assertOrganizationDoorPurchasesListResponse,
  assertPublicDoorPurchaseGetResponse,
} from "@/lib/organization-door-purchases/contract";
import type {
  OrganizationDoorPurchaseFromQuotesBody,
  OrganizationDoorPurchaseFromQuotesPlanBody,
  OrganizationDoorPurchaseFromQuotesPlanResponse,
  OrganizationDoorPurchaseFromQuotesResponse,
  OrganizationDoorPurchaseMergeBody,
  OrganizationDoorPurchaseMergeResponse,
  OrganizationDoorPurchaseSaveBody,
  OrganizationDoorPurchaseSaveResponse,
  OrganizationDoorPurchaseStatusAction,
  OrganizationDoorPurchaseStatusResponse,
  OrganizationDoorPurchasesListResponse,
  PublicDoorPurchaseGetResponse,
} from "@/lib/organization-door-purchases/types";

export const ORGANIZATION_DOOR_PURCHASES_PATH = "/api/pro/organization/door-purchases";

export async function fetchOrganizationDoorPurchases(): Promise<OrganizationDoorPurchasesListResponse> {
  const res = await remcardFetch<OrganizationDoorPurchasesListResponse>(ORGANIZATION_DOOR_PURCHASES_PATH);
  assertOrganizationDoorPurchasesListResponse(res);
  return res;
}

export async function postOrganizationDoorPurchasesMerge(
  body: OrganizationDoorPurchaseMergeBody,
): Promise<OrganizationDoorPurchaseMergeResponse> {
  const res = await remcardFetch<OrganizationDoorPurchaseMergeResponse>(
    `${ORGANIZATION_DOOR_PURCHASES_PATH}/merge`,
    { method: "POST", body },
  );
  assertOrganizationDoorPurchaseMergeResponse(res);
  return res;
}

export async function postOrganizationDoorPurchase(
  body: OrganizationDoorPurchaseSaveBody,
): Promise<OrganizationDoorPurchaseSaveResponse> {
  const res = await remcardFetch<OrganizationDoorPurchaseSaveResponse>(ORGANIZATION_DOOR_PURCHASES_PATH, {
    method: "POST",
    body,
  });
  assertOrganizationDoorPurchaseSaveResponse(res);
  return res;
}

export async function postOrganizationDoorPurchaseFromQuotesPlan(
  body: OrganizationDoorPurchaseFromQuotesPlanBody,
): Promise<OrganizationDoorPurchaseFromQuotesPlanResponse> {
  const res = await remcardFetch<OrganizationDoorPurchaseFromQuotesPlanResponse>(
    `${ORGANIZATION_DOOR_PURCHASES_PATH}/from-quotes/plan`,
    { method: "POST", body },
  );
  return assertOrganizationDoorPurchaseFromQuotesPlanResponse(res);
}

export async function postOrganizationDoorPurchaseFromQuotes(
  body: OrganizationDoorPurchaseFromQuotesBody,
): Promise<OrganizationDoorPurchaseFromQuotesResponse> {
  const res = await remcardFetch<OrganizationDoorPurchaseFromQuotesResponse>(
    `${ORGANIZATION_DOOR_PURCHASES_PATH}/from-quotes`,
    { method: "POST", body },
  );
  return assertOrganizationDoorPurchaseFromQuotesResponse(res);
}

export async function fetchPublicDoorPurchase(token: string): Promise<PublicDoorPurchaseGetResponse> {
  const res = await remcardFetch<PublicDoorPurchaseGetResponse>(
    `/api/public/door-purchases/${encodeURIComponent(token)}`,
    { method: "GET" },
  );
  assertPublicDoorPurchaseGetResponse(res);
  return res;
}

async function remcardPublicDoorPurchaseMultipart<T>(
  path: string,
  formData: FormData,
): Promise<T> {
  const res = await fetch(`/api/remcard${path}`, {
    method: "POST",
    body: formData,
    credentials: "include",
  });
  if (!res.ok) {
    let errorBody: ApiErrorBody | null = null;
    try {
      const text = await res.text();
      errorBody = text ? (JSON.parse(text) as ApiErrorBody) : null;
    } catch {
      /* ignore */
    }
    throw new RemcardApiError(
      res.status,
      errorBody?.message?.trim() ||
        errorBody?.error?.trim() ||
        "Не удалось отправить ответ",
      errorBody,
    );
  }
  return res.json() as Promise<T>;
}

export async function postPublicDoorPurchaseAnswer(
  token: string,
  formData: FormData,
): Promise<PublicDoorPurchaseGetResponse> {
  const raw = await remcardPublicDoorPurchaseMultipart<unknown>(
    `/api/public/door-purchases/${encodeURIComponent(token)}/answer`,
    formData,
  );
  return assertPublicDoorPurchaseGetResponse(raw);
}

export async function postPublicDoorPurchaseShipped(
  token: string,
): Promise<PublicDoorPurchaseGetResponse> {
  const res = await remcardFetch<PublicDoorPurchaseGetResponse>(
    `/api/public/door-purchases/${encodeURIComponent(token)}/shipped`,
    { method: "POST", body: {} },
  );
  assertPublicDoorPurchaseGetResponse(res);
  return res;
}

export async function postOrganizationDoorPurchaseStatus(
  id: string,
  action: OrganizationDoorPurchaseStatusAction,
): Promise<OrganizationDoorPurchaseStatusResponse> {
  const res = await remcardFetch<OrganizationDoorPurchaseStatusResponse>(
    `${ORGANIZATION_DOOR_PURCHASES_PATH}/${encodeURIComponent(id)}/status`,
    { method: "POST", body: { action } },
  );
  assertOrganizationDoorPurchaseStatusResponse(res);
  return res;
}