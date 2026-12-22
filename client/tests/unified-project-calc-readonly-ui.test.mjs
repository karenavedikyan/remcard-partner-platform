#!/usr/bin/env node
/**
 * Read-only wizard semantics, corrupt library honesty, empty-library targets, scoped CSS.
 * node docs/ui-v2/prototype/tests/unified-project-calc-readonly-ui.test.mjs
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

let passed = 0;
async function test(name, fn) {
  await fn();
  passed += 1;
  console.log(`ok ${name}`);
}

await test('shared completed estimate: wizard type picks disabled, click does not change raw', async () => {
  const snap = { total: 1_500_000, min: 1.2, max: 1.3, days: 90, breakdown: [] };
  const envelope = JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_shared_done',
      calcType: 'estimate-total',
      displayName: 'Shared done',
      projectId: 'ujrnark',
      inputs: {
        objectType: 'apartment-new', segment: 'comfort', scope: 'full', city: 'krasnodar',
        area: 60, rooms: 2, stage: 'bare',
      },
      resultSnapshot: snap,
      formatVersion: 1,
      savedAt: '2026-03-01T12:00:00.000Z',
      navPlace: { path: '#/calc', calcStep: 1 },
      incomplete: false,
      meta: {},
    }],
  });
  const w = bootFresh({ [CALC_LS]: envelope }, '#/calc?record=rec_shared_done');
  w.RC.state.projects = [{ id: 'ujrnark', name: 'Общий', shared: true }];
  w.RC.renderApp();
  await flush(30);
  assert.ok(w.document.querySelector('.calc--locked'));
  const picks = [...w.document.querySelectorAll('#calc-body .pick')];
  assert.ok(picks.length >= 6);
  picks.forEach((p) => assert.equal(p.disabled, true, `pick ${p.dataset.act}`));
  const before = w.rcDemoMemory.getItem(CALC_LS);
  const house = w.document.querySelector('[data-act="type:house-new"]');
  house?.dispatchEvent(new w.Event('click', { bubbles: true }));
  await flush(20);
  assert.equal(w.rcDemoMemory.getItem(CALC_LS), before);
  assert.equal(w.RC.state.estimateInput.objectType, 'apartment-new');
});

await test('orphan draft at area step: chips and next disabled, input does not persist', async () => {
  const envelope = JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_orphan_area',
      calcType: 'estimate-total',
      displayName: 'Orphan area',
      projectId: 'gone_proj',
      inputs: {
        objectType: 'apartment-new', segment: null, scope: 'full', city: 'krasnodar',
        area: 73, rooms: 2, stage: 'bare',
      },
      resultSnapshot: null,
      formatVersion: 1,
      savedAt: '2026-03-01T12:00:00.000Z',
      navPlace: { path: '#/calc', calcStep: 4 },
      incomplete: true,
      meta: {},
    }],
  });
  const w = bootFresh({ [CALC_LS]: envelope }, '#/calc?record=rec_orphan_area');
  w.RC.state.projects = [];
  w.RC.renderApp();
  await flush(30);
  assert.ok(w.document.querySelector('.calc--locked'));
  const area = w.document.getElementById('area');
  assert.ok(area?.disabled);
  const chips = [...w.document.querySelectorAll('[data-act^="area:"]')];
  chips.forEach((c) => assert.equal(c.disabled, true));
  const next = w.document.querySelector('[data-act="next"]');
  assert.ok(next?.disabled);
  const before = w.rcDemoMemory.getItem(CALC_LS);
  area.value = '99';
  area.dispatchEvent(new w.Event('input', { bubbles: true }));
  await flush(20);
  assert.equal(w.rcDemoMemory.getItem(CALC_LS), before);
});

await test('orphan rooms 5+: appended Next has data-act and is disabled', async () => {
  const envelope = JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_orphan_rooms',
      calcType: 'estimate-total',
      displayName: 'Orphan rooms',
      projectId: 'gone_proj',
      inputs: {
        objectType: 'apartment-new', segment: null, scope: 'full', city: 'krasnodar',
        area: 73, rooms: 6, stage: 'bare',
      },
      resultSnapshot: null,
      formatVersion: 1,
      savedAt: '2026-03-01T12:00:00.000Z',
      navPlace: { path: '#/calc', calcStep: 5 },
      incomplete: true,
      meta: {},
    }],
  });
  const w = bootFresh({ [CALC_LS]: envelope }, '#/calc?record=rec_orphan_rooms');
  w.RC.state.projects = [];
  w.RC.renderApp();
  await flush(40);
  const rooms = w.document.getElementById('rooms');
  assert.ok(rooms?.disabled);
  const next = w.document.querySelector('.q__foot-actions [data-act="next"]') || w.document.querySelector('[data-act="next"]');
  assert.ok(next);
  assert.equal(next.disabled, true);
  const stepBefore = w.RC.state.calcStep;
  next.dispatchEvent(new w.Event('click', { bubbles: true }));
  await flush(20);
  assert.equal(w.RC.state.calcStep, stepBefore);
});

await test('corrupt material library: copy and attach disabled in DOM', async () => {
  const envelope = JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_bad_mat',
      calcType: 'material-tile',
      displayName: 'Bad tile',
      projectId: null,
      inputs: { not: 'a valid payload' },
      resultSnapshot: { total: 'oops' },
      formatVersion: 1,
      savedAt: '2026-03-01T12:00:00.000Z',
      navPlace: { path: '#/calc/materials/tile' },
      incomplete: false,
      dataTypedInvalid: true,
      meta: {},
    }],
  });
  const w = bootFresh({ [CALC_LS]: envelope }, '#/projects/calculations');
  w.RC.renderApp();
  await flush(20);
  const row = w.document.querySelector('[data-calc-id="rec_bad_mat"]');
  assert.ok(row);
  const copy = row.querySelector('[data-act="copy"]');
  const attach = row.querySelector('[data-act="attach"]');
  assert.equal(copy?.disabled, true);
  assert.equal(attach?.disabled, true);
  const before = w.rcDemoMemory.getItem(CALC_LS);
  const n = JSON.parse(before).records.length;
  copy?.dispatchEvent(new w.Event('click', { bubbles: true }));
  await flush(10);
  assert.equal(JSON.parse(w.rcDemoMemory.getItem(CALC_LS)).records.length, n);
});

await test('empty library links: 44px-class hit targets and CSS contracts present', async () => {
  const w = bootFresh({}, '#/projects/calculations');
  await flush(15);
  const nav = w.document.querySelector('[data-testid="calc-library-empty-nav"]');
  const calc = w.document.querySelector('[data-testid="calc-library-empty-calc"]');
  assert.ok(nav?.classList.contains('calc-library-empty__entry'));
  assert.ok(calc?.classList.contains('calc-library-empty__entry'));
  const css = read('style.css');
  assert.match(css, /\.calc-library-empty__entry[\s\S]*min-height:\s*2\.75rem/);
  assert.match(css, /\.modal__box--calc-proj input:focus-visible/);
  assert.match(css, /\.proj-calcs__acts \.btn\.btn--ghost:disabled/);
  assert.match(css, /\.calc-wizard__fields/);
});

console.log(`${passed} passed`);
