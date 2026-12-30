export type DoorResultView = 'client' | 'buy' | 'crew' | 'profit';

export const DOOR_RESULT_VIEWS: ReadonlyArray<{
  id: DoorResultView;
  label: string;
  testId: string;
}> = [
  { id: 'client', label: 'Клиенту', testId: 'door-result-view-client' },
  { id: 'buy', label: 'Закупка', testId: 'door-result-view-buy' },
  { id: 'crew', label: 'Монтажникам', testId: 'door-result-view-crew' },
  { id: 'profit', label: 'Прибыль', testId: 'door-result-view-profit' },
];

export function doorMasterResultViewActive(
  canShowOwnerViews: boolean,
  view: DoorResultView,
): boolean {
  return canShowOwnerViews && view !== 'client';
}