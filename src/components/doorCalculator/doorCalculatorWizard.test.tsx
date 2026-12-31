import './door-calculator-vitest-mocks';
import { probeDoorQuotesMock } from './door-calculator-vitest-mocks';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as oneWindowFit from '@/lib/door-calculator/one-window-fit';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { newOpening } from '@/lib/doorCalculator/calc';
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from '@/lib/doorCalculator/wizardSession';
import {
  rememberDoorQuotesMineList,
  rememberDoorQuotesProbe,
  resetDoorQuotesLkPageMemoryForTests,
} from '@/lib/organization-door-quotes/lk-page-memory';
import { DoorCalculatorWizard } from './DoorCalculatorWizard';

function renderLkInCabinetShell(ui: ReactElement) {
  return render(
    <div>
      <main style={{ paddingBottom: 48 }}>{ui}</main>
      <footer style={{ height: 30, margin: 0, padding: 0, boxSizing: 'border-box' }} />
    </div>,
  );
}

describe('DoorCalculatorWizard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('повторный замер resize не снимает is-fit и inline-высоту с хоста', async () => {
    vi.spyOn(oneWindowFit, 'measureDoorCalcOneWindowFitHeight').mockReturnValue(600);
    vi.spyOn(oneWindowFit, 'measureDoorCalcReserveBelowHost').mockReturnValue(90);
    vi.spyOn(oneWindowFit, 'correctDoorCalcOneWindowFitHeight').mockImplementation(
      (_host, proposed) => proposed,
    );
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1386 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
    renderLkInCabinetShell(<DoorCalculatorWizard context="lk" />);
    const host = await waitFor(() => {
      const el = document.querySelector('.door-calc-one-window') as HTMLElement | null;
      if (!el?.classList.contains('is-fit')) throw new Error('waiting is-fit');
      return el;
    });
    expect(host.style.getPropertyValue('--fit')).not.toBe('');
    window.dispatchEvent(new Event('resize'));
    await waitFor(() => {
      expect(host.classList.contains('is-fit')).toBe(true);
      expect(host.style.getPropertyValue('--fit')).not.toBe('');
    });
  });

  it('на узком экране resize не схлопывает host и не сбрасывает scrollY', async () => {
    const collapseSpy = vi.spyOn(oneWindowFit, 'withDoorCalcHostCollapsedForMeasure');
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 440 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 760 });
    const tall = document.createElement('div');
    tall.style.height = '2400px';
    document.body.prepend(tall);
    renderLkInCabinetShell(<DoorCalculatorWizard context="lk" />);
    await waitFor(() => {
      expect(document.querySelector('.door-calc-one-window')).toBeTruthy();
    });
    window.scrollTo(0, 1175);
    const scrollBefore = document.documentElement.scrollTop;
    expect(scrollBefore).toBeGreaterThan(0);
    collapseSpy.mockClear();
    window.dispatchEvent(new Event('resize'));
    await waitFor(() => {
      expect(collapseSpy).not.toHaveBeenCalled();
    });
    expect(document.documentElement.scrollTop).toBe(scrollBefore);
    tall.remove();
  });

  it('shows step 1 opening count', () => {
    render(<DoorCalculatorWizard />);
    expect(screen.getByRole('heading', { name: /Сколько проёмов/i })).toBeInTheDocument();
    expect(document.querySelector('.count__n b')?.textContent).toBe('1');
  });

  it('navigates to step 2 and shows scene', async () => {
    const user = userEvent.setup();
    render(<DoorCalculatorWizard />);
    await user.click(screen.getByRole('button', { name: /Далее: размеры/i }));
    expect(screen.getByPlaceholderText('900')).toBeInTheDocument();
    expect(screen.getByTestId('door-scene')).toBeInTheDocument();
    expect(document.querySelector('.s2__top')).toBeTruthy();
    expect(document.querySelector('.s2__more')).toBeTruthy();
  });

  it('step 4 в кабинете на 1386px: «В просчёты» и «Клиенту» видимы, одно окно с вкладками', async () => {
    probeDoorQuotesMock.mockResolvedValue('allowed');
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1386 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
    resetDoorQuotesLkPageMemoryForTests();
    rememberDoorQuotesProbe('allowed');
    rememberDoorQuotesMineList({ items: [], canManageOrders: true });
    clearDoorWizardSession();
    const session: DoorWizardSessionPayload = {
      v: 1,
      openings: [{ ...newOpening(1), w: '900', h: '2100', depth: '250' }],
      step: 4,
      cur: 0,
      modelId: null,
      manual: { on: true, name: 'Модель', maker: '' },
      prices: {},
      pricesFor: '',
      disc: '',
      share: true,
      obj: { client: '', phone: '', address: '' },
      variants: [],
      vi: 0,
      calcMode: 'doors_only',
    };
    writeDoorWizardSession(session);
    renderLkInCabinetShell(<DoorCalculatorWizard context="lk" />);
    await waitFor(() => expect(screen.getByTestId('door-quote-save')).toBeInTheDocument());
    await waitFor(() =>
      expect(document.querySelector('.door-calc-one-window.is-fit')).toBeTruthy(),
    );
    expect(screen.getByTestId('res-tabs')).toBeInTheDocument();
    const quote = screen.getByTestId('door-quote-save');
    const clientBtn = screen.getByTestId('ch-client');
    expect(quote).toBeVisible();
    expect(clientBtn).toBeVisible();
    const bar = document.querySelector('#bar');
    expect(bar && getComputedStyle(bar).display).not.toBe('none');
  });

  it('step 2 в кабинете на широком экране: обёртка одного окна, без is-compact2', async () => {
    const user = userEvent.setup();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1386 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
    renderLkInCabinetShell(<DoorCalculatorWizard context="lk" />);
    await user.click(screen.getByRole('button', { name: /Далее: размеры/i }));
    expect(document.querySelector('.door-calc-one-window')).toBeTruthy();
    expect(document.querySelector('.door-wizard')?.classList.contains('is-compact2')).toBe(false);
  });

  it('lk breadcrumbs point to cabinet home', () => {
    render(<DoorCalculatorWizard context="lk" />);
    expect(screen.getByText('Калькулятор дверей')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Кабинет' })).toHaveAttribute('href', '/');
  });

  it('step 3 requires manual model when catalog empty', async () => {
    const user = userEvent.setup();
    render(<DoorCalculatorWizard />);
    await user.click(screen.getByRole('button', { name: /Далее: размеры/i }));
    await user.click(screen.getByRole('button', { name: /Далее:/i }));
    await screen.findByTestId('door-picker');
    expect(screen.getByTestId('door-catalog-empty')).toBeInTheDocument();
    await user.click(screen.getByTestId('pc-pick-cancel'));
    expect(screen.getByRole('heading', { name: /Двери по проёмам/i })).toBeInTheDocument();
    const calcBtn = await screen.findByTestId('door-wizard-bar-next');
    expect(calcBtn).toBeDisabled();
    await user.click(screen.getByText('Вне каталога'));
    expect(calcBtn).not.toBeDisabled();
  });
});