#!/usr/bin/env node
/** Contractor reports: delegation demo only; legacy p.events inert. */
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
    `<!DOCTYPE html><html><body><div id="app"></div><div id="modal" class="modal"></div></body></html>`,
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
    requestAnimationFrame: (fn) => window.setTimeout(fn, 0),
    navigator: { clipboard: null },
    URLSearchParams,
  };
  vm.createContext(ctx);
  ctx.window.__uidSeq = 0;
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RCCalc = { applicableL1: () => window.NAV.stagesL1.filter((s) => s.applicableTo.includes('apartment-new')), pricingLevel: () => 'standard', durArea: (a) => a, by: (arr, id) => arr.find((x) => x.id === id), calculateEstimate: () => ({ breakdown: [], renovation: 1e6 }) };
    window.RC = {
      D: window.RC_DATA, NAV: window.NAV,
      esc: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;'),
      fmt: (n) => String(n), money: (n) => String(n), moneyShort: (n) => String(n),
      plural: (n, one, few, many) => many, duration: () => '', dateRu: () => '', uid: () => 'u' + (++window.__uidSeq),
      qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)),
      go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {},
      state: { projects: [], activeProjectId: null },
      activeProject: () => window.RC.state.projects.find((p) => p.id === window.RC.state.activeProjectId) || null,
      modal(html, opts) {
        const m = document.getElementById('modal');
        m.innerHTML = '<div class="modal__box modal__box--deleg-report">' + html + '</div>';
        m.classList.add('is-open');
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
      renderApp: () => {}, parseHash: () => ({ path: '/navigator', params: {} }),
    };`,
    ctx
  );
  vm.runInContext(read('client-retained-memory.js'), ctx);
  vm.runInContext(read('delegation-demo.js'), ctx);
  vm.runInContext(read('navigator.js'), ctx);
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

test('new project: no seeded events, no contractor sidebar card', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  assert.equal(p.events.length, 0);
  const ui = w.RCNavTest.delegContractorReportsUi(p);
  assert.equal(ui.showBadge, false);
  assert.equal(ui.showEntry, false);
  const l1 = w.RCNav.currentL1(p);
  const side = w.RCNavTest.liteSide(p, l1);
  assert.doesNotMatch(side, /contractor-reports-card/);
  assert.doesNotMatch(side, /pill--red/);
});

test('legacy p.events preserved but not shown or accepted into expenses', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const expN = p.expenses.length;
  p.events.push(
    { id: 'e1', stageL1Id: 'L1-7', kind: 'estimate', title: 'Смета', amount: 5400, status: 'new', date: Date.now() },
    { id: 'e2', stageL1Id: 'L1-7', kind: 'report', title: 'Отчёт электрика', amount: 0, status: 'new', date: Date.now() }
  );
  assert.equal(p.events.length, 2);
  const ui = w.RCNavTest.delegContractorReportsUi(p);
  assert.equal(ui.showBadge, false);
  w.RCNavTest.eventsModal(p, 'L1-7');
  const mo = w.document.getElementById('modal');
  assert.doesNotMatch(mo.innerHTML, /5400/);
  assert.doesNotMatch(mo.innerHTML, /data-ev=/);
  assert.doesNotMatch(mo.innerHTML, /электрик/i);
  assert.equal(p.expenses.length, expN);
});

test('assignment without report: no badge card, honest empty modal', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l2 = w.NAV.stagesL1[0].stages[0];
  const ctx = w.RCNavTest.demoDelegScope(p, { taskIds: [l2.tasks[0].id], scopeKind: 'points' });
  D.startAssignment(p, ctx, 'Иван', ctx.taskIds);
  const ui = w.RCNavTest.delegContractorReportsUi(p);
  assert.equal(ui.showBadge, false);
  assert.equal(ui.showEntry, true);
  const side = w.RCNavTest.liteSide(p, w.RCNav.currentL1(p));
  assert.doesNotMatch(side, /contractor-reports-card/);
  w.RCNavTest.eventsModal(p, w.RCNav.currentL1(p).id);
  assert.match(w.document.getElementById('modal').innerHTML, /Отчётов на проверке пока нет/);
});

test('pending report: sidebar badge and review wiring', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l2 = w.NAV.stagesL1[0].stages[0];
  const ctx = w.RCNavTest.demoDelegScope(p, { taskIds: l2.tasks.slice(0, 2).map((t) => t.id), scopeKind: 'points' });
  const r = D.startAssignment(p, ctx, 'Сергей', ctx.taskIds);
  D.simulateReport(p, ctx, { taskIds: ctx.taskIds, comment: 'Готово' });
  const ui = w.RCNavTest.delegContractorReportsUi(p);
  assert.equal(ui.pendingCount, 1);
  assert.equal(ui.showBadge, true);
  const side = w.RCNavTest.liteSide(p, w.RCNav.currentL1(p));
  assert.match(side, /contractor-reports-card/);
  w.RCNavTest.eventsModal(p, w.RCNav.currentL1(p).id);
  const mo = w.document.getElementById('modal');
  assert.match(mo.innerHTML, /demo-report-review/);
  assert.match(mo.innerHTML, /Сергей/);
  assert.match(mo.innerHTML, /на проверке/);
  const beforeDone = p.completedTasks.size;
  w.RCNavTest.demoReportReviewModal(p, D.ensureState(p).pendingReports[0].id, null);
  assert.ok(w.document.getElementById('modal').innerHTML.includes('Принять выполнение'));
  assert.equal(p.completedTasks.size, beforeDone);
});

test('pending inbox distinguishes assignment scope vs report subset', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l2 = w.NAV.stagesL1[0].stages[0];
  const ids = l2.tasks.slice(0, 2).map((t) => t.id);
  const ctx = w.RCNavTest.demoDelegScope(p, { taskIds: ids, scopeKind: 'points' });
  D.startAssignment(p, ctx, 'Пётр', ids);
  D.simulateReport(p, { ...ctx, assignmentId: D.ensureState(p).assignments[0].id }, { taskIds: [ids[0]], comment: 'Частично' });
  w.RCNavTest.eventsModal(p, w.RCNav.currentL1(p).id);
  const scope = w.document.querySelector('.contractor-reports-row__scope')?.textContent || '';
  assert.match(scope, /В отчёте:\s*1/);
  assert.match(scope, /(2\s+пункта|в поручении)/);
});

test('accepted and returned history labels; shared hides entry', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l2 = w.NAV.stagesL1[0].stages[0];
  const ctx = w.RCNavTest.demoDelegScope(p, { taskIds: [l2.tasks[0].id], scopeKind: 'points' });
  D.startAssignment(p, ctx, 'Анна', ctx.taskIds);
  const rep = D.simulateReport(p, ctx, { taskIds: ctx.taskIds, comment: 'c1' }).report;
  D.returnReport(p, rep.id, 'Переделать', { projectId: p.id, assignmentId: rep.assignmentId });
  w.RCNavTest.eventsModal(p, 'L1-0');
  assert.match(w.document.getElementById('modal').innerHTML, /Возврат на доработку/);
  p.shared = true;
  const sharedUi = w.RCNavTest.delegContractorReportsUi(p);
  assert.equal(sharedUi.showEntry, false);
});

test('tips profile does not affect contractor report visibility', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l2 = w.NAV.stagesL1[0].stages[0];
  const ctx = w.RCNavTest.demoDelegScope(p, { taskIds: [l2.tasks[0].id], scopeKind: 'points' });
  D.startAssignment(p, ctx, 'Пётр', ctx.taskIds);
  D.simulateReport(p, ctx, { taskIds: ctx.taskIds, comment: 'ok' });
  p.profile = 'control';
  assert.equal(w.RCNavTest.delegContractorReportsUi(p).pendingCount, 1);
  p.profile = 'beginner';
  assert.equal(w.RCNavTest.delegContractorReportsUi(p).pendingCount, 1);
});

test('contractor reports CSS: 44px rows and readable type', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /\.contractor-reports-row[\s\S]*min-height:\s*2\.75rem/);
  assert.match(css, /\.contractor-reports-row__name[\s\S]*font-size:\s*max\(12px/);
});

console.log(`\n${passed} passed`);
if (process.exitCode) process.exit(process.exitCode);
