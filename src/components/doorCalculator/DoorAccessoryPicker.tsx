'use client';

import { useMemo } from 'react';
import { DoorCatalogSearchField } from '@/components/doorCalculator/DoorCatalogSearchField';
import { IcCheck, IcChevronRight, IcImage } from '@/components/doorCalculator/DoorWizardIcons';
import {
  accessoryCatalogItemKey,
  accessoryKindLabel,
  accessoryPickerFitsDoorLook,
  accessoryPickerSearchMatch,
  itemsForPriceKey,
  type DoorAccessoryCatalogItem,
} from '@/lib/doorCalculator/door-accessories';
import type { CalcRow, DoorCatalogModel, PriceKey } from '@/lib/doorCalculator';

function plural(n: number, a: string, b: string, c: string) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return a;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return b;
  return c;
}

export type AccessoryPickerSeq = {
  keys: string[];
  i: number;
  picked: number;
};

type PickerProps = {
  row: CalcRow;
  kindLabel: string;
  model: DoorCatalogModel | null;
  items: DoorAccessoryCatalogItem[];
  allItems: DoorAccessoryCatalogItem[];
  query: string;
  onQueryChange: (q: string) => void;
  allCatalog: boolean;
  onAllCatalogChange: (all: boolean) => void;
  pickName?: string;
  formatRub: (n: number) => string;
  onSelect: (item: DoorAccessoryCatalogItem) => void;
  onManual?: () => void;
  seq: AccessoryPickerSeq | null;
  wizardStep: number;
  wizardStepLabel: string;
};

export function DoorAccessoryPicker({
  row,
  kindLabel,
  model,
  items,
  allItems,
  query,
  onQueryChange,
  allCatalog,
  onAllCatalogChange,
  pickName,
  formatRub,
  onSelect,
  onManual,
  seq,
  wizardStep,
  wizardStepLabel,
}: PickerProps) {
  const pk = row.pk as PriceKey;
  const ownBase = useMemo(
    () => itemsForPriceKey(pk, items, model),
    [pk, items, model],
  );
  const doorHasColor = Boolean(model && !model.manual && (model.colors?.find((c) => c.trim()) || model.color?.trim()));

  const { fit, rest, ownCount, allCount, ownTotal } = useMemo(() => {
    const ownFiltered = ownBase.filter((x) =>
      accessoryPickerSearchMatch(query, x, kindLabel),
    );
    const allFiltered = allItems.filter((x) => accessoryPickerSearchMatch(query, x));
    const source = allCatalog ? allFiltered : ownFiltered;
    const mapped = source.map((x) => ({
      x,
      fit: doorHasColor ? accessoryPickerFitsDoorLook(model, x) : false,
      on: Boolean(pickName && x.name === pickName),
    }));
    return {
      fit: mapped.filter((i) => i.fit),
      rest: mapped.filter((i) => !i.fit),
      ownCount: ownFiltered.length,
      allCount: allFiltered.length,
      ownTotal: ownBase.length,
    };
  }, [ownBase, allItems, query, kindLabel, allCatalog, model, pickName, doorHasColor]);

  const total = fit.length + rest.length;
  const stepPrefix = `Шаг ${wizardStep} из 4 · ${wizardStepLabel}`;
  const eyebrow = seq
    ? `${stepPrefix} · подбор ${seq.i + 1} из ${seq.keys.length}`
    : `${stepPrefix} · позиция из каталога`;

  const itemBtn = (entry: { x: DoorAccessoryCatalogItem; fit: boolean; on: boolean }) => {
    const { x, on } = entry;
    const itemKindLabel = accessoryKindLabel(x.kind);
    const sub = [
      allCatalog || on ? itemKindLabel : '',
      on ? 'сейчас в расчёте' : '',
    ]
      .filter(Boolean)
      .join(' · ');
    return (
      <button
        key={accessoryCatalogItemKey(x)}
        type="button"
        className={`acc${on ? ' is-on' : ''}`}
        data-testid="acc-item"
        onClick={() => onSelect(x)}
      >
        <span className={`acc__pic${x.photoUrl ? '' : ' is-none'}`}>
          {x.photoUrl ? (
            <img src={x.photoUrl} alt="" loading="lazy" />
          ) : (
            <IcImage className="i" aria-hidden />
          )}
        </span>
        <span className="acc__t">
          <b>{x.name}</b>
          {sub ? <small>{sub}</small> : null}
        </span>
        <span className="acc__p">{formatRub(x.price)}</span>
        {on ? <IcCheck className="i" aria-hidden /> : null}
      </button>
    );
  };

  const group = (title: string, list: typeof fit) =>
    list.length ? (
      <>
        <div className="pk__n">{title}</div>
        <div className="ak__list">{list.map(itemBtn)}</div>
      </>
    ) : null;

  const scope =
    ownTotal > 0 ? (
      <div className="ak__scope" role="group" aria-label="Где искать">
        <button
          type="button"
          className={`tg${allCatalog ? '' : ' is-on'}`}
          aria-pressed={!allCatalog}
          data-testid="acc-own"
          onClick={() => onAllCatalogChange(false)}
        >
          {kindLabel} · {ownCount}
        </button>
        <button
          type="button"
          className={`tg${allCatalog ? ' is-on' : ''}`}
          aria-pressed={allCatalog}
          data-testid="acc-all"
          onClick={() => onAllCatalogChange(true)}
        >
          Весь каталог · {allCount}
        </button>
      </div>
    ) : null;

  const none = total ? null : (
    <p className="note pk__none" data-testid="acc-none">
      {allCatalog ? (
        'В каталоге по этому запросу ничего нет. Измените запрос.'
      ) : (
        <>
          Среди позиций «{kindLabel}» ничего не нашлось.
          {allCount > 0 ? (
            <>
              {' '}
              <button
                type="button"
                className="ak__lnk"
                onClick={() => onAllCatalogChange(true)}
              >
                Искать во всём каталоге · {allCount}
              </button>
            </>
          ) : null}
        </>
      )}
    </p>
  );

  const list =
    fit.length > 0
      ? (
          <>
            {group(`Похожи по цвету · ${fit.length}`, fit)}
            {group(`Остальные · ${rest.length}`, rest)}
          </>
        )
      : group(
          `${total} ${plural(total, 'позиция', 'позиции', 'позиций')}`,
          rest,
        );

  return (
    <section className="scr pk ak" data-testid="acc-picker">
      <span className="eyebrow">{eyebrow}</span>
      <h1>{kindLabel}</h1>
      <p className="lead">
        {row.name && row.name !== kindLabel ? `${row.name} · ` : ''}
        {row.q} шт
      </p>
      <div className="pk__bar">
        <DoorCatalogSearchField
          value={query}
          onChange={onQueryChange}
          placeholder="Название, цвет или размер"
          ariaLabel="Поиск по каталогу"
          testId="acc-search"
        />
      </div>
      {scope}
      {none}
      {list}
      {!seq && onManual ? (
        <button
          type="button"
          className="acc acc--own"
          data-testid="acc-manual"
          onClick={onManual}
        >
          <span className="acc__t">
            <b>Нет в каталоге</b>
            <small>Цену впишете в расчёте</small>
          </span>
          <IcChevronRight className="i" aria-hidden />
        </button>
      ) : null}
    </section>
  );
}