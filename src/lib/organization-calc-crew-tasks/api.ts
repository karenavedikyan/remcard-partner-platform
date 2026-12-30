import { remcardFetch } from "@/lib/api-client";
import {
  assertOrganizationCalcCrewTaskSaveResponse,
  assertOrganizationCalcCrewTaskStatusResponse,
  assertOrganizationCalcCrewTasksListResponse,
} from "@/lib/organization-calc-crew-tasks/contract";
import type {
  OrganizationCalcCrewTaskSaveBody,
  OrganizationCalcCrewTaskSaveResponse,
  OrganizationCalcCrewTaskStatusAction,
  OrganizationCalcCrewTaskStatusResponse,
  OrganizationCalcCrewTasksListResponse,
} from "@/lib/organization-calc-crew-tasks/types";

export const ORGANIZATION_CALC_CREW_TASKS_PATH = "/api/pro/organization/calc-crew-tasks";

export async function fetchOrganizationCalcCrewTasks(): Promise<OrganizationCalcCrewTasksListResponse> {
  const res = await remcardFetch<OrganizationCalcCrewTasksListResponse>(
    `${ORGANIZATION_CALC_CREW_TASKS_PATH}?bucket=active`,
  );
  assertOrganizationCalcCrewTasksListResponse(res);
  return res;
}

export async function postOrganizationCalcCrewTask(
  body: OrganizationCalcCrewTaskSaveBody,
): Promise<OrganizationCalcCrewTaskSaveResponse> {
  const res = await remcardFetch<OrganizationCalcCrewTaskSaveResponse>(
    ORGANIZATION_CALC_CREW_TASKS_PATH,
    { method: "POST", body },
  );
  assertOrganizationCalcCrewTaskSaveResponse(res);
  return res;
}

export async function postOrganizationCalcCrewTaskStatus(
  id: string,
  action: OrganizationCalcCrewTaskStatusAction,
  executor?: string,
): Promise<OrganizationCalcCrewTaskStatusResponse> {
  const body: { action: OrganizationCalcCrewTaskStatusAction; executor?: string } = { action };
  if (executor !== undefined) body.executor = executor;
  const res = await remcardFetch<OrganizationCalcCrewTaskStatusResponse>(
    `${ORGANIZATION_CALC_CREW_TASKS_PATH}/${encodeURIComponent(id)}/status`,
    { method: "POST", body },
  );
  assertOrganizationCalcCrewTaskStatusResponse(res);
  return res;
}