import './door-calculator-vitest-mocks';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createElement, type ReactNode } from 'react';
import type { DoorCatalogModel } from '@/lib/doorCalculator';
import { DoorCalculatorWizard } from './DoorCalculatorWizard';

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: ReactNode;
    [key: string]: unknown;
  }) => createElement('a', { href, ...rest }, children),
}));

const interModel: DoorCatalogModel = {
  id: 'inter-x',
  name: 'Межкомнатная Тест',
  maker: 'A',
  color: 'Белый',
  colors: ['Белый'],
  price: 11_000,
  blades: [{ w: 800, from: 750, to: 850 }],
  section: 'inter',
};

const entryModel: DoorCatalogModel = {
  id: 'entry-x',
  name: 'Входная Тест',
  maker: 'B',
  color: 'Серый',
  colors: ['Серый'],
  price: 22_000,
  blades: [{ w: 900, from: 880, to: 960 }],
  section: 'entry',
};

describe('DoorCalculatorWizard — входная и межкомнатная отдельно', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('выбирает модели по группам и показывает обе цены в расчёте', async () => {
    const user = userEvent.setup();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[interModel, entryModel]}
        catalogLoad={{ status: 'ready' }}
      />,
    );

    await user.click(screen.getByRole('button', { name: '2' }));
    await user.click(screen.getByRole('button', { name: /Далее: размеры/i }));

    await user.clear(screen.getByPlaceholderText('900'));
    await user.type(screen.getByPlaceholderText('900'), '800');
    await user.click(screen.getByRole('button', { name: /Далее: проём 2/i }));

    await user.click(screen.getByRole('button', { name: /Входная/i }));
    const w2 = screen.getByPlaceholderText('900');
    await user.clear(w2);
    await user.type(w2, '900');
    await user.click(screen.getByRole('button', { name: /Далее: модель/i }));

    expect(screen.getByTestId('door-picker')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/Межкомнатные двери/i);
    await user.click(screen.getByTestId(`pc-pick-${interModel.id}`));

    expect(await screen.findByTestId('door-picker')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/Входные двери/i);
    await user.click(screen.getByTestId(`pc-pick-${entryModel.id}`));

    expect(screen.getByText('Межкомнатная Тест')).toBeInTheDocument();
    expect(screen.getByText('Входная Тест')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Рассчитать/i }));

    expect(screen.getByText(/Полотно 800/i)).toBeInTheDocument();
    expect(screen.getByText(/Входная Тест/i)).toBeInTheDocument();
    const nums = document.body.textContent ?? '';
    expect(nums).toMatch(/11[\s\u00a0]?000/);
    expect(nums).toMatch(/22[\s\u00a0]?000/);
  });
});