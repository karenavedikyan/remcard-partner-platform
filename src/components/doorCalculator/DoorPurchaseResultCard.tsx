'use client';

import type { DoorAccessoryCatalogItem, DoorAccessoryPicks, DoorCatalogModel } from '@/lib/doorCalculator';
import type { CalcRow } from '@/lib/doorCalculator/types';
import {
  buildDoorPurchaseLines,
  doorPurchaseTotals,
  formatDoorPurchaseCopyText,
  formatDoorPurchaseQty,
} from '@/lib/doorCalculator/door-purchase';
import { IcCheck, IcCopy } from '@/components/doorCalculator/DoorWizardIcons';
import { useMemo, useState } from 'react';

type Props = {
  rows: CalcRow[];
  model: DoorCatalogModel | null;
  accessories: DoorAccessoryCatalogItem[];
  picks: DoorAccessoryPicks;
  draftByKey: Record<string, string>;
  onDraftChange: (draftKey: string, value: string) => void;
  formatRub: (n: number) => string;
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
  accessories,
  picks,
  draftByKey,
  onDraftChange,
  formatRub,
}: Props) {
  const lines = useMemo(
    () => buildDoorPurchaseLines(rows, model, accessories, picks, draftByKey),
    [rows, model, accessories, picks, draftByKey],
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