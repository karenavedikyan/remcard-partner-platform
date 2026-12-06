#!/usr/bin/env node
/**
 * Сочи → setup → «Другой» — estimate и бюджет по базе Краснодара, место в lite.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');

function load() {
  const window = { RC_R: () => false, RC_TEST: true };
  const document = { addEventListener: () => {} };
  const ctx = { window, document, console, setTimeout: () => {}, URLSearchParams };
  vm.createContext(ctx);
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RCCalc = null;
    window.RC = {
      D: window.RC_DATA, NAV: window.NAV, esc: (s) => String(s ?? ''), fmt: String, money: String, moneyShort: String,
      plural: () => '', duration: () => '', dateRu: () => '', uid: () => 'id1', qs: () => null, qsa: () => [],
      go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {}, state: { projects: [], activeProjectId: null },
      activeProject: () => null, modal: () => {}, closeModal: () => {}, modalHead: (t) => t, ask: async () => null, toast: () => {},
      route: () => {}, renderApp: () => {}, parseHash: () => ({ path: '/', params: {} })
    };`,
    ctx
  );
  vm.runInContext(read('calc.js'), ctx);
  vm.runInContext(read('navigator.js'), ctx);
  return window;
}

const window = load();
const L = window.RC_DATA.locality;
const { calculateEstimate } = window.RCCalc;
const T = window.RCNavTest;

const base = {
  objectType: 'apartment-new',
  scope: 'full',
  roomType: null,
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
  city: 'sochi',
  localityName: '',
  localityRegion: '',
};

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

test('Sochi estimate recalculates to Krasnodar base when setup locality becomes custom', () => {
  const sochi = calculateEstimate({ ...base });
  const kras = calculateEstimate({ ...base, city: 'krasnodar' });
  assert.notEqual(sochi.renovation, kras.renovation);
  const p = {
    objectType: 'apartment-new',
    name: T.autoProjectName('apartment-new', sochi.input),
    estimate: sochi,
    locality: L.snapshot(sochi.input),
    level: sochi.level,
  };
  const customSnap = L.snapshot({ city: L.CUSTOM, localityName: 'Село Тест', localityRegion: '' });
  p.locality = customSnap;
  assert.equal(T.syncEstimateToLocality(p, customSnap), true);
  assert.equal(p.estimate.renovation, kras.renovation);
  assert.equal(L.displayLabel(p.estimate.input, window.RC_DATA.est.cities), 'Село Тест');
  assert.ok(p.estimate.factors.some((f) => f === L.CAVEAT));
});

test('setup-done: #pname still default Sochi auto becomes custom place after recalc', () => {
  const sochi = calculateEstimate({ ...base });
  const oldAuto = T.autoProjectName('apartment-new', sochi.input);
  assert.match(oldAuto, /Сочи/);
  const p = {
    objectType: 'apartment-new',
    name: oldAuto,
    estimate: sochi,
    locality: L.snapshot(sochi.input),
    level: sochi.level,
  };
  const customSnap = L.snapshot({ city: L.CUSTOM, localityName: 'Село Тест', localityRegion: '' });
  p.locality = customSnap;
  const recalculated = T.syncEstimateToLocality(p, customSnap);
  assert.equal(recalculated, true);
  const nextName = T.resolveSetupProjectName({
    typedName: oldAuto,
    oldAuto,
    recalculated: true,
    estimate: p.estimate,
    objectType: p.objectType,
    currentName: p.name,
  });
  assert.match(nextName, /Село Тест/);
  assert.ok(!nextName.includes('Сочи'));
});

test('setup-done: manual project name preserved when locality changes', () => {
  const sochi = calculateEstimate({ ...base });
  const oldAuto = T.autoProjectName('apartment-new', sochi.input);
  const manual = 'Моя квартира на море';
  const p = {
    objectType: 'apartment-new',
    name: manual,
    estimate: sochi,
    locality: L.snapshot(sochi.input),
    level: sochi.level,
  };
  const customSnap = L.snapshot({ city: L.CUSTOM, localityName: 'Село Тест', localityRegion: '' });
  p.locality = customSnap;
  T.syncEstimateToLocality(p, customSnap);
  const nextName = T.resolveSetupProjectName({
    typedName: manual,
    oldAuto,
    recalculated: true,
    estimate: p.estimate,
    objectType: p.objectType,
    currentName: p.name,
  });
  assert.equal(nextName, manual);
});

test('lite summary shows new custom place after sync', () => {
  const p = {
    locality: { city: L.CUSTOM, localityName: 'Село Тест', localityRegion: '' },
    estimate: calculateEstimate({ ...base, city: L.CUSTOM, localityName: 'Село Тест', localityRegion: '' }),
  };
  const html = T.litePlaceSummary(p);
  assert.match(html, /Село Тест/);
  assert.match(html, /ориентировочн/i);
});

test('switching setup back to Sochi preset restores Sochi-priced estimate', () => {
  const sochi = calculateEstimate({ ...base });
  const p = { objectType: 'apartment-new', estimate: sochi, locality: L.snapshot(sochi.input), level: sochi.level, name: 'x' };
  const customSnap = L.snapshot({ city: L.CUSTOM, localityName: 'Село', localityRegion: '' });
  T.syncEstimateToLocality(p, customSnap);
  p.locality = customSnap;
  assert.notEqual(p.estimate.renovation, sochi.renovation);
  const sochiSnap = L.snapshot({ city: 'sochi', localityName: '', localityRegion: '' });
  T.syncEstimateToLocality(p, sochiSnap);
  p.locality = sochiSnap;
  assert.equal(p.estimate.renovation, sochi.renovation);
  assert.equal(p.estimate.input.city, 'sochi');
});

console.log(`\n${passed} tests passed`);
if (process.exitCode) process.exit(process.exitCode);
