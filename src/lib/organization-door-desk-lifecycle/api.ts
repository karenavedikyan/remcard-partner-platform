import { remcardFetch } from "@/lib/api-client";
import { ORGANIZATION_DOOR_PURCHASES_PATH } from "@/lib/organization-door-purchases/api";
import { ORGANIZATION_DOOR_QUOTES_PATH } from "@/lib/organization-door-quotes/api";
import { assertDoorDeskBulkResponse } from "@/lib/organization-door-desk-lifecycle/contract";
import type {
  DoorDeskBulkAction,
  DoorDeskBulkResponse,
} from "@/lib/organization-door-desk-lifecycle/types";

export type PostDoorDeskBulkBody = {
  action: DoorDeskBulkAction;
  ids: string[];
};

export async function postOrganizationDoorQuotesBulk(
  body: PostDoorDeskBulkBody,
): Promise<DoorDeskBulkResponse> {
  const res = await remcardFetch<DoorDeskBulkResponse>(`${ORGANIZATION_DOOR_QUOTES_PATH}/bulk`, {
    method: "POST",
    body,
  });
  assertDoorDeskBulkResponse(res);
  return res;
}

export async function postOrganizationDoorPurchasesBulk(
  body: PostDoorDeskBulkBody,
): Promise<DoorDeskBulkResponse> {
  const res = await remcardFetch<DoorDeskBulkResponse>(`${ORGANIZATION_DOOR_PURCHASES_PATH}/bulk`, {
    method: "POST",
    body,
  });
  assertDoorDeskBulkResponse(res);
  return res;
}