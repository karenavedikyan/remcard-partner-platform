import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import type { CalcRow, DoorCatalogModel } from '@/lib/doorCalculator';
import { newOpening } from '@/lib/doorCalculator/calc';
import { DoorSpecRow } from './DoorAccessorySpecRow';
import { DoorOpeningModelDetail } from './DoorOpeningModelDetail';

const multiColorModel: DoorCatalogModel = {
  id: 'mc',
  name: 'Дуо',
  maker: 'Тест',
  price: 12_000,
  color: 'Белый',
  colors: ['Белый', 'Дуб'],
  blades: [{ w: 800, from: 851, to: 940 }],
  section: 'inter',
};

describe('Э-5 UI — прототип', () => {
  it('полотно без размера: подпись в цене, в сумме «нет цены»', () => {
    const row: CalcRow = {
      k: 'blade|none|900',
      pk: 'blade',
      name: 'Полотно',
      q: 1,
      billable: false,
    };
    const { container } = render(
      <DoorSpecRow
        row={row}
        prices={{ blade: 8000 }}
        onPriceChange={vi.fn()}
        items={[]}
        onOpenPicker={vi.fn()}
        formatRub={(n) => `${n} ₽`}
      />,
    );

    expect(screen.getAllByText('нет нужного размера')).toHaveLength(1);
    expect(screen.getByTestId('blade-no-size-note')).toBeInTheDocument();
    expect(within(container.querySelector('.srow__s')!).getByText('нет цены')).toBeInTheDocument();
    expect(container.querySelector('input[data-pr="blade"]')).toBeNull();
  });

  it('выбор цвета в pc-pickbox: выбранный btn--primary, остальные btn--ghost', () => {
    const opening = {
      ...newOpening(1),
      type: 'inter' as const,
      w: '900',
      h: '2100',
    };

    render(
      <DoorOpeningModelDetail
        openings={[opening]}
        openingIndex={0}
        model={multiColorModel}
        color="Белый"
        onColorChange={() => {}}
        onBack={() => {}}
        onSelect={() => {}}
        formatRub={(n) => `${n} ₽`}
      />,
    );

    const opts = screen.getAllByTestId('pc-pick-opt');
    expect(opts).toHaveLength(2);
    const white = opts.find((el) => el.textContent?.includes('Белый'))!;
    const oak = opts.find((el) => el.textContent?.includes('Дуб'))!;
    expect(white.className).toMatch(/btn--primary/);
    expect(oak.className).toMatch(/btn--ghost/);
    expect(oak.className).not.toMatch(/btn--primary/);
  });
});