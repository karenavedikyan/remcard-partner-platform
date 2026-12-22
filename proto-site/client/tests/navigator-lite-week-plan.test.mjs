#!/usr/bin/env node
/** Weekly plan structure + quiet media fold auto-open. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');

function loadHarness() {
  const dom = new JSDOM(
    `<!DOCTYPE html><html><body><div id="app"></div><div id="modal"></div></body></html>`,
    { url: 'http://127.0.0.1/#/navigator' }
  );
  const { window } = dom;
  window.RC_R = () => false;
  window.RC_TEST = true;
  window.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  const ctx = { window, document: window.document, console, setTimeout: window.setTimeout.bind(window), URLSearchParams };
  vm.createContext(ctx);
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RCCalc = { applicableL1: () => window.NAV.stagesL1.filter((s) => s.applicableTo.includes('apartment-new')), pricingLevel: () => 'standard', durArea: (a) => a, by: (arr, id) => arr.find((x) => x.id === id), calculateEstimate: (i) => ({ input: i, level: 'standard', renovation: 1e6, min: 9e5, max: 1.1e6, dmin: 30, dmax: 60, breakdown: [] }) };
    window.RC = { D: window.RC_DATA, NAV: window.NAV, esc: (s) => String(s ?? ''), fmt: (n) => String(n), money: (n) => String(n), moneyShort: (n) => String(n), plural: (n,a,b,c) => c, duration: () => '', dateRu: () => '', uid: () => 'u1', qs: (s,r) => (r||document).querySelector(s), qsa: (s,r) => Array.from((r||document).querySelectorAll(s)), go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {}, state: { projects: [], activeProjectId: null }, activeProject: () => window.RC.state.projects.find((p) => p.id === window.RC.state.activeProjectId) || null, modal: () => {}, closeModal: () => {}, modalHead: (t) => t, ask: async () => null, toast: () => {}, route: () => {}, renderApp: () => {}, parseHash: () => ({ path: '/navigator', params: {} }) };`,
    ctx
  );
  vm.runInContext(read('client-retained-memory.js'), ctx);
  vm.runInContext(read('delegation-demo.js'), ctx);
  vm.runInContext(read('navigator.js'), ctx);
  return window;
}

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('ok', name);
  } catch (e) {
    console.error('FAIL', name, e.message);
    process.exitCode = 1;
  }
}

test('weekly plan: intro, grouped L1/L2, no per-task context repeat', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const rows = w.RCNavTest.weeklyPlanTaskRows(p);
  assert.ok(rows.length >= 2);
  assert.ok(rows.length <= 4);
  const html = w.RCNavTest.weeklyPlanHtml(p);
  assert.match(html, /lite-week-plan__intro/);
  assert.match(html, /Ближайшие задачи открытых этапов/);
  assert.match(html, /lite-week-plan__group/);
  assert.match(html, /lite-week-plan__l1/);
  assert.match(html, /lite-week-plan__l2/);
  assert.doesNotMatch(html, /lite-week-list/);
  const ctxLines = (html.match(/Диагностика · Приёмка/g) || []).length;
  assert.ok(ctxLines <= (html.match(/lite-week-plan__group/g) || []).length, 'stage line once per group not per task');
  assert.equal((html.match(/data-n="goto-task"/g) || []).length, rows.length);
});

test('weekly plan stats reference whole repair totals', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const t = w.RCNav.totals(p);
  const html = w.RCNavTest.weeklyPlanHtml(p);
  assert.match(html, /lite-week-plan__stat-val/);
  assert.match(html, new RegExp(`из ${t.total} по ремонту`));
  assert.doesNotMatch(html, /Сводка: выполнено/);
});

test('media fold: stock links only stays collapsed; opens with user photos', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l1 = w.RCNav.currentL1(p);
  const l2 = w.NAV.stagesL1.find((x) => x.id === l1.id).stages.find((s) => (s.usefulLinks || []).length > 0);
  assert.ok(l2, 'fixture L2 with usefulLinks');
  const onlyLinks = w.RCNavTest.liteMorePanelHtml(p, l1, l2);
  assert.match(onlyLinks, /data-testid="lite-more-media-fold"/);
  assert.doesNotMatch(onlyLinks, /data-testid="lite-more-media-fold" open/);
  assert.match(onlyLinks, /Фото и ссылки · \d+/);
  p.photos[l2.id] = [{ id: 'ph1', cat: 'process', date: Date.now() }];
  const withPhotos = w.RCNavTest.liteMorePanelHtml(p, l1, l2);
  assert.match(withPhotos, /data-testid="lite-more-media-fold" open/);
});

test('weekly plan CSS: 44px rows, 12/14px group type', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /\.lite-week-plan__task-btn[\s\S]*min-height:\s*2\.75rem/);
  assert.match(css, /\.lite-week-plan__l1[\s\S]*font-size:\s*12px/);
  assert.match(css, /\.lite-week-plan__l2[\s\S]*font-size:\s*14px/);
  assert.match(css, /\.lite-week-plan__task-btn:focus-visible[\s\S]*box-shadow:\s*inset 0 0 0 2px var\(--green\)/);
});

console.log(`\n${passed} passed`);
if (process.exitCode) process.exit(process.exitCode);
