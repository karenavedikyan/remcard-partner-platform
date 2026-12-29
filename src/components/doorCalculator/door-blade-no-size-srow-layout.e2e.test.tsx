/**
 * @vitest-environment jsdom
 * Playwright: строка полотна без размера в спецификации @ 390 / 1386.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cleanup, render } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { chromium, type Browser } from 'playwright';
import type { CalcRow } from '@/lib/doorCalculator';
import { DoorSpecRow } from './DoorAccessorySpecRow';

const VIEWPORTS = [
  { width: 390, height: 844, label: '390' },
  { width: 1386, height: 900, label: '1386' },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), 'src/app/globals.css'), 'utf8');
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), 'src/components/doorCalculator/door-wizard.css'),
  'utf8',
);

const bladeRow: CalcRow = {
  k: 'blade|none|900',
  pk: 'blade',
  name: 'Полотно',
  q: 2,
  billable: false,
};

function pageHtml(inner: string): string {
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style></head>
<body>${inner}</body></html>`;
}

function mountSpecRowHtml(): string {
  cleanup();
  const { container } = render(
    <div className="door-wizard" data-testid="blade-nosize-spec-fixture">
      <div className="card">
        <div className="shead">
          <span>Позиция</span>
          <span>Цена за шт.</span>
          <span>Сумма</span>
        </div>
        <DoorSpecRow
          row={bladeRow}
          prices={{ blade: 8000 }}
          onPriceChange={() => {}}
          items={[]}
          onOpenPicker={() => {}}
          formatRub={(n) => `${n} ₽`}
        />
      </div>
    </div>,
  );
  const root = container.querySelector('[data-testid="blade-nosize-spec-fixture"]');
  if (!root) throw new Error('fixture missing');
  return root.outerHTML;
}

type Box = { x: number; y: number; width: number; height: number };

describe('door blade no-size spec row layout (Playwright)', () => {
  let browser: Browser;
  let artifactDir = '';

  beforeAll(async () => {
    artifactDir = mkdtempSync(path.join(os.tmpdir(), 'door-blade-nosize-srow-'));
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    rmSync(artifactDir, { recursive: true, force: true });
  });

  afterEach(() => {
    cleanup();
  });

  for (const vp of VIEWPORTS) {
    it(`плашка «нет цены» в строке с «Полотно», подпись ниже ${vp.label}px`, async () => {
      const inner = mountSpecRowHtml();
      const file = path.join(artifactDir, `blade-nosize-srow-${vp.label}.html`);
      writeFileSync(file, pageHtml(inner));

      const page = await browser.newPage();
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`file://${file}`);

      const layout = await page.evaluate(() => {
        const row = document.querySelector('.srow[data-rk="blade|none|900"]')!;
        const name = row.querySelector('.srow__n')!.getBoundingClientRect();
        const pill = row.querySelector('.srow__s .pill')!.getBoundingClientRect();
        const hint = row.querySelector('[data-testid="blade-no-size-note"]')!.getBoundingClientRect();
        const sumHead = document.querySelector('.shead span:last-child')!.getBoundingClientRect();
        const box = (r: DOMRect): Box => ({
          x: Math.round(r.x * 100) / 100,
          y: Math.round(r.y * 100) / 100,
          width: Math.round(r.width * 100) / 100,
          height: Math.round(r.height * 100) / 100,
        });
        return {
          name: box(name),
          pill: box(pill),
          hint: box(hint),
          sumHead: box(sumHead),
          pillRight: Math.round((pill.right) * 100) / 100,
          sumHeadRight: Math.round(sumHead.right * 100) / 100,
        };
      });

      // eslint-disable-next-line no-console -- координаты для приёмки
      console.log(`[blade-nosize-srow ${vp.label}px]`, JSON.stringify(layout, null, 2));

      expect(layout.pill.y).toBeGreaterThanOrEqual(layout.name.y - 1);
      expect(layout.pill.y).toBeLessThan(layout.hint.y - 2);
      expect(Math.abs(layout.pillRight - layout.sumHeadRight)).toBeLessThan(4);

      await page.close();
    });
  }
});