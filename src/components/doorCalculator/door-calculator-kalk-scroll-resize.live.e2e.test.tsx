/**
 * @vitest-environment node
 * pj: на узком экране resize не уносит scrollY вверх (без схлопывания host на замере).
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

const NARROW_VIEWPORTS = [
  { width: 440, height: 760, label: '440' },
  { width: 390, height: 844, label: '390' },
] as const;

const WIDE_VIEWPORT = { width: 1386, height: 900, label: '1386' } as const;

const WAIT_MS = 1500;

async function ensurePageScrollRoom(page: Page) {
  await page.evaluate(() => {
    if (!document.getElementById('pw-scroll-pad')) {
      const pad = document.createElement('div');
      pad.id = 'pw-scroll-pad';
      pad.style.height = '2200px';
      pad.style.pointerEvents = 'none';
      document.body.append(pad);
    }
  });
}

async function scrollPageDown(page: Page, targetY: number) {
  await ensurePageScrollRoom(page);
  await page.evaluate((y) => {
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo(0, Math.min(y, max));
  }, targetY);
}

async function assertScrollSurvivesResize(page: Page, step: 1 | 2 | 4) {
  await scrollPageDown(page, step === 1 ? 400 : step === 2 ? 500 : 350);
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(80);
  await page.setViewportSize({
    width: await page.evaluate(() => window.innerWidth),
    height: (await page.evaluate(() => window.innerHeight)) - 60,
  });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => window.scrollY);
  const maxScroll = await page.evaluate(
    () => document.documentElement.scrollHeight - window.innerHeight,
  );
  expect(after).toBeGreaterThanOrEqual(Math.min(before, maxScroll) - 2);
  expect(after).toBeGreaterThan(80);
}

async function goStep2(page: Page) {
  await page.getByRole('button', { name: /Далее: (замер|размеры)/i }).click();
  await page.waitForSelector('.wz--2');
  await page.waitForTimeout(WAIT_MS);
}

const STEP4_SESSION = {
  v: 1,
  openings: [{ i: 1, w: '900', h: '2100', depth: '250', room: 'Гостиная', blade: 0 }],
  step: 4,
  cur: 0,
  modelId: 'i1',
  manual: { on: false, name: '', maker: '' },
  prices: {
    blade: 9800,
    box: 1200,
    d100: 890,
    nal: 580,
    hinge: 210,
    handle: 1500,
    lock: 900,
    coupe: 3500,
  },
  pricesFor: 'i1',
  disc: '',
  share: true,
  obj: { client: 'Клиент', phone: '+7', address: 'Москва' },
  vi: 0,
  calcMode: 'doors_and_install',
  variants: [],
};

async function openStep4(
  page: Page,
  url: string,
  vp: (typeof NARROW_VIEWPORTS)[number],
) {
  await page.addInitScript((payload) => {
    localStorage.setItem('remcard.door-wizard.lk.v1', JSON.stringify(payload));
  }, STEP4_SESSION);
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.waitForSelector('.door-calc-one-window');
  await page.waitForTimeout(WAIT_MS);
}

describe('door calculator scroll on resize (live browser)', () => {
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

  for (const vp of NARROW_VIEWPORTS) {
    it(`@${vp.label}: шаги 1, 2, 4 — scrollY после resize`, async () => {
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await page.waitForSelector('.door-calc-one-window');
      await page.waitForTimeout(WAIT_MS);
      await assertScrollSurvivesResize(page, 1);
      await goStep2(page);
      await assertScrollSurvivesResize(page, 2);
      await page.close();

      const page4 = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      await openStep4(page4, baseUrl, vp);
      await assertScrollSurvivesResize(page4, 4);
      await page4.close();
    });
  }

  it(`@${WIDE_VIEWPORT.label}: one-window is-fit и pageScroll=0 на шаге 1`, async () => {
    const page = await browser.newPage({
      viewport: { width: WIDE_VIEWPORT.width, height: WIDE_VIEWPORT.height },
    });
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.waitForSelector('.door-calc-one-window.is-fit');
    await page.waitForTimeout(WAIT_MS);
    const layout = await page.evaluate(() => ({
      hasIsFit: document.querySelector('.door-calc-one-window')?.classList.contains('is-fit'),
      pageScroll: document.documentElement.scrollHeight - window.innerHeight,
    }));
    expect(layout.hasIsFit).toBe(true);
    expect(layout.pageScroll).toBe(0);
    await page.close();
  });
});