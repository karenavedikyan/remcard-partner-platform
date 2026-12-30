import type { DoorPurchaseLine } from '@/lib/doorCalculator/door-purchase';
import { doorPurchaseTotals } from '@/lib/doorCalculator/door-purchase';
import type { DoorCrewLine } from '@/lib/doorCalculator/door-crew';
import { doorCrewTotals } from '@/lib/doorCalculator/door-crew';

export type DoorProfitSnapshot = {
  clientTotal: number;
  buyTotal: number;
  crewTotal: number;
  profit: number;
  pct: number;
};

export type DoorProfitReadiness =
  | { ready: true; snapshot: DoorProfitSnapshot }
  | { ready: false; missing: string[] };

export function doorProfitReadiness(
  clientTotal: number,
  purchaseLines: DoorPurchaseLine[],
  crewLines: DoorCrewLine[],
  hasCrewWorks: boolean,
): DoorProfitReadiness {
  const missing: string[] = [];
  const purchase = doorPurchaseTotals(purchaseLines);
  if (purchaseLines.length > 0 && purchase.unpricedCount > 0) {
    missing.push(
      purchase.unpricedCount === 1
        ? 'закупочная цена для 1 позиции'
        : `закупочные цены для ${purchase.unpricedCount} позиций`,
    );
  }
  const crew = doorCrewTotals(crewLines);
  if (hasCrewWorks && crew.unpricedCount > 0) {
    missing.push(
      crew.unpricedCount === 1
        ? 'оплата за 1 работу'
        : `оплата за ${crew.unpricedCount} работ`,
    );
  }
  if (missing.length) {
    return { ready: false, missing };
  }
  const buyTotal = purchase.total;
  const crewTotal = crew.total;
  const profit = Math.round(clientTotal - buyTotal - crewTotal);
  const pct = clientTotal > 0 ? Math.round((profit / clientTotal) * 100) : 0;
  return {
    ready: true,
    snapshot: { clientTotal: Math.round(clientTotal), buyTotal, crewTotal, profit, pct },
  };
}