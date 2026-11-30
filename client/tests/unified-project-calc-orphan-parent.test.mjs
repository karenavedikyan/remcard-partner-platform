#!/usr/bin/env node
/**
 * Orphan project binding after reload: lock UI, library section, explicit recovery.
 * node docs/ui-v2/prototype/tests/unified-project-calc-orphan-parent.test.mjs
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
    window, document: window.document, location: window.location, history: window.history,
    console, rcDemoMemory, rcDemoMemory,
    navigator: { clipboard: { writeText: () => Promise.resolve() } },
    setTimeout: window.setTimeout.bind(window), clearTimeout: window.clearTimeout.bind(window),
    requestAnimationFrame: (fn) => fn(), URLSearchParams: window.URLSearchParams,
    Event: window.Event, CustomEvent: window.CustomEvent, KeyboardEvent: window.KeyboardEvent,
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

const flush = (ms = 25) => new Promise((r) => setTimeout(r, ms));

function orphanEstimateEnvelope(projectId = 'proj_missing_q16737v') {
  const input = {
    objectType: 'apartment-new',
    segment: 'comfort',
    scope: 'full',
    city: 'krasnodar',
    area: 73,
    rooms: 2,
    stage: 'bare',
  };
  return JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_est_orphan',
      calcType: 'estimate-total',
      displayName: 'Объект 73 м²',
      projectId,
      inputs: input,
      resultSnapshot: null,
      formatVersion: 1,
      savedAt: '2026-03-01T12:00:00.000Z',
      navPlace: { path: '#/calc', calcStep: 4 },
      incomplete: true,
      meta: {},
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

await test('reload with missing parent: wizard shows notice, area disabled, edit does not persist', async () => {
  const envelope = orphanEstimateEnvelope();
  const w = bootFresh({ [CALC_LS]: envelope }, '#/calc?record=rec_est_orphan');
  w.RC.state.projects = [];
  assert.ok(w.document.querySelector('[data-testid="calc-record-parent-unavailable"]'));
  const before = w.rcDemoMemory.getItem(CALC_LS);
  const area = w.document.querySelector('#area');
  assert.ok(area);
  assert.equal(area.disabled, true);
  area.value = '75';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  await flush(40);
  assert.equal(w.rcDemoMemory.getItem(CALC_LS), before);
  assert.equal(w.RCProjectCalcs.findRecord('rec_est_orphan').inputs.area, 73);
});

await test('library lists orphan binding in dedicated group, not as ordinary unbound', async () => {
  const envelope = orphanEstimateEnvelope();
  const w = bootFresh({ [CALC_LS]: envelope }, '#/projects/calculations');
  w.RC.state.projects = [];
  w.RC.renderApp();
  await flush(20);
  assert.ok(w.document.querySelector('[data-testid="calc-group-unavailable-parent"]'));
  assert.ok(w.document.querySelector('[data-testid="calc-orphan-parent-notice"]'));
  const none = w.document.querySelector('[data-testid="calc-group-none"]');
  assert.equal(none, null);
  assert.ok(w.document.querySelector('[data-act="detach"][data-id="rec_est_orphan"]'));
});

await test('detach makes record editable; copy creates unbound writable duplicate', async () => {
  const envelope = orphanEstimateEnvelope();
  const w = bootFresh({ [CALC_LS]: envelope }, '#/projects/calculations');
  w.RC.state.projects = [];
  w.RC.renderApp();
  assert.ok(w.RCProjectCalcs.attachRecord('rec_est_orphan', null));
  w.location.hash = '#/calc?record=rec_est_orphan';
  w.RC.renderApp();
  await flush(30);
  const area = w.document.querySelector('#area');
  assert.ok(area);
  assert.notEqual(area.disabled, true);
  const before = w.rcDemoMemory.getItem(CALC_LS);
  area.value = '75';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  await flush(50);
  assert.notEqual(w.rcDemoMemory.getItem(CALC_LS), before);
  assert.equal(w.RCProjectCalcs.findRecord('rec_est_orphan').inputs.area, 75);
  assert.equal(w.RCProjectCalcs.findRecord('rec_est_orphan').projectId, null);

  w.RC.state.projects = [];
  const env2 = w.rcDemoMemory.getItem(CALC_LS);
  const reparsed = JSON.parse(env2);
  reparsed.records[0].projectId = 'gone_again';
  reparsed.records[0].inputs.area = 80;
  w.rcDemoMemory.setItem(CALC_LS, JSON.stringify(reparsed));
  w.RCProjectCalcs.loadCalcRecords();
  const copy = w.RCProjectCalcs.copyRecord(reparsed.records[0].id);
  assert.ok(copy);
  assert.equal(copy.projectId, null);
  assert.equal(copy.inputs.area, 80);
});

await test('material orphan: notice, disabled params, persist blocked', async () => {
  const envelope = JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_tile_orphan',
      calcType: 'material-tile',
      displayName: 'Плитка',
      projectId: 'proj_missing',
      inputs: { area: 37, size: '60', lay: 'straight' },
      resultSnapshot: null,
      formatVersion: 1,
      savedAt: '2026-03-01T12:00:00.000Z',
      navPlace: { path: '#/calc/materials/tile' },
      incomplete: true,
      meta: {},
    }],
  });
  const w = bootFresh({ [CALC_LS]: envelope }, '#/calc/materials/tile?record=rec_tile_orphan');
  w.RC.state.projects = [];
  w.RC.renderApp();
  assert.ok(w.document.querySelector('[data-testid="calc-record-parent-unavailable"]'));
  const before = w.rcDemoMemory.getItem(CALC_LS);
  const area = w.document.querySelector('[data-mc="area"]');
  assert.ok(area?.disabled);
  area.value = '39';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  await flush(40);
  assert.equal(w.rcDemoMemory.getItem(CALC_LS), before);
  assert.equal(w.RCProjectCalcs.findRecord('rec_tile_orphan').inputs.area, 37);
});

await test('shared canonical parent: single project group, readonly UI, copy yields unbound editable', async () => {
  const envelope = JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_est_shared',
      calcType: 'estimate-total',
      displayName: 'Shared bound',
      projectId: 'ujrnark',
      inputs: { objectType: 'apartment-new', segment: 'comfort', scope: 'full', city: 'krasnodar', area: 60, rooms: 2, stage: 'bare' },
      resultSnapshot: null,
      formatVersion: 1,
      savedAt: '2026-03-01T12:00:00.000Z',
      navPlace: { path: '#/calc', calcStep: 4 },
      incomplete: true,
      meta: {},
    }],
  });
  const w = bootFresh({ [CALC_LS]: envelope }, '#/projects/calculations');
  w.RC.state.projects = [{ id: 'ujrnark', name: 'Общий маршрут', shared: true }];
  w.RC.renderApp();
  await flush(20);
  assert.equal(w.document.querySelectorAll('[data-testid="calc-group-unavailable-parent"]').length, 0);
  assert.ok(w.document.querySelector('[data-testid="proj-calcs-project-ujrnark"]'));
  assert.equal(w.document.querySelectorAll('[data-calc-id="rec_est_shared"]').length, 1);
  assert.equal(w.RCProjectCalcs.isOrphanProjectBinding(w.RCProjectCalcs.findRecord('rec_est_shared')), false);
  assert.equal(w.RCProjectCalcs.isSharedProjectBinding(w.RCProjectCalcs.findRecord('rec_est_shared')), true);
  const copy = w.RCProjectCalcs.copyRecord('rec_est_shared');
  assert.ok(copy);
  assert.equal(copy.projectId, null);
  const before = w.rcDemoMemory.getItem(CALC_LS);
  assert.equal(w.RCProjectCalcs.findRecord('rec_est_shared').inputs.area, 60);
  w.location.hash = '#/calc?record=rec_est_shared';
  w.RC.renderApp();
  await flush(30);
  assert.ok(w.document.querySelector('[data-testid="calc-record-parent-readonly"]'));
  const area = w.document.querySelector('#area');
  assert.ok(area?.disabled);
  area.value = '99';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  await flush(40);
  assert.equal(w.rcDemoMemory.getItem(CALC_LS), before);
});

console.log(`${passed} passed`);
