#!/usr/bin/env node
/** P0 unified delegation: scoped UI, multi-assignment, bulk guards, legacy hydrate */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');

function loadHarness() {
  const dom = new JSDOM(
    `<!DOCTYPE html><html><body><div id="app"></div><div id="modal" class="modal"></div><div id="toast"></div></body></html>`,
    { url: 'http://127.0.0.1/#/navigator' }
  );
  const { window } = dom;
  window.RC_R = () => false;
  window.RC_TEST = true;
  window.__demoFocusSync = true;
  window.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  const ctx = {
    window,
    document: window.document,
    console,
    setTimeout: window.setTimeout.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
    requestAnimationFrame: (fn) => (typeof window.requestAnimationFrame === 'function' ? window.requestAnimationFrame(fn) : window.setTimeout(fn, 0)),
    cancelAnimationFrame: (id) => (typeof window.cancelAnimationFrame === 'function' ? window.cancelAnimationFrame(id) : window.clearTimeout(id)),
    navigator: { clipboard: null },
    URLSearchParams,
  };
  vm.createContext(ctx);
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RCCalc = {
      applicableL1: () => window.NAV.stagesL1.filter((s) => s.applicableTo.includes('apartment-new')),
      pricingLevel: () => 'standard',
      durArea: (a) => a,
      by: (arr, id) => arr.find((x) => x.id === id),
      calculateEstimate: (input) => ({ input, level: 'standard', renovation: 1e6, min: 9e5, max: 1.1e6, dmin: 30, dmax: 60, breakdown: [] }),
    };
    window.RC = {
      D: window.RC_DATA, NAV: window.NAV,
      esc: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
      fmt: (n) => String(n), money: (n) => String(n), moneyShort: (n) => String(n),
      plural: (n, one) => one, duration: () => '', dateRu: () => '', uid: () => 'u' + Math.random().toString(36).slice(2, 7),
      qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)),
      go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {},
      state: { projects: [], activeProjectId: null },
      activeProject: () => window.RC.state.projects.find((p) => p.id === window.RC.state.activeProjectId) || null,
      modal(html, opts) {
        const m = document.getElementById('modal');
        m.innerHTML = '<div class="modal__box">' + html + '</div>';
        m.classList.add('is-open');
        window.RC.qsa('[data-close]', m).forEach((b) => (b.onclick = () => window.RC.closeModal()));
        if (opts?.onOpen) opts.onOpen(m);
      },
      closeModal() {
        const m = document.getElementById('modal');
        m.classList.remove('is-open');
        m.innerHTML = '';
      },
      modalHead: (t, s) => '<h3>' + t + '</h3>' + (s ? '<p>' + s + '</p>' : ''),
      ask: async () => null,
      toast: () => {},
      route: () => {},
      renderApp: () => {
        const p = window.RC.activeProject();
        if (p) document.getElementById('app').innerHTML = window.RCNavTest.pageLite(p);
      },
      parseHash: () => ({ path: '/navigator', params: {} }),
    };`,
    ctx
  );
  vm.runInContext(read('client-retained-memory.js'), ctx);
  vm.runInContext(read('delegation-demo.js'), ctx);
  vm.runInContext(read('navigator.js'), ctx);
  return window;
}

function firstL2Scope(w, p) {
  const l2 = w.NAV.stagesL1[0].stages[0];
  return w.RCNavTest.demoDelegScope(p, { l2 });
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

test('no acceptance block in lite подробнее HTML', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l1 = w.NAV.stagesL1[0];
  const l2 = l1.stages[0];
  p.introSeen = { [l1.id]: true };
  w.RCNavTest.setNavView({ liteL2: l2.id, liteMore: l2.id });
  const html = w.RCNavTest.pageLite(p);
  assert.doesNotMatch(html, /Приёмка работ/);
  assert.doesNotMatch(html, /data-n="accept"/);
  assert.doesNotMatch(html, /сообщений от мастера нет/);
});

test('parallel assignments different masters on same project', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l1 = w.NAV.stagesL1[0];
  const l2a = l1.stages[0];
  const l2b = l1.stages[1];
  const ctxA = w.RCNavTest.demoDelegScope(p, { l2: l2a });
  const ctxB = w.RCNavTest.demoDelegScope(p, { l2: l2b });
  const idA = ctxA.taskIds[0];
  const idB = ctxB.taskIds.find((x) => !p.completedTasks.has(x));
  assert.ok(D.startAssignment(p, ctxA, 'Иван', [idA]).ok);
  assert.ok(D.startAssignment(p, ctxB, 'Пётр', [idB]).ok);
  assert.equal(D.activeAssignments(D.ensureState(p)).length, 2);
  assert.match(D.taskAttributionLine(p, idA), /Иван/);
  assert.match(D.taskAttributionLine(p, idB), /Пётр/);
});

test('overlap excludes busy task for second master', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctx = firstL2Scope(w, p);
  const id = ctx.taskIds[0];
  D.startAssignment(p, ctx, 'Иван', [id]);
  const overlap = D.startAssignment(p, { ...ctx, taskIds: [id] }, 'Пётр', [id]);
  assert.equal(overlap.ok, false);
  assert.equal(overlap.reason, 'exists');
});

test('bulk stage skips delegated tasks', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l1 = w.NAV.stagesL1[0];
  const ctx = w.RCNavTest.demoDelegScope(p, { l1 });
  const delegated = ctx.taskIds[0];
  D.startAssignment(p, ctx, 'Иван', [delegated]);
  const before = p.completedTasks.size;
  w.__RCNavUxTest.applyBulkStageDone(p, l1);
  assert.equal(p.completedTasks.has(delegated), false);
  assert.ok(p.completedTasks.size > before);
});

test('withdraw blocked while report pending', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctx = firstL2Scope(w, p);
  const id = ctx.taskIds[0];
  const start = D.startAssignment(p, ctx, 'Иван', [id]);
  const asnId = start.assignmentId;
  D.simulateReport(p, ctx, { taskIds: [id], comment: '' });
  assert.equal(D.withdrawAssignment(p, asnId, ctx).ok, false);
});

test('multi-substage scope assigns union of leaf tasks', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l1 = w.NAV.stagesL1[0];
  const l2a = l1.stages[0];
  const l2b = l1.stages[1];
  const ctx = w.RCNavTest.demoDelegScope(p, { scopeKind: 'l2', l2Ids: [l2a.id, l2b.id], forAssign: true });
  assert.ok(ctx.taskIds.length >= 2);
  assert.equal(ctx.l2Ids.length, 2);
  const r = D.startAssignment(p, ctx, 'Иван', ctx.taskIds);
  assert.ok(r.ok);
  const asn = D.assignmentById(D.ensureState(p), r.assignmentId);
  assert.equal(asn.l2Ids.length, 2);
  assert.ok(asn.l2Ids.includes(l2a.id) && asn.l2Ids.includes(l2b.id));
});

test('multi-stage scope assigns leaves across L1s', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l1a = w.NAV.stagesL1[0];
  const l1b = w.NAV.stagesL1[1];
  p.currentL1 = l1a.id;
  const ctx = w.RCNavTest.demoDelegScope(p, { scopeKind: 'l1', l1Ids: [l1a.id, l1b.id], forAssign: true });
  assert.ok(ctx.taskIds.length >= 2);
  const r = D.startAssignment(p, ctx, 'Анна', ctx.taskIds);
  assert.ok(r.ok);
  const asn = D.assignmentById(D.ensureState(p), r.assignmentId);
  assert.equal(asn.l1Ids.length, 2);
});

test('delegate modal renders plural scope chips and grouped picker', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l2 = w.NAV.stagesL1[0].stages[0];
  w.RCNavTest.delegateModal(p, { l2 });
  const html = w.document.getElementById('modal').innerHTML;
  assert.match(html, /Подэтапы/);
  assert.match(html, /Этапы/);
  assert.match(html, /data-testid="deleg-scope-picker"/);
  assert.match(html, /deleg-pick-l2/);
});

test('legacy single assignment hydrates to assignments[]', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const legacy = {
    projectId: 'p-legacy',
    assignment: {
      id: 'asg-legacy',
      sig: 'l2|L1-1|L2-0-1|a',
      taskIds: ['L3-0-1-1'],
      executor: 'Legacy',
      startedAt: 1,
    },
    pendingReport: null,
    history: [],
    taskDemo: { 'L3-0-1-1': { phase: 'assigned', executor: 'Legacy', assignmentId: 'asg-legacy' } },
  };
  D.migrateLegacyState(legacy);
  assert.equal(legacy.assignments.length, 1);
  assert.equal(legacy.assignments[0].executor, 'Legacy');
});

console.log(`\n${passed} passed`);
if (process.exitCode) process.exit(process.exitCode);
