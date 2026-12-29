'use client';

import { itemsForPriceKey, priceOfRow, PRICE_LABELS } from '@/lib/doorCalculator';
import type { CalcRow, DoorCatalogModel, DoorPrices, PriceKey } from '@/lib/doorCalculator';
import type { DoorAccessoryCatalogItem } from '@/lib/doorCalculator/door-accessories';

const KIND_LABEL: Record<PriceKey | 'blade', string> = Object.fromEntries(PRICE_LABELS) as Record<
  PriceKey | 'blade',
  string
>;

type PickLineProps = {
  rowKey?: string;
  pk: PriceKey | 'blade';
  pickName?: string;
  catalogItems: DoorAccessoryCatalogItem[];
  onOpenPicker: (rowKey: string) => void;
};

export function AccessoryCatalogPickLine({
  rowKey,
  pk,
  pickName,
  catalogItems,
  onOpenPicker,
}: PickLineProps) {
  if (pk === 'blade') return null;

  const hasAnyCatalog = catalogItems.length > 0;

  if (!hasAnyCatalog) {
    return (
      <div className="srow__pick srow__pick--hint">Нет в каталоге, впишите цену</div>
    );
  }

  const hasPick = Boolean(pickName);
  const key = rowKey ?? pk;

  return (
    <div className={`srow__pick${hasPick ? '' : ' is-none'}`}>
      <span>{hasPick ? pickName : 'Не подобрано'}</span>
      <button
        type="button"
        data-testid="acc-open"
        onClick={() => onOpenPicker(key)}
      >
        {hasPick ? 'Заменить' : 'Найти в каталоге'}
      </button>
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
  onOpenPicker: (rowKey: string) => void;
  formatRub: (n: number) => string;
  flash?: boolean;
};

export function DoorSpecRow({
  row,
  pickName,
  prices,
  onPriceChange,
  items,
  onOpenPicker,
  formatRub,
  flash,
}: RowProps) {
  const kindLabel = KIND_LABEL[row.pk] ?? row.name;
  const title = row.specTitle ?? kindLabel;
  const qtyLabel = row.specSub ? `${row.specSub} · ${row.q} шт` : `${row.q} шт`;
  const doorNoSize =
    (row.pk === 'blade' || row.pk === 'entry') && row.billable === false;
  const entryUnpicked = row.pk === 'entry' && row.k === 'entry|none';
  const p = doorNoSize ? null : priceOfRow(prices, row.pk);
  const sum =
    doorNoSize || p == null ? (
      <span className="pill pill--warn">нет цены</span>
    ) : (
      formatRub(p * row.q)
    );

  return (
    <div className={`srow${flash ? ' is-new' : ''}`} data-rk={row.k}>
      <div className="srow__n">
        <b>{title}</b>
        <small>{qtyLabel}</small>
      </div>
      {doorNoSize ? (
        <span className="unit" aria-hidden />
      ) : (
        <span className="unit">
          <input
            data-pr={row.pk}
            type="number"
            inputMode="numeric"
            value={prices[row.pk] ?? ''}
            placeholder="цена"
            aria-label={`Цена за штуку: ${title}`}
            onChange={(e) => onPriceChange(e.target.value === '' ? '' : +e.target.value)}
          />
          <i>₽</i>
        </span>
      )}
      <div className="srow__s">{sum}</div>
      {doorNoSize ? (
        <div
          className="srow__pick srow__pick--hint"
          data-testid={row.pk === 'entry' ? 'entry-no-size-note' : 'blade-no-size-note'}
        >
          нет нужного размера
        </div>
      ) : entryUnpicked ? (
        <div className="srow__pick is-none" data-testid="entry-unpicked-note">
          <span>не выбрана</span>
        </div>
      ) : row.pk === 'blade' || row.pk === 'entry' ? null : (
        <AccessoryCatalogPickLine
          rowKey={row.k}
          pk={row.pk}
          pickName={pickName}
          catalogItems={items}
          onOpenPicker={onOpenPicker}
        />
      )}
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
  onOpenPicker,
  formatRub,
}: {
  pk: PriceKey;
  label: string;
  pickName?: string;
  price: number | '' | null | undefined;
  onPriceChange: (v: number | '') => void;
  items: DoorAccessoryCatalogItem[];
  onOpenPicker: (rowKey: string) => void;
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
        rowKey={pk}
        pk={pk}
        pickName={pickName}
        catalogItems={items}
        onOpenPicker={onOpenPicker}
      />
    </div>
  );
}