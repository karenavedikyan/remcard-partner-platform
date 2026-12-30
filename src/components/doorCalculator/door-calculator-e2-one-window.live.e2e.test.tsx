/**
 * @vitest-environment node
 * Э-2 live: React в браузере (Vite), pageScroll=0, .wz без внутренней прокрутки.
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
  { width: 1366, height: 768, label: '1366' },
  { width: 1440, height: 800, label: '1440' },
  { width: 1386, height: 900, label: '1386' },
] as const;

const WAIT_MS = 3000;

type LayoutReport = {
  pageScroll: number;
  wzInnerScroll: number;
  hasIsFit: boolean;
};

async function readLayout(page: Page, step: 1 | 2): Promise<LayoutReport> {
  return page.evaluate((expectStep) => {
    const wz = document.querySelector(
      expectStep === 2
        ? '.door-calc-one-window.is-fit .wz--2'
        : '.door-calc-one-window.is-fit .wz--1',
    ) as HTMLElement | null;
    const host = document.querySelector('.door-calc-one-window');
    return {
      pageScroll: document.documentElement.scrollHeight - window.innerHeight,
      wzInnerScroll: wz ? Math.max(0, wz.scrollHeight - wz.clientHeight) : 999,
      hasIsFit: host?.classList.contains('is-fit') ?? false,
    };
  }, step);
}

async function goStep2(page: Page) {
  await page.getByRole('button', { name: /Далее: (замер|размеры)/i }).click();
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
    it(`@${vp.label}×${vp.height} шаги 1–2: .wz overflow ≤1, pageScroll=0`, async () => {
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await page.waitForSelector('.door-calc-one-window');
      await page.waitForTimeout(WAIT_MS);

      const step1 = await readLayout(page, 1);
      expect(step1.hasIsFit).toBe(true);
      expect(step1.pageScroll).toBe(0);
      expect(step1.wzInnerScroll).toBeLessThanOrEqual(1);

      await goStep2(page);
      await page.waitForTimeout(WAIT_MS);
      const step2 = await readLayout(page, 2);
      expect(step2.hasIsFit).toBe(true);
      expect(step2.pageScroll).toBe(0);
      expect(step2.wzInnerScroll).toBeLessThanOrEqual(1);

      await page.setViewportSize({ width: vp.width - 40, height: vp.height });
      await page.waitForTimeout(WAIT_MS);
      const step2Sized = await readLayout(page, 2);
      expect(step2Sized.wzInnerScroll).toBeLessThanOrEqual(1);
      expect(step2Sized.pageScroll).toBe(0);

      // eslint-disable-next-line no-console -- приёмка: числа
      console.log(`[e2-wz ${vp.label}]`, {
        pageStep1: step1.pageScroll,
        wzStep1: step1.wzInnerScroll,
        pageStep2: step2.pageScroll,
        wzStep2: step2.wzInnerScroll,
        wzStep2Resize: step2Sized.wzInnerScroll,
        pageStep2Resize: step2Sized.pageScroll,
      });

      await page.close();
    });
  }
});