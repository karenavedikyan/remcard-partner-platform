/**
 * @vitest-environment jsdom
 */
import "./door-calculator-vitest-mocks";
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement, type ReactNode } from 'react';
import type { DoorCatalogModel } from '@/lib/doorCalculator';
import { newOpening } from '@/lib/doorCalculator/calc';
import { clearDoorWizardSession, writeDoorWizardSession } from '@/lib/doorCalculator/wizardSession';
import { DoorCalculatorWizard } from './DoorCalculatorWizard';
import { DoorOfferPage } from './DoorOfferPage';
import { buildOfferPayload, encodeOfferPayload } from '@/lib/doorCalculator/offer';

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

const RATES = [
  { code: 'inst_swing', name: 'Установка распашной', unit: 'шт', price: 8000 },
] as const;

const model: DoorCatalogModel = {
  id: 'i1',
  name: 'Скандинавия',
  maker: 'Тандор',
  price: 9800,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: 'inter',
};

beforeEach(() => clearDoorWizardSession());
afterEach(() => cleanup());

describe('u3 fixes', () => {
  it('doors_only: Спецификация on screen', async () => {
    const user = userEvent.setup();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[model]}
        catalogLoad={{ status: 'ready' }}
        doorRates={[...RATES]}
        doorRatesLoad={{ status: 'ready' }}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Только двери' }));
    await user.click(screen.getByRole('button', { name: /Далее: размеры/i }));
    await user.click(screen.getByRole('button', { name: /Далее: модель/i }));
    await user.click(screen.getByRole('button', { name: /Скандинавия/i }));
    await user.click(screen.getByRole('button', { name: 'Рассчитать' }));
    expect(screen.getByRole('heading', { name: 'Спецификация' })).toBeTruthy();
  });

  it('doors_and_install: per-opening keeps goods except double leaf pair', async () => {
    const user = userEvent.setup();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[model]}
        catalogLoad={{ status: 'ready' }}
        doorRates={[...RATES]}
        doorRatesLoad={{ status: 'ready' }}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Двери и установка' }));
    await user.click(screen.getByRole('button', { name: /Далее: замер/i }));
    await user.click(screen.getByRole('button', { name: 'Двустворчатая' }));
    await user.clear(screen.getByLabelText(/Ширина/i));
    await user.type(screen.getByLabelText(/Ширина/i), '1400');
    await user.clear(screen.getByLabelText(/Высота/i));
    await user.type(screen.getByLabelText(/Высота/i), '2000');
    await user.clear(screen.getByLabelText(/Глубина/i));
    await user.type(screen.getByLabelText(/Глубина/i), '150');
    await user.click(screen.getByRole('button', { name: /Далее: модель/i }));
    await user.click(screen.getByRole('button', { name: /Скандинавия/i }));
    await user.click(screen.getByRole('button', { name: 'Рассчитать' }));
    expect(screen.getAllByText(/Коробка/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Полотна \d+ и \d+ мм/)).toBeNull();
  });

  it('services totals: only итого when pct 0', async () => {
    const user = userEvent.setup();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[model]}
        catalogLoad={{ status: 'ready' }}
        doorRates={[...RATES]}
        doorRatesLoad={{ status: 'ready' }}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Только установка' }));
    await user.click(screen.getByRole('button', { name: /Далее: замер/i }));
    await user.click(screen.getByRole('button', { name: /Далее: расчёт/i }));
    expect(screen.getByText('Итого услуги')).toBeTruthy();
    expect(screen.queryByText(/Услуги без скидки/)).toBeNull();
  });

  it('offer without services shows выгода when goods discount', async () => {
    const o = newOpening(1);
    o.w = '900';
    o.h = '2000';
    const payload = buildOfferPayload(
      [o],
      model,
      { blade: 10_000 },
      10,
      true,
      { client: '', phone: '', address: '' },
    );
    const hash = encodeOfferPayload(payload);
    window.location.hash = `#${hash}`;
    render(<DoorOfferPage context="lk" />);
    expect(await screen.findByText('Ваша выгода')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Спецификация' })).toBeTruthy();
  });

  it('restored custom lines get new ids', async () => {
    writeDoorWizardSession({
      v: 1,
      openings: [newOpening(1)],
      step: 4,
      cur: 0,
      modelId: null,
      manual: { on: false, name: '', maker: '' },
      prices: {},
      pricesFor: null,
      disc: '',
      share: true,
      obj: { client: '', phone: '', address: '' },
      variants: [],
      vi: 0,
      calcMode: 'install_only',
      services: {
        addons: { measure: false, trip: false, lift: false, liftFloors: 1 },
        customLines: [{ id: 'c3', name: 'Тест', qty: 1 }],
        priceOverrides: {},
        priceTouched: [],
        adjMode: 'discount',
        adjPct: '',
        adjShowSeparate: true,
      },
    });
    const user = userEvent.setup();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[model]}
        catalogLoad={{ status: 'ready' }}
        doorRates={[...RATES]}
        doorRatesLoad={{ status: 'ready' }}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Своя строка' }));
    const rows = screen.getAllByPlaceholderText('Название работы');
    expect(rows.length).toBe(2);
  });
});

describe('предложение «Только установка»', () => {
  it('показывает сумму услуг в итогах, скрытая дверь без наличника и добора', async () => {
    const o = newOpening(1);
    o.interKind = 'hidden';
    o.w = '900';
    o.h = '2000';
    o.depth = '120';
    const payload = buildOfferPayload(
      [o],
      null,
      {},
      0,
      true,
      { client: '', phone: '', address: '' },
      undefined,
      false,
      true,
      [{ code: 'inst_hidden', name: 'Установка скрытой', unit: 'проём', price: 8000 }],
      {
        addons: { measure: false, trip: false, lift: false, liftFloors: 1 },
        customLines: [],
        overrides: {},
        adjMode: 'discount',
        adjPct: 0,
        adjShowSeparate: true,
      },
    );
    expect(payload.per[0]!.lines.join()).not.toMatch(/Наличник|Добор/);
    window.location.hash = encodeOfferPayload(payload);
    const { container } = render(createElement(DoorOfferPage));
    await screen.findByText('Услуги', { selector: '.tot span' });
    expect(container.querySelector('.tot .big')?.textContent?.replace(/\s/g, '')).toBe('Итого8000₽');
    window.location.hash = '';
  });
});
