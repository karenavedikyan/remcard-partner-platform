#!/usr/bin/env node
/**
 * Actual calc.js / matcalc.js input handlers + project-calcs persistence.
 * node docs/ui-v2/prototype/tests/unified-project-calc-handlers.test.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');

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
  segment: 'comfort',
  style: null,
  options: [],
  furniture: 'none',
  appliance: 'none',
  shell: null,
  yard: [],
  plot: 6,
};

function makeMemoryLocalStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
  };
}

function bootEstimateAreaStep() {
  const dom = new JSDOM(
    `<!DOCTYPE html><html><body><div id="app"></div><div id="modal"></div></body></html>`,
    { url: 'http://127.0.0.1/#/calc', runScripts: 'outside-only' },
  );
  const { window } = dom;
  const rcDemoMemory = makeMemoryLocalStorage();
  Object.defineProperty(window, 'rcDemoMemory', { value: rcDemoMemory, configurable: true });
  window.RC_R = () => false;
  window.RC_TEST = true;
  const ctx = {
    window,
    document: window.document,
    console,
    rcDemoMemory,
    rcDemoMemory: makeMemoryLocalStorage(),
    setTimeout: window.setTimeout.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
  };
  vm.createContext(ctx);
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RC = {
    D: window.RC_DATA, NAV: window.NAV,
    esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    fmt: (n) => Math.round(n).toLocaleString('ru-RU'), money: (n) => n + ' ₽', moneyShort: (n) => String(n),
    plural: (n, one, few, many) => many, duration: (d) => d + ' дн.', durationRange: (a, b) => a + '-' + b,
    qs: (sel, root) => (root || document).querySelector(sel),
    qsa: (sel, root) => Array.from((root || document).querySelectorAll(sel)),
    go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {},
    state: { projects: [], estimateInput: {}, calcStep: 1, estimate: null, calcRecords: [] },
    activeProject: () => window.RC.state.projects[0] || null,
    uid: () => 'id' + Math.random().toString(36).slice(2, 9),
    route: () => {}, toast: () => {}, modal: () => {}, modalHead: () => '', closeModal: () => {},
  };
  window.RCMatCalc = {
    calc: (id) => ({ id, title: 'Плитка', fields: [['area', 'Площадь', 12, { min: 1 }]] }),
    materialComputeReady: (id, vals) => Number(vals.area) >= 1,
  };
  window.RC.renderApp = function renderApp() {
    const { pageCalc, bindCalc } = window.RCCalcInternals;
    document.getElementById('app').innerHTML = pageCalc(window._calcParams || {});
    document.dispatchEvent(new window.CustomEvent('rc:rendered', { detail: { path: '/calc', params: window._calcParams || {} } }));
    bindCalc(window._calcParams || {});
  };
  window.RC.renderTop = () => window.RC.renderApp();`,
    ctx,
  );
  vm.runInContext(read('project-calcs.js'), ctx);
  vm.runInContext(read('calc.js'), ctx);
  window.RC.state.estimateInput = { ...BASE_INPUT };
  window.RC.state.calcRecords = [];
  const { visible } = window.RCCalcInternals;
  const areaIdx = visible().findIndex((q) => q.id === 'area');
  assert.ok(areaIdx >= 0, 'area step exists');
  window.RC.state.calcStep = areaIdx + 1;
  window._calcParams = {};
  window.RC.renderApp();
  return window;
}

function bootMatcalcTile() {
  const dom = new JSDOM(
    `<!DOCTYPE html><html><body><div id="app"></div></body></html>`,
    { url: 'http://127.0.0.1/#/calc/materials/tile', runScripts: 'outside-only' },
  );
  const { window } = dom;
  const rcDemoMemory = makeMemoryLocalStorage();
  Object.defineProperty(window, 'rcDemoMemory', { value: rcDemoMemory, configurable: true });
  window.RC_R = () => false;
  window.RC_TEST = true;
  window.RCCatalogData = { products: [], services: [], categories: [] };
  const ctx = {
    window,
    document: window.document,
    console,
    rcDemoMemory,
    setTimeout: window.setTimeout.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
  };
  vm.createContext(ctx);
  vm.runInContext(
    `window.RC = {
    esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    fmt: (n) => String(n), qs: (s, r) => (r || document).querySelector(s),
    qsa: (s, r) => Array.from((r || document).querySelectorAll(s)),
    go: () => {}, icon: () => '', state: { projects: [], calcRecords: [] },
    activeProject: () => null, uid: () => 'u1', toast: () => {}, route: () => {},
    renderApp: () => {}, modal: () => {}, modalHead: () => '', closeModal: () => {},
  };`,
    ctx,
  );
  vm.runInContext(read('project-calcs.js'), ctx);
  vm.runInContext(read('matcalc.js'), ctx);
  window.RC.state.calcRecords = [];
  window.document.getElementById('app').innerHTML = window.RCMatCalcTest.pageOne({ id: 'tile' });
  window.document.dispatchEvent(new window.CustomEvent('rc:rendered', { detail: { path: '/calc/materials/tile', params: { id: 'tile' } } }));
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

test('calc.js area.oninput autosaves partial area and creates record', () => {
  const w = bootEstimateAreaStep();
  assert.equal(w.RC.state.calcRecords.length, 0);
  const area = w.document.querySelector('#area');
  assert.ok(area);
  area.value = '73';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.equal(w.RC.state.calcRecords.length, 1);
  assert.equal(w.RC.state.calcRecords[0].inputs.area, 73);
  assert.equal(w.RC.state.calcRecords[0].incomplete, true);
});

test('calc.js route record param restores step and inputs via pageCalc', () => {
  const w = bootEstimateAreaStep();
  const saved = w.RCProjectCalcs.upsertRecord({
    calcType: 'estimate-total',
    inputs: { ...BASE_INPUT, area: 73 },
    navPlace: { path: '#/calc', calcStep: 4 },
  });
  w.RC.state.calcStep = 1;
  w.RC.state.estimateInput.area = 60;
  w._calcParams = { record: saved.id };
  w.RC.renderApp();
  assert.equal(w.RC.state.calcStep, 4);
  assert.equal(w.RC.state.estimateInput.area, 73);
});

test('matcalc.js number oninput: cleared area → incomplete draft without coerced 1', () => {
  const w = bootMatcalcTile();
  const area = w.document.querySelector('[data-mc="area"]');
  assert.ok(area);
  area.value = '';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.equal(w.RC.state.calcRecords.length, 1);
  const rec = w.RC.state.calcRecords[0];
  assert.equal(rec.inputs.area, '');
  assert.equal(rec.incomplete, true);
  assert.equal(rec.resultSnapshot, null);
});

test('matcalc.js parseMcField preserves empty string', () => {
  const w = bootMatcalcTile();
  const fake = { tagName: 'INPUT', value: '   ' };
  assert.equal(w.RCMatCalc.parseMcField(fake), '');
});

test('estimate frozen snapshot does not break material tile (no lines.find crash)', () => {
  const w = bootMatcalcTile();
  w.RCProjectCalcs.saveEstimateResult({ renovation: 1_200_000, total: 1_200_000, min: 1, max: 1, input: { area: 60 } });
  w.RC.state.calcViewFrozen = true;
  assert.doesNotThrow(() => {
    const html = w.RCMatCalcTest.pageOne({ id: 'tile' });
    assert.match(html, /Плитка/);
    assert.doesNotMatch(html, /<img/i);
  });
});

test('matcalc price onchange persists meta.prices to storage', () => {
  const w = bootMatcalcTile();
  const price = w.document.querySelector('[data-mc-price="main"]');
  assert.ok(price);
  price.value = '12345';
  price.dispatchEvent(new w.Event('change', { bubbles: true }));
  const rec = w.RC.state.calcRecords[0];
  assert.equal(rec.meta.prices.main, 12345);
  w.RC.state.calcRecords = [];
  w.RCProjectCalcs.loadCalcRecords();
  const again = w.RC.state.calcRecords[0];
  assert.equal(again.meta.prices.main, 12345);
});

test('matcalc hostile stored input value does not inject IMG in field HTML', () => {
  const w = bootMatcalcTile();
  w.RCProjectCalcs.upsertRecord({
    calcType: 'material-tile',
    inputs: { area: '12"><img src=x onerror=alert(1) x="', size: '60', lay: 'straight' },
    meta: {},
  });
  const rec = w.RC.state.calcRecords[0];
  w.RCMatCalcTest.restoreRecord(rec);
  const html = w.RCMatCalcTest.pageOne({ id: 'tile', record: rec.id });
  assert.doesNotMatch(html, /<img src=x/);
});

test('materialComputeReady: select enums valid with full tile defaults', () => {
  const w = bootMatcalcTile();
  assert.equal(w.RCMatCalc.materialComputeReady('tile', { area: 25, size: '60', lay: 'straight' }), true);
});

test('material handler: complete input writes resultSnapshot via saveMaterialSnapshot', () => {
  const w = bootMatcalcTile();
  const area = w.document.querySelector('[data-mc="area"]');
  area.value = '25';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  const rec = w.RC.state.calcRecords[0];
  assert.equal(rec.incomplete, false);
  assert.ok(rec.resultSnapshot);
  assert.ok(Number.isFinite(rec.resultSnapshot.total));
});

test('material edit: same id snapshot total tracks new input', () => {
  const w = bootMatcalcTile();
  const area = w.document.querySelector('[data-mc="area"]');
  area.value = '20';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  const id = w.RC.state.calcRecords[0].id;
  const t0 = w.RC.state.calcRecords[0].resultSnapshot.total;
  area.value = '40';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.equal(w.RC.state.calcRecords[0].id, id);
  assert.notEqual(w.RC.state.calcRecords[0].resultSnapshot.total, t0);
});

test('material typing: focus stays on field across rerenders', () => {
  const w = bootMatcalcTile();
  const area = w.document.querySelector('[data-mc="area"]');
  area.focus();
  area.value = '2';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  area.value = '25';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.equal(w.document.activeElement, w.document.querySelector('[data-mc="area"]'));
});

test('pageEstimate restores saved estimate by record id without recompute', () => {
  const w = bootEstimateAreaStep();
  const est = w.RCCalcInternals.calculateEstimate({ ...w.RC.state.estimateInput, segment: 'comfort' });
  w.RCProjectCalcs.saveEstimateResult(est);
  const id = w.RC.state.calcRecords[0].id;
  w.RC.state.estimate = null;
  const spy = w.RCCalcInternals.calculateEstimate;
  let recompute = 0;
  w.RCCalcInternals.calculateEstimate = () => { recompute += 1; return spy(); };
  w.RCCalcInternals.pageEstimate({ record: id });
  assert.equal(recompute, 0);
  assert.equal(w.RC.state.estimate.renovation, est.renovation);
});

test('calc.js next() updates saved navPlace calcStep', () => {
  const w = bootEstimateAreaStep();
  w.RC.state.estimateInput.objectType = 'apartment-new';
  w.RC.state.estimateInput.area = 60;
  w.RC.state.estimateInput.segment = 'comfort';
  w.RC.state.calcStep = 1;
  w.RCProjectCalcs.autosaveEstimate({ ...w.RC.state.estimateInput }, { path: '#/calc', calcStep: 1 });
  const before = w.RC.state.calcRecords[0].navPlace.calcStep;
  assert.equal(before, 1);
  w.RCCalcInternals.next();
  const after = w.RC.state.calcRecords[0].navPlace.calcStep;
  assert.ok(after > 1, `expected step > 1, got ${after}`);
});

console.log(`${passed} passed`);
