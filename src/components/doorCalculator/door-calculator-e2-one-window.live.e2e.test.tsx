/**
 * @vitest-environment node
 * Э-2 live: React в браузере (Vite), scrollHeight − innerHeight = 0, is-fit на шагах 1–2.
 */
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { chromium, type Browser, type Page } from 'playwright';
import react from '@vitejs/plugin-react';
import { createServer, type ViteDevServer } from 'vite';

const PW_ROOT = path.join(
  process.cwd(),
  'src/components/doorCalculator/playwright-one-window',
);

const VIEWPORTS = [
  { width: 1280, height: 720, label: '1280' },
  { width: 1386, height: 900, label: '1386' },
  { width: 1568, height: 900, label: '1568' },
] as const;

const WAIT_MS = 3000;

type LayoutReport = {
  pageScroll: number;
  hasIsFit: boolean;
  fitVar: string;
  hostHeight: string;
  wzInnerScroll: number;
  stageVisible: boolean;
  copyVisible: boolean;
};

async function readLayout(page: Page, step: 1 | 2): Promise<LayoutReport> {
  return page.evaluate((expectStep) => {
    const host = document.querySelector('.door-calc-one-window');
    const wz = document.querySelector(
      expectStep === 2 ? '.door-calc-one-window.is-fit .wz--2' : '.door-calc-one-window.is-fit .wz--1',
    ) as HTMLElement | null;
    const stage = document.querySelector('.stagebox') as HTMLElement | null;
    const copyBtn = [...document.querySelectorAll('button')].find((b) =>
      /Копировать проём/i.test(b.textContent ?? ''),
    );
    const hostBox = host?.getBoundingClientRect();
    const stageBox = stage?.getBoundingClientRect();
    const stageVisible =
      !!hostBox &&
      !!stageBox &&
      stageBox.top >= hostBox.top - 2 &&
      stageBox.bottom <= hostBox.bottom + 2;
    const copyVisible = !!copyBtn && copyBtn.getBoundingClientRect().height > 0;
    return {
      pageScroll: document.documentElement.scrollHeight - window.innerHeight,
      hasIsFit: host?.classList.contains('is-fit') ?? false,
      fitVar: host instanceof HTMLElement ? host.style.getPropertyValue('--fit') : '',
      hostHeight: host instanceof HTMLElement ? host.style.height : '',
      wzInnerScroll: wz ? Math.max(0, wz.scrollHeight - wz.clientHeight) : 0,
      stageVisible,
      copyVisible,
    };
  }, step);
}

async function goStep2(page: Page) {
  const next = page.getByRole('button', { name: /Далее: (замер|размеры)/i });
  await next.click();
  await page.waitForSelector('.wz--2');
}

describe('door calculator E-2 one window (live browser)', () => {
  let browser: Browser;
  let vite: ViteDevServer;
  let baseUrl: string;

  beforeAll(async () => {
    browser = await chromium.launch();
    vite = await createServer({
      root: PW_ROOT,
      plugins: [react()],
      resolve: {
        alias: {
          '@': path.resolve(process.cwd(), 'src'),
          'next/navigation': path.resolve(PW_ROOT, 'stubs/next-navigation.ts'),
          'next/link': path.resolve(PW_ROOT, 'stubs/next-link.tsx'),
          '@/lib/organization-door-quotes/api': path.resolve(
            PW_ROOT,
            'stubs/door-quotes-api.ts',
          ),
        },
      },
      server: { port: 0, strictPort: false },
    });
    await vite.listen();
    const url = vite.resolvedUrls?.local[0];
    if (!url) throw new Error('vite url missing');
    baseUrl = url;
  });

  afterAll(async () => {
    await browser?.close();
    await vite?.close();
  });

  for (const vp of VIEWPORTS) {
    it(`@${vp.label}×${vp.height} шаги 1–2: is-fit и pageScroll=0 после паузы и resize`, async () => {
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await page.waitForSelector('.door-calc-one-window');

      await page.waitForTimeout(WAIT_MS);
      const step1a = await readLayout(page, 1);
      expect(step1a.hasIsFit, `step1 is-fit @${vp.label}`).toBe(true);
      expect(step1a.fitVar, `step1 --fit @${vp.label}`).not.toBe('');
      expect(step1a.pageScroll, `step1 pageScroll @${vp.label}`).toBe(0);

      await goStep2(page);
      await page.waitForTimeout(WAIT_MS);
      const step2a = await readLayout(page, 2);
      expect(step2a.hasIsFit, `step2 is-fit @${vp.label}`).toBe(true);
      expect(step2a.pageScroll, `step2 pageScroll @${vp.label}`).toBe(0);
      expect(step2a.wzInnerScroll, `step2 inner scroll @${vp.label}`).toBe(0);

      if (vp.width === 1280 && vp.height === 720) {
        expect(step2a.stageVisible, 'stage in host @1280×720').toBe(true);
        expect(step2a.copyVisible, 'copy btn @1280×720').toBe(true);
      }

      await page.setViewportSize({ width: vp.width - 48, height: vp.height });
      await page.waitForTimeout(WAIT_MS);

      const step2b = await readLayout(page, 2);
      expect(step2b.hasIsFit, `step2 is-fit after resize @${vp.label}`).toBe(true);
      expect(step2b.pageScroll, `step2 pageScroll after resize @${vp.label}`).toBe(0);

      await page.getByTestId('wz-back').click();
      await page.waitForSelector('.wz--1');
      await page.waitForTimeout(WAIT_MS);
      const step1b = await readLayout(page, 1);
      expect(step1b.hasIsFit, `step1 is-fit after resize @${vp.label}`).toBe(true);
      expect(step1b.pageScroll, `step1 pageScroll after resize @${vp.label}`).toBe(0);

      // eslint-disable-next-line no-console -- приёмка: числа в отчёте CI
      console.log(`[e2-one-window ${vp.label}]`, {
        step1: step1a.pageScroll,
        step2: step2a.pageScroll,
        step2AfterResize: step2b.pageScroll,
        step1AfterResize: step1b.pageScroll,
        fit: step2a.fitVar,
      });

      await page.close();
    });
  }
});