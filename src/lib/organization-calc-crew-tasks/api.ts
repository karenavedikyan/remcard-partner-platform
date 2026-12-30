import { remcardFetch } from '@/lib/api-client';
import { assertOrganizationCalcCrewTaskSaveResponse } from '@/lib/organization-calc-crew-tasks/contract';
import type {
  OrganizationCalcCrewTaskSaveBody,
  OrganizationCalcCrewTaskSaveResponse,
} from '@/lib/organization-calc-crew-tasks/types';

export const ORGANIZATION_CALC_CREW_TASKS_PATH = '/api/pro/organization/calc-crew-tasks';

export async function postOrganizationCalcCrewTask(
  body: OrganizationCalcCrewTaskSaveBody,
): Promise<OrganizationCalcCrewTaskSaveResponse> {
  const res = await remcardFetch<OrganizationCalcCrewTaskSaveResponse>(
    ORGANIZATION_CALC_CREW_TASKS_PATH,
    { method: 'POST', body },
  );
  return assertOrganizationCalcCrewTaskSaveResponse(res);
}