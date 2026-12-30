'use client';

import type { DoorAccessoryCatalogItem, DoorAccessoryPicks, DoorCatalogModel } from '@/lib/doorCalculator';
import type { CalcRow } from '@/lib/doorCalculator/types';
import { IcCopy } from '@/components/doorCalculator/DoorWizardIcons';
import { buildDoorPurchaseLines, formatDoorPurchaseQty } from '@/lib/doorCalculator/door-purchase';
import { useMemo } from 'react';

type Props = {
  rows: CalcRow[];
  model: DoorCatalogModel | null;
  catalogModelId?: string | null;
  accessories: DoorAccessoryCatalogItem[];
  picks: DoorAccessoryPicks;
  draftByKey: Record<string, string>;
  onDraftChange: (draftKey: string, value: string) => void;
  formatRub: (n: number) => string;
  onCopyList?: () => void;
};

function purchaseUnitFieldValue(
  draftKey: string,
  catalogUnit: number | null,
  draftByKey: Record<string, string>,
): string {
  if (Object.prototype.hasOwnProperty.call(draftByKey, draftKey)) {
    return draftByKey[draftKey] ?? '';
  }
  return catalogUnit != null ? String(catalogUnit) : '';
}

export function DoorPurchaseResultCard({
  rows,
  model,
  catalogModelId = null,
  accessories,
  picks,
  draftByKey,
  onDraftChange,
  formatRub,
  onCopyList,
}: Props) {
  const lines = useMemo(
    () => buildDoorPurchaseLines(rows, model, accessories, picks, draftByKey, catalogModelId),
    [rows, model, catalogModelId, accessories, picks, draftByKey],
  );
  return (
    <div className="card" data-testid="door-purchase-card">
      <div className="card__h">
        <h2>Закупка</h2>
        <small>Материалы расчёта без работ</small>
      </div>
      <div className="buyhead">
        <span>Материал</span>
        <span>Кол-во</span>
        <span>Закупка за ед.</span>
        <span>Сумма</span>
      </div>
      {lines.map((line) => (
        <div key={line.draftKey} className="buyrow" data-testid={`door-purchase-row-${line.k}`}>
          <span className="buyrow__name">{line.name}</span>
          <span className="buyrow__qty" data-testid="door-purchase-qty">
            {formatDoorPurchaseQty(line.qty)}
          </span>
          <label className="buyrow__unit">
            <span className="sr-only">Закупка за ед., {line.name}</span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              data-testid="door-purchase-unit"
              placeholder="—"
              value={purchaseUnitFieldValue(line.draftKey, line.catalogUnit, draftByKey)}
              onChange={(e) => onDraftChange(line.draftKey, e.target.value)}
            />
          </label>
          <span className="buyrow__sum" data-testid="door-purchase-line-sum">
            {line.lineSum == null ? '—' : formatRub(line.lineSum)}
          </span>
        </div>
      ))}
      {onCopyList ? (
        <div className="ch-tools">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            data-testid="door-purchase-copy"
            onClick={onCopyList}
          >
            <IcCopy className="i" /> <span>Скопировать список закупки</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}

export { buildDoorPurchaseLines, doorPurchaseTotals } from '@/lib/doorCalculator/door-purchase';