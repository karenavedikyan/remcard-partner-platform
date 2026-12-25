import { calcDoors, priceOfRow, totals } from './calc';
import { applyAccessoryRowNames } from './door-accessories';
import {
  doorServicesTotals,
  buildDoorServiceRows,
  serviceRowDisplaySum,
  doorServiceUnitPrice,
  type DoorCustomServiceLine,
  type DoorServiceAddons,
  type DoorServiceAdjMode,
  type DoorServicePriceOverrides,
  buildHeightSurchargeDetail,
} from './services';
import { doorRatesByCode, type DoorRateItem } from './partner-door-rates';
import type {
  DoorAccessoryPicks,
  DoorCatalogModel,
  DoorOpening,
  DoorPrices,
  OfferPayload,
  OfferServiceRow,
} from './types';

export type BuildOfferServicesInput = {
  addons: DoorServiceAddons;
  customLines: DoorCustomServiceLine[];
  overrides: DoorServicePriceOverrides;
  adjMode: DoorServiceAdjMode;
  adjPct: string | number;
  adjShowSeparate: boolean;
};

export function buildOfferPayload(
  openings: DoorOpening[],
  model: DoorCatalogModel | null,
  prices: DoorPrices,
  discount: string | number,
  shareDobor: boolean,
  obj: { client: string; phone: string; address: string },
  accessoryPicks: DoorAccessoryPicks = {},
  doorsAndInstallGoods = false,
  installOnly = false,
  rateItems: DoorRateItem[] = [],
  servicesInput: BuildOfferServicesInput | null = null,
  executor?: { company: string; phone: string },
): OfferPayload {
  const res = calcDoors(openings, model, shareDobor, doorsAndInstallGoods);
  const displayRows = applyAccessoryRowNames(res.rows, accessoryPicks);
  const goodsT = totals(displayRows, prices, discount);
  const typeLabel = (type: DoorOpening['type']) =>
    type === 'entry' ? 'Входная' : type === 'arch' ? 'Без двери (облагораживание)' : 'Межкомнатная';

  const goodsRows: OfferPayload['rows'] = installOnly
    ? []
    : displayRows.map((r) => {
        const p = priceOfRow(prices, r.pk);
        return [r.name, r.q, p] as [string, number, number | null];
      });

  const payload: OfferPayload = {
    obj,
    model: {
      name: model ? model.name : installOnly ? 'Только установка' : 'Модель не выбрана',
      maker: model ? model.maker : '',
    },
    disc: goodsT.dp,
    per: res.per.map((inf) => {
      const o = inf.o;
      return {
        n: inf.i + 1,
        room: o.room,
        type: typeLabel(o.type),
        size: `${o.w || '?'} × ${o.h || '?'}` + (o.depth ? `, стена ${o.depth}` : ''),
        lines: inf.lines,
      };
    }),
    rows: goodsRows,
    installOnly,
    goods: installOnly
      ? undefined
      : {
          sum: goodsT.sum,
          total: goodsT.total,
          none: goodsT.none,
          disc: goodsT.dp,
          discAmount: goodsT.dsc,
        },
  };

  if (executor) {
    payload.executor = executor;
  }

  if (servicesInput && rateItems.length) {
    const rates = doorRatesByCode(rateItems);
    const svcRows = buildDoorServiceRows(
      openings,
      rates,
      servicesInput.addons,
      servicesInput.customLines,
    );
    const svcT = doorServicesTotals(
      svcRows,
      openings,
      rates,
      servicesInput.overrides,
      servicesInput.adjMode,
      servicesInput.adjPct,
      servicesInput.adjShowSeparate,
    );
    const adjPct = svcT.adjPct;
    const offerSvc: OfferServiceRow[] = svcRows.map((row) => {
      const unit =
        row.kind === 'height_surcharge'
          ? null
          : doorServiceUnitPrice(row, rates, servicesInput.overrides);
      const sum = serviceRowDisplaySum(
        row,
        openings,
        rates,
        servicesInput.overrides,
        servicesInput.adjMode,
        adjPct,
        servicesInput.adjShowSeparate,
      );
      const name =
        row.kind === 'height_surcharge'
          ? row.name +
            (buildHeightSurchargeDetail(openings, rates, servicesInput.overrides)
              ? ` (${buildHeightSurchargeDetail(openings, rates, servicesInput.overrides)})`
              : '')
          : row.name;
      return {
        name,
        qty: row.qty,
        unit: row.unit,
        price: unit,
        sum,
      };
    });

    payload.services = {
      rows: offerSvc,
      sum: svcT.sum,
      total: svcT.total,
      none: svcT.none,
      adjMode: servicesInput.adjMode,
      adjPct,
      adjShowSeparate: servicesInput.adjShowSeparate,
      adjAmount: svcT.adjAmount,
    };
    payload.grandTotal = (installOnly ? 0 : goodsT.total) + svcT.total;
    payload.grandNone = (installOnly ? 0 : goodsT.none) + svcT.none;
  } else {
    payload.grandTotal = installOnly ? 0 : goodsT.total;
    payload.grandNone = installOnly ? 0 : goodsT.none;
  }

  return payload;
}

export function encodeOfferPayload(payload: OfferPayload): string {
  const json = JSON.stringify(payload);
  const b64 =
    typeof btoa !== 'undefined'
      ? btoa(unescape(encodeURIComponent(json)))
      : Buffer.from(json, 'utf8').toString('base64');
  return b64;
}

export function decodeOfferPayload(hash: string): OfferPayload | null {
  try {
    const json =
      typeof atob !== 'undefined'
        ? decodeURIComponent(escape(atob(hash)))
        : Buffer.from(hash, 'base64').toString('utf8');
    return JSON.parse(json) as OfferPayload;
  } catch {
    return null;
  }
}