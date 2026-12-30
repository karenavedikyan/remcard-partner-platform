'use client';

import type { ReactNode } from 'react';
import { IcLock } from '@/components/doorCalculator/DoorWizardIcons';
import type { DoorProfitReadiness } from '@/lib/doorCalculator/door-profit';

type Props = {
  readiness: DoorProfitReadiness;
  formatRub: (n: number) => string;
};

export function DoorProfitResultCard({ readiness, formatRub }: Props) {
  if (!readiness.ready) {
    return (
      <section className="card ch-empty" data-testid="door-profit-card">
        <p className="muted" data-testid="door-profit-missing">
          Чтобы увидеть прибыль, укажите {readiness.missing.join(' и ')}.
        </p>
      </section>
    );
  }
  const { snapshot: m } = readiness;
  const row = (label: string, value: ReactNode, extraClass = '') => (
    <div className={`ch-pr${extraClass ? ` ${extraClass}` : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
  const profitClass = `is-main${m.profit < 0 ? ' is-neg' : ''}`;
  return (
    <>
      <section className="card ch-profit" data-testid="ch-profit">
        {row('Клиент платит', formatRub(m.clientTotal))}
        {row('Закупка материалов', `− ${formatRub(m.buyTotal)}`)}
        {row('Оплата монтажникам', `− ${formatRub(m.crewTotal)}`)}
        <div className={`ch-pr ${profitClass}`}>
          <span>Ваша прибыль</span>
          <strong data-testid="door-profit-value">
            {formatRub(m.profit)} <em data-testid="door-profit-pct">{m.pct} %</em>
          </strong>
        </div>
      </section>
      <p className="ch-hint" data-testid="door-profit-hint">
        <IcLock className="i" aria-hidden />
        <span>
          Закупку, оплату монтажникам и прибыль видите только вы. Клиенту и коллеге они не
          передаются.
        </span>
      </p>
    </>
  );
}