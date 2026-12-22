#!/usr/bin/env node
/**
 * Full-stack DOM: core.js modal/ask + project-calcs dialogs + calc session reset.
 * node docs/ui-v2/prototype/tests/unified-project-calc-integration.test.mjs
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

function makeMemoryLocalStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
  };
}

function bootFull(hash = '#/projects/calculations', { rcTest = true } = {}) {
  const dom = new JSDOM(
    `<!DOCTYPE html><body>
      <div id="header"></div><div id="app"></div><div id="modal"></div><div id="toast"></div><div id="footer"></div>
    </body></html>`,
    { url: `http://127.0.0.1/${hash}`, runScripts: 'outside-only' },
  );
  const { window } = dom;
  const rcDemoMemory = makeMemoryLocalStorage();
  Object.defineProperty(window, 'rcDemoMemory', { value: rcDemoMemory, configurable: true });
  window.RC_RELEASE = 1;
  window.RC_R = () => false;
  if (rcTest) window.RC_TEST = true;
  else delete window.RC_TEST;
  const ctx = {
    window,
    document: window.document,
    location: window.location,
    console,
    rcDemoMemory,
    rcDemoMemory: makeMemoryLocalStorage(),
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
  try {
    window.dispatchEvent(new window.Event('DOMContentLoaded'));
  } catch (e) {
  }
  window.RC.renderApp();
  return window;
}

function flush(ms = 0) {
  return new Promise((r) => setTimeout(r, ms));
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

await test('external closeModal detaches calc-proj Escape listener before baseline ask', async () => {
  const w = bootFull();
  w.RC.state.projects = [{ id: 'p1', name: 'One' }];
  const rec = w.RCProjectCalcs.upsertRecord({ calcType: 'estimate-total', displayName: 'Est A' });
  assert.ok(rec);
  w.location.hash = '#/projects/calculations';
  w.RC.renderApp();
  const rename = w.document.querySelector(`[data-act="rename"][data-id="${rec.id}"]`);
  assert.ok(rename);
  rename.dispatchEvent(new w.Event('click', { bubbles: true }));
  assert.equal(w.RCProjectCalcsTest.getCalcProjDialogActive(), true);
  assert.ok(w.document.querySelector('#modal.is-open'));
  w.RC.closeModal();
  await flush(0);
  assert.equal(w.RCProjectCalcsTest.getCalcProjDialogActive(), false);
  const askPromise = w.RC.ask('Подтвердите');
  await flush(0);
  assert.ok(w.document.querySelector('#modal.is-open'), 'ask modal should open');
  let escapeAllowed = true;
  const probe = (e) => {
    if (e.key === 'Escape') escapeAllowed = !e.defaultPrevented;
  };
  w.document.addEventListener('keydown', probe, true);
  w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  w.document.removeEventListener('keydown', probe, true);
  assert.equal(escapeAllowed, true, 'stale calc-proj listener must not capture Escape after external close');
  w.document.querySelector('#modal [data-close]').dispatchEvent(new w.Event('click', { bubbles: true }));
  assert.equal(await askPromise, null);
});

await test('rename save returns focus to surviving opener in new DOM (not BODY)', async () => {
  const w = bootFull();
  w.RC.state.projects = [{ id: 'p1', name: 'One' }];
  const rec = w.RCProjectCalcs.upsertRecord({ calcType: 'estimate-total', displayName: 'Before' });
  w.location.hash = '#/projects/calculations';
  w.RC.renderApp();
  const rename = w.document.querySelector(`[data-act="rename"][data-id="${rec.id}"]`);
  rename.dispatchEvent(new w.Event('click', { bubbles: true }));
  const input = w.document.querySelector('#calc-rename');
  input.value = 'After name';
  w.document.querySelector('#calc-rename-save').dispatchEvent(new w.Event('click', { bubbles: true }));
  await flush(20);
  const active = w.document.activeElement;
  assert.notEqual(active.tagName, 'BODY');
  assert.equal(active.dataset.act, 'rename');
  assert.equal(active.dataset.id, rec.id);
  assert.equal(active.isConnected, true);
});

await test('attach save returns focus to surviving attach button after rerender', async () => {
  const w = bootFull();
  w.RC.state.projects = [{ id: 'p1', name: 'One' }, { id: 'p2', name: 'Two' }];
  const rec = w.RCProjectCalcs.upsertRecord({ calcType: 'estimate-total', displayName: 'X', projectId: null });
  w.location.hash = '#/projects/calculations';
  w.RC.renderApp();
  const attach = w.document.querySelector(`[data-act="attach"][data-id="${rec.id}"]`);
  attach.dispatchEvent(new w.Event('click', { bubbles: true }));
  const sel = w.document.querySelector('#calc-attach-pj');
  sel.value = 'p2';
  w.document.querySelector('#calc-attach-save').dispatchEvent(new w.Event('click', { bubbles: true }));
  await flush(20);
  const active = w.document.activeElement;
  assert.equal(active.dataset.act, 'attach');
  assert.equal(active.dataset.id, rec.id);
});

await test('beginNewEstimateDraft resets wizard RAM; prior project record bytes unchanged', async () => {
  const w = bootFull();
  w.RC.state.projects = [{ id: 'p1', name: 'One' }, { id: 'p2', name: 'Two' }];
  w.RC.state.activeProjectId = 'p1';
  w.RC.state.estimateInput = {
    objectType: 'apartment-new',
    city: 'krasnodar',
    scope: 'full',
    roomType: null,
    area: 177,
    rooms: 5,
    stage: 'bare',
    segment: 'premium',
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
  w.RC.state.calcStep = 8;
  w.RC.state.calcViewFrozen = true;
  w.RC.state.estimate = { renovation: 9_999_999 };
  w.RC.state.activeCalcRecordId = 'stale-active';
  w.RCProjectCalcs.autosaveEstimate({ ...w.RC.state.estimateInput });
  const idP1 = w.RC.state.calcRecords[0].id;
  w.location.hash = '#/projects/calculations';
  w.RC.renderApp();
  const newBtn = w.document.querySelector('[data-testid="proj-calcs-project-p2"] [data-act="new-calc"]');
  assert.ok(newBtn);
  newBtn.dispatchEvent(new w.Event('click', { bubbles: true }));
  assert.equal(w.RC.state.activeProjectId, 'p2');
  assert.equal(w.RC.state.calcStep, 1);
  assert.equal(w.RC.state.estimateInput.area, 60);
  assert.equal(w.RC.state.estimateInput.segment, null);
  assert.equal(w.RC.state.estimateInput.rooms, 2);
  assert.equal(w.RC.state.estimateInput.objectType, null);
  assert.equal(w.RC.state.calcViewFrozen, false);
  assert.equal(w.RC.state.estimate, null);
  assert.equal(w.RC.state.activeCalcRecordId, null);
  const savedP1 = w.RCProjectCalcs.findRecord(idP1);
  assert.equal(savedP1.inputs.area, 177);
  assert.equal(savedP1.inputs.segment, 'premium');
});

await test('beginNewEstimateDraft resets session via RCCalc without RC_TEST', async () => {
  const w = bootFull('#/projects/calculations', { rcTest: false });
  assert.ok(w.RCCalc.beginNewEstimateSession, 'public RCCalc API');
  assert.equal(w.RCCalcInternals, undefined);
  w.RC.state.projects = [{ id: 'p1', name: 'One' }, { id: 'p2', name: 'Two' }];
  w.RC.state.estimateInput.area = 177;
  w.RC.state.calcStep = 8;
  w.RC.state.calcViewFrozen = true;
  w.location.hash = '#/projects/calculations';
  w.RC.renderApp();
  const newBtn = w.document.querySelector('[data-testid="proj-calcs-project-p2"] [data-act="new-calc"]');
  newBtn.dispatchEvent(new w.Event('click', { bubbles: true }));
  assert.equal(w.RC.state.estimateInput.area, 60);
  assert.equal(w.RC.state.calcStep, 1);
});

await test('new calc project two: material tile draft does not overwrite project one tile', async () => {
  const w = bootFull('#/projects/calculations', { rcTest: false });
  w.RCCatalogData = { products: [], services: [], categories: [] };
  w.RC.state.projects = [{ id: 'p1', name: 'One' }, { id: 'p2', name: 'Two' }];
  w.RC.state.activeProjectId = 'p1';
  w.RCProjectCalcs.autosaveMaterial('tile', { area: 27, size: '60', lay: 'straight' }, {}, {});
  const idOne = w.RC.state.calcRecords[0].id;
  assert.equal(w.RC.state.calcRecords[0].projectId, 'p1');
  w.location.hash = '#/projects/calculations';
  w.RC.renderApp();
  w.document.querySelector('[data-testid="proj-calcs-project-p2"] [data-act="new-calc"]').dispatchEvent(new w.Event('click', { bubbles: true }));
  w.location.hash = '#/calc/materials/tile';
  w.RC.renderApp();
  w.document.dispatchEvent(new w.CustomEvent('rc:rendered', { detail: { path: '/calc/materials/tile', params: { id: 'tile' } } }));
  const area = w.document.querySelector('[data-mc="area"]');
  area.value = '88';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  await flush(20);
  assert.equal(w.RC.state.calcRecords.length, 2);
  const recOne = w.RCProjectCalcs.findRecord(idOne);
  assert.equal(recOne.inputs.area, 27);
  const recTwo = w.RC.state.calcRecords.find((r) => r.id !== idOne);
  assert.equal(recTwo.projectId, 'p2');
  assert.equal(recTwo.inputs.area, 88);
});

console.log(`${passed} passed`);
