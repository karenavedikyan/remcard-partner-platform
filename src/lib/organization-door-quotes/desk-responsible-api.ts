import { remcardFetch } from "@/lib/api-client";
import {
  assertOrganizationDoorQuotesResponsibleOptionsResponse,
  assertOrganizationDoorQuotesResponsibleResponse,
} from "@/lib/organization-door-quotes/contract";
import { ORGANIZATION_DOOR_QUOTES_PATH } from "@/lib/organization-door-quotes/api";
import type {
  OrganizationDoorQuotesResponsibleBody,
  OrganizationDoorQuotesResponsibleOptionsResponse,
  OrganizationDoorQuotesResponsibleResponse,
} from "@/lib/organization-door-quotes/types";

export async function fetchOrganizationDoorQuotesResponsibleOptions(): Promise<OrganizationDoorQuotesResponsibleOptionsResponse> {
  const res = await remcardFetch<OrganizationDoorQuotesResponsibleOptionsResponse>(
    `${ORGANIZATION_DOOR_QUOTES_PATH}/responsible-options`,
  );
  assertOrganizationDoorQuotesResponsibleOptionsResponse(res);
  return res;
}

export async function postOrganizationDoorQuotesResponsible(
  body: OrganizationDoorQuotesResponsibleBody,
): Promise<OrganizationDoorQuotesResponsibleResponse> {
  const res = await remcardFetch<OrganizationDoorQuotesResponsibleResponse>(
    `${ORGANIZATION_DOOR_QUOTES_PATH}/responsible`,
    { method: "POST", body },
  );
  assertOrganizationDoorQuotesResponsibleResponse(res);
  return res;
}