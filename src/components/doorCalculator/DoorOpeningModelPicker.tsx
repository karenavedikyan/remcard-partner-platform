'use client';

import { useMemo, useState, type ReactNode } from 'react';
import {
  countActiveDoorCatalogFilters,
  emptyDoorCatalogFilters,
  filterDoorCatalogModels,
  uniqueDoorCatalogCoats,
  uniqueDoorCatalogMakers,
  type DoorCatalogFilters,
} from '@/lib/doorCalculator/door-catalog-filter';
import {
  doorModelCanPickFromList,
  doorModelFitForPick,
  doorModelPickButtonLabel,
  doorModelPickRank,
  doorPickerScopeOpenings,
  doorPickerSubtitleForWizard,
  doorPickerTitleForWizard,
  filterCatalogForWizard,
  modelColorOptions,
} from '@/lib/doorCalculator/door-opening-pick';
import type { DoorCatalogModel, DoorOpening } from '@/lib/doorCalculator';
import type { DoorGroupKey } from '@/lib/doorCalculator/door-main-picks';
import { DoorCatalogSearchField } from './DoorCatalogSearchField';
import { DoorOpeningModelDetail } from './DoorOpeningModelDetail';
import { DoorModelThumb } from './DoorMini';
import { IcChevronLeft, IcLayoutGrid, IcMaximize2, IcSliders, IcX } from './DoorWizardIcons';

function pluralModels(n: number): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return 'моделей';
  if (b === 1) return 'модель';
  if (b >= 2 && b <= 4) return 'модели';
  return 'моделей';
}

function pluralFits(n: number): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return 'подходят';
  if (b === 1) return 'подходит';
  return 'подходят';
}

type CardSize = 'sm' | 'lg';

export function DoorOpeningModelPicker({
  opening,
  openingIndex,
  openings,
  catalog,
  catalogLoading,
  catalogError,
  onRetryCatalog,
  currentModelId,
  takenModelIds,
  formatRub,
  onBack,
  onPickModel,
  onPickManual,
  eyebrow,
  pickGroup = null,
  pickOpeningId = null,
}: {
  opening: DoorOpening;
  openingIndex: number;
  openings: DoorOpening[];
  catalog: DoorCatalogModel[];
  catalogLoading?: boolean;
  catalogError?: string | null;
  onRetryCatalog?: () => void;
  currentModelId: string | null;
  takenModelIds: string[];
  formatRub: (n: number) => string;
  onBack: () => void;
  onPickModel: (modelId: string, color: string) => void;
  onPickManual: () => void;
  eyebrow: ReactNode;
  pickGroup?: DoorGroupKey | null;
  pickOpeningId?: number | null;
}) {
  const [cardSize, setCardSize] = useState<CardSize>('sm');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<DoorCatalogFilters>(emptyDoorCatalogFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [detailModelId, setDetailModelId] = useState<string | null>(null);
  const [detailColor, setDetailColor] = useState('');

  const scopeOpenings = useMemo(
    () => doorPickerScopeOpenings(openings, pickGroup, pickOpeningId),
    [openings, pickGroup, pickOpeningId],
  );
  const baseList = useMemo(
    () => filterCatalogForWizard(catalog, opening, openings, pickGroup, pickOpeningId),
    [catalog, opening, openings, pickGroup, pickOpeningId],
  );
  const makerOptions = useMemo(() => uniqueDoorCatalogMakers(baseList), [baseList]);
  const coatOptions = useMemo(() => uniqueDoorCatalogCoats(baseList), [baseList]);
  const activeFilterCount = useMemo(() => countActiveDoorCatalogFilters(filters), [filters]);
  const filtered = useMemo(
    () => filterDoorCatalogModels(baseList, query, filters),
    [baseList, query, filters],
  );

  const multiObject = scopeOpenings.length > 1;
  const { goodModels, offModels } = useMemo(() => {
    const goodModels: DoorCatalogModel[] = [];
    const offModels: DoorCatalogModel[] = [];
    for (const m of filtered) {
      if (doorModelPickRank(m, scopeOpenings) > 0) offModels.push(m);
      else goodModels.push(m);
    }
    return { goodModels, offModels };
  }, [filtered, scopeOpenings]);

  const detailModel = detailModelId
    ? catalog.find((m) => m.id === detailModelId) ?? null
    : null;

  if (detailModel) {
    const colors = modelColorOptions(detailModel);
    const color = detailColor || colors[0] || detailModel.color || '';
    return (
      <DoorOpeningModelDetail
        openings={scopeOpenings}
        openingIndex={Math.max(0, scopeOpenings.indexOf(opening))}
        pickGroup={pickGroup}
        model={detailModel}
        color={color}
        onColorChange={setDetailColor}
        onBack={() => setDetailModelId(null)}
        onSelect={(pickColor) => onPickModel(detailModel.id, pickColor)}
        formatRub={formatRub}
      />
    );
  }

  const resetFilters = () => {
    setQuery('');
    setFilters(emptyDoorCatalogFilters());
  };

  const tryPick = (model: DoorCatalogModel, color: string) => {
    if (!doorModelCanPickFromList(model, scopeOpenings)) return;
    const colors = modelColorOptions(model);
    if (colors.length === 1 && !takenModelIds.includes(model.id)) {
      onPickModel(model.id, colors[0]!);
      return;
    }
    setDetailModelId(model.id);
    setDetailColor(color || colors[0] || model.color || '');
  };

  const countLine =
    filtered.length > 0
      ? multiObject
        ? goodModels.length > 0
          ? `${goodModels.length} ${pluralModels(goodModels.length)} ${pluralFits(goodModels.length)} по размеру`
          : 'По размеру ничего не подошло'
        : goodModels.length > 0
          ? `${goodModels.length} ${pluralModels(goodModels.length)} ${pluralFits(goodModels.length)} по размеру`
          : 'По размеру ничего не подошло'
      : '';

  const renderModelCard = (model: DoorCatalogModel) => {
    const taken = takenModelIds.includes(model.id);
    const colors = modelColorOptions(model);
    const on = currentModelId === model.id;
    const rank = doorModelPickRank(model, scopeOpenings);
    const nofit = rank > 0;
    const canPick = doorModelCanPickFromList(model, scopeOpenings) && !taken;
    const fit = doorModelFitForPick(model, scopeOpenings);
    const showFitNote =
      !!fit.text && (nofit || fit.st !== 'ok' || cardSize !== 'sm');
    const pickNote =
      on || showFitNote ? (
        <>
          {on ? <small className="pc-pickfit is-cur">Сейчас в расчёте</small> : null}
          {showFitNote ? (
            <small className={`pc-pickfit is-${fit.st}`}>{fit.text}</small>
          ) : null}
        </>
      ) : null;
    const pickLabel = doorModelPickButtonLabel(model, scopeOpenings);
    const partial = rank === 1;
    return (
      <article
        key={model.id}
        className={`pc-card${on ? ' is-picked' : ''}${taken ? ' is-taken' : ''}${nofit ? ' is-nofit' : ''}`}
        data-testid={`pc-card-${model.id}`}
      >
        <button
          type="button"
          className="pc-card-photo"
          disabled={!canPick}
          data-testid={`pc-pick-photo-${model.id}`}
          aria-label={`Выбрать: ${model.name}`}
          onClick={() => {
            if (canPick) tryPick(model, colors[0] ?? '');
          }}
        >
          <DoorModelThumb model={model} />
        </button>
        <button
          type="button"
          className="pc-card-zoom"
          data-testid={`pc-pick-more-${model.id}`}
          aria-label={`Фото и характеристики: ${model.name}`}
          title="Фото и характеристики"
          onClick={() => {
            setDetailModelId(model.id);
            setDetailColor(colors[0] ?? model.color ?? '');
          }}
        >
          <IcMaximize2 className="i" aria-hidden />
        </button>
        <div className="pc-card-body">
          <div className="pc-card-title">
            <strong>{model.name}</strong>
            <small>{model.maker}</small>
          </div>
          <div className="pc-card-nums">
            <strong>от {formatRub(model.price)}</strong>
          </div>
          {pickNote}
        </div>
        <div className="pc-card-foot">
          {colors.length > 1 ? (
            <div
              className="pc-pickcolors"
              role="group"
              aria-label="Выбрать цвет"
              data-testid={`pc-pick-${model.id}`}
            >
              {colors.slice(0, 4).map((c) => (
                <button
                  key={c}
                  type="button"
                  className="btn btn--sm pc-btn-sm"
                  data-testid="pc-pick-color"
                  disabled={!canPick}
                  onClick={() => onPickModel(model.id, c)}
                >
                  {c}
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              className={`btn btn--sm pc-btn-sm${partial ? ' btn--ghost' : ' btn--primary'}`}
              disabled={!canPick}
              data-testid={`pc-pick-${model.id}`}
              aria-label={`Подтвердить выбор: ${model.name}`}
              onClick={() => onPickModel(model.id, colors[0] ?? model.color ?? '')}
            >
              {pickLabel}
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <section className="scr pc-section is-pick" data-testid="door-picker">
      {eyebrow}
      <div className="pc-pickhead" data-testid="pc-pick-bar">
        <div className="pc-pickhead-row">
          <button type="button" className="linkbtn pc-back" onClick={onBack} data-testid="pc-pick-cancel">
            <IcChevronLeft className="i" aria-hidden />
            Вернуться в расчёт
          </button>
          <h2>{doorPickerTitleForWizard(opening, openingIndex, openings, pickGroup)}</h2>
        </div>
        <p className="muted">{doorPickerSubtitleForWizard(opening, openings, pickGroup)}</p>
      </div>
      {catalogError ? (
        <div className="flash flash--warn" role="alert" data-testid="door-catalog-error">
          <span>{catalogError}</span>
          {onRetryCatalog ? (
            <button type="button" className="btn btn--ghost btn--sm" onClick={onRetryCatalog}>
              Повторить
            </button>
          ) : null}
        </div>
      ) : null}
      {catalogLoading ? (
        <p className="lead">Загружаем каталог моделей…</p>
      ) : catalog.length === 0 && !catalogError ? (
        <p className="note" data-testid="door-catalog-empty">
          Каталог пока пуст — введите модель и цены вручную.
        </p>
      ) : (
        <>
          <div className="pc-pickfind">
            <div className="pc-pickfind-q">
              <DoorCatalogSearchField
                value={query}
                onChange={setQuery}
                placeholder="Модель или цвет"
                ariaLabel="Поиск модели"
                testId="door-search"
              />
            </div>
            <button
              type="button"
              className={`btn btn--ghost pk__fb pc-filter-btn${filtersOpen ? ' is-on' : ''}`}
              aria-expanded={filtersOpen}
              aria-label={
                activeFilterCount
                  ? `Фильтры, активно ${activeFilterCount}`
                  : 'Фильтры'
              }
              data-testid="door-filters"
              onClick={() => setFiltersOpen((v) => !v)}
            >
              <IcSliders className="i" aria-hidden />
              <span>
                Фильтры
                {activeFilterCount ? ` · ${activeFilterCount}` : ''}
              </span>
            </button>
            <div className="pc-seg pc-picksize" role="group" aria-label="Размер карточек">
              <button
                type="button"
                className={cardSize === 'sm' ? 'selected' : ''}
                data-testid="pc-pick-size-sm"
                aria-pressed={cardSize === 'sm'}
                title="Больше моделей на экране"
                onClick={() => setCardSize('sm')}
              >
                <IcLayoutGrid className="i" aria-hidden />
                <span>Мелко</span>
              </button>
              <button
                type="button"
                className={cardSize === 'lg' ? 'selected' : ''}
                data-testid="pc-pick-size-lg"
                aria-pressed={cardSize === 'lg'}
                title="Крупные фото"
                onClick={() => setCardSize('lg')}
              >
                <IcLayoutGrid className="i" aria-hidden />
                <span>Крупно</span>
              </button>
            </div>
          </div>
          <div className="pk__chips">
            {filters.makers.map((maker) => (
              <button
                key={`maker:${maker}`}
                type="button"
                className="tg tg--x"
                data-testid="door-chip"
                onClick={() =>
                  setFilters((f) => ({
                    ...f,
                    makers: f.makers.filter((x) => x !== maker),
                  }))
                }
              >
                <span>{maker}</span>
                <IcX className="i" aria-hidden />
              </button>
            ))}
            {filters.coats.map((coat) => (
              <button
                key={`coat:${coat}`}
                type="button"
                className="tg tg--x"
                data-testid="door-chip"
                onClick={() =>
                  setFilters((f) => ({
                    ...f,
                    coats: f.coats.filter((x) => x !== coat),
                  }))
                }
              >
                <span>{coat}</span>
                <IcX className="i" aria-hidden />
              </button>
            ))}
            {filters.priceFrom.trim() ? (
              <button
                type="button"
                className="tg tg--x"
                data-testid="door-chip"
                onClick={() => setFilters((f) => ({ ...f, priceFrom: '' }))}
              >
                <span>от {filters.priceFrom}</span>
                <IcX className="i" aria-hidden />
              </button>
            ) : null}
            {filters.priceTo.trim() ? (
              <button
                type="button"
                className="tg tg--x"
                data-testid="door-chip"
                onClick={() => setFilters((f) => ({ ...f, priceTo: '' }))}
              >
                <span>до {filters.priceTo}</span>
                <IcX className="i" aria-hidden />
              </button>
            ) : null}
            {activeFilterCount > 0 ? (
              <button type="button" className="tg tg--reset" data-testid="door-reset" onClick={resetFilters}>
                Сбросить
              </button>
            ) : null}
          </div>
          <div className="pk__f" hidden={!filtersOpen} data-testid="door-filter-panel">
            {makerOptions.length > 1 ? (
              <div>
                <div className="pk__n">Производитель</div>
                <div className="pk__chips">
                  {makerOptions.map((maker) => {
                    const on = filters.makers.includes(maker);
                    return (
                      <button
                        key={maker}
                        type="button"
                        className={`tg${on ? ' is-on' : ''}`}
                        onClick={() =>
                          setFilters((f) => ({
                            ...f,
                            makers: on
                              ? f.makers.filter((x) => x !== maker)
                              : [...f.makers, maker],
                          }))
                        }
                      >
                        {maker}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
            {coatOptions.length > 1 ? (
              <div>
                <div className="pk__n">Покрытие</div>
                <div className="pk__chips">
                  {coatOptions.map((coat) => {
                    const on = filters.coats.includes(coat);
                    return (
                      <button
                        key={coat}
                        type="button"
                        className={`tg${on ? ' is-on' : ''}`}
                        onClick={() =>
                          setFilters((f) => ({
                            ...f,
                            coats: on ? f.coats.filter((x) => x !== coat) : [...f.coats, coat],
                          }))
                        }
                      >
                        {coat}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
            <div>
              <div className="pk__n">Цена, ₽</div>
              <div className="pk__price unit unit--pair">
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="0"
                  value={filters.priceFrom}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, priceFrom: e.target.value }))
                  }
                />
                <span>—</span>
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="∞"
                  value={filters.priceTo}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, priceTo: e.target.value }))
                  }
                />
              </div>
            </div>
          </div>
          {countLine ? (
            <div className="pc-pickline">
              <span data-testid="pc-pick-count">{countLine}</span>
              {activeFilterCount > 0 || query.trim() ? (
                <button type="button" className="linkbtn" data-testid="pc-reset" onClick={resetFilters}>
                  Сбросить фильтры
                </button>
              ) : null}
            </div>
          ) : null}
          {filtered.length === 0 ? (
            <p className="note pk__none" data-testid="door-none">
              По этим условиям моделей нет. Измените поиск или фильтры.{' '}
              <button type="button" className="tg tg--reset" data-testid="door-reset" onClick={resetFilters}>
                Сбросить
              </button>
            </p>
          ) : null}
          {goodModels.length > 0 ? (
            <div className={`pc-cards mgrid${cardSize === 'sm' ? ' pc-cards--sm' : ''}`}>
              {goodModels.map(renderModelCard)}
            </div>
          ) : null}
          {offModels.length > 0 ? (
            <>
              <h3 className="pc-pickoff" data-testid="pc-pick-off">
                Нет нужного размера · {offModels.length}
              </h3>
              <div className={`pc-cards mgrid${cardSize === 'sm' ? ' pc-cards--sm' : ''}`}>
                {offModels.map(renderModelCard)}
              </div>
            </>
          ) : null}
        </>
      )}
      <p className="pc-pickmanual">
        Нужной модели нет в каталоге?{' '}
        <button type="button" className="linkbtn" data-testid="pc-pick-manual" onClick={onPickManual}>
          Указать вручную
        </button>
      </p>
    </section>
  );
}