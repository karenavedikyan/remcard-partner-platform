'use client';

import {
  IcHardHat,
  IcShoppingCart,
  IcTrendingUp,
  IcUserRound,
} from '@/components/doorCalculator/DoorWizardIcons';
import type { DoorResultView } from '@/lib/doorCalculator/door-result-view';
import { DOOR_RESULT_VIEWS } from '@/lib/doorCalculator/door-result-view';
import type { ReactNode } from 'react';

const ICONS: Record<DoorResultView, ReactNode> = {
  client: <IcUserRound aria-hidden />,
  buy: <IcShoppingCart aria-hidden />,
  crew: <IcHardHat aria-hidden />,
  profit: <IcTrendingUp aria-hidden />,
};

type Props = {
  view: DoorResultView;
  onChange: (view: DoorResultView) => void;
  className?: string;
};

export function DoorResultViewToggle({ view, onChange, className }: Props) {
  return (
    <div
      className={className ?? 'ch-seg'}
      role="group"
      aria-label="Вид результата"
      data-testid="door-result-view-toggle"
    >
      {DOOR_RESULT_VIEWS.map((def) => (
        <button
          key={def.id}
          type="button"
          className={view === def.id ? 'is-on' : ''}
          data-testid={def.testId}
          aria-pressed={view === def.id}
          onClick={() => onChange(def.id)}
        >
          {ICONS[def.id]}
          <span>{def.label}</span>
        </button>
      ))}
    </div>
  );
}