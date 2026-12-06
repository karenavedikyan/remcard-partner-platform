#!/usr/bin/env node
/**
 * DOM: калькулятор — шаг города через renderApp + rc:rendered + bindCalc.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');

const BASE_INPUT = {
  objectType: 'apartment-new',
  scope: 'full',
  roomType: null,
  city: 'krasnodar',
  localityName: '',
  localityRegion: '',
  area: 60,
  rooms: 2,
  stage: 'bare',
  segment: null,
  style: null,
  options: [],
  furniture: 'none',
  appliance: 'none',
  shell: null,
  yard: [],
  plot: 6,
};

function loadCalcHarness(overrides = {}) {
  const dom = new JSDOM(
    `<!DOCTYPE html><html><head></head><body><div id="app"></div><div id="header"></div><div id="footer"></div><div id="modal"></div><div id="toast"></div></body></html>`,
    { url: 'http://127.0.0.1/#/calc', runScripts: 'outside-only' }
  );
  const { window } = dom;
  window.RC_R = () => false;
  window.RC_TEST = true;
  window.RC_RELEASE = 1;
  const ctx = {
    window,
    document: window.document,
    console,
    setTimeout: window.setTimeout.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
  };
  vm.createContext(ctx);
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RC = {
    D: window.RC_DATA, NAV: window.NAV, esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    fmt: (n) => Math.round(n).toLocaleString('ru-RU'), money: (n) => n + ' ₽', moneyShort: (n) => String(n),
    plural: (n, one, few, many) => many, duration: (d) => d + ' дн.', durationRange: (a, b) => a + '-' + b,
    qs: (sel, root) => (root || document).querySelector(sel), qsa: (sel, root) => Array.from((root || document).querySelectorAll(sel)),
    go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {},
    state: { estimateInput: {}, calcStep: 1, estimate: null },
    route: () => {}, toast: () => {}
  };
  window.RC.renderApp = function renderApp() {
    const { pageCalc } = window.RCCalcInternals;
    document.getElementById('app').innerHTML = pageCalc({});
    document.dispatchEvent(new window.CustomEvent('rc:rendered', { detail: { path: '/calc' } }));
  };
  window.RC.renderTop = () => window.RC.renderApp();`,
    ctx
  );
  vm.runInContext(read('calc.js'), ctx);
  const L = window.RC_DATA.locality;
  window.RC.state.estimateInput = { ...BASE_INPUT, ...overrides };
  const { visible } = window.RCCalcInternals;
  const cityIdx = visible().findIndex((q) => q.id === 'city');
  assert.ok(cityIdx >= 0);
  window.RC.state.calcStep = cityIdx + 1;
  window.RC.renderApp();
  return { window, L, cityIdx };
}

const delay = (ms, window) => new Promise((r) => window.setTimeout(r, ms));

let passed = 0;
async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log('ok', name);
  } catch (e) {
    console.error('FAIL', name, e.message);
    process.exitCode = 1;
  }
}

await test('custom city: renderApp+bindCalc shows Далее disabled', () => {
  const { window, L } = loadCalcHarness({ city: '__custom__' });
  const btn = window.document.querySelector('[data-act="next"]');
  assert.ok(btn);
  assert.match(btn.textContent, /Далее/);
  assert.equal(btn.disabled, true);
});

await test('custom city: valid name + mouse click advances', async () => {
  const { window, L } = loadCalcHarness({ city: '__custom__' });
  const step0 = window.RC.state.calcStep;
  const name = window.document.getElementById('loc-name');
  name.value = 'Станица Тестовая';
  name.dispatchEvent(new window.Event('input', { bubbles: true }));
  const btn = window.document.querySelector('[data-act="next"]');
  assert.equal(btn.disabled, false);
  btn.click();
  await delay(50, window);
  assert.ok(window.RC.state.calcStep > step0);
});

await test('area preset chip auto-advances after 220ms', async () => {
  const { window } = loadCalcHarness({ area: 0, city: 'krasnodar', stage: 'bare', rooms: 2 });
  const { visible } = window.RCCalcInternals;
  const areaIdx = visible().findIndex((q) => q.id === 'area');
  assert.ok(areaIdx >= 0);
  window.RC.state.calcStep = areaIdx + 1;
  window.RC.renderApp();
  const step0 = window.RC.state.calcStep;
  const chip = window.document.querySelector('[data-act="area:60"]');
  assert.ok(chip, 'area chip');
  chip.click();
  await delay(280, window);
  assert.ok(window.RC.state.calcStep > step0, 'area chip with advance:true must auto-advance');
  assert.equal(window.RC.state.estimateInput.area, 60);
});

await test('rapid preset then Other blank stays on city step after 220ms', async () => {
  const { window, L, cityIdx } = loadCalcHarness();
  const stepCity = cityIdx + 1;
  assert.equal(window.RC.state.calcStep, stepCity);
  window.document.querySelector('[data-act="city:sochi"]').click();
  window.document.querySelector(`[data-act="city:${L.CUSTOM}"]`).click();
  await delay(280, window);
  assert.equal(window.RC.state.calcStep, stepCity, 'must not auto-advance past invalid custom');
  assert.equal(window.RC.state.estimateInput.city, L.CUSTOM);
  assert.equal(L.cityStepValid(window.RC.state.estimateInput, window.RC_DATA.est.cities), false);
  assert.ok(window.document.getElementById('loc-name'), 'still on city step with Other fields');
});

await test('leaving calc route cancels pending preset auto-advance', async () => {
  const { window, cityIdx } = loadCalcHarness();
  const stepCity = cityIdx + 1;
  window.document.querySelector('[data-act="city:sochi"]').click();
  window.document.dispatchEvent(new window.CustomEvent('rc:rendered', { detail: { path: '/estimate' } }));
  await delay(280, window);
  assert.equal(window.RC.state.calcStep, stepCity);
});

await test('estimate about escapes custom place in rendered HTML', () => {
  const { window, L } = loadCalcHarness();
  const { calculateEstimate, pageEstimate } = window.RCCalcInternals;
  const evil = '<b evil';
  const input = {
    ...BASE_INPUT,
    city: L.CUSTOM,
    localityName: evil,
    localityRegion: '',
    segment: 'comfort',
    stage: 'bare',
  };
  window.RC.state.estimate = calculateEstimate(input);
  const html = pageEstimate();
  assert.ok(!html.includes('<b evil'), 'raw markup must not appear');
  assert.ok(html.includes('&lt;b evil') || html.includes('&lt;b'));
});

console.log(`\n${passed} ui tests passed`);
if (process.exitCode) process.exit(process.exitCode);
