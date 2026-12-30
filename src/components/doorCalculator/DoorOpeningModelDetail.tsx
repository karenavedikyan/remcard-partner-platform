'use client';

import {
  doorModelPickBoxCopy,
  doorPickerSubtitleForWizard,
  doorPickerTitleForWizard,
  modelColorOptions,
} from '@/lib/doorCalculator/door-opening-pick';
import type { DoorCatalogModel, DoorOpening } from '@/lib/doorCalculator';
import type { DoorGroupKey } from '@/lib/doorCalculator/door-main-picks';
import { DoorModelThumb } from './DoorMini';
import { IcChevronLeft } from './DoorWizardIcons';

export function DoorOpeningModelDetail({
  openings,
  openingIndex,
  model,
  color,
  onColorChange,
  onBack,
  onSelect,
  formatRub,
  pickGroup = null,
}: {
  openings: DoorOpening[];
  openingIndex: number;
  pickGroup?: DoorGroupKey | null;
  model: DoorCatalogModel;
  color: string;
  onColorChange: (color: string) => void;
  onBack: () => void;
  onSelect: (pickColor: string) => void;
  formatRub: (n: number) => string;
}) {
  const colors = modelColorOptions(model);
  const { auto, warn, pickLabel, canPick } = doorModelPickBoxCopy(model, openings);
  const multiColor = colors.length > 1;
  const title = doorPickerTitleForWizard(
    openings[openingIndex]!,
    openingIndex,
    openings,
    pickGroup,
  );
  const sub = doorPickerSubtitleForWizard(openings[openingIndex]!, openings, pickGroup);

  return (
    <section className="scr pk pk--door" data-testid="door-view">
      <button type="button" className="linkbtn pc-back" onClick={onBack} data-testid="door-view-back">
        <IcChevronLeft className="i" aria-hidden />
        К списку моделей
      </button>
      <div className="dv">
        <div className="dv__pics">
          <div className="dv__main">
            <DoorModelThumb model={{ ...model, color }} />
          </div>
        </div>
        <div className="dv__info">
          <h1>{model.name}</h1>
          <p className="lead">{model.maker}</p>
          <section className="pc-pickbox" data-testid="pc-pick-box">
            <div className="pc-pickbox-head">
              <strong>{title}</strong>
              {auto ? null : <small>{sub}</small>}
            </div>
            {auto ? (
              <p className="pc-pickbox-auto" data-testid="pc-pick-auto">
                {auto}
              </p>
            ) : null}
            {warn ? (
              <p className="notice accent" data-testid="pc-pick-warn">
                {warn}
              </p>
            ) : null}
            {canPick ? (
              <>
                {multiColor ? <span className="pc-flabel">Выберите цвет</span> : null}
                <div className="pc-pickbox-opts">
                  {(multiColor ? colors : [color || colors[0] || model.color || '']).map((c) => (
                    <button
                      key={c || 'default'}
                      type="button"
                      className={`btn ${!multiColor || c === color ? 'btn--primary' : 'btn--ghost'}`}
                      data-testid={multiColor ? 'pc-pick-opt' : 'door-set'}
                      onClick={() => {
                        onColorChange(c);
                        onSelect(c);
                      }}
                    >
                      {multiColor
                        ? [c, formatRub(model.price)].join(' · ')
                        : [pickLabel, formatRub(model.price)].filter(Boolean).join(' · ')}
                    </button>
                  ))}
                </div>
                <small className="pc-pickbox-note">
                  {multiColor
                    ? 'Размер из замера. Погонаж и фурнитура посчитаются в расчёте.'
                    : 'Погонаж и фурнитура посчитаются в расчёте.'}
                </small>
              </>
            ) : (
              <button type="button" className="btn btn--lg" data-testid="door-set" disabled>
                {pickLabel}
              </button>
            )}
          </section>
        </div>
      </div>
    </section>
  );
}