#!/usr/bin/env node
/**
 * Chromium layout proof: desktop lite header settings must expose search/tips (not 0×0).
 * Run: node docs/ui-v2/prototype/tests/navigator-lite-header-chromium.mjs
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');
const vendorDir = path.join(os.tmpdir(), 'rc-nav-proto-chromium');
const vendorPkg = path.join(vendorDir, 'package.json');

function ensurePuppeteer() {
  const mod = path.join(vendorDir, 'node_modules', 'puppeteer-core');
  if (!fs.existsSync(mod)) {
    fs.mkdirSync(vendorDir, { recursive: true });
    if (!fs.existsSync(vendorPkg)) {
      fs.writeFileSync(vendorPkg, JSON.stringify({ name: 'rc-nav-chromium-vendor', private: true }));
    }
    const r = spawnSync('npm', ['install', 'puppeteer-core@25.16.0', '--omit=dev'], { cwd: vendorDir, stdio: 'pipe' });
    if (r.status !== 0) {
      console.error(r.stderr?.toString() || r.stdout?.toString());
      process.exit(1);
    }
  }
  return createRequire(vendorPkg)('puppeteer-core');
}

function contentType(file) {
  if (file.endsWith('.js')) return 'application/javascript; charset=utf-8';
  if (file.endsWith('.css')) return 'text/css; charset=utf-8';
  if (file.endsWith('.html')) return 'text/html; charset=utf-8';
  if (file.endsWith('.mjs')) return 'application/javascript; charset=utf-8';
  if (file.endsWith('.json')) return 'application/json; charset=utf-8';
  if (file.endsWith('.svg')) return 'image/svg+xml';
  return 'application/octet-stream';
}

function serveProto(port) {
  const server = createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const rel = urlPath === '/' ? '/index.html' : urlPath;
    const file = path.join(protoDir, rel.replace(/^\//, ''));
    if (!file.startsWith(protoDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType(file) });
    res.end(fs.readFileSync(file));
  });
  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

async function seedProject(page) {
  await page.evaluate(() => {
    const loc = window.RCNavTest.defaultLocality();
    const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: loc });
    window.RC.state.activeProjectId = p.id;
    window.RC.renderApp();
    document.dispatchEvent(new CustomEvent('rc:rendered', { detail: { path: '/navigator' } }));
  });
}

async function boxVisible(page, selector, label) {
  const el = await page.waitForSelector(selector, { timeout: 12000 });
  const box = await el.boundingBox();
  assert.ok(box && box.width > 20 && box.height > 20, `${label}: bbox ${JSON.stringify(box)}`);
  const vis = await page.evaluate((node) => {
    const fn = node.checkVisibility?.bind(node);
    return fn ? fn({ checkOpacity: true, checkVisibilityCSS: true }) : node.offsetParent !== null;
  }, el);
  assert.equal(vis, true, `${label}: checkVisibility`);
  return el;
}

function resolveChrome() {
  const env = process.env.CHROME_PATH || process.env.PUPPETEER_EXECUTABLE_PATH;
  if (env && fs.existsSync(env)) return env;
  const candidates = [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
    '/usr/local/bin/google-chrome',
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

const chromePath = resolveChrome();
if (!chromePath) {
  console.error('navigator-lite-header-chromium: set CHROME_PATH to a Chrome/Chromium binary');
  process.exit(1);
}
const puppeteer = ensurePuppeteer();
const port = 18765 + Math.floor(Math.random() * 500);
const server = await serveProto(port);
const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

const assertTopCompact = async (page, viewportW, label) => {
  const m = await page.evaluate(() => {
    const top = document.querySelector('.lite__top');
    const actions = document.querySelector('.lite__actions');
    if (!top || !actions) return null;
    const tr = top.getBoundingClientRect();
    const ar = actions.getBoundingClientRect();
    const vw = window.innerWidth;
    return { topH: tr.height, actionsH: ar.height, vw };
  });
  assert.ok(m, `${label}: top metrics`);
  const topCap = viewportW >= 1200 ? 120 : 140;
  assert.ok(m.topH <= topCap, `${label}: lite__top height ${m.topH}px (cap ${topCap})`);
  assert.ok(m.topH < 200, `${label}: lite__top not blown out (was 264px regression)`);
};

try {
  const desktop = await browser.newPage();
  await desktop.setViewport({ width: 900, height: 800 });
  await desktop.evaluateOnNewDocument(() => {
    window.RC_TEST = true;
  });
  await desktop.goto(`http://127.0.0.1:${port}/#/navigator`, { waitUntil: 'networkidle0', timeout: 30000 });
  await desktop.waitForFunction(() => window.RCNav && window.RCNavTest?.syncLiteHeaderSettingsOpen, { timeout: 20000 });
  await seedProject(desktop);
  const openDesktop = await desktop.$eval('[data-testid="lite-header-settings"]', (el) => el.open);
  assert.equal(openDesktop, true, 'desktop: details open');
  await boxVisible(desktop, '[data-n="search"]', 'desktop-search');
  await boxVisible(desktop, '[data-n="menu"]', 'desktop-menu');
  const noTips = await desktop.$('[data-n="lite-tips"]');
  assert.equal(noTips, null, 'desktop: no header tips control');
  await assertTopCompact(desktop, 900, 'desktop-900');

  const assertTitleCompact = async (page, label) => {
    const m = await page.evaluate(() => {
      const t = document.querySelector('.lite__title');
      const h = document.querySelector('.lite__title h2');
      if (!t || !h) return null;
      const tr = t.getBoundingClientRect();
      const hr = h.getBoundingClientRect();
      return { titleH: tr.height, h2Bottom: hr.bottom, top: tr.top };
    });
    assert.ok(m, `${label}: title metrics`);
    const excess = m.titleH - (m.h2Bottom - m.top);
    assert.ok(excess < 48, `${label}: title not stretched (excess ${excess}px, total ${m.titleH}px)`);
  };

  const assertOpenSettingsPanel = async (page, viewportW, label) => {
    await page.setViewport({ width: viewportW, height: 812 });
    await page.evaluate(() => window.RCNavTest.syncLiteHeaderSettingsOpen(document));
    const gear = await page.waitForSelector('[data-testid="lite-settings-gear"]', { timeout: 10000 });
    const gearBox = await gear.boundingBox();
    assert.ok(gearBox && gearBox.width >= 40 && gearBox.height >= 40, `${label}: gear 44px`);
    const labelAttr = await page.$eval('[data-testid="lite-settings-gear"]', (el) => el.getAttribute('aria-label') || '');
    assert.match(labelAttr, /Настройки/, `${label}: gear aria-label`);
    const actionsText = await page.$eval('.lite-actions-btn', (el) => el.textContent || '');
    assert.match(actionsText, /Действия/, `${label}: actions labelled`);
    const toolsText = await page.$eval('.lite-tools-btn', (el) => el.textContent || '');
    assert.match(toolsText, /Инструменты/, `${label}: tools labelled`);
    await gear.click();
    await page.waitForSelector('.lite__actions-settings[open] .lite__actions-bundle', { timeout: 5000 });
    const dims = await page.evaluate(() => {
      const actions = document.querySelector('.lite__actions');
      const bundle = document.querySelector('.lite__actions-settings[open] .lite__actions-bundle');
      const grid = document.querySelector('.lite .navpage.lite__grid');
      const main = document.querySelector('.lite .navpage__main');
      if (!actions || !bundle || !grid || !main) return null;
      const ar = actions.getBoundingClientRect();
      const br = bundle.getBoundingClientRect();
      const gr = grid.getBoundingClientRect();
      const mr = main.getBoundingClientRect();
      return { bundleW: br.width, actionsW: ar.width, gridGap: mr.top - gr.top };
    });
    assert.ok(dims, `${label}: layout metrics`);
    assert.ok(dims.bundleW >= viewportW * 0.82, `${label}: bundle width ${dims.bundleW} at ${viewportW}`);
    assert.ok(dims.bundleW >= dims.actionsW * 0.92, `${label}: bundle vs actions ${dims.bundleW}/${dims.actionsW}`);
    assert.ok(dims.gridGap < 12, `${label}: no phantom grid gap (${dims.gridGap}px)`);
    await boxVisible(page, '[data-n="search"]', `${label}-search`);
    await boxVisible(page, '[data-n="menu"]', `${label}-menu`);
  };

  const mobile = await browser.newPage();
  await mobile.evaluateOnNewDocument(() => {
    window.RC_TEST = true;
  });
  await mobile.goto(`http://127.0.0.1:${port}/#/navigator`, { waitUntil: 'networkidle0', timeout: 30000 });
  await mobile.waitForFunction(() => window.RCNav && window.RCNavTest?.syncLiteHeaderSettingsOpen, { timeout: 20000 });
  await seedProject(mobile);
  await assertOpenSettingsPanel(mobile, 375, '375-open');
  await assertTitleCompact(mobile, '375-title');

  const narrow = await browser.newPage();
  await narrow.evaluateOnNewDocument(() => {
    window.RC_TEST = true;
  });
  await narrow.goto(`http://127.0.0.1:${port}/#/navigator`, { waitUntil: 'networkidle0', timeout: 30000 });
  await narrow.waitForFunction(() => window.RCNav && window.RCNavTest?.syncLiteHeaderSettingsOpen, { timeout: 20000 });
  await seedProject(narrow);
  await assertOpenSettingsPanel(narrow, 320, '320-open');
  await assertTitleCompact(narrow, '320-title');

  const resize = await browser.newPage();
  await resize.setViewport({ width: 900, height: 800 });
  await resize.evaluateOnNewDocument(() => {
    window.RC_TEST = true;
  });
  await resize.goto(`http://127.0.0.1:${port}/#/navigator`, { waitUntil: 'networkidle0', timeout: 30000 });
  await resize.waitForFunction(() => window.RCNav && window.RCNavTest?.syncLiteHeaderSettingsOpen, { timeout: 20000 });
  await seedProject(resize);
  await boxVisible(resize, '[data-n="menu"]', 'resize-desktop-start');
  await resize.setViewport({ width: 390, height: 800 });
  await resize.evaluate(() => window.RCNavTest.syncLiteHeaderSettingsOpen(document));
  const mobClosed = await resize.$eval('[data-testid="lite-header-settings"]', (el) => el.open);
  assert.equal(mobClosed, false);
  await resize.click('[data-testid="lite-settings-gear"]');
  await boxVisible(resize, '[data-n="search"]', 'resize-mobile-open');
  await resize.setViewport({ width: 900, height: 800 });
  await resize.evaluate(() => window.RCNavTest.syncLiteHeaderSettingsOpen(document));
  await boxVisible(resize, '[data-n="menu"]', 'resize-back-desktop');

  const wide = await browser.newPage();
  await wide.setViewport({ width: 1378, height: 765 });
  await wide.evaluateOnNewDocument(() => {
    window.RC_TEST = true;
  });
  await wide.goto(`http://127.0.0.1:${port}/#/navigator`, { waitUntil: 'networkidle0', timeout: 30000 });
  await wide.waitForFunction(() => window.RCNav && window.RCNavTest?.syncLiteHeaderSettingsOpen, { timeout: 20000 });
  await seedProject(wide);
  await assertTopCompact(wide, 1378, 'desktop-1378');

  console.log('ok navigator-lite-header-chromium (desktop/mobile/resize)');
} finally {
  await browser.close();
  server.close();
}
