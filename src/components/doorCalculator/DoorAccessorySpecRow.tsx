'use client';

import { itemsForPriceKey, priceOfRow } from '@/lib/doorCalculator';
import type { CalcRow, DoorPrices, PriceKey } from '@/lib/doorCalculator';
import type { DoorAccessoryCatalogItem } from '@/lib/doorCalculator/door-accessories';

type RowProps = {
  row: CalcRow;
  pickName?: string;
  prices: DoorPrices;
  onPriceChange: (v: number | '') => void;
  items: DoorAccessoryCatalogItem[];
  onPick: (item: DoorAccessoryCatalogItem) => void;
  formatRub: (n: number) => string;
};

export function DoorSpecRow({
  row,
  pickName,
  prices,
  onPriceChange,
  items,
  onPick,
  formatRub,
}: RowProps) {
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
        <AccessoryTitle
          pk={row.pk}
          pickName={pickName}
          fallbackLabel={row.name}
          items={items}
          onPick={onPick}
          formatRub={formatRub}
        />
        <small>{row.q} шт</small>
      </div>
      <span className="unit">
        <input
          data-pr={row.pk}
          type="number"
          inputMode="numeric"
          value={prices[row.pk] ?? ''}
          placeholder="цена"
          aria-label={`Цена за штуку: ${pickName || row.name}`}
          onChange={(e) => onPriceChange(e.target.value === '' ? '' : +e.target.value)}
        />
        <i>₽</i>
      </span>
      <div className="srow__s">{sum}</div>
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
  onPick,
  formatRub,
}: {
  pk: PriceKey;
  label: string;
  pickName?: string;
  price: number | '' | null | undefined;
  onPriceChange: (v: number | '') => void;
  items: DoorAccessoryCatalogItem[];
  onPick: (item: DoorAccessoryCatalogItem) => void;
  formatRub: (n: number) => string;
}) {
  const title = pickName || label;
  return (
    <div className="f accrow">
      <AccessoryTitle
        pk={pk}
        pickName={pickName}
        fallbackLabel={label}
        items={items}
        onPick={onPick}
        formatRub={formatRub}
      />
      <span className="unit">
        <input
          type="number"
          inputMode="numeric"
          value={price ?? ''}
          placeholder="не задана"
          aria-label={`Цена за штуку: ${title}`}
          onChange={(e) => onPriceChange(e.target.value === '' ? '' : +e.target.value)}
        />
        <i>₽</i>
      </span>
    </div>
  );
}

function AccessoryTitle({
  pk,
  pickName,
  fallbackLabel,
  items,
  onPick,
  formatRub,
}: {
  pk: PriceKey;
  pickName?: string;
  fallbackLabel: string;
  items: DoorAccessoryCatalogItem[];
  onPick: (item: DoorAccessoryCatalogItem) => void;
  formatRub: (n: number) => string;
}) {
  const catalogItems = pk === 'blade' ? [] : itemsForPriceKey(pk, items);
  const hasPick = Boolean(pickName);
  const title = hasPick ? pickName! : fallbackLabel;
  const emptyCatalog = pk !== 'blade' && catalogItems.length === 0;

  return (
    <span className="accrow__title">
      <span>{title}</span>
      {pk !== 'blade' && catalogItems.length > 0 ? (
        <AccessoryPicker
          items={catalogItems}
          hasPick={hasPick}
          formatRub={formatRub}
          onPick={onPick}
        />
      ) : null}
      {emptyCatalog ? <small className="accrow__hint">Нет в каталоге, впишите цену</small> : null}
    </span>
  );
}

function AccessoryPicker({
  items,
  hasPick,
  formatRub,
  onPick,
}: {
  items: DoorAccessoryCatalogItem[];
  hasPick: boolean;
  formatRub: (n: number) => string;
  onPick: (item: DoorAccessoryCatalogItem) => void;
}) {
  return (
    <details className="accrow__pick">
      <summary className="btn btn--text btn--sm">{hasPick ? 'Заменить' : 'Выбрать'}</summary>
      <ul className="accrow__list" role="listbox">
        {items.map((it) => (
          <li key={`${it.kind}:${it.name}`}>
            <button
              type="button"
              className="accrow__opt"
              role="option"
              onClick={(e) => {
                onPick(it);
                const d = e.currentTarget.closest('details') as HTMLDetailsElement | null;
                if (d) d.open = false;
              }}
            >
              <span>{it.name}</span>
              <b>{formatRub(it.price)}</b>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}