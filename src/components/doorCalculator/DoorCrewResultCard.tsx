'use client';

import { IcCopy } from '@/components/doorCalculator/DoorWizardIcons';
import type { DoorCrewLine } from '@/lib/doorCalculator/door-crew';
import { formatDoorCrewQty } from '@/lib/doorCalculator/door-crew';
import { doorCrewTotals } from '@/lib/doorCalculator/door-crew';

type Props = {
  lines: DoorCrewLine[];
  rooms: string[];
  draftByKey: Record<string, string>;
  onDraftChange: (draftKey: string, value: string) => void;
  formatRub: (n: number) => string;
  onCopyTask?: () => void;
};

function fieldValue(draftKey: string, draftByKey: Record<string, string>): string {
  if (Object.prototype.hasOwnProperty.call(draftByKey, draftKey)) {
    return draftByKey[draftKey] ?? '';
  }
  return '';
}

export function DoorCrewResultCard({
  lines,
  rooms,
  draftByKey,
  onDraftChange,
  formatRub,
  onCopyTask,
}: Props) {
  const totals = doorCrewTotals(lines);

  if (!lines.length) {
    return (
      <section className="card ch-empty" data-testid="door-crew-card">
        <p className="muted">В этом расчёте нет работ.</p>
      </section>
    );
  }

  return (
    <section className="card" data-testid="door-crew-card">
      {rooms.length ? (
        <div className="ch-notes">
          <strong>Помещения</strong>
          {rooms.map((r) => (
            <p key={r}>{r}</p>
          ))}
        </div>
      ) : null}
      <div className="ch-tbl" data-testid="ch-tbl-crew">
        <div className="ch-tr ch-tr--h">
          <span>Работа</span>
          <span>Объём</span>
          <span>Оплата за ед.</span>
          <span>Сумма</span>
        </div>
        {lines.map((line) => (
          <div key={line.draftKey} className="ch-tr" data-testid={`door-crew-row-${line.k}`}>
            <strong>{line.name}</strong>
            <span data-testid="door-crew-qty">{formatDoorCrewQty(line.qty, line.unit)}</span>
            <label>
              <span className="sr-only">Оплата за ед., {line.name}</span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step={10}
                data-testid="door-crew-unit"
                value={fieldValue(line.draftKey, draftByKey)}
                onChange={(e) => onDraftChange(line.draftKey, e.target.value)}
              />
              <i>₽</i>
            </label>
            <b data-testid="door-crew-line-sum">
              {line.lineSum == null ? '—' : formatRub(line.lineSum)}
            </b>
          </div>
        ))}
        <div className="ch-tr ch-tr--f">
          <span>Монтажникам итого</span>
          <strong data-testid="door-crew-total" data-ch-total="crew">
            {formatRub(totals.total)}
          </strong>
        </div>
      </div>
      {onCopyTask ? (
        <div className="ch-tools">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            data-testid="door-crew-copy"
            onClick={onCopyTask}
          >
            <IcCopy className="i" /> <span>Скопировать задание</span>
          </button>
        </div>
      ) : null}
    </section>
  );
}