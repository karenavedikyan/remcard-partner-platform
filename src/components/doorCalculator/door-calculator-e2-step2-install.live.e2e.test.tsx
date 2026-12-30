/**
 * @vitest-environment node
 * Шаг 2 «Двери и установка» @ 1280×720: .wz прокручивается, сцена и «Копировать проём» внутри.
 */
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { chromium, type Browser } from 'playwright';
import react from '@vitejs/plugin-react';
import { createServer, type ViteDevServer } from 'vite';

const PW_ROOT = path.join(
  process.cwd(),
  'src/components/doorCalculator/playwright-one-window',
);

const WAIT_MS = 3000;

describe('door calculator step 2 install @1280×720', () => {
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

  it('wz overflow-y auto, сцена и «Копировать проём» внутри .wz, pageScroll=0', async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.waitForSelector('.door-calc-one-window');
    await page.getByRole('button', { name: /Двери и установка/i }).click();
    await page.getByRole('button', { name: /Далее: замер/i }).click();
    await page.waitForSelector('.wz--2 .install-card, .wz--2 .inst');
    await page.waitForTimeout(WAIT_MS);

    const report = await page.evaluate(() => {
      const wz = document.querySelector(
        '.door-calc-one-window.is-fit .wz--2',
      ) as HTMLElement | null;
      const stage = document.querySelector('.stagebox');
      const copy = [...document.querySelectorAll('button')].find((b) =>
        /Копировать проём/i.test(b.textContent ?? ''),
      );
      if (!wz) return null;
      const wzR = wz.getBoundingClientRect();
      const stageR = stage?.getBoundingClientRect();
      const copyR = copy?.getBoundingClientRect();
      const overflowY = getComputedStyle(wz).overflowY;
      return {
        overflowY,
        pageScroll: document.documentElement.scrollHeight - window.innerHeight,
        wzScroll: Math.max(0, wz.scrollHeight - wz.clientHeight),
        stageOk:
          !!stageR &&
          stageR.left >= wzR.left - 1 &&
          stageR.right <= wzR.right + 1,
        copyOk:
          !!copyR &&
          copyR.left >= wzR.left - 1 &&
          copyR.right <= wzR.right + 1,
      };
    });

    expect(report).toBeTruthy();
    if (!report) return;
    expect(report.overflowY).toBe('auto');
    expect(report.pageScroll).toBe(0);
    expect(report.stageOk).toBe(true);
    expect(report.copyOk).toBe(true);

    // eslint-disable-next-line no-console -- приёмка
    console.log('[e2-install 1280×720]', report);

    await page.close();
  });
});