#!/usr/bin/env node
/** node docs/ui-v2/prototype/tests/unified-project-calc-narrow-fix.test.mjs */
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

function relLum(hex) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
function contrast(fg, bg) {
  const L1 = relLum(fg);
  const L2 = relLum(bg);
  const hi = Math.max(L1, L2);
  const lo = Math.min(L1, L2);
  return (hi + 0.05) / (lo + 0.05);
}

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

function boot(storageSeed = {}, hash = '#/', r2 = false) {
  const dom = new JSDOM(`<!DOCTYPE html><body><div id="header"></div><div id="app"></div><div id="modal"></div><div id="toast"></div><div id="footer"></div></body>`, {
    url: 'http://127.0.0.1/', runScripts: 'outside-only',
  });
  const { window } = dom;
  const rcDemoMemory = makeMemoryLocalStorage(storageSeed);
  Object.defineProperty(window, 'rcDemoMemory', { value: rcDemoMemory, configurable: true });
  Object.defineProperty(window, 'rcDemoMemory', { value: makeMemoryLocalStorage(), configurable: true });
  window.RC_RELEASE = 2;
  window.RC_R = (n) => (n === 2 ? r2 : false);
  window.RCCatalogData = { products: [], services: [], categories: [] };
  const ctx = {
    window, document: window.document, location: window.location, history: window.history,
    console, rcDemoMemory, navigator: { clipboard: { writeText: () => Promise.resolve() } },
    setTimeout: window.setTimeout.bind(window), clearTimeout: window.clearTimeout.bind(window),
    requestAnimationFrame: (fn) => fn(), URLSearchParams: window.URLSearchParams,
    Event: window.Event, CustomEvent: window.CustomEvent,
  };
  vm.createContext(ctx);
  for (const f of ['data.js', 'nav-data.js', 'core.js', 'project-calcs.js', 'calc.js', 'matcalc.js']) {
    vm.runInContext(read(f), ctx);
  }
  window.location.hash = hash.startsWith('#') ? hash : `#${hash}`;
  window.RC.renderApp();
  return window;
}

const flush = (ms = 30) => new Promise((r) => setTimeout(r, ms));
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log(`ok ${name}`); };

await ok('R2 material: business segment click changes ui.seg', async () => {
  const envelope = JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_mat_r2',
      calcType: 'material-tile',
      displayName: 'Tile',
      projectId: null,
      inputs: { area: 20, waste: 10 },
      resultSnapshot: null,
      formatVersion: 1,
      savedAt: '2026-03-01T12:00:00.000Z',
      navPlace: { path: '#/calc/materials/tile' },
      incomplete: true,
      meta: { seg: 'comfort', prices: {}, work: false, product: '' },
    }],
  });
  const w = boot({ [CALC_LS]: envelope }, '#/calc/materials/tile?record=rec_mat_r2', true);
  await flush(40);
  assert.ok(w.document.querySelector('[data-mc-seg="comfort"]')?.classList.contains('is-on'));
  const biz = w.document.querySelector('[data-mc-seg="business"]');
  assert.ok(biz);
  biz.dispatchEvent(new w.Event('click', { bubbles: true }));
  await flush(80);
  assert.ok(w.document.querySelector('[data-mc-seg="business"]')?.classList.contains('is-on'));
});

await ok('locked material: segment buttons disabled in markup', async () => {
  const envelope = JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_mat_lock',
      calcType: 'material-tile',
      displayName: 'Locked',
      projectId: 'shared1',
      inputs: { area: 20, waste: 10 },
      resultSnapshot: { total: 1000 },
      formatVersion: 1,
      savedAt: '2026-03-01T12:00:00.000Z',
      navPlace: { path: '#/calc/materials/tile' },
      incomplete: false,
      meta: { seg: 'comfort' },
    }],
  });
  const w = boot({ [CALC_LS]: envelope }, '#/calc/materials/tile?record=rec_mat_lock', true);
  w.RC.state.projects = [{ id: 'shared1', name: 'S', shared: true }];
  w.RC.renderApp();
  await flush(40);
  const biz = w.document.querySelector('[data-mc-seg="business"]');
  assert.equal(biz?.disabled, true);
});

await ok('corrupt orphan: detach disabled', async () => {
  const envelope = JSON.stringify({
    v: 1,
    records: [{
      id: 'rec_bad_orphan',
      calcType: 'estimate-total',
      displayName: 'Bad orphan',
      projectId: 'missing_p',
      inputs: {
        objectType: 'apartment-new', segment: 'comfort', scope: 'full', city: 'krasnodar',
        area: 60, rooms: 2, stage: 'bare',
      },
      resultSnapshot: { total: { toString: null, valueOf: null } },
      formatVersion: 1,
      savedAt: '2026-03-01T12:00:00.000Z',
      navPlace: { path: '#/calc' },
      incomplete: false,
      meta: {},
    }],
  });
  const w = boot({ [CALC_LS]: envelope }, '#/projects/calculations');
  w.RC.state.projects = [];
  w.RC.renderApp();
  await flush(20);
  assert.ok(w.RCProjectCalcs.findRecord('rec_bad_orphan').dataTypedInvalid);
  const detach = w.document.querySelector('[data-calc-id="rec_bad_orphan"] [data-act="detach"]');
  assert.equal(detach?.disabled, true);
  const before = w.rcDemoMemory.getItem(CALC_LS);
  detach?.dispatchEvent(new w.Event('click', { bubbles: true }));
  assert.equal(w.rcDemoMemory.getItem(CALC_LS), before);
});

await ok('CSS contrast pairs >= 4.5', async () => {
  const cart = contrast('#ffffff', '#585e59');
  assert.ok(cart >= 4.5, `cart light ${cart}`);
  const sub = contrast('#4a4f48', '#f2f1ee');
  assert.ok(sub >= 4.5, `locked subtitle light ${sub}`);
  const subDark = contrast('#c2cdc5', '#25312b');
  assert.ok(subDark >= 4.5, `locked subtitle dark ${subDark}`);
  assert.match(read('style.css'), /fieldset\.calc-wizard__fields:disabled \.pick span/);
});

console.log(`${passed} passed`);
