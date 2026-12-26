'use client';

import { useId } from 'react';
import { itemsForPriceKey, priceOfRow, PRICE_LABELS } from '@/lib/doorCalculator';
import type { CalcRow, DoorCatalogModel, DoorPrices, PriceKey } from '@/lib/doorCalculator';
import type { DoorAccessoryCatalogItem } from '@/lib/doorCalculator/door-accessories';

const KIND_LABEL: Record<PriceKey | 'blade', string> = Object.fromEntries(PRICE_LABELS) as Record<
  PriceKey | 'blade',
  string
>;

function optionValue(item: DoorAccessoryCatalogItem): string {
  return `${item.kind}\u001f${item.name}`;
}

type PickLineProps = {
  pk: PriceKey | 'blade';
  pickName?: string;
  items: DoorAccessoryCatalogItem[];
  catalogModel?: DoorCatalogModel | null;
  onPick: (item: DoorAccessoryCatalogItem) => void;
  formatRub: (n: number) => string;
  layout?: 'inline' | 'stack';
};

export function AccessoryCatalogPickLine({
  pk,
  pickName,
  items,
  catalogModel,
  onPick,
  formatRub,
  layout = 'inline',
}: PickLineProps) {
  const selectId = useId();
  if (pk === 'blade') return null;

  const catalogItems = itemsForPriceKey(pk, items, catalogModel);

  if (!catalogItems.length) {
    return (
      <div className="srow__pick srow__pick--hint">Нет в каталоге, впишите цену</div>
    );
  }

  const hasPick = Boolean(pickName);

  const pickClass =
    layout === 'stack' ? 'srow__pick srow__pick--stack' : 'srow__pick';

  return (
    <div className={pickClass}>
      <span className="srow__pick-name">{hasPick ? pickName : 'Позиция не выбрана'}</span>
      <label className="srow__pick-act" htmlFor={selectId}>
        {hasPick ? 'Заменить' : 'Выбрать'}
        <select
          id={selectId}
          className="srow__pick-sel"
          defaultValue=""
          aria-label={
            hasPick ? 'Заменить позицию из каталога' : 'Выбрать позицию из каталога'
          }
          onChange={(e) => {
            const v = e.target.value;
            if (!v) return;
            const item = catalogItems.find((it) => optionValue(it) === v);
            if (item) onPick(item);
            e.target.value = '';
          }}
        >
          <option value="" disabled>
            …
          </option>
          {catalogItems.map((it) => (
            <option key={optionValue(it)} value={optionValue(it)}>
              {`${formatRub(it.price)} · ${it.name}`}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

type RowProps = {
  row: CalcRow;
  pickName?: string;
  prices: DoorPrices;
  onPriceChange: (v: number | '') => void;
  items: DoorAccessoryCatalogItem[];
  catalogModel?: DoorCatalogModel | null;
  onPick: (item: DoorAccessoryCatalogItem) => void;
  formatRub: (n: number) => string;
};

export function DoorSpecRow({
  row,
  pickName,
  prices,
  onPriceChange,
  items,
  catalogModel,
  onPick,
  formatRub,
}: RowProps) {
  const kindLabel = KIND_LABEL[row.pk] ?? row.name;
  const p = priceOfRow(prices, row.pk);
  const sum =
    p == null ? (
      <span className="pill pill--warn">нет цены</span>
    ) : (
      formatRub(p * row.q)
    );

  return (
    <div className="srow" data-rk={row.k}>
      <div className="srow__n">
        <b>{kindLabel}</b>
        <small>{row.q} шт</small>
      </div>
      <span className="unit">
        <input
          data-pr={row.pk}
          type="number"
          inputMode="numeric"
          value={prices[row.pk] ?? ''}
          placeholder="цена"
          aria-label={`Цена за штуку: ${kindLabel}`}
          onChange={(e) => onPriceChange(e.target.value === '' ? '' : +e.target.value)}
        />
        <i>₽</i>
      </span>
      <div className="srow__s">{sum}</div>
      <AccessoryCatalogPickLine
        pk={row.pk}
        pickName={pickName}
        items={items}
        catalogModel={catalogModel}
        onPick={onPick}
        formatRub={formatRub}
      />
    </div>
  );
}

export function DoorAccessoryPriceField({
  pk,
  label,
  pickName,
  price,
  onPriceChange,
  items,
  catalogModel,
  onPick,
  formatRub,
}: {
  pk: PriceKey;
  label: string;
  pickName?: string;
  price: number | '' | null | undefined;
  onPriceChange: (v: number | '') => void;
  items: DoorAccessoryCatalogItem[];
  catalogModel?: DoorCatalogModel | null;
  onPick: (item: DoorAccessoryCatalogItem) => void;
  formatRub: (n: number) => string;
}) {
  return (
    <div className="f accrow accrow--prg">
      <span className="accrow__kind">{label}</span>
      <span className="unit">
        <input
          type="number"
          inputMode="numeric"
          value={price ?? ''}
          placeholder="не задана"
          aria-label={`Цена за штуку: ${label}`}
          onChange={(e) => onPriceChange(e.target.value === '' ? '' : +e.target.value)}
        />
        <i>₽</i>
      </span>
      <AccessoryCatalogPickLine
        pk={pk}
        pickName={pickName}
        items={items}
        catalogModel={catalogModel}
        onPick={onPick}
        formatRub={formatRub}
        layout="stack"
      />
    </div>
  );
}