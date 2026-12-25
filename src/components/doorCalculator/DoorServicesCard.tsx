'use client';

import { IcX } from '@/components/doorCalculator/DoorWizardIcons';
import { HEIGHT_SURCHARGE_ROW_ID } from '@/lib/doorCalculator/services';
import { pluralRu, serviceRowQtyLabel } from '@/lib/doorCalculator/service-labels';
import type { DoorWizardState } from './useDoorWizard';

type Props = {
  w: DoorWizardState;
  ratesLink?: boolean;
  onOpenRates?: () => void;
  onRetryRates?: () => void;
};

export function DoorServicesCard({ w, ratesLink, onOpenRates, onRetryRates }: Props) {
  const adjLabel = w.svcAdjMode === 'discount' ? 'скидки' : 'надбавки';
  const adjLineLabel = w.svcAdjMode === 'discount' ? 'Скидка' : 'Надбавка';

  if (w.doorRatesLoading) {
    return (
      <div className="card" data-testid="door-services-card">
        <div className="card__h">
          <h2>Услуги</h2>
          <small>Загрузка расценок…</small>
        </div>
      </div>
    );
  }

  if (w.doorRatesError) {
    return (
      <div className="card" data-testid="door-services-card">
        <div className="card__h">
          <h2>Услуги</h2>
          <small className="note--warn">{w.doorRatesError}</small>
        </div>
        {onRetryRates ? (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => onRetryRates()}>
            Повторить
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="card" data-testid="door-services-card">
      <div className="card__h">
        <h2>Услуги</h2>
        <small>Собраны из замера, цены из ваших расценок</small>
      </div>
      <div className="shead svc-head">
        <span>Работа</span>
        <span>Цена</span>
        <span>Сумма</span>
      </div>
      {w.serviceRows.map((row) => {
        const isHeight = row.id === HEIGHT_SURCHARGE_ROW_ID;
        const isCustom = row.kind === 'custom';
        const customId = isCustom ? row.id.slice('custom:'.length) : '';
        const custom = isCustom ? w.svcCustom.find((c) => c.id === customId) : undefined;
        const detail = isHeight ? w.heightSurchargeDetail : undefined;
        // У своей строки и подъёма количество вводится полем, отдельная подпись не нужна.
        const qtyLabel =
          isHeight || isCustom || row.id === 'lift' ? null : serviceRowQtyLabel(row, w.svcAddons);
        const override = w.svcOverrides[row.id];
        const defaultPrice = w.doorRates.find((r) => r.code === row.code)?.price;
        const priceValue =
          override === ''
            ? ''
            : override !== undefined
              ? String(override)
              : defaultPrice != null
                ? String(defaultPrice)
                : '';

        return (
          <div key={row.id} className="svc-row" data-row={row.id}>
            <div className="svc-row__work">
              {isCustom && custom ? (
                <input
                  className="svc-custom-name"
                  placeholder="Название работы"
                  value={custom.name}
                  onChange={(e) => w.updateCustomSvcLine(customId, { name: e.target.value })}
                />
              ) : (
                <span className="svc-row__name">{row.name}</span>
              )}
              {detail ? <small className="svc-row__detail">{detail}</small> : null}
              {qtyLabel ? <small className="svc-row__qtyline muted">{qtyLabel}</small> : null}
              {isCustom && custom ? (
                <label className="svc-row__qty">
                  <input
                    aria-label="Количество"
                    type="number"
                    min={1}
                    value={custom.qty}
                    onChange={(e) =>
                      w.updateCustomSvcLine(customId, {
                        qty: Math.max(1, parseInt(e.target.value, 10) || 1),
                      })
                    }
                  />
                  шт
                </label>
              ) : row.id === 'lift' ? (
                <label className="svc-row__qty">
                  <input
                    aria-label="Этажей"
                    type="number"
                    min={1}
                    inputMode="numeric"
                    value={w.svcAddons.liftFloors}
                    onChange={(e) => w.setLiftFloors(parseInt(e.target.value, 10) || 1)}
                  />
                  {pluralRu(Math.max(1, w.svcAddons.liftFloors), 'этаж', 'этажа', 'этажей').replace(/^\d+ /, '')}
                </label>
              ) : null}
            </div>
            <div className="svc-row__price">
              {isHeight ? (
                <span className="muted">{row.priceHint}</span>
              ) : (
                <input
                  type="number"
                  inputMode="decimal"
                  className="svc-price-in"
                  placeholder="нет цены"
                  value={priceValue}
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    if (!raw) w.setSvcPrice(row.id, '');
                    else w.setSvcPrice(row.id, parseFloat(raw.replace(',', '.')) || 0);
                  }}
                />
              )}
            </div>
            <div className="svc-row__sum">
              <span>{w.serviceSumLabel(row.id)}</span>
              {row.removable ? (
                <button
                  type="button"
                  className="svc-row__rm"
                  aria-label="Убрать"
                  onClick={() => w.removeSvcRow(row.id)}
                >
                  <IcX className="i" />
                </button>
              ) : null}
            </div>
          </div>
        );
      })}
      <div className="svc-actions">
        {!w.svcAddons.measure ? (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => w.addSvcAddon('measure')}>
            Замер
          </button>
        ) : null}
        {!w.svcAddons.trip ? (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => w.addSvcAddon('trip')}>
            Выезд за город
          </button>
        ) : null}
        {!w.svcAddons.lift ? (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => w.addSvcAddon('lift')}>
            Подъём без лифта
          </button>
        ) : null}
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => w.addCustomSvcLine()}>
          Своя строка
        </button>
      </div>
      <div className="svc-adj">
        <div className="seg">
          <button
            type="button"
            className={w.svcAdjMode === 'discount' ? 'is-on' : ''}
            onClick={() => w.setSvcAdjMode('discount')}
          >
            Скидка
          </button>
          <button
            type="button"
            className={w.svcAdjMode === 'surcharge' ? 'is-on' : ''}
            onClick={() => w.setSvcAdjMode('surcharge')}
          >
            Надбавка
          </button>
        </div>
        <label className="f f--inline">
          <span className="unit">
            <input
              type="number"
              min={0}
              max={100}
              value={w.svcAdjPct}
              placeholder="0"
              onChange={(e) => w.setSvcAdjPct(e.target.value)}
            />
            <i>%</i>
          </span>
        </label>
        <label className="chk">
          <input
            type="checkbox"
            checked={w.svcAdjShowSeparate}
            onChange={(e) => w.setSvcAdjShowSeparate(e.target.checked)}
          />
          <span>Показать клиенту отдельной строкой</span>
        </label>
      </div>
      <dl className="svc-totals">
        {w.svcTotals.adjPct > 0 ? (
          <>
            <div>
              <dt>Услуги без {adjLabel}</dt>
              <dd>{w.formatRub(w.svcTotals.sum)}</dd>
            </div>
            <div>
              <dt>
                {w.svcAdjShowSeparate
                  ? `${adjLineLabel} ${w.svcTotals.adjPct} %`
                  : `${adjLineLabel} ${w.svcTotals.adjPct} % · в ценах`}
              </dt>
              <dd>
                {w.svcTotals.adjAmount < 0 ? '− ' : w.svcTotals.adjAmount > 0 ? '+ ' : ''}
                {w.formatRub(Math.abs(w.svcTotals.adjAmount))}
              </dd>
            </div>
          </>
        ) : null}
        <div>
          <dt>Итого услуги</dt>
          <dd>{w.formatRub(w.svcTotals.total)}</dd>
        </div>
      </dl>
      {w.svcTotals.none ? (
        <p className="note note--warn">
          Цена не задана: {w.svcTotals.none} поз. Сумма посчитана без них.
        </p>
      ) : null}
      <p className="note svc-foot">
        Правка цены действует только в этом расчёте. Постоянные цены:{' '}
        {ratesLink && onOpenRates ? (
          <button type="button" className="linkish" onClick={onOpenRates}>
            Мои расценки
          </button>
        ) : (
          'Мои расценки'
        )}
        .
      </p>
    </div>
  );
}