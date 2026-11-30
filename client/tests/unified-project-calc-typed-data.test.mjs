#!/usr/bin/env node
/**
 * Typed persisted envelope: malformed snapshot/inputs must not fake frozen totals or be overwritten.
 * node docs/ui-v2/prototype/tests/unified-project-calc-typed-data.test.mjs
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
const CALC_LS = 'rc_project_calcs_v1';

function makeMemoryLocalStorage(seed) {
  const map = new Map(Object.entries(seed || {}));
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
  };
}

function bootFresh(storageSeed = {}, hash = '#/') {
  const dom = new JSDOM(
    `<!DOCTYPE html><body>
      <div id="header"></div><div id="app"></div><div id="modal"></div><div id="toast"></div><div id="footer"></div>
    </body></html>`,
    { url: 'http://127.0.0.1/', runScripts: 'outside-only' },
  );
  const { window } = dom;
  const rcDemoMemory = makeMemoryLocalStorage(storageSeed);
  const rcDemoMemory = makeMemoryLocalStorage();
  Object.defineProperty(window, 'rcDemoMemory', { value: rcDemoMemory, configurable: true });
  Object.defineProperty(window, 'rcDemoMemory', { value: rcDemoMemory, configurable: true });
  window.RC_RELEASE = 1;
  window.RC_R = () => false;
  delete window.RC_TEST;
  window.RCCatalogData = { products: [], services: [], categories: [] };
  const ctx = {
    window,
    document: window.document,
    location: window.location,
    console,
    rcDemoMemory,
    rcDemoMemory,
    navigator: { clipboard: { writeText: () => Promise.resolve() } },
    setTimeout: window.setTimeout.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
    requestAnimationFrame: (fn) => fn(),
    URLSearchParams: window.URLSearchParams,
    Event: window.Event,
    CustomEvent: window.CustomEvent,
    KeyboardEvent: window.KeyboardEvent,
    MutationObserver: window.MutationObserver,
  };
  vm.createContext(ctx);
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(read('core.js'), ctx);
  vm.runInContext(read('project-calcs.js'), ctx);
  vm.runInContext(read('calc.js'), ctx);
  vm.runInContext(read('matcalc.js'), ctx);
  const nextHash = hash.startsWith('#') ? hash : `#${hash}`;
  if (window.location.hash !== nextHash) window.location.hash = nextHash;
  window.RC.renderApp();
  return window;
}

const flush = (ms = 20) => new Promise((r) => setTimeout(r, ms));

function bootScriptsOnly() {
  const dom = new JSDOM('<!DOCTYPE html><body><div id="app"></div></body>', { url: 'http://127.0.0.1/', runScripts: 'outside-only' });
  const { window } = dom;
  const rcDemoMemory = makeMemoryLocalStorage();
  Object.defineProperty(window, 'rcDemoMemory', { value: rcDemoMemory, configurable: true });
  Object.defineProperty(window, 'rcDemoMemory', { value: makeMemoryLocalStorage(), configurable: true });
  window.RC_R = () => false;
  delete window.RC_TEST;
  window.RCCatalogData = { products: [], services: [], categories: [] };
  const ctx = {
    window, document: window.document, location: window.location, console, rcDemoMemory,
    rcDemoMemory: rcDemoMemory, setTimeout: window.setTimeout.bind(window),
    clearTimeout: window.clearTimeout.bind(window), requestAnimationFrame: (fn) => fn(),
    URLSearchParams: window.URLSearchParams, Event: window.Event, CustomEvent: window.CustomEvent,
    KeyboardEvent: window.KeyboardEvent, MutationObserver: window.MutationObserver,
    navigator: { clipboard: { writeText: () => Promise.resolve() } },
  };
  vm.createContext(ctx);
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(read('core.js'), ctx);
  vm.runInContext(read('project-calcs.js'), ctx);
  vm.runInContext(read('calc.js'), ctx);
  vm.runInContext(read('matcalc.js'), ctx);
  return window;
}

function bootComputeEnvelope(records) {
  const w = bootScriptsOnly();
  const body = records.map((row) => {
    const c = w.RCMatCalc.calc(row.calcId);
    const inputs = { ...Object.fromEntries(c.fields.map((f) => [f[0], f[2]])), ...(row.inputs || {}) };
    const snap = row.frozen ? JSON.parse(JSON.stringify(w.RCMatCalc.result(c))) : null;
    return {
      id: row.id,
      calcType: `material-${row.calcId}`,
      displayName: row.name || c.title,
      projectId: null,
      inputs,
      resultSnapshot: snap,
      formatVersion: 1,
      savedAt: row.savedAt || '2026-03-01T12:00:00.000Z',
      navPlace: { path: `#/calc/materials/${row.calcId}` },
      incomplete: !row.frozen,
      meta: row.meta || {},
    };
  });
  return JSON.stringify({ v: 1, records: body });
}

function tileLineEnvelope(overrides = {}) {
  const snap = {
    total: 43458,
    mat: 40000,
    lines: [{ k: 'main', n: 'Плитка', qty: 38, unit: 'м²', price: 1144, sum: 43472 }],
    seg: { label: 'Комфорт' },
    ...overrides.snapshot,
  };
  return JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_bad_tile',
      calcType: 'material-tile',
      displayName: 'Плитка QA',
      projectId: null,
      inputs: { area: 38, size: '60', lay: 'straight', ...(overrides.inputs || {}) },
      resultSnapshot: snap,
      formatVersion: 1,
      savedAt: '2026-01-01T12:00:00.000Z',
      navPlace: { path: '#/calc/materials/tile' },
      incomplete: false,
      meta: {},
      ...overrides.record,
    }],
  });
}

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

await test('malformed snapshot.total: no frozen banner, live reprice, payload preserved on edit/rename', async () => {
  const envelope = tileLineEnvelope({
    snapshot: { total: { toString: null, valueOf: null } },
  });
  const w = bootFresh({ [CALC_LS]: envelope }, '#/calc/materials/tile');
  assert.equal(w.RCProjectCalcs.calcReadonly, false);
  const rec = w.RCProjectCalcs.resumeActiveDraft('material-tile');
  assert.ok(rec.dataTypedInvalid);
  assert.equal(w.RC.state.calcViewFrozen, false);
  assert.equal(w.document.querySelector('[data-testid="calc-frozen-snapshot"]'), null);
  assert.ok(w.document.querySelector('[data-testid="calc-record-unusable"]'));
  const before = w.rcDemoMemory.getItem(CALC_LS);
  assert.match(before, /"toString":null/);

  const area = w.document.querySelector('[data-mc="area"]');
  assert.ok(area?.disabled);
  area.value = '50';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  await flush(30);
  assert.equal(w.RCProjectCalcs.renameRecord('rec_bad_tile', 'New name'), false);
  const after = w.rcDemoMemory.getItem(CALC_LS);
  assert.equal(after, before, 'storage envelope must stay byte-stable');
});

await test('malformed inputs.area: unusable notice, disabled fields, no autosave overwrite', async () => {
  const envelope = JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_bad_inp',
      calcType: 'material-tile',
      displayName: 'Tile bad inp',
      projectId: null,
      inputs: { area: { toString: null, valueOf: null }, size: '60', lay: 'straight' },
      resultSnapshot: null,
      formatVersion: 1,
      savedAt: '2026-01-01T12:00:00.000Z',
      navPlace: { path: '#/calc/materials/tile' },
      incomplete: true,
      meta: {},
    }],
  });
  const w = bootFresh({ [CALC_LS]: envelope }, '#/calc/materials/tile?record=rec_bad_inp');
  const rec = w.RCProjectCalcs.findRecord('rec_bad_inp');
  assert.ok(rec.dataTypedInvalid);
  assert.ok(w.document.querySelector('[data-testid="calc-record-unusable"]'));
  const before = w.rcDemoMemory.getItem(CALC_LS);
  const area = w.document.querySelector('[data-mc="area"]');
  assert.ok(area?.disabled);
  const mainPrice = w.document.querySelector('[data-mc-price="main"]');
  assert.ok(mainPrice?.disabled, 'catalog price inputs must lock with unusable record');
  area.value = '44';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  await flush(40);
  const after = w.rcDemoMemory.getItem(CALC_LS);
  assert.equal(after, before);
  assert.match(after, /"toString":null/);
});

await test('valid frozen snapshot: frozen banner and saved total on boot (control)', async () => {
  const envelope = tileLineEnvelope();
  const w = bootFresh({ [CALC_LS]: envelope }, '#/calc/materials/tile?record=rec_bad_tile');
  assert.equal(w.RC.state.calcViewFrozen, true);
  assert.ok(w.document.querySelector('[data-testid="calc-frozen-snapshot"]'));
  assert.equal(w.document.querySelector('[data-testid="calc-record-unusable"]'), null);
  const frozenTotal = w.document.querySelector('.mc-total b')?.textContent || '';
  assert.match(frozenTotal.replace(/\s/g, ''), /43458/);
  const rec = w.RCProjectCalcs.findRecord('rec_bad_tile');
  assert.equal(rec.dataTypedInvalid, false);
});

await test('wrong-type frozen paint ?record= on tile shows tile snapshot not paint total', async () => {
  const envelope = bootComputeEnvelope([
    { id: 'rec_tile_frozen', calcId: 'tile', frozen: true, inputs: { area: 40, size: '60', lay: 'straight' }, savedAt: '2026-03-02T12:00:00.000Z' },
    { id: 'rec_paint_frozen', calcId: 'paint', frozen: true, inputs: { area: 50 }, savedAt: '2026-03-03T12:00:00.000Z' },
  ]);
  const parsedEnv = JSON.parse(envelope);
  const paintTotal = parsedEnv.records.find((r) => r.id === 'rec_paint_frozen').resultSnapshot.total;
  const tileTotal = parsedEnv.records.find((r) => r.id === 'rec_tile_frozen').resultSnapshot.total;
  assert.notEqual(paintTotal, tileTotal);
  const w = bootFresh({ [CALC_LS]: envelope }, '#/calc/materials/tile?record=rec_paint_frozen');
  assert.equal(w.RCProjectCalcs.activeIdForType('material-tile'), 'rec_tile_frozen');
  assert.equal(w.RCProjectCalcs.activeIdForType('material-paint'), 'rec_paint_frozen');
  const shown = +(w.document.querySelector('.mc-total b')?.textContent || '').replace(/\D/g, '');
  assert.equal(shown, Math.round(tileTotal));
  assert.notEqual(shown, Math.round(paintTotal));
});

await test('wrong-type estimate ?record= on tile keeps tile frozen context (not estimate snapshot)', async () => {
  const matEnv = bootComputeEnvelope([
    { id: 'rec_tile_frozen', calcId: 'tile', frozen: true, inputs: { area: 40, size: '60', lay: 'straight' } },
  ]);
  const estimateEnv = JSON.parse(matEnv);
  const tileTotal = estimateEnv.records.find((r) => r.id === 'rec_tile_frozen').resultSnapshot.total;
  estimateEnv.records.push({
    id: 'rec_est_frozen',
    calcType: 'estimate-total',
    displayName: 'Всего',
    projectId: null,
    inputs: { area: 120, segment: 'comfort', scope: 'full', objectType: 'apartment-new', city: 'krasnodar' },
    resultSnapshot: { renovation: 999999, total: 999999 },
    formatVersion: 1,
    savedAt: '2026-03-04T12:00:00.000Z',
    navPlace: { path: '#/calc' },
    incomplete: false,
    meta: {},
  });
  const envelope = JSON.stringify(estimateEnv);
  const w = bootFresh({ [CALC_LS]: envelope }, '#/calc/materials/tile?record=rec_est_frozen');
  const shown = +(w.document.querySelector('.mc-total b')?.textContent || '').replace(/\D/g, '');
  assert.equal(shown, Math.round(tileTotal));
  assert.doesNotMatch(w.document.getElementById('app').innerHTML, /999\s?999/);
});

await test('freshboot wrong-type ?record= falls back to tile active record inputs and total', async () => {
  const envelope = bootComputeEnvelope([
    { id: 'rec_tile_frozen', calcId: 'tile', frozen: true, inputs: { area: 19, size: '60', lay: 'straight' }, savedAt: '2026-03-02T12:00:00.000Z' },
    { id: 'rec_paint_frozen', calcId: 'paint', frozen: true, inputs: { area: 50 }, savedAt: '2026-03-03T12:00:00.000Z' },
  ]);
  const w = bootFresh({ [CALC_LS]: envelope }, '#/calc/materials/tile?record=rec_paint_frozen');
  assert.ok(w.document.querySelector('[data-testid="calc-record-wrong-type"]'));
  const area = +w.document.querySelector('[data-mc="area"]').value;
  assert.equal(area, 19);
  const tileTotal = JSON.parse(envelope).records.find((r) => r.id === 'rec_tile_frozen').resultSnapshot.total;
  const shown = +(w.document.querySelector('.mc-total b')?.textContent || '').replace(/\D/g, '');
  assert.equal(shown, Math.round(tileTotal));
  assert.ok(w.document.querySelector('[data-testid="calc-frozen-snapshot"]'));
  const areaEl = w.document.querySelector('[data-mc="area"]');
  assert.ok(areaEl?.disabled, 'wrong-type route must lock parameter edits');
  const before = w.rcDemoMemory.getItem(CALC_LS);
  areaEl.value = '88';
  areaEl.dispatchEvent(new w.Event('input', { bubbles: true }));
  await flush(40);
  assert.equal(w.rcDemoMemory.getItem(CALC_LS), before);
  assert.equal(+JSON.parse(before).records.find((r) => r.id === 'rec_tile_frozen').inputs.area, 19);
});

await test('estimate malformed snapshot renovation locks record on freshboot', async () => {
  const snap = {
    renovation: { toString: null, valueOf: null },
    total: 100000,
    min: 90000,
    max: 110000,
    input: { objectType: 'apartment-new', segment: 'comfort', scope: 'full', city: 'krasnodar', area: 60, rooms: 2, stage: 'bare' },
    comparison: [{ id: 'comfort', label: 'OK', total: 100000, perM2: 1000, days: 30 }],
    breakdown: [{ id: 'rough', title: 'T', total: 50000, days: 10, percent: 50 }],
    finance: [{ m: 12, pay: 8000 }],
    factors: ['a'],
    exclusions: ['b'],
    dmin: 20,
    dmax: 40,
    turnkey: 120000,
    turnkeyPerM2: 2000,
    works: 55000,
    materials: 45000,
    perM2: 1000,
    reserve: 5000,
  };
  const envelope = JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_est_bad',
      calcType: 'estimate-total',
      displayName: 'Est',
      projectId: null,
      inputs: snap.input,
      resultSnapshot: snap,
      formatVersion: 1,
      savedAt: '2026-01-01T12:00:00.000Z',
      navPlace: { path: '#/estimate' },
      incomplete: false,
      meta: {},
    }],
  });
  const w = bootFresh({ [CALC_LS]: envelope }, '#/estimate?record=rec_est_bad');
  assert.doesNotThrow(() => w.RC.renderApp());
  assert.ok(w.document.querySelector('[data-testid="calc-record-unusable"]'));
  assert.equal(w.RC.state.estimate, null);
  const before = w.rcDemoMemory.getItem(CALC_LS);
  assert.equal(w.RCProjectCalcs.upsertRecord({ id: 'rec_est_bad', calcType: 'estimate-total' }), null);
  assert.equal(w.rcDemoMemory.getItem(CALC_LS), before);
});

await test('wrong-type ?record= URL does not hydrate alien material record on tile page', async () => {
  const envelope = JSON.stringify({
    v: 1,
    records: [
      {
        id: 'rec_tile_ok',
        calcType: 'material-tile',
        displayName: 'Tile',
        projectId: null,
        inputs: { area: 11, size: '60', lay: 'straight' },
        resultSnapshot: null,
        formatVersion: 1,
        savedAt: '2026-02-01T12:00:00.000Z',
        navPlace: { path: '#/calc/materials/tile' },
        incomplete: true,
        meta: {},
      },
      {
        id: 'rec_paint_only',
        calcType: 'material-paint',
        displayName: 'Paint',
        projectId: null,
        inputs: { area: 99, coats: '2' },
        resultSnapshot: null,
        formatVersion: 1,
        savedAt: '2026-02-02T12:00:00.000Z',
        navPlace: { path: '#/calc/materials/paint' },
        incomplete: true,
        meta: {},
      },
    ],
  });
  const w = bootFresh({ [CALC_LS]: envelope }, '#/calc/materials/tile?record=rec_paint_only');
  const area = w.document.querySelector('[data-mc="area"]');
  assert.ok(area);
  assert.notEqual(+area.value, 99);
  const resumed = w.RCProjectCalcs.resumeActiveDraft('material-tile');
  assert.equal(resumed?.id, 'rec_tile_ok');
});

await test('locked record: upsertRecord id+calcType only does not touch storage', async () => {
  const envelope = JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_locked_idonly',
      calcType: 'material-tile',
      displayName: 'Orig',
      projectId: null,
      inputs: { area: { toString: null, valueOf: null }, size: '60', lay: 'straight' },
      resultSnapshot: null,
      formatVersion: 1,
      savedAt: '2026-01-01T00:00:00.000Z',
      navPlace: { path: '#/calc/materials/tile' },
      incomplete: true,
      meta: {},
    }],
  });
  const w = bootScriptsOnly();
  w.rcDemoMemory.setItem(CALC_LS, envelope);
  w.RCProjectCalcs.loadCalcRecords();
  const before = w.rcDemoMemory.getItem(CALC_LS);
  assert.equal(w.RCProjectCalcs.upsertRecord({ id: 'rec_locked_idonly', calcType: 'material-tile' }), null);
  assert.equal(w.rcDemoMemory.getItem(CALC_LS), before);
});

await test('locked record: upsertRecord displayName-only does not rewrite storage', async () => {
  const envelope = JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_locked_nm',
      calcType: 'material-tile',
      displayName: 'Orig',
      projectId: null,
      inputs: { area: { toString: null, valueOf: null }, size: '60', lay: 'straight' },
      resultSnapshot: null,
      formatVersion: 1,
      savedAt: '2026-01-01T00:00:00.000Z',
      navPlace: { path: '#/calc/materials/tile' },
      incomplete: true,
      meta: {},
    }],
  });
  const w = bootFresh({ [CALC_LS]: envelope }, '#/calc/materials/tile?record=rec_locked_nm');
  const before = w.rcDemoMemory.getItem(CALC_LS);
  const out = w.RCProjectCalcs.upsertRecord({ id: 'rec_locked_nm', calcType: 'material-tile', displayName: 'Hacked' });
  assert.equal(out, null);
  assert.equal(w.rcDemoMemory.getItem(CALC_LS), before);
});

await test('estimate snapshot hostile comparison.label renders escaped', async () => {
  const dom = new JSDOM('<!DOCTYPE html><body><div id="app"></div></body>', { url: 'http://127.0.0.1/', runScripts: 'outside-only' });
  const { window } = dom;
  window.RC_TEST = true;
  window.RC_R = () => false;
  window.RCCatalogData = { products: [], services: [], categories: [] };
  const ctx = { window, document: window.document, console, setTimeout: window.setTimeout.bind(window), clearTimeout: window.clearTimeout.bind(window), requestAnimationFrame: (fn) => fn(), Event: window.Event, CustomEvent: window.CustomEvent };
  vm.createContext(ctx);
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(read('core.js'), ctx);
  vm.runInContext(read('project-calcs.js'), ctx);
  vm.runInContext(read('calc.js'), ctx);
  const w = window;
  const hostile = '<img src=x onerror=window.__estxss=1>';
  const fakeSnap = {
    renovation: 100000,
    total: 100000,
    min: 90000,
    max: 110000,
    turnkey: 120000,
    turnkeyPerM2: 2000,
    works: 55000,
    materials: 45000,
    perM2: 1000,
    reserve: 5000,
    input: { objectType: 'apartment-new', segment: 'comfort', scope: 'full', city: 'krasnodar', area: 60, rooms: 2, stage: 'bare' },
    comparison: [{ id: 'comfort', label: hostile, total: 100000, perM2: 1000, days: 30, popular: false }],
    breakdown: [{ id: 'rough', title: 'T', total: 50000, days: 10, percent: 50 }],
    finance: [{ m: 12, pay: 8000 }, { m: 24, pay: 4000 }],
    factors: ['a'],
    exclusions: ['b'],
    dmin: 20,
    dmax: 40,
  };
  w.RC.state.estimate = fakeSnap;
  w.RC.state.estimateInput = { ...fakeSnap.input };
  const html = w.RCCalcInternals.pageEstimate({});
  assert.doesNotMatch(html, /<img src=x/i);
  assert.match(html, /&lt;img/);
});

function estimateCorruptEnvelope(renovationBad) {
  const input = { objectType: 'apartment-new', segment: 'comfort', scope: 'full', city: 'krasnodar', area: 73, rooms: 2, stage: 'bare' };
  const snap = {
    renovation: renovationBad,
    total: 200000,
    min: 180000,
    max: 220000,
    turnkey: 250000,
    turnkeyPerM2: 3400,
    works: 110000,
    materials: 90000,
    perM2: 2700,
    reserve: 10000,
    input,
    comparison: [{ id: 'comfort', label: 'Комфорт', total: 200000, perM2: 2700, days: 90 }],
    breakdown: [{ id: 'rough', title: 'Черновая', total: 100000, days: 30, percent: 50 }],
    finance: [{ m: 12, pay: 16000 }],
    factors: ['a'],
    exclusions: ['b'],
    dmin: 60,
    dmax: 120,
  };
  return JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_est_lib_bad',
      calcType: 'estimate-total',
      displayName: 'Объект 73 м²',
      projectId: null,
      inputs: input,
      resultSnapshot: snap,
      formatVersion: 1,
      savedAt: '2026-03-01T12:00:00.000Z',
      navPlace: { path: '#/estimate' },
      incomplete: false,
      meta: {},
    }],
  });
}

await test('damaged material snapshot: library renders row without throw', async () => {
  const envelope = tileLineEnvelope({ snapshot: { total: { toString: null, valueOf: null } } });
  const w = bootFresh({ [CALC_LS]: envelope }, '#/projects/calculations');
  assert.doesNotThrow(() => w.RC.renderApp());
  const rows = w.document.querySelectorAll('.proj-calcs__row');
  assert.equal(rows.length, 1);
  assert.match(w.document.getElementById('app').textContent, /Повреждённые данные/);
  assert.ok(w.RCProjectCalcs.findRecord('rec_bad_tile').dataTypedInvalid);
});

await test('damaged estimate snapshot: library renders row without throw', async () => {
  const envelope = estimateCorruptEnvelope({ toString: null, valueOf: null });
  const w = bootFresh({ [CALC_LS]: envelope }, '#/projects/calculations');
  assert.doesNotThrow(() => w.RC.renderApp());
  assert.equal(w.document.querySelectorAll('.proj-calcs__row').length, 1);
  assert.match(w.document.getElementById('app').textContent, /Повреждённые данные/);
});

await test('damaged estimate result URL shows unusable notice not empty state', async () => {
  const envelope = estimateCorruptEnvelope({ toString: null, valueOf: null });
  const w = bootFresh({ [CALC_LS]: envelope }, '#/estimate?record=rec_est_lib_bad');
  assert.doesNotThrow(() => w.RC.renderApp());
  assert.ok(w.document.querySelector('[data-testid="calc-record-unusable"]'));
  assert.doesNotMatch(w.document.getElementById('app').textContent, /Расчёта пока нет/);
  assert.equal(w.RC.state.estimate, null);
});

console.log(`${passed} passed`);
