'use client';

import {
  doorPickerSubtitle,
  doorPickerTitle,
  modelColorOptions,
  openingDisplayName,
} from '@/lib/doorCalculator/door-opening-pick';
import type { DoorCatalogModel, DoorOpening } from '@/lib/doorCalculator';
import { DoorModelThumb } from './DoorMini';
import { IcChevronLeft } from './DoorWizardIcons';

export function DoorOpeningModelDetail({
  opening,
  openingIndex,
  model,
  color,
  onColorChange,
  onBack,
  onSelect,
  formatRub,
}: {
  opening: DoorOpening;
  openingIndex: number;
  model: DoorCatalogModel;
  color: string;
  onColorChange: (color: string) => void;
  onBack: () => void;
  onSelect: () => void;
  formatRub: (n: number) => string;
}) {
  const colors = modelColorOptions(model);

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
          <p className="dv__for muted">{doorPickerTitle(opening, openingIndex)}</p>
          <p className="muted">{doorPickerSubtitle(opening)}</p>
          {colors.length > 1 ? (
            <div className="fld">
              <span className="fld__l">Цвет</span>
              <div className="opts">
                {colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`opt${c === color ? ' is-on' : ''}`}
                    onClick={() => onColorChange(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <div className="dv__price">
            <b data-testid="door-price">от {formatRub(model.price)}</b>
            <small>Размер из замера проёма «{openingDisplayName(opening, openingIndex)}»</small>
          </div>
          <button
            type="button"
            className="btn btn--primary btn--lg"
            data-testid="door-set"
            onClick={onSelect}
          >
            Выбрать эту дверь
          </button>
        </div>
      </div>
    </section>
  );
}