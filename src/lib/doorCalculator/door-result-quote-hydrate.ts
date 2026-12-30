import type { CalcRow } from '@/lib/doorCalculator/types';
import { buildDoorPurchaseLines, doorPurchaseDraftKey } from '@/lib/doorCalculator/door-purchase';
import type { DoorAccessoryCatalogItem, DoorAccessoryPicks, DoorCatalogModel } from '@/lib/doorCalculator';
import type { DoorQuoteStateCrewLine } from '@/lib/organization-door-quotes/quote-crew-lines';
import type { DoorQuoteStatePurchaseLine } from '@/lib/organization-door-purchases/quote-purchase-lines';

export function purchaseDraftFromQuoteState(
  purchaseLines: DoorQuoteStatePurchaseLine[],
  rows: CalcRow[],
  model: DoorCatalogModel | null,
  accessories: DoorAccessoryCatalogItem[],
  picks: DoorAccessoryPicks,
  catalogModelId: string | null,
): Record<string, string> {
  const byK = new Map(purchaseLines.map((l) => [l.k, l]));
  const out: Record<string, string> = {};
  for (const row of rows) {
    const draftKey = doorPurchaseDraftKey(row, picks, model, catalogModelId);
    const saved = byK.get(row.k);
    if (saved?.est != null) out[draftKey] = String(saved.est);
  }
  const calcLines = buildDoorPurchaseLines(rows, model, accessories, picks, out, catalogModelId);
  for (const line of calcLines) {
    const saved = byK.get(line.k);
    if (saved?.est != null && !Object.prototype.hasOwnProperty.call(out, line.draftKey)) {
      out[line.draftKey] = String(saved.est);
    }
  }
  return out;
}

export function crewDraftFromQuoteState(crewLines: DoorQuoteStateCrewLine[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of crewLines) {
    if (line.pay != null) out[line.k] = String(line.pay);
  }
  return out;
}