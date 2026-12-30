import { remcardFetch } from "@/lib/api-client";
import type { DoorDeskResponsibleBulkApi } from "@/lib/organization-door-desk-lifecycle/desk-responsible-bulk-api";
import {
  assertOrganizationDoorPurchasesResponsibleOptionsResponse,
  assertOrganizationDoorPurchasesResponsibleResponse,
} from "@/lib/organization-door-purchases/desk-responsible-contract";
import { ORGANIZATION_DOOR_PURCHASES_PATH } from "@/lib/organization-door-purchases/api";
import type {
  OrganizationDoorPurchasesResponsibleBody,
  OrganizationDoorPurchasesResponsibleOptionsResponse,
  OrganizationDoorPurchasesResponsibleResponse,
} from "@/lib/organization-door-purchases/types";

export async function fetchOrganizationDoorPurchasesResponsibleOptions(): Promise<OrganizationDoorPurchasesResponsibleOptionsResponse> {
  const res = await remcardFetch<OrganizationDoorPurchasesResponsibleOptionsResponse>(
    `${ORGANIZATION_DOOR_PURCHASES_PATH}/responsible-options`,
  );
  assertOrganizationDoorPurchasesResponsibleOptionsResponse(res);
  return res;
}

export async function postOrganizationDoorPurchasesResponsible(
  body: OrganizationDoorPurchasesResponsibleBody,
): Promise<OrganizationDoorPurchasesResponsibleResponse> {
  const res = await remcardFetch<OrganizationDoorPurchasesResponsibleResponse>(
    `${ORGANIZATION_DOOR_PURCHASES_PATH}/responsible`,
    { method: "POST", body },
  );
  assertOrganizationDoorPurchasesResponsibleResponse(res);
  return res;
}

export const organizationDoorPurchasesResponsibleBulkApi: DoorDeskResponsibleBulkApi = {
  fetchOptions: fetchOrganizationDoorPurchasesResponsibleOptions,
  postBulk: postOrganizationDoorPurchasesResponsible,
};