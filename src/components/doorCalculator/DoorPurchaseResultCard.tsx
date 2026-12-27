'use client';

import type { DoorAccessoryCatalogItem, DoorAccessoryPicks, DoorCatalogModel } from '@/lib/doorCalculator';
import type { CalcRow, DoorOpening } from '@/lib/doorCalculator/types';
import {
  buildDoorPurchaseLines,
  doorPurchaseTotals,
  formatDoorPurchaseCopyText,
} from '@/lib/doorCalculator/door-purchase';
import { IcCheck, IcCopy } from '@/components/doorCalculator/DoorWizardIcons';
import { useMemo, useState } from 'react';

type Props = {
  rows: CalcRow[];
  model: DoorCatalogModel | null;
  accessories: DoorAccessoryCatalogItem[];
  picks: DoorAccessoryPicks;
  openings: DoorOpening[];
  draftByKey: Record<string, string>;
  onDraftChange: (key: string, value: string) => void;
  formatRub: (n: number) => string;
};

function purchaseUnitFieldValue(
  lineKey: string,
  catalogUnit: number | null,
  draftByKey: Record<string, string>,
): string {
  if (Object.prototype.hasOwnProperty.call(draftByKey, lineKey)) {
    return draftByKey[lineKey] ?? '';
  }
  return catalogUnit != null ? String(catalogUnit) : '';
}

export function DoorPurchaseResultCard({
  rows,
  model,
  accessories,
  picks,
  openings,
  draftByKey,
  onDraftChange,
  formatRub,
}: Props) {
  const lines = useMemo(
    () => buildDoorPurchaseLines(rows, model, accessories, picks, openings, draftByKey),
    [rows, model, accessories, picks, openings, draftByKey],
  );
  const totals = useMemo(() => doorPurchaseTotals(lines), [lines]);
  const [copyNote, setCopyNote] = useState<string | null>(null);

  const copyList = async () => {
    const text = formatDoorPurchaseCopyText(lines, formatRub);
    try {
      await navigator.clipboard.writeText(text);
      setCopyNote('Список скопирован');
      window.setTimeout(() => setCopyNote(null), 2000);
    } catch {
      setCopyNote('Не удалось скопировать');
    }
  };

  return (
    <div className="card" data-testid="door-purchase-card">
      <div className="card__h">
        <h2>Закупка</h2>
        <small>Материалы расчёта без работ</small>
      </div>
      <div className="buyhead">
        <span>Позиция</span>
        <span>Кол-во</span>
        <span>Закупка за ед.</span>
      </div>
      {lines.map((line) => (
        <div key={line.k} className="buyrow" data-testid={`door-purchase-row-${line.k}`}>
          <span className="buyrow__name">{line.name}</span>
          <span className="buyrow__qty" data-testid="door-purchase-qty">
            {line.qty}
          </span>
          <label className="buyrow__unit">
            <span className="sr-only">Закупка за ед., {line.name}</span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              data-testid="door-purchase-unit"
              placeholder="—"
              value={purchaseUnitFieldValue(line.k, line.catalogUnit, draftByKey)}
              onChange={(e) => onDraftChange(line.k, e.target.value)}
            />
          </label>
        </div>
      ))}
      <div className="buyfoot" data-testid="door-purchase-total-wrap">
        <div className="buyfoot__total" data-testid="door-purchase-total">
          Закупка итого: {formatRub(totals.total)}
        </div>
        {totals.unpricedCount > 0 ? (
          <p className="buyfoot__gap" data-testid="door-purchase-unpriced">
            без цены: {totals.unpricedCount}
          </p>
        ) : null}
        <button
          type="button"
          className="btn btn--ghost btn--sm buyfoot__copy"
          data-testid="door-purchase-copy"
          onClick={() => void copyList()}
        >
          <IcCopy className="i" aria-hidden /> Скопировать список закупки
        </button>
        {copyNote ? (
          <div className="flash" data-testid="door-purchase-copy-note">
            <IcCheck className="i" aria-hidden />
            <span>{copyNote}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}