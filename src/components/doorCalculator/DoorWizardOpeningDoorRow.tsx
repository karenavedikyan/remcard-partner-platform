'use client';

import type { ReactNode } from 'react';
import {
  bladeOf,
  type DoorCatalogModel,
  type DoorOpening,
} from '@/lib/doorCalculator';
import {
  doorModelFitOpening,
  openingDisplayName,
  openingSizeLine,
  openingTypeLabel,
} from '@/lib/doorCalculator/door-opening-pick';
import { doorGroupForOpening } from '@/lib/doorCalculator/door-main-picks';
import {
  doorGroupHasMultiple,
  openingDoorFitWarning,
  openingHasOwnModelPick,
  type DoorOpeningPicks,
} from '@/lib/doorCalculator/door-opening-models';
import type { DoorGroupPick } from '@/lib/doorCalculator/door-main-picks';
import { DoorModelThumb } from './DoorMini';
import { IcCheck } from './DoorWizardIcons';

function lowerFirst(s: string): string {
  return s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}

export function DoorOtherModelCheck({
  opening,
  checked,
  onToggle,
}: {
  opening: DoorOpening;
  checked: boolean;
  onToggle: () => void;
}) {
  const label = opening.type === 'arch' ? 'Другой погонаж' : 'Другая модель';
  return (
    <button
      type="button"
      className={`dchk${checked ? ' is-on' : ''}`}
      role="checkbox"
      aria-checked={checked ? 'true' : 'false'}
      data-testid="door-other"
      onClick={onToggle}
    >
      <span className="dchk__box">
        <IcCheck className="i" aria-hidden />
      </span>
      <span>{label}</span>
    </button>
  );
}

export function DoorWizardOpeningDoorRow({
  opening,
  index,
  openings,
  openingPicks,
  mainModel,
  mainPick,
  resolvedModel,
  formatRub,
  onPickOpening,
  onPickOtherToggle,
  onChangeOpeningModel,
}: {
  opening: DoorOpening;
  index: number;
  openings: DoorOpening[];
  openingPicks: DoorOpeningPicks;
  mainModel: DoorCatalogModel | null;
  mainPick: DoorGroupPick | null;
  resolvedModel: DoorCatalogModel | null;
  formatRub: (n: number) => string;
  onPickOpening: () => void;
  onPickOtherToggle: () => void;
  onChangeOpeningModel: () => void;
}) {
  const group = doorGroupForOpening(opening);
  const multi = doorGroupHasMultiple(openings, group);
  const own = openingHasOwnModelPick(opening.id, openingPicks);
  const arch = opening.type === 'arch';
  const dr = resolvedModel;
  const typeLine = `${openingTypeLabel(opening)} · ${openingSizeLine(opening)}`;

  let body: ReactNode;
  let controls: ReactNode;

  if (!dr) {
    const md =
      mainModel && !own && !mainModel.manual
        ? mainModel
        : null;
    const mis = md ? doorModelFitOpening(md, opening).text : '';
    const warnText = mis ? lowerFirst(mis) : '';
    body = (
      <div
        className={`drow__d drow__d--no${mis ? ' drow__d--warn' : ''}`}
        data-testid={mis ? 'door-nosize' : undefined}
      >
        <span>
          {mis && md
            ? `У модели «${md.name}» нет нужного размера: ${warnText}`
            : multi
              ? arch
                ? 'Погонаж: модель объекта не выбрана'
                : 'Модель объекта не выбрана'
              : arch
                ? 'Погонаж не выбран'
                : 'Дверь не выбрана'}
        </span>
      </div>
    );
    controls =
      mis || !multi ? (
        <button
          type="button"
          className="btn btn--primary btn--sm"
          data-testid="door-pick"
          onClick={onPickOpening}
        >
          {mis ? 'Выбрать другую модель' : arch ? 'Выбрать погонаж' : 'Выбрать дверь'}
        </button>
      ) : (
        <DoorOtherModelCheck opening={opening} checked={false} onToggle={onPickOtherToggle} />
      );
  } else {
    let sub = '';
    let price: ReactNode = null;
    let warn: ReactNode = null;

    if (arch) {
      sub =
        (own || !multi ? 'Погонаж: ' : 'Погонаж как у модели объекта: ') +
        (dr.manual ? dr.name : `${dr.color ?? ''}, ${(dr.trimType ?? 'обычный погонаж').toLowerCase()}`);
    } else if (dr.manual) {
      sub = `Вне каталога${dr.maker ? ` · ${dr.maker}` : ''}`;
      price = <span className="pill pill--warn">цены вручную</span>;
    } else {
      const f = doorModelFitOpening(dr, opening);
      const b = bladeOf(dr, opening);
      const size = dr.section === 'entry' ? f.text.replace(/^Дверь\s+/i, '') : '';
      sub = [
        dr.color ?? dr.maker,
        opening.interKind === 'double' && opening.type === 'inter'
          ? opening.leftLeafMm && opening.rightLeafMm
            ? `полотна ${opening.leftLeafMm} и ${opening.rightLeafMm} мм`
            : ''
          : size
            ? size
            : b.w
              ? `полотно ${b.w} мм`
              : '',
      ]
        .filter(Boolean)
        .join(' · ');
      if (dr.price > 0) {
        price = <span className="drow__p">от {formatRub(dr.price)}</span>;
      }
      const stale = own ? openingDoorFitWarning(dr, opening) : '';
      if (stale) {
        warn = (
          <span className="pill pill--warn" data-testid="door-nosize">
            {stale}: выберите другую модель
          </span>
        );
      }
    }

    body = (
      <div className="drow__d">
        <span className="drow__pic">
          <DoorModelThumb model={dr} />
        </span>
        <span className="drow__t">
          <b>{dr.name}</b>
          <small>
            {arch
              ? sub
              : dr.manual
                ? sub
                : [dr.color || dr.maker, sub].filter(Boolean).join(' · ')}
          </small>
          {warn}
        </span>
        {price}
      </div>
    );

    controls = multi ? (
      <>
        <DoorOtherModelCheck opening={opening} checked={own} onToggle={onPickOtherToggle} />
        {own ? (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            data-testid="door-change"
            onClick={onChangeOpeningModel}
          >
            Заменить
          </button>
        ) : null}
      </>
    ) : (
      <button
        type="button"
        className="btn btn--ghost btn--sm"
        data-testid="door-change"
        onClick={onPickOpening}
      >
        {arch ? 'Изменить' : 'Заменить'}
      </button>
    );
  }

  return (
    <div
      className={`drow${dr ? '' : ' is-empty'}${own && multi ? ' is-other' : ''}`}
      data-testid="door-row"
    >
      <div className="drow__o">
        <span className="pr__n">{index + 1}</span>
        <span>
          <b>{openingDisplayName(opening, index)}</b>
          <small>{typeLine}</small>
        </span>
      </div>
      {body}
      <div className="drow__c">{controls}</div>
    </div>
  );
}