import type { OrganizationCalcCrewTaskSaveResponse } from '@/lib/organization-calc-crew-tasks/types';

function isRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

export function assertOrganizationCalcCrewTaskSaveResponse(
  raw: unknown,
): OrganizationCalcCrewTaskSaveResponse {
  if (!isRecord(raw) || !isRecord(raw.item)) {
    throw new Error('invalid calc crew task save response');
  }
  const item = raw.item;
  if (typeof item.id !== 'string' || !item.id.trim()) {
    throw new Error('invalid calc crew task id');
  }
  const token = item.token;
  if (token !== null && token !== undefined && typeof token !== 'string') {
    throw new Error('invalid calc crew task token');
  }
  const crew = typeof item.crew === 'string' ? item.crew : '';
  return {
    item: {
      id: item.id,
      token: token ?? null,
      crew,
    },
  };
}