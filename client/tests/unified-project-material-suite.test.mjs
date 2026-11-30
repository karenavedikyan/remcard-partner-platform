#!/usr/bin/env node
/**
 * Material readiness (20 calcs), snapshot XSS, malformed inputs, same-id snapshot coherence.
 * node docs/ui-v2/prototype/tests/unified-project-material-suite.test.mjs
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

const MATERIAL_IDS = [
  'tile', 'laminate', 'wallpaper', 'paint', 'plaster', 'screed', 'drywall', 'doors', 'baseboard',
  'lighting', 'electrical', 'warmfloor', 'debris', 'brick', 'roofing', 'paving', 'fence', 'lawn',
  'insulation', 'concrete',
];

function bootMatcalcModule() {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="app"></div></body></html>', {
    url: 'http://127.0.0.1/',
    runScripts: 'outside-only',
  });
  const { window } = dom;
  const map = new Map();
  Object.defineProperty(window, 'rcDemoMemory', {
    value: {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => { map.set(k, String(v)); },
      removeItem: (k) => { map.delete(k); },
      clear: () => { map.clear(); },
    },
    configurable: true,
  });
  window.RC_R = () => false;
  window.RC_TEST = true;
  window.RCCatalogData = { products: [], services: [], categories: [] };
  const ctx = { window, document: window.document, console, setTimeout: window.setTimeout.bind(window), clearTimeout: window.clearTimeout.bind(window) };
  vm.createContext(ctx);
  vm.runInContext(
    `window.RC = {
      esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
      fmt: (n) => String(n), qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)),
      go: () => {}, icon: () => '', state: { projects: [], calcRecords: [] }, activeProject: () => null, uid: () => 'u1', toast: () => {},
      route: () => {}, renderApp: () => {}, modal: () => {}, modalHead: () => '', closeModal: () => {},
    };`,
    ctx,
  );
  vm.runInContext(read('project-calcs.js'), ctx);
  vm.runInContext(read('matcalc.js'), ctx);
  window.RC.state.calcRecords = [];
  return window;
}

function defaultVals(w, calcId) {
  const c = w.RCMatCalc.calc(calcId);
  return Object.fromEntries(c.fields.map((f) => [f[0], f[2]]));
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

test('all 20 material calculators: default field set is compute-ready', () => {
  const w = bootMatcalcModule();
  const bad = [];
  for (const id of MATERIAL_IDS) {
    const vals = defaultVals(w, id);
    if (!w.RCMatCalc.materialComputeReady(id, vals)) bad.push(id);
  }
  assert.equal(bad.length, 0, `not ready: ${bad.join(', ')}`);
});

test('saveMaterialSnapshot with full defaults creates frozen snapshot for each of 20 calcs', () => {
  const w = bootMatcalcModule();
  for (const id of MATERIAL_IDS) {
    const vals = defaultVals(w, id);
    const c = w.RCMatCalc.calc(id);
    const snap = w.RCMatCalc.result(c);
    const rec = w.RCProjectCalcs.saveMaterialSnapshot(id, vals, snap, {});
    assert.ok(rec, id);
    assert.equal(rec.incomplete, false, id);
    assert.ok(rec.resultSnapshot && Array.isArray(rec.resultSnapshot.lines), id);
    assert.ok(Number.isFinite(rec.resultSnapshot.total), id);
  }
});

test('persisted snapshot with hostile seg.label does not create IMG on resume', () => {
  const w = bootMatcalcModule();
  const snap = w.RCMatCalc.result(w.RCMatCalc.calc('tile'));
  snap.seg = { ...snap.seg, label: 'x<img src=x onerror=window.__xss=1>' };
  const rec = w.RCProjectCalcs.upsertRecord({
    calcType: 'material-tile',
    inputs: defaultVals(w, 'tile'),
    resultSnapshot: JSON.parse(JSON.stringify(snap)),
    incomplete: false,
  });
  w.RC.state.calcViewFrozen = true;
  w.RCMatCalc.restoreRecord(rec);
  const html = w.RCMatCalcTest.pageOne({ id: 'tile', record: rec.id });
  assert.doesNotMatch(html, /<img src=x/i);
  assert.match(html, /&lt;img/);
  assert.equal(w.document.querySelectorAll('img').length, 0);
});

test('malformed nested inputs.area does not throw during page render', () => {
  const w = bootMatcalcModule();
  const hostile = { toString: null, valueOf: null };
  const rec = w.RCProjectCalcs.upsertRecord({
    calcType: 'material-tile',
    inputs: { ...defaultVals(w, 'tile'), area: hostile },
    incomplete: true,
  });
  w.RCMatCalc.restoreRecord(rec);
  assert.doesNotThrow(() => {
    const html = w.RCMatCalcTest.pageOne({ id: 'tile', record: rec.id });
    assert.match(html, /Плитка/);
    assert.doesNotMatch(html, /\[object Object\]/);
  });
});

test('partial blank area restores as empty string not default 12', () => {
  const w = bootMatcalcModule();
  const rec = w.RCProjectCalcs.upsertRecord({
    calcType: 'material-tile',
    inputs: { area: '', size: '60', lay: 'straight' },
    incomplete: true,
  });
  w.RCMatCalc.restoreRecord(rec);
  const v = w.RCMatCalc.values(w.RCMatCalc.calc('tile'));
  assert.equal(v.area, '');
  const html = w.RCMatCalcTest.pageOne({ id: 'tile', record: rec.id });
  assert.match(html, /value=""[^>]*data-mc="area"|data-mc="area"[^>]*value=""/);
});

test('hostile snapshot line.k does not inject IMG via data-mc-price', () => {
  const w = bootMatcalcModule();
  const snap = w.RCMatCalc.result(w.RCMatCalc.calc('tile'));
  snap.lines[1].k = 'glue"><img id="xss" src=x>';
  const rec = w.RCProjectCalcs.upsertRecord({
    calcType: 'material-tile',
    inputs: Object.fromEntries(w.RCMatCalc.calc('tile').fields.map((f) => [f[0], f[2]])),
    resultSnapshot: JSON.parse(JSON.stringify(snap)),
    incomplete: false,
  });
  w.RC.state.calcViewFrozen = true;
  w.RCMatCalc.restoreRecord(rec);
  assert.doesNotThrow(() => {
    const html = w.RCMatCalcTest.pageOne({ id: 'tile', record: rec.id });
    assert.doesNotMatch(html, /<img id="xss"/i);
    assert.equal(w.document.querySelectorAll('img').length, 0);
  });
});

test('hostile snapshot total object does not throw normalizeSnapshotView', () => {
  const w = bootMatcalcModule();
  const snap = w.RCMatCalc.result(w.RCMatCalc.calc('tile'));
  snap.total = { toString: null, valueOf: null };
  const rec = w.RCProjectCalcs.upsertRecord({
    calcType: 'material-tile',
    inputs: Object.fromEntries(w.RCMatCalc.calc('tile').fields.map((f) => [f[0], f[2]])),
    resultSnapshot: JSON.parse(JSON.stringify(snap)),
    incomplete: false,
  });
  w.RC.state.calcViewFrozen = true;
  w.RCMatCalc.restoreRecord(rec);
  assert.doesNotThrow(() => {
    w.RCMatCalcTest.pageOne({ id: 'tile', record: rec.id });
  });
});

test('ready same-id edit: saveMaterialSnapshot replaces snapshot totals (paint)', () => {
  const w = bootMatcalcModule();
  const id = 'paint';
  const c = w.RCMatCalc.calc(id);
  const vals1 = defaultVals(w, id);
  vals1.area = 40;
  Object.assign(w.RCMatCalc.values(c), vals1);
  const snap1 = w.RCMatCalc.result(c);
  const rec = w.RCProjectCalcs.saveMaterialSnapshot(id, vals1, snap1, {});
  const t1 = rec.resultSnapshot.total;
  const vals2 = { ...vals1, area: 80 };
  Object.assign(w.RCMatCalc.values(c), vals2);
  const snap2 = w.RCMatCalc.result(c);
  const updated = w.RCProjectCalcs.saveMaterialSnapshot(id, vals2, snap2, {});
  assert.equal(updated.id, rec.id);
  assert.notEqual(updated.resultSnapshot.total, t1);
  assert.ok(updated.resultSnapshot.total > t1);
});

console.log(`${passed} passed`);
