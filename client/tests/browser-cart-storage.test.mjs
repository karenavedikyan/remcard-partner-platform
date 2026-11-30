#!/usr/bin/env node
/**
 * Browser cart: malformed/stale persistence, qty bounds, dedupe, storage honesty.
 * node docs/ui-v2/prototype/tests/browser-cart-storage.test.mjs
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
const CART_LS = 'rc_browser_cart_v1';

function makeMemoryLocalStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
  };
}

function bootCatalog({ storage, clearStorage = !storage, rcDemoMemory = false } = {}) {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="app"></div></body></html>', {
    url: 'http://127.0.0.1/#/catalog/list',
  });
  const { window } = dom;
  const rcDemoMemory = storage || makeMemoryLocalStorage();
  Object.defineProperty(window, 'rcDemoMemory', { value: rcDemoMemory, configurable: true });
  if (clearStorage) rcDemoMemory.clear();
  if (rcDemoMemory) window.rcDemoMemory = {};
  window.RC_R = () => true;
  const ctx = {
    window,
    document: window.document,
    console,
    rcDemoMemory: rcDemoMemory,
    setTimeout: window.setTimeout.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
    Map,
    Array,
    JSON,
    Number,
    String,
  };
  vm.createContext(ctx);
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('catalog-data.js'), ctx);
  vm.runInContext(
    `window.RC = {
      D: window.RC_DATA, esc: (s) => String(s ?? ''), fmt: (n) => String(Math.round(n)), plural: () => '',
      qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)),
      go: () => {}, icon: () => '', state: { cart: [] }, activeProject: () => null,
      modal: () => {}, closeModal: () => {}, toast: (m) => { window._toasts = (window._toasts || []).concat(m); },
      route: (p, fn) => { if (p === '/catalog/list') window._pageList = fn; },
      renderApp: () => { window._lastListHtml = window._pageList ? window._pageList({}) : ''; }
    };`,
    ctx
  );
  vm.runInContext(read('catalog.js'), ctx);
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

function mountListHtml(w) {
  const app = w.document.getElementById('app');
  w.RC.renderApp();
  app.innerHTML = w._lastListHtml;
  return app;
}

test('dedupe first-wins: duplicate qty2 identity stays qty2 not qty4', () => {
  const w = bootCatalog();
  const { dedupeCartLines } = w.RCCat.__testHooks;
  const out = dedupeCartLines([
    { type: 'p', id: 'p004', qty: 2 },
    { type: 'p', id: 'p004', qty: 2 },
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0].qty, 2);
});

test('mixed v1 valid+invalid row: readonly, bytes preserved, persist blocked', () => {
  const raw = JSON.stringify({
    v: 1,
    lines: [
      { type: 'p', id: 'p004', qty: 1 },
      { type: 'x', id: 'bad', qty: 1 },
    ],
  });
  const ls = makeMemoryLocalStorage({ [CART_LS]: raw });
  const w = bootCatalog({ storage: ls });
  assert.equal(w.RC.state.cart.length, 0);
  assert.equal(w.RCCat.ensureCartWritable(), false);
  w.RCCat.addLinesFromMatcalc('p037', 1, null, false);
  assert.equal(w.RC.state.cart.length, 0);
  assert.equal(w.rcDemoMemory.getItem(CART_LS), raw);
});

test('readonly v999: matcalc entry does not mutate cart', () => {
  const raw = JSON.stringify({ v: 999, lines: [{ type: 'p', id: 'p004', qty: 1 }] });
  const ls = makeMemoryLocalStorage({ [CART_LS]: raw });
  const w = bootCatalog({ storage: ls });
  assert.equal(w.RCCat.ensureCartWritable(), false);
  assert.equal(w.RCCat.addLinesFromMatcalc('tile-marble', 3, null, false), false);
  assert.equal(w.RC.state.cart.length, 0);
  assert.equal(w.rcDemoMemory.getItem(CART_LS), raw);
});

test('hostile stored id: no #qa-id-injected in mounted DOM', () => {
  const hostile = '"><img id="qa-id-injected" src="x">';
  const raw = JSON.stringify({ v: 1, lines: [{ type: 'p', id: hostile, qty: 1 }] });
  const w = bootCatalog({ storage: makeMemoryLocalStorage({ [CART_LS]: raw }) });
  assert.equal(w.RC.state.cart.length, 0);
  w.RC.state.cart = [{ type: 'p', id: hostile, qty: 1 }];
  mountListHtml(w);
  assert.equal(w.document.querySelector('#qa-id-injected'), null);
  assert.doesNotMatch(w._lastListHtml, /data-qty="\s*"><img/i);
});

test('hostile qty object does not throw during sanitize', () => {
  const w = bootCatalog();
  const hostile = { valueOf: null, toString: null };
  assert.doesNotThrow(() => w.RCCat.__testHooks.sanitizeCartQty(hostile));
  assert.equal(w.RCCat.__testHooks.sanitizeCartQty(hostile), 1);
  assert.equal(w.RCCat.addLinesFromMatcalc('p004', hostile, null, false), true);
  assert.equal(w.RC.state.cart[0]?.qty, 1);
});

test('rcDemoMemory: notice never claims ordinary persistent browser', () => {
  const w = bootCatalog({ rcDemoMemory: true });
  const n = w.RCCat.cartStorageNotice();
  assert.match(n, /rcDemoMemory|предпросмотра|перезагрузки страницы/i);
  assert.doesNotMatch(n, /Синхронизация с аккаунтом/i);
  assert.doesNotMatch(n, /^Только в этом браузере/i);
});

test('stale pill uses scoped class not global pill at 11px', () => {
  const w = bootCatalog();
  w.RC.state.cart = [{ type: 'p', id: '__missing_product__', qty: 1 }];
  w.RC.renderApp();
  assert.match(w._lastListHtml, /cart-stale-pill/);
  assert.doesNotMatch(w._lastListHtml, /Нет в каталоге[\s\S]*<span class="pill">сохранено/);
});

test('hostile persisted qty (p004): no injected DOM', () => {
  const hostile = '<img id="qa-injected" src="x">';
  const raw = JSON.stringify({ v: 1, lines: [{ type: 'p', id: 'p004', qty: hostile }] });
  const w = bootCatalog({ storage: makeMemoryLocalStorage({ [CART_LS]: raw }) });
  assert.equal(parsedWritableQtyOnly(w, raw), true);
  mountListHtml(w);
  assert.equal(w.document.querySelector('#qa-injected'), null);
});

function parsedWritableQtyOnly(w, raw) {
  const parsed = w.RCCat.__testHooks.parseStoredCart(raw);
  if (!parsed.writable) return false;
  return parsed.lines[0]?.qty === 1;
}

test('no destructive reset API exported', () => {
  const w = bootCatalog();
  assert.equal(w.RCCat.resetCartStorage, undefined);
  assert.doesNotMatch(w._pageList({}), /list-reset-storage|Сбросить хранилище/i);
});

test('reload restores cart on shared persistent rcDemoMemory (no rcDemoMemory)', () => {
  const shared = makeMemoryLocalStorage();
  const w1 = bootCatalog({ storage: shared });
  w1.RC.state.cart = [{ type: 'p', id: 'p004', qty: 3 }];
  w1.RCCat.persistCart();
  const w2 = bootCatalog({ storage: shared });
  assert.equal(w2.RC.state.cart.length, 1);
  assert.equal(w2.RC.state.cart[0].qty, 3);
});

if (process.exitCode) {
  console.error('Some tests failed');
} else {
  console.log(`${passed} passed`);
}
