#!/usr/bin/env node
/** Catalog «Вернуться к текущему шагу»: capture, preserve, restore, stale/missing. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');

function loadHarness() {
  const dom = new JSDOM(
    `<!DOCTYPE html><html><body><div id="app"></div><div id="modal"></div><div id="toast"></div></body></html>`,
    { url: 'http://127.0.0.1/#/navigator' }
  );
  const { window } = dom;
  window.RC_R = () => true;
  window.RC_TEST = true;
  window.requestAnimationFrame = (fn) => fn();
  window.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeListener() {} });
  const goLog = [];
  const ctx = {
    window,
    document: window.document,
    console,
    setTimeout: window.setTimeout.bind(window),
    requestAnimationFrame: window.requestAnimationFrame,
    KeyboardEvent: window.KeyboardEvent,
    URLSearchParams,
  };
  vm.createContext(ctx);
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(read('catalog-data.js'), ctx);
  vm.runInContext(
    `window.RCCalc = { applicableL1: () => window.NAV.stagesL1, pricingLevel: () => 'standard', durArea: (a) => a, by: (arr, id) => arr.find((x) => x.id === id), calculateEstimate: () => ({ breakdown: [], renovation: 1 }) };
    window.RC = {
      D: window.RC_DATA, NAV: window.NAV,
      esc: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;'),
      fmt: (n) => String(n), money: (n) => String(n), moneyShort: (n) => String(n),
      plural: (n, one, few, many) => one, duration: () => '', dateRu: () => '', uid: (() => { let n = 0; return () => 'u' + ++n; })(),
      qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)),
      parseHash: () => {
        const h = (window.location.hash || '#/').replace(/^#/, '');
        const [path, query = ''] = h.split('?');
        const params = Object.fromEntries(new URLSearchParams(query));
        return { path, params };
      },
      go: (hash) => { window._goLog.push(hash); window.location.hash = hash; },
      icon: () => '', stageIcon: () => '',
      state: { projects: [], activeProjectId: null, cart: [] },
      activeProject: () => window.RC.state.projects.find((p) => p.id === window.RC.state.activeProjectId) || null,
      modal: () => {}, closeModal: () => {}, toast: () => {},
      route: (p, fn) => {
        window._routes = window._routes || {};
        window._routes[p] = fn;
      },
      renderApp: () => {
        const { path, params } = window.RC.parseHash();
        let handler = window._routes[path];
        let m;
        if (!handler && (m = path.match(/^\\/catalog\\/(p|s)\\/([\\w-]+)$/))) {
          handler = window._routes['/catalog/' + m[1] + '/:id'];
          params.id = m[2];
        }
        if (handler) window._lastHtml = handler(params);
      },
    };`,
    ctx
  );
  vm.runInContext(read('client-retained-memory.js'), ctx);
  vm.runInContext(read('delegation-demo.js'), ctx);
  vm.runInContext(read('navigator.js'), ctx);
  vm.runInContext(read('catalog.js'), ctx);
  window._goLog = goLog;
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

function secondL2(p, l1) {
  const list = window.RCNav.stages(p).length ? p : p;
  const l1obj = window.NAV.stagesL1.find((x) => x.id === l1.id);
  const l2s = l1obj.stages.filter((s) => s.objectTypes.includes(p.objectType));
  return l2s[1];
}

test('goods from non-first L2 captures nrp/nrl1/nrl2 in href', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.projects = [p];
  w.RC.state.activeProjectId = p.id;
  const l1 = w.RCNav.currentL1(p);
  p.introSeen[l1.id] = true;
  const l2b = w.NAV.stagesL1[0].stages.filter((s) => s.objectTypes.includes('apartment-new'))[1];
  assert.ok(l2b, 'fixture L2[1]');
  w.RCNavTest.setNavView({ liteL2: l2b.id, liteTransientProjectId: p.id });
  const bar = w.RCNavTest.navContextActionsBar(p, l1, { l2: l2b });
  assert.match(bar, /nrp=/);
  assert.match(bar, new RegExp(`nrl2=${l2b.id}`));
  const href = w.RCNavTest.catalogGoodsHref(p, l1, { l2: l2b });
  assert.match(href, new RegExp(`nrp=${p.id}`));
  assert.match(href, new RegExp(`nrl2=${l2b.id}`));
});

test('return restores exact L2, not first open', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.projects = [p];
  w.RC.state.activeProjectId = p.id;
  const l1 = w.RCNav.currentL1(p);
  p.introSeen[l1.id] = true;
  const l2b = w.NAV.stagesL1[0].stages.filter((s) => s.objectTypes.includes('apartment-new'))[1];
  const ctx = w.RCNav.catalogReturnCtx(p, l1, { l2: l2b });
  w.RC.state.activeProjectId = null;
  p.currentL1 = l1.id;
  w.RCNavTest.setNavView({ liteL2: 'L2-0-0' });
  const ok = w.RCNav.performCatalogReturn(ctx);
  assert.equal(ok, true);
  assert.equal(w.RC.state.activeProjectId, p.id);
  assert.equal(w.RCNavTest.getNavView().liteL2, l2b.id);
  const taskBefore = p.completedTasks.size;
  assert.equal(p.completedTasks.size, taskBefore);
});

test('missing project: no return bar, validate null', () => {
  const w = loadHarness();
  const params = { nrp: 'ghost', nrl1: 'L1-0', nrl2: 'L2-0-1', nrv: 'step' };
  assert.equal(w.RCNav.validateCatalogReturn(params), null);
  const html = w.RCCat.__testHooks.catalogNavReturnBar(params);
  assert.doesNotMatch(html, /catalog-nav-return/);
});

test('direct catalogue: no misleading return button', () => {
  const w = loadHarness();
  assert.equal(w.RCNav.validateCatalogReturn({ sec: 'goods' }), null);
  const bar = w.RCCat.__testHooks.catalogNavReturnBar({ sec: 'goods' });
  assert.equal(bar, '');
});

test('service detail href and stage need chip carry nrp after sync', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.projects = [p];
  const l1 = w.RCNav.currentL1(p);
  const l2b = w.NAV.stagesL1[0].stages.filter((s) => s.objectTypes.includes('apartment-new'))[1];
  const base = { nrp: p.id, nrl1: l1.id, nrl2: l2b.id, nrv: 'step', sec: 'services' };
  w.RCCat.__testHooks.syncNavReturn(base);
  const sid = w.RCCatalogData.services[0].id;
  const detailHref = w.RCCat.__testHooks.catalogHref(`/catalog/s/${sid}`);
  assert.match(detailHref, new RegExp(`nrp=${p.id}`));
  const nd = w.RCCatalogData.stages[0].need.find((x) => x[0] !== 'cat');
  if (nd) {
    const chipHref = w.RCCat.__testHooks.catalogHref(`/catalog/s/${nd[1]}`);
    assert.match(chipHref, new RegExp(`nrp=${p.id}`));
  }
});

test('syncNavReturn clears NR on direct catalog (no stale tab href)', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.projects = [p];
  const l1 = w.RCNav.currentL1(p);
  w.RCCat.__testHooks.syncNavReturn({ nrp: p.id, nrl1: l1.id, nrv: 'step' });
  assert.equal(w.RCCat.__testHooks.getNR().nrp, p.id);
  w.RCCat.__testHooks.syncNavReturn({ sec: 'goods' });
  assert.equal(w.RCCat.__testHooks.getNR().nrp, '');
  const tabHref = w.RCCat.__testHooks.href({ sec: 'services' });
  assert.doesNotMatch(tabHref, /nrp=/);
});

test('shopping list with origin keeps return bar and catalog back link', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.projects = [p];
  const l1 = w.RCNav.currentL1(p);
  const params = { nrp: p.id, nrl1: l1.id, nrv: 'step' };
  const html = w._routes['/catalog/list'](params);
  assert.match(html, /catalog-nav-return/);
  assert.match(html, new RegExp(`nrp=${p.id}`));
});

test('filter round trip preserves nrp on href and product detail', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.projects = [p];
  const l1 = w.RCNav.currentL1(p);
  p.introSeen[l1.id] = true;
  const l2b = w.NAV.stagesL1[0].stages.filter((s) => s.objectTypes.includes('apartment-new'))[1];
  const base = { nrp: p.id, nrl1: l1.id, nrl2: l2b.id, nrv: 'step', sec: 'services' };
  w.RCCat.__testHooks.syncNavReturn(base);
  const h = w.RCCat.__testHooks.href({ cat: 'c-tile' });
  assert.match(h, new RegExp(`nrp=${p.id}`));
  assert.match(h, new RegExp(`nrl2=${l2b.id}`));
  const prod = w.RCCatalogData.products[0];
  const ph = w.RCCat.productCard(prod);
  assert.match(ph, new RegExp(`nrp=${p.id}`));
});

test('stale intro context hidden after intro seen', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.projects = [p];
  const l1 = w.RCNav.currentL1(p);
  p.introSeen[l1.id] = true;
  const params = { nrp: p.id, nrl1: l1.id, nrv: 'intro' };
  assert.equal(w.RCNav.validateCatalogReturn(params), null);
});

test('project switch while in catalog: foreign nrp invalid', () => {
  const w = loadHarness();
  const a = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const b = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  assert.notEqual(a.id, b.id);
  w.RC.state.projects = [a, b];
  const l1 = w.RCNav.currentL1(a);
  const l2 = w.NAV.stagesL1[0].stages.filter((s) => s.objectTypes.includes('apartment-new'))[1];
  const params = { nrp: a.id, nrl1: l1.id, nrl2: l2.id, nrv: 'step' };
  assert.ok(w.RCNav.validateCatalogReturn(params));
  w.RC.state.projects = [b];
  assert.equal(w.RCNav.validateCatalogReturn(params), null);
});

console.log(`\n${passed} passed`);
