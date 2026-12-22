#!/usr/bin/env node
/**
 * Delegation demo: assign → partial report → review → accept/return; no mutation on cancel; context + XSS.
 */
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
        window._modalClosed = (window._modalClosed || 0) + 1;
        const m = document.getElementById('modal');
        m.classList.remove('is-open');
        m.innerHTML = '';
      },
      modalHead: (t, s) => '<h3>' + t + '</h3>' + (s ? '<p>' + s + '</p>' : ''),
      ask: async () => null,
      toast: (m) => { window._lastToast = m; },
      route: () => {},
      renderApp: () => {
        const p = window.RC.activeProject();
        if (p) document.getElementById('app').innerHTML = window.RCNavTest.pageLite(p);
        window._rendered = (window._rendered || 0) + 1;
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

function firstL2Scope(window, p) {
  const l2 = window.NAV.stagesL1[0].stages[0];
  return window.RCNavTest.demoDelegScope(p, { l2 });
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

test('assign → partial report leaves checkboxes; accept completes only reported', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const ctx = firstL2Scope(w, p);
  const ids = ctx.taskIds.filter((id) => !p.completedTasks.has(id)).slice(0, 3);
  assert.ok(ids.length >= 2);
  const r0 = D.startAssignment(p, ctx, 'Иван', ids);
  assert.equal(r0.ok, true);
  const picked = ids.slice(0, 2);
  const r1 = D.simulateReport(p, { ...ctx, assignmentId: r0.assignmentId }, { taskIds: picked, comment: 'Готово' });
  assert.ok(r1.ok);
  assert.equal(p.completedTasks.has(picked[0]), false);
  assert.equal(p.completedTasks.has(picked[1]), false);
  assert.equal(p.completedTasks.has(ids[2]), false);
  assert.match(D.taskAttributionLine(p, picked[0]), /На проверке/);
  const banner = D.scopedDelegationBanner(p, ctx);
  assert.match(banner, /data-n="demo-report-review"/);
  assert.match(banner, /Проверить результат/);
  const acc = D.acceptReport(p, r1.report.id);
  assert.equal(acc.ok, true);
  assert.equal(p.completedTasks.has(picked[0]), true);
  assert.equal(p.completedTasks.has(picked[1]), true);
  assert.equal(p.completedTasks.has(ids[2]), false);
  assert.match(D.taskAttributionLine(p, picked[0]), /Выполнил Иван · принято вами/);
  assert.doesNotMatch(D.scopedDelegationBanner(p, ctx), /Проверить результат/);
  assert.match(D.scopedDelegationBanner(p, ctx), /Поручено/);
});

test('return → resubmit → accept restores assigned then completes', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctx = firstL2Scope(w, p);
  const id = ctx.taskIds.find((x) => !p.completedTasks.has(x));
  D.startAssignment(p, ctx, 'Иван', [id]);
  const r1 = D.simulateReport(p, ctx, { taskIds: [id], comment: '' });
  const ret = D.returnReport(p, r1.report.id, 'Переделать угол');
  assert.equal(ret.ok, true);
  assert.match(D.taskAttributionLine(p, id), /На доработке/);
  assert.match(D.taskAttributionLine(p, id), /Переделать угол/);
  const asnId = D.ensureState(p).assignments[0].id;
  const r2 = D.simulateReport(p, { ...ctx, assignmentId: asnId }, { taskIds: [id], comment: 'Исправлено' });
  assert.ok(r2.ok);
  const acc = D.acceptReport(p, r2.report.id);
  assert.equal(acc.ok, true);
  assert.match(D.taskAttributionLine(p, id), /Выполнил Иван · принято вами/);
});

test('duplicate accept and wrong scope are idempotent / rejected', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctx = firstL2Scope(w, p);
  const id = ctx.taskIds[0];
  D.startAssignment(p, ctx, 'Иван', [id]);
  const r = D.simulateReport(p, ctx, { taskIds: [id], comment: '' });
  assert.equal(D.acceptReport(p, r.report.id).ok, true);
  assert.equal(D.acceptReport(p, r.report.id).ok, false);
  const other = w.RCNavTest.demoDelegScope(p, { taskIds: [ctx.taskIds[1]] });
  assert.equal(D.simulateReport(p, other, { taskIds: [ctx.taskIds[1]], comment: '' }).ok, false);
});

test('shared guest: no attribution and taskAttributionLine skips ensureState', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const guest = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  guest.shared = true;
  assert.equal(D.taskAttributionLine(guest, 'L3-0-1-1'), '');
  assert.equal(guest._demoDelegation, undefined);
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctx = firstL2Scope(w, p);
  const id = ctx.taskIds[0];
  D.startAssignment(p, ctx, 'Секрет', [id]);
  p.shared = true;
  assert.equal(D.taskAttributionLine(p, id), '');
  assert.doesNotMatch(D.scopedDelegationBanner(p, ctx), /Секрет/);
});

test('shared readonly blocks assign and accept', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  p.shared = true;
  const ctx = firstL2Scope(w, p);
  assert.equal(D.startAssignment(p, ctx, 'Иван', [ctx.taskIds[0]]).ok, false);
  p.shared = false;
  D.startAssignment(p, ctx, 'Иван', [ctx.taskIds[0]]);
  const r = D.simulateReport(p, ctx, { taskIds: [ctx.taskIds[0]], comment: '' });
  p.shared = true;
  assert.equal(D.acceptReport(p, r.report.id).ok, false);
});

test('project isolation in rcDemoMemory', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p1 = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const p2 = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const c1 = firstL2Scope(w, p1);
  D.startAssignment(p1, c1, 'Иван', [c1.taskIds[0]]);
  w.RC.state.activeProjectId = p2.id;
  D.hydrate(p2);
  assert.equal(D.ensureState(p2).assignment, null);
  w.RC.state.activeProjectId = p1.id;
  D.hydrate(p1);
  assert.ok(D.ensureState(p1).assignment);
});

test('XSS in executor name is escaped in attribution and notice', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctx = firstL2Scope(w, p);
  const evil = '<script>alert(1)</script>';
  const asnId = D.startAssignment(p, ctx, evil, [ctx.taskIds[0]]).assignmentId;
  const line = D.taskAttributionLine(p, ctx.taskIds[0]);
  assert.doesNotMatch(line, /<script>/);
  assert.match(line, /&lt;script&gt;/);
  const r = D.simulateReport(p, { ...ctx, assignmentId: asnId }, { taskIds: [ctx.taskIds[0]], comment: evil });
  const notice = D.scopedDelegationBanner(p, ctx);
  assert.doesNotMatch(notice, /<script>/);
  assert.match(notice, /&lt;script&gt;/);
  D.returnReport(p, r.report.id, 'x');
});

test('already-completed owner tasks are not attributed to executor', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctx = firstL2Scope(w, p);
  const doneId = ctx.taskIds[0];
  p.completedTasks.add(doneId);
  D.startAssignment(p, ctx, 'Иван', ctx.taskIds);
  assert.equal(D.taskAttributionLine(p, doneId), '');
  const pending = ctx.taskIds.find((id) => !p.completedTasks.has(id));
  assert.match(D.taskAttributionLine(p, pending), /Поручено/);
});

test('demo report modals use deleg-report tap-target scope class', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const ctx = firstL2Scope(w, p);
  const D = w.RCNavDelegationDemo;
  D.startAssignment(p, ctx, 'Иван', [ctx.taskIds[0]]);
  w.RCNavTest.demoSimulateReportModal(p, ctx, null);
  assert.ok(w.document.querySelector('.modal__box--deleg-report'), 'simulate report modal');
  w.RC.closeModal();
  const r = D.simulateReport(p, ctx, { taskIds: [ctx.taskIds[0]], comment: '' });
  w.RCNavTest.demoReportReviewModal(p, r.report.id, null);
  assert.ok(w.document.querySelector('.modal__box--deleg-report'), 'review modal');
});

test('delegate modal includes demo panel; pageLite omits notice before report', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l1 = w.NAV.stagesL1[0];
  const l2 = l1.stages[0];
  p.introSeen = { [l1.id]: true };
  w.RCNavTest.setNavView({ liteL2: l2.id });
  const liteBefore = w.RCNavTest.pageLite(p);
  assert.doesNotMatch(liteBefore, /demo-deleg-banner/);
  const D = w.RCNavDelegationDemo;
  const ctx = w.RCNavTest.demoDelegScope(p, { l2 });
  const asnId = D.startAssignment(p, ctx, 'Иван', [ctx.taskIds[0]]).assignmentId;
  const panel = w.RCNavTest.demoDelegExecutorPanel(p, asnId);
  assert.match(panel, /data-testid="demo-delegation-panel"/);
  const liteAssigned = w.RCNavTest.pageLite(p);
  assert.match(liteAssigned, /demo-deleg-banner/);
  assert.doesNotMatch(liteAssigned, /Проверить результат/);
  D.simulateReport(p, { ...ctx, assignmentId: asnId }, { taskIds: [ctx.taskIds[0]], comment: '' });
  const liteAfter = w.RCNavTest.pageLite(p);
  assert.match(liteAfter, /Проверить результат/);
  assert.doesNotMatch(liteAfter, /demo-deleg-summary/);
});

test('pending report blocks new assignment and duplicate simulate', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctx = firstL2Scope(w, p);
  const id = ctx.taskIds[0];
  D.startAssignment(p, ctx, 'Иван', [id]);
  const r = D.simulateReport(p, ctx, { taskIds: [id], comment: 'A' });
  const block = D.startAssignment(p, ctx, 'Пётр', [id]);
  assert.equal(block.ok, false);
  assert.equal(block.reason, 'pending_report');
  assert.equal(D.ensureState(p).pendingReport.id, r.report.id);
  const dup = D.simulateReport(p, ctx, { taskIds: [id], comment: 'B' });
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'pending_report');
  const same = D.simulateReport(p, ctx, { taskIds: [id], comment: 'A' });
  assert.equal(same.ok, true);
  assert.equal(same.idempotent, true);
});

test('scoped task ids reject forged and duplicate picks', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctx = firstL2Scope(w, p);
  const id = ctx.taskIds[0];
  const forged = D.normalizeTaskIds(p, ctx, [id, 'L3-999-9', id, id]);
  assert.equal(forged.length, 1);
  assert.equal(forged[0], id);
  D.startAssignment(p, ctx, 'Иван', forged);
  const r = D.simulateReport(p, ctx, { taskIds: [id, 'L3-999-9', id], comment: '' });
  assert.equal(r.report.taskIds.length, 1);
  D.returnReport(p, r.report.id, 'fix');
});

test('accept skips owner-precompleted tasks and counts only newly accepted', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctx = firstL2Scope(w, p);
  const ids = ctx.taskIds.filter((id) => !p.completedTasks.has(id)).slice(0, 2);
  assert.equal(ids.length, 2);
  D.startAssignment(p, ctx, 'Иван', ids);
  const r = D.simulateReport(p, ctx, { taskIds: ids, comment: 'Готово' });
  p.completedTasks.add(ids[0]);
  const acc = D.acceptReport(p, r.report.id, { projectId: p.id });
  assert.equal(acc.ok, true);
  assert.equal(acc.count, 1);
  assert.equal(D.taskAttributionLine(p, ids[0]), '');
  assert.match(D.taskAttributionLine(p, ids[1]), /Выполнил Иван/);
});

test('delegate modal guard allows new L2 after resolved demo assignment', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const ctxA = firstL2Scope(w, p);
  const idA = ctxA.taskIds[0];
  D.startAssignment(p, ctxA, 'Иван', [idA]);
  D.simulateReport(p, ctxA, { taskIds: [idA], comment: '' });
  D.acceptReport(p, D.ensureState(p).pendingReport.id, { projectId: p.id });
  assert.ok(D.assignmentFullyResolved(p, D.ensureState(p), D.ensureState(p).assignment));
  const l2b = w.NAV.stagesL1[0].stages[1];
  w.RCNavTest.setNavView({ liteL2: l2b.id });
  const ctxB = w.RCNavTest.demoDelegScope(p, { l2: l2b });
  const guard = { projectId: p.id, openCtx: ctxB, navSnap: w.RCNavTest.demoDelegNavSnap() };
  assert.equal(w.RCNavTest.demoDelegModalGuard(p, guard), true, 'modal guard must not block unrelated old assignment sig');
  const idB = ctxB.taskIds.find((x) => !p.completedTasks.has(x));
  assert.equal(D.startAssignment(p, ctxB, 'Пётр', [idB]).ok, true);
  w.RCNavTest.delegateModal(p, { l2: l2b });
  assert.match(w.document.getElementById('modal').innerHTML, /deleg-scope-preview/);
  assert.doesNotMatch(w.document.getElementById('modal').innerHTML, /demo-delegation-panel/);
});

test('new scope after prior assignment fully completed', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctxA = firstL2Scope(w, p);
  const idA = ctxA.taskIds[0];
  D.startAssignment(p, ctxA, 'Иван', [idA]);
  D.simulateReport(p, ctxA, { taskIds: [idA], comment: '' });
  const r = D.ensureState(p).pendingReport;
  D.acceptReport(p, r.id, { projectId: p.id });
  const l1 = w.NAV.stagesL1[0];
  const l2b = l1.stages[1];
  const ctxB = w.RCNavTest.demoDelegScope(p, { l2: l2b });
  const idB = ctxB.taskIds.find((x) => !p.completedTasks.has(x));
  assert.ok(idB);
  const next = D.startAssignment(p, ctxB, 'Пётр', [idB]);
  assert.equal(next.ok, true);
  assert.notEqual(D.ensureState(p).assignment.sig, ctxA.sig);
});

test('owner manual complete during review removes executor attribution', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctx = firstL2Scope(w, p);
  const id = ctx.taskIds[0];
  D.startAssignment(p, ctx, 'Иван', [id]);
  D.simulateReport(p, ctx, { taskIds: [id], comment: '' });
  assert.match(D.taskAttributionLine(p, id), /На проверке/);
  p.completedTasks.add(id);
  assert.equal(D.taskAttributionLine(p, id), '');
});

test('acceptReport rejects wrong project id guard', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctx = firstL2Scope(w, p);
  const id = ctx.taskIds[0];
  D.startAssignment(p, ctx, 'Иван', [id]);
  const r = D.simulateReport(p, ctx, { taskIds: [id], comment: '' });
  assert.equal(D.acceptReport(p, r.report.id, { projectId: 'wrong-proj' }).ok, false);
  assert.equal(D.acceptReport(p, r.report.id, { projectId: p.id }).ok, true);
});

test('onClick opens review modal; Escape close does not accept tasks', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  w.RC.state.projects.push(p);
  const D = w.RCNavDelegationDemo;
  const ctx = firstL2Scope(w, p);
  const id = ctx.taskIds.find((x) => !p.completedTasks.has(x));
  const asnId = D.startAssignment(p, ctx, 'Иван', [id]).assignmentId;
  const r = D.simulateReport(p, { ...ctx, assignmentId: asnId }, { taskIds: [id], comment: 'черновик' });
  const app = w.document.getElementById('app');
  app.innerHTML = D.scopedDelegationBanner(p, ctx);
  const btn = app.querySelector('[data-n="demo-report-review"]');
  assert.ok(btn, 'review button in scoped banner');
  const before = p.completedTasks.size;
  w.RCNavTest.onClick({ target: btn });
  assert.ok(w.document.getElementById('modal').innerHTML.includes('Проверка отчёта'));
  w.RC.closeModal();
  assert.equal(p.completedTasks.size, before);
  assert.equal(D.ensureState(p).pendingReport.id, r.report.id);
});

test('delegate modal Escape after wireModalA11y closes and returns focus', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const opener = w.document.createElement('button');
  w.document.body.appendChild(opener);
  const l2 = w.NAV.stagesL1[0].stages[0];
  w.RCNavTest.delegateModal(p, { l2 }, opener);
  const root = w.document.getElementById('modal');
  assert.ok(root._navModalA11y, 'delegate wired after onOpen');
  root.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  assert.equal(root.classList.contains('is-open'), false);
  assert.equal(root._navModalA11y, undefined);
  assert.equal(w.document.activeElement, opener);
});

test('delegate modal guard rejects stale liteL2; report review stays valid', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l1 = w.NAV.stagesL1[0];
  const l2a = l1.stages[0];
  const openCtx = w.RCNavTest.demoDelegScope(p, { l2: l2a });
  const snap = w.RCNavTest.demoDelegNavSnap();
  const id = openCtx.taskIds[0];
  D.startAssignment(p, openCtx, 'Иван', [id]);
  const r = D.simulateReport(p, openCtx, { taskIds: [id], comment: '' });
  w.RCNavTest.setNavView({ liteL2: l1.stages[1].id });
  const stepGuard = { projectId: p.id, openCtx, navSnap: snap };
  assert.equal(w.RCNavTest.demoDelegModalGuard(p, stepGuard), false);
  const reportGuard = { projectId: p.id, reportId: r.report.id, assignmentId: r.report.assignmentId };
  assert.equal(w.RCNavTest.demoDelegReportGuard(p, reportGuard), true);
});

function mountLite(w, p, l2) {
  w.RC.state.projects.push(p);
  w.RC.state.activeProjectId = p.id;
  const l1 = w.RCNav.currentL1(p);
  p.introSeen = p.introSeen || {};
  p.introSeen[l1.id] = true;
  w.RCNavTest.setNavView({ liteL2: l2.id });
  w.RC.renderApp();
}

function l2Tasks(w, p, l2) {
  return [...l2.tasks, ...p.customTasks.filter((t) => t.stageL2Id === l2.id)];
}

/** First L2 with all but one task owner-completed (11/12 fixture). */
function fixtureAlmostDoneFirstL2(w, p) {
  const l1 = w.NAV.stagesL1[0];
  const l2 = l1.stages[0];
  const l2b = l1.stages[1];
  const tasks = l2Tasks(w, p, l2);
  assert.ok(tasks.length >= 2, 'need multi-task L2 for last-task scenario');
  for (let i = 0; i < tasks.length - 1; i++) p.completedTasks.add(tasks[i].id);
  return { l1, l2, l2b, lastId: tasks[tasks.length - 1].id };
}

function assertLiteStepCta(w, p, l2, nextL2, msg) {
  const html = w.RCNavTest.pageLite(p);
  assert.match(html, new RegExp(`data-n="lite-done" data-a="${l2.id}"`), msg || 'lite-done on current L2');
  assert.match(html, new RegExp(`data-n="delegate" data-a="l2:${l2.id}"`), msg || 'toolbar scope stays on current L2');
  assert.doesNotMatch(html, new RegExp(`data-n="delegate" data-a="l2:${nextL2.id}"`), msg || 'must not jump to next substage');
}

function assertFocusedConnected(w, el, msg) {
  assert.ok(el, msg || 'expected focused element');
  assert.equal(w.document.activeElement, el, msg || 'activeElement mismatch');
  assert.equal(w.document.contains(el), true, 'focused element must stay connected');
}

test('last task: checkbox keeps L2 and lite-done CTA (11/12 fixture)', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const { l1, l2, l2b, lastId } = fixtureAlmostDoneFirstL2(w, p);
  w.RC.state.projects.push(p);
  w.RC.state.activeProjectId = p.id;
  const begin = w.document.createElement('button');
  begin.dataset.n = 'stage-begin';
  begin.dataset.a = l1.id;
  w.RCNavTest.onClick({ target: begin, preventDefault() {} });
  w.RCNavTest.setNavView({ liteL2: l2.id });
  w.RC.renderApp();
  const task = w.document.createElement('span');
  task.dataset.n = 'task';
  task.dataset.a = lastId;
  w.RCNavTest.onClick({ target: task, preventDefault() {} });
  w.RC.renderApp();
  assertLiteStepCta(w, p, l2, l2b, 'checkbox last task');
});

test('last task: points-scope accept pins L2 and keeps step card', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const { l1, l2, l2b, lastId } = fixtureAlmostDoneFirstL2(w, p);
  w.RC.state.projects.push(p);
  w.RC.state.activeProjectId = p.id;
  const begin = w.document.createElement('button');
  begin.dataset.n = 'stage-begin';
  begin.dataset.a = l1.id;
  w.RCNavTest.onClick({ target: begin, preventDefault() {} });
  w.RCNavTest.setNavView({ liteL2: l2.id });
  const ctx = w.RCNavTest.demoDelegScope(p, { l2, taskIds: [lastId], scopeKind: 'points' });
  const rAsn = D.startAssignment(p, ctx, 'Иван', [lastId]);
  const asn = D.assignmentById(D.ensureState(p), rAsn.assignmentId);
  const r = D.simulateReport(p, { ...ctx, assignmentId: rAsn.assignmentId }, { taskIds: [lastId], comment: '' });
  const acceptCtx = w.RCNavTest.demoAcceptOpenCtx(p, r.report, asn);
  assert.equal(acceptCtx.l2Id, l2.id, 'resolve L2 from reported task when assignment has no l2Id');
  assert.equal(w.RCNavTest.demoAcceptL2PinOk(p, acceptCtx), true);
  w.RCNavTest.demoReportReviewModal(p, r.report.id, null);
  w.document.getElementById('modal').querySelector('#demo-rpt-accept').click();
  w.RC.renderApp();
  assert.match(D.taskAttributionLine(p, lastId), /принято вами/);
  const html = w.RCNavTest.pageLite(p);
  assert.match(html, new RegExp(`data-n="lite-done" data-a="${l2.id}"`));
  assert.doesNotMatch(html, /— сделано/);
  assert.doesNotMatch(html, new RegExp(`data-n="delegate" data-a="l2:${l2b.id}"`));
});

test('last task: demo accept keeps L2 like checkbox (11/12 fixture)', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const { l1, l2, l2b, lastId } = fixtureAlmostDoneFirstL2(w, p);
  w.RC.state.projects.push(p);
  w.RC.state.activeProjectId = p.id;
  w.RCNavTest.resetNavView();
  const begin = w.document.createElement('button');
  begin.dataset.n = 'stage-begin';
  begin.dataset.a = l1.id;
  w.RCNavTest.onClick({ target: begin, preventDefault() {} });
  assert.equal(w.RCNavTest.demoDelegNavSnap().liteL2, null, 'fresh view: no transient liteL2 pin before accept');
  const ctx = w.RCNavTest.demoDelegScope(p, { l2, taskIds: [lastId] });
  D.startAssignment(p, ctx, 'Иван', [lastId]);
  const r = D.simulateReport(p, ctx, { taskIds: [lastId], comment: '' });
  w.RC.renderApp();
  const noticeBtn = w.document.querySelector('[data-n="demo-report-review"]');
  w.RCNavTest.demoReportReviewModal(p, r.report.id, noticeBtn);
  assert.equal(w.RCNavTest.demoAcceptL2PinOk(p, ctx), true, 'pre-accept: owner on report L2');
  w.document.getElementById('modal').querySelector('#demo-rpt-accept').click();
  assert.equal(w.RCNavTest.demoDelegNavSnap().liteL2, l2.id, 'pin applied from pre-accept decision');
  w.RCNavTest.setNavView({ liteL2: null });
  assert.equal(w.RCNavTest.demoAcceptL2PinOk(p, ctx), false, 'post-mutation visibility re-check would refuse pin');
  w.RCNavTest.applyDemoAcceptL2Pin(p, { projectId: p.id, l1Id: l1.id, l2Id: l2.id });
  assertLiteStepCta(w, p, l2, l2b, 'demo accept last task');
});

test('demo accept does not yank liteL2 when reviewing from another substage', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const { l2, l2b, lastId } = fixtureAlmostDoneFirstL2(w, p);
  const ctx = w.RCNavTest.demoDelegScope(p, { l2, taskIds: [lastId] });
  D.startAssignment(p, ctx, 'Иван', [lastId]);
  const r = D.simulateReport(p, ctx, { taskIds: [lastId], comment: '' });
  mountLite(w, p, l2b);
  const pick = w.document.createElement('button');
  pick.dataset.n = 'lite-open';
  pick.dataset.a = l2b.id;
  w.RCNavTest.onClick({ target: pick, preventDefault() {} });
  assert.equal(w.RCNavTest.demoAcceptL2PinOk(p, ctx), false, 'reviewing from another on-screen substage');
  const notice = w.document.querySelector('[data-n="demo-report-review"]');
  w.RCNavTest.demoReportReviewModal(p, r.report.id, notice);
  w.document.getElementById('modal').querySelector('#demo-rpt-accept').click();
  const html = w.RCNavTest.pageLite(p);
  assert.match(html, new RegExp(`data-n="delegate" data-a="l2:${l2b.id}"`));
  assert.doesNotMatch(html, new RegExp(`data-n="delegate" data-a="l2:${l2.id}"`));
});

test('report send rerender focuses live Посмотреть (not BODY)', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l2 = w.NAV.stagesL1[0].stages[0];
  const ctx = w.RCNavTest.demoDelegScope(p, { l2 });
  const id = ctx.taskIds.find((x) => !p.completedTasks.has(x));
  D.startAssignment(p, ctx, 'Иван', [id]);
  mountLite(w, p, l2);
  const delegateBtn = w.document.querySelector(`.nav-ctx-actions [data-n="delegate"][data-a="l2:${l2.id}"]`);
  assert.ok(delegateBtn, 'context Поручить must exist before modal');
  w.RCNavTest.demoSimulateReportModal(p, ctx, delegateBtn);
  const modal = w.document.getElementById('modal');
  modal.querySelector('#demo-rpt-send').click();
  assert.equal(modal.classList.contains('is-open'), false);
  const viewBtn = w.document.querySelector('[data-n="demo-report-review"]');
  assertFocusedConnected(w, viewBtn, 'after #demo-rpt-send focus must land on notice Посмотреть');
});

test('report accept rerender focuses live context Поручить (not BODY)', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l2 = w.NAV.stagesL1[0].stages[0];
  const ctx = w.RCNavTest.demoDelegScope(p, { l2 });
  const id = ctx.taskIds.find((x) => !p.completedTasks.has(x));
  D.startAssignment(p, ctx, 'Иван', [id]);
  const r = D.simulateReport(p, ctx, { taskIds: [id], comment: 'готово' });
  mountLite(w, p, l2);
  const noticeBtn = w.document.querySelector(`[data-n="demo-report-review"][data-a="${r.report.id}"]`);
  assert.ok(noticeBtn);
  w.RCNavTest.demoReportReviewModal(p, r.report.id, noticeBtn);
  w.document.getElementById('modal').querySelector('#demo-rpt-accept').click();
  assert.ok(!w.document.querySelector('[data-n="demo-report-review"]'), 'notice removed after accept');
  const delegBtn = w.document.querySelector(`.nav-ctx-actions [data-n="delegate"][data-a="l2:${l2.id}"]`);
  assertFocusedConnected(w, delegBtn, 'after #demo-rpt-accept focus must land on fresh Поручить');
});

test('report return rerender focuses live context Поручить (notice cleared)', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l2 = w.NAV.stagesL1[0].stages[0];
  const ctx = w.RCNavTest.demoDelegScope(p, { l2 });
  const id = ctx.taskIds.find((x) => !p.completedTasks.has(x));
  D.startAssignment(p, ctx, 'Иван', [id]);
  const r = D.simulateReport(p, ctx, { taskIds: [id], comment: '' });
  mountLite(w, p, l2);
  const noticeBtn = w.document.querySelector(`[data-n="demo-report-review"]`);
  w.RCNavTest.demoReportReviewModal(p, r.report.id, noticeBtn);
  const mo = w.document.getElementById('modal');
  mo.querySelector('#demo-return-note').value = 'Доделать';
  mo.querySelector('#demo-rpt-return').click();
  assert.ok(!w.document.querySelector('[data-n="demo-report-review"]'), 'notice removed after return');
  const delegBtn = w.document.querySelector(`.nav-ctx-actions [data-n="delegate"][data-a="l2:${l2.id}"]`);
  assertFocusedConnected(w, delegBtn, 'after #demo-rpt-return focus must land on fresh Поручить');
});

test('resubmit report modal shows last return note in HTML', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const ctx = firstL2Scope(w, p);
  const id = ctx.taskIds[0];
  D.startAssignment(p, ctx, 'Иван', [id]);
  const r1 = D.simulateReport(p, ctx, { taskIds: [id], comment: '' });
  D.returnReport(p, r1.report.id, 'Сделайте фаску');
  w.RCNavTest.demoSimulateReportModal(p, ctx, null);
  const html = w.document.getElementById('modal').innerHTML;
  assert.match(html, /demo-return-note/);
  assert.match(html, /Сделайте фаску/);
});

console.log(`\n${passed} passed`);
if (process.exitCode) process.exit(process.exitCode);
