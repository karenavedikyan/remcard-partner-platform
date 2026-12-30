import { remcardFetch } from "@/lib/api-client";
import {
  assertOrganizationCalcCrewTaskBulkResponse,
  assertOrganizationCalcCrewTaskSaveResponse,
  assertOrganizationCalcCrewTaskStatusResponse,
  assertOrganizationCalcCrewTasksListResponse,
  assertPublicCalcCrewTaskGetResponse,
} from "@/lib/organization-calc-crew-tasks/contract";
import type {
  OrganizationCalcCrewTaskBulkBody,
  OrganizationCalcCrewTaskBulkResponse,
  OrganizationCalcCrewTaskListBucket,
  OrganizationCalcCrewTaskSaveBody,
  OrganizationCalcCrewTaskSaveResponse,
  OrganizationCalcCrewTaskStatusAction,
  OrganizationCalcCrewTaskStatusResponse,
  OrganizationCalcCrewTasksListResponse,
  PublicCalcCrewTaskGetResponse,
} from "@/lib/organization-calc-crew-tasks/types";

export const ORGANIZATION_CALC_CREW_TASKS_PATH = "/api/pro/organization/calc-crew-tasks";

const LIST_BUCKETS: OrganizationCalcCrewTaskListBucket[] = ["active", "archive", "trash"];

export async function fetchOrganizationCalcCrewTasks(
  bucket: OrganizationCalcCrewTaskListBucket = "active",
): Promise<OrganizationCalcCrewTasksListResponse> {
  const res = await remcardFetch<OrganizationCalcCrewTasksListResponse>(
    `${ORGANIZATION_CALC_CREW_TASKS_PATH}?bucket=${encodeURIComponent(bucket)}`,
  );
  assertOrganizationCalcCrewTasksListResponse(res);
  return res;
}

/** Все bucket для счётчиков архива/корзины и фильтрации на клиенте. */
export async function fetchOrganizationCalcCrewTasksForDesk(): Promise<OrganizationCalcCrewTasksListResponse> {
  const parts = await Promise.all(LIST_BUCKETS.map((b) => fetchOrganizationCalcCrewTasks(b)));
  return { items: parts.flatMap((p) => p.items) };
}

export async function postOrganizationCalcCrewTasksBulk(
  body: OrganizationCalcCrewTaskBulkBody,
): Promise<OrganizationCalcCrewTaskBulkResponse> {
  const res = await remcardFetch<OrganizationCalcCrewTaskBulkResponse>(
    `${ORGANIZATION_CALC_CREW_TASKS_PATH}/bulk`,
    { method: "POST", body },
  );
  assertOrganizationCalcCrewTaskBulkResponse(res);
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

export async function fetchPublicCalcCrewTask(token: string): Promise<PublicCalcCrewTaskGetResponse> {
  const res = await remcardFetch<PublicCalcCrewTaskGetResponse>(
    `/api/public/calc-crew-tasks/${encodeURIComponent(token)}`,
    { method: "GET" },
  );
  assertPublicCalcCrewTaskGetResponse(res);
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