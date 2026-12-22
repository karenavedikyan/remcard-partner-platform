#!/usr/bin/env node
/**
 * Multiple material records: browser history Back restores per-entry record identity.
 * node docs/ui-v2/prototype/tests/unified-project-calc-history.test.mjs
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
const SESSION_KEY = 'rc_calc_ui_session_v1';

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

function bootFresh(storageSeed = {}, hash = '#/', docUrl = 'http://127.0.0.1/', { rcTest = false } = {}) {
  const dom = new JSDOM(
    `<!DOCTYPE html><body>
      <div id="header"></div><div id="app"></div><div id="modal"></div><div id="toast"></div><div id="footer"></div>
    </body></html>`,
    { url: docUrl, runScripts: 'outside-only' },
  );
  const { window } = dom;
  const rcDemoMemory = makeMemoryLocalStorage(storageSeed);
  const rcDemoMemory = makeMemoryLocalStorage();
  Object.defineProperty(window, 'rcDemoMemory', { value: rcDemoMemory, configurable: true });
  Object.defineProperty(window, 'rcDemoMemory', { value: rcDemoMemory, configurable: true });
  window.RC_RELEASE = 1;
  window.RC_R = () => false;
  if (rcTest) window.RC_TEST = true;
  else delete window.RC_TEST;
  window.RCCatalogData = { products: [], services: [], categories: [] };
  const ctx = {
    window,
    document: window.document,
    location: window.location,
    history: window.history,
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
  vm.runInContext(read('client-retained-memory.js'), ctx);
  vm.runInContext(read('project-calcs.js'), ctx);
  vm.runInContext(read('calc.js'), ctx);
  vm.runInContext(read('matcalc.js'), ctx);
  const nextHash = hash.startsWith('#') ? hash : `#${hash}`;
  if (window.location.hash !== nextHash) window.location.hash = nextHash;
  window.RC.renderApp();
  return window;
}

const flush = (ms = 25) => new Promise((r) => setTimeout(r, ms));

function digits(s) {
  return String(s || '').replace(/\D/g, '');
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

await test('tile A generic → library → open copy B → edit B → back×2 restores A field/total/active', async () => {
  const w = bootFresh({}, '#/calc/materials/tile');
  w.RCProjectCalcs.saveMaterialSnapshot('tile', { area: 37, size: '60', lay: 'straight' }, w.RCMatCalc.result(w.RCMatCalc.calc('tile')), {});
  await flush(20);
  const idA = w.RCProjectCalcs.activeIdForType('material-tile');
  const recA = w.RCProjectCalcs.findRecord(idA);
  assert.ok(recA);
  const totalA = recA.resultSnapshot.total;
  w.RCProjectCalcs.calcNavigate('#/projects/calculations');
  await flush(20);
  assert.match(w.location.hash, /projects\/calculations/);

  const recB = w.RCProjectCalcs.copyRecord(idA);
  assert.ok(recB);
  w.RCProjectCalcs.openRecord(recB.id);
  await flush(30);

  w.RCProjectCalcs.saveMaterialSnapshot('tile', { area: 83, size: '60', lay: 'straight' }, w.RCMatCalc.result(w.RCMatCalc.calc('tile')), {});
  await flush(20);
  const totalB = w.RCProjectCalcs.findRecord(recB.id).resultSnapshot.total;
  assert.notEqual(totalB, totalA);

  assert.ok(w.history.length >= 2);
  w.history.back();
  await flush(30);
  w.history.back();
  await flush(40);

  assert.match(w.location.hash.replace(/\?.*$/, ''), /materials\/tile$/);
  const areaBack = w.document.querySelector('[data-mc="area"]');
  assert.equal(+areaBack.value, 37, 'Back must restore record A inputs, not B');
  const shown = +digits(w.document.querySelector('.mc-total b')?.textContent);
  assert.equal(shown, Math.round(totalA));
  assert.notEqual(shown, Math.round(totalB));
  assert.equal(w.RCProjectCalcs.activeIdForType('material-tile'), idA);
  const stillA = w.RCProjectCalcs.findRecord(idA);
  const stillB = w.RCProjectCalcs.findRecord(recB.id);
  assert.equal(stillA.inputs.area, 37);
  assert.equal(stillB.inputs.area, 83);
  assert.equal(w.RCDemoMem.getSelectedRecord()?.recordId, idA);
});

await test('forward after back returns to B record context', async () => {
  const w = bootFresh({}, '#/calc/materials/tile');
  w.RCProjectCalcs.saveMaterialSnapshot('tile', { area: 37, size: '60', lay: 'straight' }, w.RCMatCalc.result(w.RCMatCalc.calc('tile')), {});
  const idA = w.RCProjectCalcs.activeIdForType('material-tile');
  w.RCProjectCalcs.calcNavigate('#/projects/calculations');
  await flush(20);
  const recB = w.RCProjectCalcs.copyRecord(idA);
  w.RCProjectCalcs.openRecord(recB.id);
  await flush(30);
  w.RCProjectCalcs.saveMaterialSnapshot('tile', { area: 83, size: '60', lay: 'straight' }, w.RCMatCalc.result(w.RCMatCalc.calc('tile')), {});
  w.history.back();
  await flush(25);
  w.history.back();
  await flush(30);
  w.history.forward();
  await flush(30);
  assert.match(w.location.hash, /projects\/calculations/);
  w.history.forward();
  await flush(40);
  assert.match(w.location.hash, /record=/);
  assert.equal(+w.document.querySelector('[data-mc="area"]').value, 83);
  assert.equal(w.RCProjectCalcs.activeIdForType('material-tile'), recB.id);
});

async function reachEstimateAreaStep(w) {
  const clickAct = async (act) => {
    for (let i = 0; i < 15; i++) {
      await flush(25);
      const el = w.document.querySelector(`[data-act="${act}"]`);
      if (el) {
        el.dispatchEvent(new w.Event('click', { bubbles: true }));
        return;
      }
    }
    throw new Error(`missing [data-act="${act}"]`);
  };
  await clickAct('type:apartment-new');
  await clickAct('scope:full');
  await clickAct('city:krasnodar');
  for (let i = 0; i < 12; i++) {
    await flush(40);
    if (w.document.querySelector('#area')) break;
    const next = w.document.querySelector('[data-act="next"]:not([disabled])');
    if (next) next.dispatchEvent(new w.Event('click', { bubbles: true }));
  }
  assert.ok(w.document.querySelector('#area'), 'estimate area step');
}

await test('estimate A generic #/calc step4 → library → copy B → back×2 / forward×2', async () => {
  const w = bootFresh({}, '#/calc');
  await reachEstimateAreaStep(w);
  const area = w.document.querySelector('#area');
  area.value = '73';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  await flush(40);
  const idA = w.RCProjectCalcs.activeIdForType('estimate-total');
  assert.ok(idA);
  assert.equal(w.RC.state.estimateInput.area, 73);
  assert.equal(w.RC.state.calcStep, 4);

  w.RCProjectCalcs.calcNavigate('#/projects/calculations');
  await flush(20);
  const recB = w.RCProjectCalcs.copyRecord(idA);
  w.RCProjectCalcs.openRecord(recB.id);
  await flush(40);
  const areaB = w.document.querySelector('#area');
  assert.ok(areaB);
  areaB.value = '83';
  areaB.dispatchEvent(new w.Event('input', { bubbles: true }));
  await flush(40);

  w.history.back();
  await flush(30);
  w.history.back();
  await flush(40);
  assert.equal(w.location.hash.replace(/\?.*$/, ''), '#/calc');
  assert.equal(w.RC.state.estimateInput.area, 73);
  assert.equal(w.RCProjectCalcs.activeIdForType('estimate-total'), idA);
  assert.equal(w.RCProjectCalcs.readCalcHistoryRecordId(), idA);
  assert.equal(w.history.state?.rcCalcRecordId, idA, 'Back must not overwrite history entry record id with B');

  w.history.forward();
  await flush(30);
  w.history.forward();
  await flush(40);
  assert.equal(+w.document.querySelector('#area')?.value || w.RC.state.estimateInput.area, 83);
  assert.equal(w.RCProjectCalcs.activeIdForType('estimate-total'), recB.id);
  const lsBefore = w.rcDemoMemory.getItem(CALC_LS);
  assert.equal(w.RCProjectCalcs.findRecord(idA).inputs.area, 73);
  assert.equal(w.RCProjectCalcs.findRecord(recB.id).inputs.area, 83);
  assert.ok(lsBefore);
});

function completeEstimateRecord(w, areaVal) {
  const input = {
    objectType: 'apartment-new',
    city: 'krasnodar',
    scope: 'full',
    roomType: null,
    area: areaVal,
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
    localityName: '',
    localityRegion: '',
  };
  const est = w.RCCalcInternals.calculateEstimate(input);
  w.RC.state.estimateInput = { ...input };
  w.RCProjectCalcs.saveEstimateResult(est);
  return w.RCProjectCalcs.activeIdForType('estimate-total');
}

async function finishEstimateNaturally(w, areaVal = 73) {
  const input = {
    objectType: 'apartment-new',
    city: 'krasnodar',
    scope: 'full',
    roomType: null,
    area: areaVal,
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
    localityName: '',
    localityRegion: '',
  };
  w.RC.state.estimateInput = { ...input };
  w.RCCalcInternals.finish();
  await flush(40);
}

await test('natural finish on generic #/estimate: back from partial B restores A without ?record=', async () => {
  const docUrl = 'https://synthetic.invalid/client/index.html?release=1&qa_keep=retain';
  const w = bootFresh({}, '#/calc', docUrl, { rcTest: true });
  finishEstimateNaturally(w, 73);
  const idA = w.RCProjectCalcs.activeIdForType('estimate-total');
  assert.ok(idA);
  assert.equal(w.location.hash.replace(/\?.*$/, ''), '#/estimate');
  assert.doesNotMatch(w.location.hash, /record=/);
  assert.equal(w.history.state?.rcCalcRecordId, idA);
  assert.ok(w.RC.state.estimate?.renovation);
  assert.doesNotMatch(w.document.getElementById('app').textContent, /Расчёта пока нет/);
  assert.ok(w.location.href.includes('release=1'));
  const renovationA = w.RC.state.estimate.renovation;

  w.RCProjectCalcs.calcNavigate('#/projects/calculations');
  await flush(25);
  w.RCProjectCalcs.beginNewEstimateDraft();
  await flush(25);
  await reachEstimateAreaStep(w);
  const areaB = w.document.querySelector('#area');
  areaB.value = '83';
  areaB.dispatchEvent(new w.Event('input', { bubbles: true }));
  await flush(40);
  const idB = w.RCProjectCalcs.activeIdForType('estimate-total');
  assert.notEqual(idB, idA);

  w.history.back();
  await flush(35);
  w.history.back();
  await flush(45);
  assert.equal(w.location.hash.replace(/\?.*$/, ''), '#/estimate');
  assert.equal(w.RCProjectCalcs.readCalcHistoryRecordId(), idA);
  assert.equal(w.RCProjectCalcs.activeIdForType('estimate-total'), idA);
  assert.equal(w.RC.state.estimate?.renovation, renovationA);
  assert.doesNotMatch(w.document.getElementById('app').textContent, /Расчёта пока нет/);

  w.history.forward();
  await flush(35);
  w.history.forward();
  await flush(45);
  assert.match(w.location.hash, /\/calc/);
  assert.equal(+w.document.querySelector('#area')?.value, 83);
  assert.equal(w.RCProjectCalcs.activeIdForType('estimate-total'), idB);
});

await test('completed result A then partial B: back restores A frozen result not empty state', async () => {
  const w = bootFresh({}, '#/calc', 'http://127.0.0.1/', { rcTest: true });
  await reachEstimateAreaStep(w);
  const areaB = w.document.querySelector('#area');
  areaB.value = '83';
  areaB.dispatchEvent(new w.Event('input', { bubbles: true }));
  await flush(40);
  const idB = w.RCProjectCalcs.activeIdForType('estimate-total');
  assert.ok(idB);
  assert.equal(w.RCProjectCalcs.findRecord(idB).incomplete, true);
  assert.equal(w.RCProjectCalcs.findRecord(idB).resultSnapshot, null);

  w.RCProjectCalcs.beginNewEstimateDraft();
  await flush(20);
  const idA = completeEstimateRecord(w, 73);
  w.RCProjectCalcs.openRecord(idA);
  await flush(40);
  assert.notEqual(idA, idB);
  const recA = w.RCProjectCalcs.findRecord(idA);
  assert.equal(recA.incomplete, false);
  assert.ok(recA.resultSnapshot?.renovation);
  const renovationA = recA.resultSnapshot.renovation;
  assert.ok(w.document.querySelector('[data-testid="calc-frozen-snapshot"]'));
  assert.equal(w.RC.state._restoredEstimateRecord, idA);

  w.RCProjectCalcs.calcNavigate('#/projects/calculations');
  await flush(25);
  w.RCProjectCalcs.openRecord(idB);
  await flush(40);
  assert.equal(+w.document.querySelector('#area')?.value, 83);
  assert.equal(w.RC.state.estimate, null);
  assert.equal(w.RC.state._restoredCalcRecord, idB);
  assert.equal(w.RC.state._restoredEstimateRecord, null);

  w.history.back();
  await flush(35);
  w.history.back();
  await flush(45);
  assert.match(w.location.hash, /^#\/estimate/);
  assert.equal(w.RCProjectCalcs.readCalcHistoryRecordId(), idA);
  assert.equal(w.RCProjectCalcs.activeIdForType('estimate-total'), idA);
  assert.ok(w.RC.state.estimate);
  assert.equal(w.RC.state.estimate.renovation, renovationA);
  assert.ok(w.document.querySelector('[data-testid="calc-frozen-snapshot"]'));
  assert.doesNotMatch(w.document.getElementById('app').textContent, /Расчёта пока нет/);

  w.history.forward();
  await flush(35);
  w.history.forward();
  await flush(45);
  assert.match(w.location.hash, /\/calc/);
  assert.equal(+w.document.querySelector('#area')?.value, 83);
  assert.equal(w.RCProjectCalcs.activeIdForType('estimate-total'), idB);
  assert.equal(w.RCProjectCalcs.findRecord(idA).inputs.area, 73);
  assert.equal(w.RCProjectCalcs.findRecord(idB).inputs.area, 83);
});

await test('abandoned blank New then back: tile ?record=A edit updates A not duplicate', async () => {
  const w = bootFresh({}, '#/calc/materials/tile');
  w.RCProjectCalcs.saveMaterialSnapshot(
    'tile',
    { area: 37, size: '60', lay: 'straight' },
    w.RCMatCalc.result(w.RCMatCalc.calc('tile')),
    {},
  );
  const idA = w.RCProjectCalcs.activeIdForType('material-tile');
  assert.ok(idA);
  w.RCProjectCalcs.openRecord(idA);
  await flush(30);
  assert.match(w.location.hash, new RegExp(`record=${idA}`));
  assert.equal(+w.document.querySelector('[data-mc="area"]').value, 37);

  w.RCProjectCalcs.calcNavigate('#/projects/calculations');
  await flush(25);
  assert.equal(JSON.parse(w.rcDemoMemory.getItem(CALC_LS)).records.length, 1);
  w.RCProjectCalcs.beginNewEstimateDraft();
  await flush(30);
  assert.equal(w.RCProjectCalcs.isForceNewCalcType('material-tile'), true);
  assert.equal(JSON.parse(w.rcDemoMemory.getItem(CALC_LS)).records.length, 1);

  w.history.back();
  await flush(35);
  w.history.back();
  await flush(45);
  assert.match(w.location.hash, new RegExp(`record=${idA}`));
  assert.equal(w.RCProjectCalcs.isForceNewCalcType('material-tile'), false);
  const area = w.document.querySelector('[data-mc="area"]');
  assert.equal(+area.value, 37);

  area.value = '39';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  await flush(50);
  const env = JSON.parse(w.rcDemoMemory.getItem(CALC_LS));
  assert.equal(env.records.length, 1);
  assert.equal(w.RCProjectCalcs.findRecord(idA).inputs.area, 39);
  assert.equal(w.RCProjectCalcs.activeIdForType('material-tile'), idA);
});

await test('document location.search retained when material draft stamps history', async () => {
  const docUrl = 'https://synthetic.invalid/client/index.html?release=1&qa_keep=retain';
  const w = bootFresh({}, '#/calc/materials/tile', docUrl);
  assert.ok(w.location.search.includes('qa_keep=retain'));
  const area = w.document.querySelector('[data-mc="area"]');
  area.value = '37';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  await flush(50);
  assert.ok(w.location.href.includes('qa_keep=retain'), 'history replaceState must preserve document search');
  assert.ok(w.location.href.includes('release=1'));
});

console.log(`${passed} passed`);
