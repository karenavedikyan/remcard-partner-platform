import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { DoorCatalogModel } from '@/lib/doorCalculator';
import { newOpening } from '@/lib/doorCalculator/calc';
import { DoorOpeningModelDetail } from './DoorOpeningModelDetail';

const modelNoSize: DoorCatalogModel = {
  id: 'no-fit',
  name: 'Узкая',
  maker: 'M',
  price: 5000,
  blades: [{ w: 700, from: 751, to: 850 }],
  section: 'inter',
};

describe('DoorOpeningModelDetail', () => {
  it('не даёт выбрать модель без размера под проём', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const opening = { ...newOpening(1), type: 'inter' as const, w: '1200', h: '2100' };

    render(
      <DoorOpeningModelDetail
        openings={[opening]}
        openingIndex={0}
        model={modelNoSize}
        color="Белый"
        onColorChange={() => {}}
        onBack={() => {}}
        onSelect={onSelect}
        formatRub={(n) => `${n} ₽`}
      />,
    );

    const btn = screen.getByTestId('door-set');
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent('Нет размера');
    expect(screen.getByTestId('pc-pick-warn')).toBeInTheDocument();

    await user.click(btn);
    expect(onSelect).not.toHaveBeenCalled();
  });
});