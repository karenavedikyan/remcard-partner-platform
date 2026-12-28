import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import {
  assertOrganizationDoorPurchaseSaveResponse,
  assertOrganizationDoorPurchaseStatusResponse,
  assertOrganizationDoorPurchasesListResponse,
  assertPublicDoorPurchaseGetResponse,
} from "@/lib/organization-door-purchases/contract";
import type {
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

export async function fetchPublicDoorPurchase(token: string): Promise<PublicDoorPurchaseGetResponse> {
  const res = await remcardFetch<PublicDoorPurchaseGetResponse>(
    `/api/public/door-purchases/${encodeURIComponent(token)}`,
    { method: "GET" },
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

export type DoorPurchasesProbe = "allowed" | "forbidden" | "missing" | "error";

export async function probeOrganizationDoorPurchases(): Promise<DoorPurchasesProbe> {
  try {
    await fetchOrganizationDoorPurchases();
    return "allowed";
  } catch (e) {
    if (e instanceof RemcardApiError) {
      if (e.status === 403) return "forbidden";
      if (e.status === 404) return "missing";
    }
    return "error";
  }
}