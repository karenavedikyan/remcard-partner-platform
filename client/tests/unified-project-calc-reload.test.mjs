#!/usr/bin/env node
/**
 * First-input same-URL reload: capture actual storage + hash, fresh boot, no ?record=.
 * node docs/ui-v2/prototype/tests/unified-project-calc-reload.test.mjs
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

function bootFresh(storageSeed = {}, hash = '#/') {
  const dom = new JSDOM(
    `<!DOCTYPE html><body>
      <div id="header"></div><div id="app"></div><div id="modal"></div><div id="toast"></div><div id="footer"></div>
    </body></html>`,
    { url: `http://127.0.0.1/${hash}`, runScripts: 'outside-only' },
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
  vm.runInContext(read('client-retained-memory.js'), ctx);
  vm.runInContext(read('project-calcs.js'), ctx);
  vm.runInContext(read('calc.js'), ctx);
  vm.runInContext(read('matcalc.js'), ctx);
  window.RC.renderApp();
  return window;
}

const flush = (ms = 20) => new Promise((r) => setTimeout(r, ms));

async function waitAct(w, act, tries = 15) {
  for (let i = 0; i < tries; i++) {
    await flush(25);
    const el = w.document.querySelector(`[data-act="${act}"]`);
    if (el) return el;
  }
  throw new Error(`missing [data-act="${act}"]`);
}

async function clickAct(w, act) {
  const el = await waitAct(w, act);
  el.dispatchEvent(new w.Event('click', { bubbles: true }));
  await flush(25);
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

await test('material tile: first input same-URL reload restores area 37 in field', async () => {
  const w1 = bootFresh({}, '#/calc/materials/tile');
  const area = w1.document.querySelector('[data-mc="area"]');
  assert.ok(area);
  area.value = '37';
  area.dispatchEvent(new w1.Event('input', { bubbles: true }));
  await flush();
  const capturedHash = w1.location.hash;
  const capturedLs = w1.rcDemoMemory.getItem(CALC_LS);
  assert.equal(capturedHash, '#/calc/materials/tile');
  assert.ok(capturedLs && capturedLs.includes('"area":37') || capturedLs.includes('"area": 37'));
  const sessKeys = [...w1.rcDemoMemory.map.keys()];
  assert.deepEqual(sessKeys.filter((k) => k === SESSION_KEY), []);
  const w2 = bootFresh({ [CALC_LS]: capturedLs }, capturedHash);
  const area2 = w2.document.querySelector('[data-mc="area"]');
  assert.ok(area2);
  assert.equal(area2.value, '37', 'field should match persisted partial input');
  const rec = w2.RCProjectCalcs.resumeActiveDraft('material-tile');
  assert.equal(rec.inputs.area, 37);
});

await test('estimate wizard: partial area 73 step4 same-URL reload restores place and field', async () => {
  const w1 = bootFresh({}, '#/calc');
  await clickAct(w1, 'type:apartment-new');
  await clickAct(w1, 'scope:full');
  await clickAct(w1, 'city:krasnodar');
  for (let i = 0; i < 12; i++) {
    await flush(40);
    if (w1.document.querySelector('#area')) break;
    const next = w1.document.querySelector('[data-act="next"]:not([disabled])');
    if (next) next.dispatchEvent(new w1.Event('click', { bubbles: true }));
  }
  const area = w1.document.querySelector('#area');
  assert.ok(area, 'area step should be visible before reload');
  assert.equal(w1.RC.state.calcStep, 4, 'wizard should reach area step (step 4)');
  area.value = '73';
  area.dispatchEvent(new w1.Event('input', { bubbles: true }));
  await flush();
  const capturedHash = w1.location.hash;
  const capturedLs = w1.rcDemoMemory.getItem(CALC_LS);
  assert.equal(capturedHash, '#/calc');
  assert.ok(capturedLs && capturedLs.includes('73'));
  const w2 = bootFresh({ [CALC_LS]: capturedLs }, capturedHash);
  assert.equal(w2.RC.state.estimateInput.area, 73);
  assert.equal(w2.RC.state.calcStep, 4);
  const area2 = w2.document.querySelector('#area');
  assert.ok(area2, 'area field should render on reload at saved step');
  assert.equal(+area2.value, 73);
  assert.equal(w2.RCDemoMem?.getSelectedRecord?.(), null);
});

await test('material reload: incomplete draft with stale snapshot bytes does not show frozen old total', async () => {
  const snap = { total: 132683, mat: 100, lines: [{ k: 'main', n: 'X', qty: 1, unit: 'm²', price: 1, sum: 1 }], seg: { label: 'Комфорт' } };
  const envelope = JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_tile_1',
      calcType: 'material-tile',
      displayName: 'Плитка',
      projectId: null,
      inputs: { area: '', size: '60', lay: 'straight' },
      resultSnapshot: snap,
      formatVersion: 1,
      savedAt: new Date().toISOString(),
      navPlace: { path: '#/calc/materials/tile' },
      incomplete: true,
      meta: {},
    }],
  });
  const w = bootFresh({ [CALC_LS]: envelope }, '#/calc/materials/tile');
  assert.equal(w.RC.state.calcViewFrozen, false);
  assert.doesNotMatch(w.document.getElementById('app').innerHTML, /132\s?683/);
});

console.log(`${passed} passed`);
