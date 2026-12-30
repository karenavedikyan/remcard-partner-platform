/**
 * @vitest-environment jsdom
 * У-3: услуги в расчёте и предложении.
 */
import "./door-calculator-vitest-mocks";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { chromium, type Browser, type Page } from 'playwright';
import { createElement, type ReactNode } from 'react';
import type { DoorCatalogModel } from '@/lib/doorCalculator';
import { buildOfferPayload } from '@/lib/doorCalculator/offer';
import { clearDoorWizardSession } from '@/lib/doorCalculator/wizardSession';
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

const MOCK_RATES = [
  { code: 'inst_swing', name: 'Установка распашной', unit: 'шт', price: 10_000 },
  { code: 'inst_double', name: 'Установка двустворчатой', unit: 'шт', price: 12_000 },
  { code: 'inst_slide', name: 'Установка купе', unit: 'шт', price: 11_000 },
  { code: 'inst_hidden', name: 'Установка скрытой', unit: 'шт', price: 13_000 },
  { code: 'inst_entry', name: 'Установка входной', unit: 'шт', price: 9_000 },
  { code: 'portal', name: 'Портал', unit: 'шт', price: 8_000 },
  { code: 'dobor', name: 'Добор', unit: 'шт', price: 1_500 },
  { code: 'nal', name: 'Наличник', unit: 'шт', price: 500 },
  { code: 'hinge', name: 'Петли', unit: 'дверь', price: 800 },
  { code: 'lock', name: 'Замок', unit: 'дверь', price: 600 },
  { code: 'handle', name: 'Ручка', unit: 'дверь', price: 400 },
  { code: 'measure', name: 'Замер', unit: 'выезд', price: 2_000 },
] as const;

const model: DoorCatalogModel = {
  id: 'i1',
  name: 'Скандинавия',
  maker: 'Тандор',
  price: 9800,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: 'inter',
};

const VIEWPORTS = [
  { width: 390, height: 844, label: '390' },
  { width: 1386, height: 719, label: '1386' },
] as const;

const THEMES = ['light', 'dark'] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), 'src/app/globals.css'), 'utf8');
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), 'src/components/doorCalculator/door-wizard.css'),
  'utf8',
);

function pageHtml(inner: string, theme: 'light' | 'dark'): string {
  const themeAttr = theme === 'dark' ? ' data-theme="dark"' : '';
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style></head>
<body>${inner}</body></html>`;
}

async function assertNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(overflow.doc).toBeLessThanOrEqual(overflow.inner + 2);
}

describe('door calculator u3 services', () => {
  beforeEach(() => clearDoorWizardSession());
  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
  });

  it('doors_only unchanged — no services card', async () => {
    const user = userEvent.setup();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[model]}
        catalogLoad={{ status: 'ready' }}
        doorRates={[...MOCK_RATES]}
        doorRatesLoad={{ status: 'ready' }}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Только двери' }));
    await user.click(screen.getByRole('button', { name: /Далее: размеры/i }));
    await user.click(screen.getByRole('button', { name: /Далее: модель/i }));
    await user.click(screen.getByTestId(`pc-pick-${model.id}`));
    expect(screen.queryByTestId('door-services-card')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Спецификация' })).toBeTruthy();
  });

  it('offer total matches screen total with tall opening', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[model]}
        catalogLoad={{ status: 'ready' }}
        doorRates={[...MOCK_RATES]}
        doorRatesLoad={{ status: 'ready' }}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Двери и установка' }));
    await user.click(screen.getByRole('button', { name: /Далее: замер/i }));
    await user.clear(screen.getByLabelText(/Ширина/i));
    await user.type(screen.getByLabelText(/Ширина/i), '900');
    await user.clear(screen.getByLabelText(/Высота/i));
    await user.type(screen.getByLabelText(/Высота/i), '2120');
    await user.clear(screen.getByLabelText(/Глубина/i));
    await user.type(screen.getByLabelText(/Глубина/i), '150');
    await user.click(screen.getByRole('button', { name: /Далее: модель/i }));
    await user.click(screen.getByTestId(`pc-pick-${model.id}`));
    await waitFor(() => expect(screen.getByTestId('door-services-card')).toBeTruthy());
    const grand = screen.getByText('Итого').parentElement?.querySelector('.sumc__total');
    expect(grand?.textContent).toMatch(/\d/);
    const screenTotal = grand?.textContent?.replace(/\s/g, '') ?? '';
    const tab = { location: { href: '' }, opener: null };
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
    await user.click(container.querySelector('[data-testid="ch-client"]') as HTMLElement);
    await user.click(screen.getByTestId('ch-offer-view'));
    openSpy.mockRestore();
    const href = tab.location.href;
    expect(href).toContain('doors-calculator/offer');
    const hash = href.split('#')[1] ?? '';
    const payload = JSON.parse(
      decodeURIComponent(escape(atob(hash))),
    ) as ReturnType<typeof buildOfferPayload>;
    expect(payload.grandTotal).toBeGreaterThan(0);
    const formatted = `${Math.round(payload.grandTotal ?? 0).toLocaleString('ru-RU')} ₽`.replace(
      /\s/g,
      '',
    );
    expect(screenTotal).toContain(formatted.replace('₽', '').replace(/\u00a0/g, ''));
  });
});

describe('door calculator u3 services responsive', () => {
  let browser: Browser;
  let tmpDir: string;

  beforeEach(() => clearDoorWizardSession());
  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
  });

  beforeAll(async () => {
    browser = await chromium.launch();
    tmpDir = mkdtempSync(path.join(os.tmpdir(), 'door-u3-'));
    mkdirSync(tmpDir, { recursive: true });
  });

  afterAll(async () => {
    await browser.close();
    rmSync(tmpDir, { recursive: true, force: true });
  });

  for (const theme of THEMES) {
    for (const vp of VIEWPORTS) {
      it(`@${vp.label}px ${theme}: four inter kinds overflow`, async () => {
        const kinds = [
          { btn: 'Распашная', rate: 'inst_swing' },
          { btn: 'Двустворчатая', rate: 'inst_double' },
          { btn: 'Купе', rate: 'inst_slide' },
          { btn: 'Скрытая', rate: 'inst_hidden' },
        ] as const;
        for (const kind of kinds) {
          clearDoorWizardSession();
          const { unmount } = render(
            <DoorCalculatorWizard
              context="lk"
              catalog={[model]}
              catalogLoad={{ status: 'ready' }}
              doorRates={[...MOCK_RATES]}
              doorRatesLoad={{ status: 'ready' }}
            />,
          );
          const user = userEvent.setup();
          await user.click(screen.getByRole('button', { name: 'Только установка' }));
          await user.click(screen.getByRole('button', { name: /Далее: замер/i }));
          await user.click(screen.getByRole('button', { name: kind.btn }));
          await user.clear(screen.getByLabelText(/Ширина/i));
          await user.type(screen.getByLabelText(/Ширина/i), '900');
          await user.clear(screen.getByLabelText(/Высота/i));
          await user.type(screen.getByLabelText(/Высота/i), '2120');
          await user.clear(screen.getByLabelText(/Глубина/i));
          await user.type(screen.getByLabelText(/Глубина/i), '150');
          await user.click(screen.getByRole('button', { name: /Далее: расчёт/i }));
          const html = pageHtml(
            document.querySelector('[data-testid="door-calculator-wizard"]')!.outerHTML,
            theme,
          );
          const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
          await page.setContent(html);
          await assertNoHorizontalOverflow(page);
          await page.close();
          unmount();
        }
      });
    }
  }
});