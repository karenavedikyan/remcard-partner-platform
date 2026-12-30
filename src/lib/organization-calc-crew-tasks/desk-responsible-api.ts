import { remcardFetch } from "@/lib/api-client";
import type { DoorDeskResponsibleBulkApi } from "@/lib/organization-door-desk-lifecycle/desk-responsible-bulk-api";
import {
  assertOrganizationCalcCrewTasksResponsibleOptionsResponse,
  assertOrganizationCalcCrewTasksResponsibleResponse,
} from "@/lib/organization-calc-crew-tasks/desk-responsible-contract";
import { ORGANIZATION_CALC_CREW_TASKS_PATH } from "@/lib/organization-calc-crew-tasks/api";
import type {
  OrganizationCalcCrewTasksResponsibleBody,
  OrganizationCalcCrewTasksResponsibleOptionsResponse,
  OrganizationCalcCrewTasksResponsibleResponse,
} from "@/lib/organization-calc-crew-tasks/types";

export async function fetchOrganizationCalcCrewTasksResponsibleOptions(): Promise<OrganizationCalcCrewTasksResponsibleOptionsResponse> {
  const res = await remcardFetch<OrganizationCalcCrewTasksResponsibleOptionsResponse>(
    `${ORGANIZATION_CALC_CREW_TASKS_PATH}/responsible-options`,
  );
  assertOrganizationCalcCrewTasksResponsibleOptionsResponse(res);
  return res;
}

export async function postOrganizationCalcCrewTasksResponsible(
  body: OrganizationCalcCrewTasksResponsibleBody,
): Promise<OrganizationCalcCrewTasksResponsibleResponse> {
  const res = await remcardFetch<OrganizationCalcCrewTasksResponsibleResponse>(
    `${ORGANIZATION_CALC_CREW_TASKS_PATH}/responsible`,
    { method: "POST", body },
  );
  assertOrganizationCalcCrewTasksResponsibleResponse(res);
  return res;
}

export const organizationCalcCrewTasksResponsibleBulkApi: DoorDeskResponsibleBulkApi = {
  fetchOptions: fetchOrganizationCalcCrewTasksResponsibleOptions,
  postBulk: postOrganizationCalcCrewTasksResponsible,
};