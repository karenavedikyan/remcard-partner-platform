#!/usr/bin/env node
/**
 * Unified «Мои проекты» calculations — storage, autosave, frozen snapshot, library UI.
 * node docs/ui-v2/prototype/tests/unified-project-calcs.test.mjs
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

function makeMemoryLocalStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
  };
}

/** Minimal stand-in for root-owned preview host: window.rcDemoMemory with rcDemoMemory-like API only. */
function makeEstablishedPreviewAdapter(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
    get length() { return map.size; },
    key: (i) => [...map.keys()][i] ?? null,
  };
}

function bootProjectCalcs({ storage, rcDemoMemory = false, projects = [] } = {}) {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="app"></div><div id="modal"></div></body></html>', {
    url: 'http://127.0.0.1/#/projects/calculations',
  });
  const { window } = dom;
  const rcDemoMemory = storage || makeMemoryLocalStorage();
  Object.defineProperty(window, 'rcDemoMemory', { value: rcDemoMemory, configurable: true });
  window.RC_R = () => false;
  const ctx = {
    window,
    document: window.document,
    console,
    rcDemoMemory: rcDemoMemory,
    rcDemoMemory: makeMemoryLocalStorage(),
    setTimeout: window.setTimeout.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
    Map,
    Array,
    JSON,
    Number,
    String,
    Math,
    Date,
  };
  vm.createContext(ctx);
  if (rcDemoMemory) {
    window.rcDemoMemory = makeEstablishedPreviewAdapter();
  }
  vm.runInContext(
    `window.RC = {
      esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
      fmt: (n) => String(Math.round(n)), money: (n) => fmt(n) + ' ₽', moneyShort: (n) => fmt(n) + ' ₽',
      qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)),
      go: (h) => { window._hash = h; }, icon: () => '',
      state: { projects: ${JSON.stringify(projects)}, estimateInput: { area: 60, objectType: 'apartment-new', segment: 'comfort' }, calcStep: 1, activeProjectId: null },
      activeProject: () => window.RC.state.projects[0] || null,
      uid: () => 'id' + Math.random().toString(36).slice(2, 9),
      modal: (html, opts) => {
        const m = document.getElementById('modal');
        m.innerHTML = '<div class="modal__box">' + html + '</div>';
        m.classList.add('is-open');
        if (opts && opts.onOpen) opts.onOpen(m);
      },
      modalHead: (t) => '<h2>'+t+'</h2>',
      closeModal: () => { const m = document.getElementById('modal'); m.classList.remove('is-open'); m.innerHTML = ''; },
      toast: (m) => { window._toasts = (window._toasts || []).concat(m); },
      route: (p, fn) => { if (p === '/projects/calculations') window._page = fn; },
      renderApp: () => {},
    };
    window.RCMatCalc = {
      calc: (id) => ({ id, title: 'Плитка', fields: [['area', 'Площадь', 12, { min: 1 }]] }),
      materialComputeReady: (id, vals) => {
        const v = vals && vals.area;
        if (v === '' || v == null) return false;
        return Number(v) >= 1;
      },
    };`,
    ctx
  );
  vm.runInContext('window.RC_TEST = true;', ctx);
  vm.runInContext(read('project-calcs.js'), ctx);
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
    if (e.stack) console.error(e.stack.split('\n').slice(0, 4).join('\n'));
    process.exitCode = 1;
  }
}

test('rcDemoMemory: honest preview notice', () => {
  const w = bootProjectCalcs({ rcDemoMemory: true });
  assert.match(w.RCProjectCalcs.storageNotice(), /rcDemoMemory|перезагрузки страницы/i);
});

test('autosave: first meaningful estimate input creates record', () => {
  const w = bootProjectCalcs({});
  w.RC.state.activeCalcRecordId = null;
  w.RCProjectCalcs.autosaveEstimate({ area: 45, objectType: 'apartment-new' });
  assert.equal(w.RC.state.calcRecords.length, 1);
  assert.equal(w.RC.state.calcRecords[0].calcType, 'estimate-total');
  assert.equal(w.RC.state.calcRecords[0].inputs.area, 45);
});

test('frozen snapshot: saveEstimateResult stores snapshot without recompute path', () => {
  const w = bootProjectCalcs({});
  const est = { renovation: 1_500_000, min: 1_400_000, max: 1_600_000, input: { area: 60 } };
  w.RCProjectCalcs.saveEstimateResult(est);
  const rec = w.RC.state.calcRecords[0];
  assert.equal(rec.resultSnapshot.renovation, 1_500_000);
  w.RC.state.calcViewFrozen = true;
  assert.ok(rec.resultSnapshot);
});

test('explicit copy: new id, same snapshot', () => {
  const w = bootProjectCalcs({});
  w.RCProjectCalcs.upsertRecord({ calcType: 'material-tile', displayName: 'A', inputs: { area: 10 }, resultSnapshot: { total: 1000 } });
  const id = w.RC.state.calcRecords[0].id;
  const copy = w.RCProjectCalcs.copyRecord(id);
  assert.notEqual(copy.id, id);
  assert.equal(copy.resultSnapshot.total, 1000);
  assert.equal(w.RC.state.calcRecords.length, 2);
});

test('rename + XSS: displayName escaped in library HTML', () => {
  const w = bootProjectCalcs({ projects: [{ id: 'p1', name: 'Квартира' }] });
  w.RCProjectCalcs.upsertRecord({ calcType: 'estimate-total', displayName: '<script>alert(1)</script>', projectId: 'p1' });
  const html = w._page();
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;script&gt;alert/);
});

test('attach: record moves to project group', () => {
  const w = bootProjectCalcs({ projects: [{ id: 'p1', name: 'Дом' }] });
  const rec = w.RCProjectCalcs.upsertRecord({ calcType: 'estimate-total', projectId: null });
  w.RCProjectCalcs.attachRecord(rec.id, 'p1');
  assert.equal(w.RCProjectCalcs.findRecord(rec.id).projectId, 'p1');
});

test('corrupt envelope: readonly, raw preserved', () => {
  const storage = makeMemoryLocalStorage({ [CALC_LS]: 'not-json' });
  const w = bootProjectCalcs({ storage });
  assert.equal(w.RCProjectCalcsTest.state().calcReadonly, true);
  assert.equal(w.RCProjectCalcsTest.state().calcRawPreserved, 'not-json');
  assert.equal(w.RCProjectCalcs.ensureWritable(), false);
});

test('future version: readonly', () => {
  const storage = makeMemoryLocalStorage({ [CALC_LS]: '{"v":99,"records":[]}' });
  const w = bootProjectCalcs({ storage });
  assert.equal(w.RCProjectCalcsTest.state().calcReadonly, true);
});

test('hostile envelope.v does not throw parseEnvelope', () => {
  const raw = '{"v":{"valueOf":null,"toString":null},"records":[]}';
  const w = bootProjectCalcs({});
  const p = w.RCProjectCalcs.parseEnvelope(raw);
  assert.equal(p.writable, false);
});

test('session denied: records stay in tab session only', () => {
  const storage = {
    getItem: () => null,
    setItem: () => { throw new Error('denied'); },
    removeItem: () => {},
    clear: () => {},
  };
  const w = bootProjectCalcs({ storage });
  w.RCProjectCalcs.upsertRecord({ calcType: 'estimate-total', inputs: { area: 20, objectType: 'apartment-new' } });
  assert.equal(w.RCProjectCalcs.calcStorageMode, 'session');
  assert.throws(() => storage.setItem(CALC_LS, 'x'), /denied/);
  assert.equal(w.RCProjectCalcs.storageNotice(), 'Память браузера недоступна — расчёты только до перезагрузки вкладки.');
});

test('library groups: bez project bucket', () => {
  const w = bootProjectCalcs({});
  w.RCProjectCalcs.upsertRecord({ calcType: 'material-tile', projectId: null, displayName: 'Черновик' });
  const html = w._page();
  assert.match(html, /data-testid="calc-group-none"/);
});

test('canonical project with zero calculations still listed with Plan link', () => {
  const w = bootProjectCalcs({ projects: [{ id: 'p-home', name: 'Квартира 62' }] });
  const html = w._page();
  assert.match(html, /data-testid="proj-calcs-project-p-home"/);
  assert.match(html, /data-act="open-plan"/);
  assert.match(html, /proj-calcs-empty-project/);
});

test('preview adapter: CALC_LS via rcDemoMemory.getItem lifecycle', () => {
  const w = bootProjectCalcs({ rcDemoMemory: true });
  w.RCProjectCalcs.upsertRecord({ calcType: 'estimate-total', inputs: { area: 40, objectType: 'x' } });
  const raw = w.rcDemoMemory.getItem(CALC_LS);
  assert.ok(raw && raw.includes('records'));
  assert.equal(w.rcDemoMemory.projectCalcs, undefined);
  w.rcDemoMemory.clear();
  w.RCProjectCalcs.loadCalcRecords();
  assert.equal(w.RC.state.calcRecords.length, 0);
  w.RCProjectCalcs.upsertRecord({ calcType: 'material-tile', inputs: { area: 10 } });
  const raw2 = w.rcDemoMemory.getItem(CALC_LS);
  w.RCProjectCalcs.loadCalcRecords();
  assert.equal(w.RC.state.calcRecords.length, 1);
  assert.equal(raw2, w.rcDemoMemory.getItem(CALC_LS));
  w.rcDemoMemory.removeItem(CALC_LS);
  assert.equal(w.rcDemoMemory.getItem(CALC_LS), null);
});

test('preview host: native rcDemoMemory getItem never called when adapter present', () => {
  let nativeGets = 0;
  const storage = makeMemoryLocalStorage();
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="app"></div><div id="modal"></div></body></html>', {
    url: 'http://127.0.0.1/#/projects/calculations',
  });
  const { window } = dom;
  Object.defineProperty(window, 'rcDemoMemory', {
    value: {
      ...storage,
      getItem: (k) => { nativeGets += 1; return storage.getItem(k); },
    },
    configurable: true,
  });
  window.RC_R = () => false;
  const ctx = { window, document: window.document, console, rcDemoMemory: rcDemoMemory, rcDemoMemory: makeMemoryLocalStorage(), setTimeout: window.setTimeout.bind(window), clearTimeout: window.clearTimeout.bind(window), Map, Array, JSON, Number, String, Math, Date };
  vm.createContext(ctx);
  window.rcDemoMemory = makeEstablishedPreviewAdapter();
  vm.runInContext(`window.RC = { esc: (s) => String(s??''), fmt: (n) => String(n), money: ()=>'', moneyShort: ()=>'', qs: (s,r)=>(r||document).querySelector(s), qsa: (s,r)=>Array.from((r||document).querySelectorAll(s)), go: ()=>{}, icon: ()=> '', state: { projects: [], calcStep: 1, estimateInput: {} }, activeProject: ()=>null, uid: ()=>'id1', modal: ()=>{}, modalHead: (t)=>t, closeModal: ()=>{}, toast: ()=>{}, route: ()=>{}, renderApp: ()=>{} }; window.RCMatCalc = { calc: () => ({ fields: [] }), materialComputeReady: () => false };`, ctx);
  vm.runInContext('window.RC_TEST = true;', ctx);
  vm.runInContext(read('project-calcs.js'), ctx);
  nativeGets = 0;
  window.RCProjectCalcs.upsertRecord({ calcType: 'estimate-total', inputs: { area: 10, objectType: 'x' } });
  assert.equal(nativeGets, 0);
});

test('rename dialog: Escape closes and returns focus to opener', () => {
  const w = bootProjectCalcs({});
  const rec = w.RCProjectCalcs.upsertRecord({ calcType: 'estimate-total', displayName: 'A' });
  w.document.getElementById('app').innerHTML = w._page();
  w.RCProjectCalcsTest.bindCalculationsPage();
  const btn = w.document.querySelector(`[data-act="rename"][data-id="${rec.id}"]`);
  assert.ok(btn);
  btn.dispatchEvent(new w.Event('click', { bubbles: true }));
  const modal = w.document.querySelector('#modal.is-open');
  assert.ok(modal);
  const input = w.document.querySelector('#calc-rename');
  assert.equal(w.document.activeElement, input);
  w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.ok(!w.document.querySelector('#modal.is-open'));
  assert.equal(w.document.activeElement, btn);
});

test('two calculator types keep separate record ids (estimate vs material)', () => {
  const w = bootProjectCalcs({});
  w.RCProjectCalcs.autosaveEstimate({ area: 60, objectType: 'apartment-new' });
  w.RCProjectCalcs.autosaveMaterial('tile', { area: 12 });
  assert.equal(w.RC.state.calcRecords.length, 2);
  const types = w.RC.state.calcRecords.map((r) => r.calcType).sort();
  assert.equal(types[0], 'estimate-total');
  assert.equal(types[1], 'material-tile');
  assert.notEqual(w.RC.state.calcRecords[0].id, w.RC.state.calcRecords[1].id);
  assert.equal(w.RCProjectCalcs.activeIdForType('estimate-total'), w.RC.state.calcRecords.find((r) => r.calcType === 'estimate-total').id);
  assert.equal(w.RCProjectCalcs.activeIdForType('material-tile'), w.RC.state.calcRecords.find((r) => r.calcType === 'material-tile').id);
});

test('same-type autosave updates one record id', () => {
  const w = bootProjectCalcs({});
  const first = w.RCProjectCalcs.autosaveEstimate({ area: 60, objectType: 'apartment-new' });
  w.RCProjectCalcs.autosaveEstimate({ area: 73 }, { path: '#/calc', calcStep: 4 });
  assert.equal(w.RC.state.calcRecords.length, 1);
  assert.equal(w.RC.state.calcRecords[0].id, first.id);
  assert.equal(w.RC.state.calcRecords[0].inputs.area, 73);
  assert.equal(w.RC.state.calcRecords[0].navPlace.calcStep, 4);
});

test('material partial empty area: incomplete draft, no snapshot', () => {
  const w = bootProjectCalcs({});
  w.RCProjectCalcs.autosaveMaterial('tile', { area: '' });
  const rec = w.RC.state.calcRecords[0];
  assert.equal(rec.calcType, 'material-tile');
  assert.equal(rec.incomplete, true);
  assert.equal(rec.resultSnapshot, null);
  assert.equal(rec.inputs.area, '');
});

test('restoreEstimateRoute: fields, step, no silent repricing', () => {
  const w = bootProjectCalcs({});
  const rec = w.RCProjectCalcs.upsertRecord({
    calcType: 'estimate-total',
    inputs: { area: 73, objectType: 'apartment-new', segment: 'comfort' },
    navPlace: { path: '#/calc', calcStep: 4 },
    incomplete: true,
  });
  w.RC.state.calcStep = 1;
  w.RC.state.estimateInput.area = 60;
  w.RC.state.estimate = null;
  w.RCProjectCalcs.restoreEstimateRoute(rec);
  assert.equal(w.RC.state.calcStep, 4);
  assert.equal(w.RC.state.estimateInput.area, 73);
  assert.equal(w.RC.state.estimate, null);
});

test('attach: nonexistent or hostile project id returns false', () => {
  const w = bootProjectCalcs({ projects: [{ id: 'p1', name: 'Ok' }] });
  const rec = w.RCProjectCalcs.upsertRecord({ calcType: 'estimate-total', projectId: null });
  assert.equal(w.RCProjectCalcs.attachRecord(rec.id, 'missing-project'), false);
  assert.equal(w.RCProjectCalcs.attachRecord(rec.id, '"><img'), false);
  assert.equal(rec.projectId, null);
});

test('shared active project: new draft not bound to shared route', () => {
  const w = bootProjectCalcs({ projects: [{ id: 'shared-p', name: 'Shared', shared: true }] });
  w.RC.state.projects = [{ id: 'shared-p', name: 'Shared', shared: true }];
  w.RCProjectCalcs.autosaveEstimate({ area: 55, objectType: 'apartment-new' });
  assert.equal(w.RC.state.calcRecords[0].projectId, null);
});

test('coerceRecord rejects formatVersion 99', () => {
  const w = bootProjectCalcs({});
  assert.equal(
    w.RCProjectCalcs.coerceRecord({
      id: 'rec1',
      calcType: 'estimate-total',
      formatVersion: 99,
      inputs: { area: 1 },
    }),
    null
  );
});

test('future envelope v99: persist does not overwrite stored raw', () => {
  const raw = '{"v":99,"records":[]}';
  const storage = makeMemoryLocalStorage({ [CALC_LS]: raw });
  const w = bootProjectCalcs({ storage });
  assert.equal(w.RCProjectCalcsTest.state().calcReadonly, true);
  w.RCProjectCalcs.upsertRecord({ calcType: 'estimate-total', inputs: { area: 20, objectType: 'x' } });
  assert.equal(storage.getItem(CALC_LS), raw);
});

test('getItem denied: CALC_LS setItem not called on upsert', () => {
  let calcLsWrites = 0;
  const storage = {
    getItem: (k) => { if (k === CALC_LS) throw new Error('SecurityError'); return null; },
    setItem: (k) => { if (k === CALC_LS) calcLsWrites += 1; },
    removeItem: () => {},
    clear: () => {},
  };
  const w = bootProjectCalcs({ storage });
  assert.equal(w.RCProjectCalcsTest.state().calcReadFailed, true);
  w.RCProjectCalcs.upsertRecord({ calcType: 'estimate-total', inputs: { area: 44, objectType: 'x' } });
  assert.equal(calcLsWrites, 0);
  assert.equal(w.RCProjectCalcs.calcStorageMode, 'session');
});

test('beginNewEstimateDraft: explicit new calc binds second project without overwriting first', () => {
  const w = bootProjectCalcs({
    projects: [{ id: 'p1', name: 'One' }, { id: 'p2', name: 'Two' }],
  });
  w.RC.state.activeProjectId = 'p1';
  w.RCProjectCalcs.autosaveEstimate({ area: 61, objectType: 'apartment-new' });
  const id1 = w.RC.state.calcRecords[0].id;
  assert.equal(w.RC.state.calcRecords[0].projectId, 'p1');
  w.RCProjectCalcs.beginNewEstimateDraft('p2');
  w.RCProjectCalcs.autosaveEstimate({ area: 88, objectType: 'apartment-new' });
  assert.equal(w.RC.state.calcRecords.length, 2);
  const first = w.RCProjectCalcs.findRecord(id1);
  assert.equal(first.inputs.area, 61);
  const second = w.RC.state.calcRecords.find((r) => r.id !== id1);
  assert.equal(second.projectId, 'p2');
  assert.equal(second.inputs.area, 88);
});

test('custom locality autosave persists localityName', () => {
  const w = bootProjectCalcs({});
  w.RC.state.estimateInput.city = '__custom__';
  w.RCProjectCalcs.autosaveEstimate({
    area: 50,
    objectType: 'apartment-new',
    localityName: 'Станица Тестовая',
    localityRegion: 'Краснодарский край',
  });
  assert.equal(w.RC.state.calcRecords[0].inputs.localityName, 'Станица Тестовая');
});

test('rename dialog: after Escape calcProjDialogActive is false', () => {
  const w = bootProjectCalcs({});
  const rec = w.RCProjectCalcs.upsertRecord({ calcType: 'estimate-total', displayName: 'A' });
  w.document.getElementById('app').innerHTML = w._page();
  w.RCProjectCalcsTest.bindCalculationsPage();
  const btn = w.document.querySelector(`[data-act="rename"][data-id="${rec.id}"]`);
  btn.dispatchEvent(new w.Event('click', { bubbles: true }));
  assert.equal(w.RCProjectCalcsTest.getCalcProjDialogActive(), true);
  w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(w.RCProjectCalcsTest.getCalcProjDialogActive(), false);
});

test('library group data-testid escapes hostile projectId (no DOM node injection)', () => {
  const w = bootProjectCalcs({ projects: [{ id: 'p1', name: 'Safe' }] });
  w.RC.state.calcRecords = [{
    id: 'evilrec',
    calcType: 'estimate-total',
    displayName: 'Test',
    projectId: '"><img src=x onerror=alert(1) x="',
    inputs: {},
    resultSnapshot: null,
    formatVersion: 1,
    savedAt: new Date().toISOString(),
    navPlace: null,
    incomplete: true,
    meta: {},
  }];
  const html = w._page();
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /data-testid="calc-group-none"/);
  assert.match(html, /data-calc-id="evilrec"/);
});

console.log(`${passed} passed`);
