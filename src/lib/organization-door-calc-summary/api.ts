import { remcardFetch } from "@/lib/api-client";
import { assertDoorCalcSummaryResponse } from "@/lib/organization-door-calc-summary/contract";
import type {
  DoorCalcSummaryPeriod,
  DoorCalcSummaryResponse,
} from "@/lib/organization-door-calc-summary/types";

export const ORGANIZATION_DOOR_CALC_SUMMARY_PATH = "/api/pro/organization/door-calc/summary";

export async function fetchOrganizationDoorCalcSummary(
  period: DoorCalcSummaryPeriod,
): Promise<DoorCalcSummaryResponse> {
  const qs = new URLSearchParams({ period });
  const res = await remcardFetch<DoorCalcSummaryResponse>(
    `${ORGANIZATION_DOOR_CALC_SUMMARY_PATH}?${qs.toString()}`,
  );
  assertDoorCalcSummaryResponse(res);
  return res;
}