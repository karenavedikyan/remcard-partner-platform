#!/usr/bin/env node
/**
 * JSDOM: real navigator.js — modal a11y cleanup, completion panel vs outcome, bulk undo click.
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
    `<!DOCTYPE html><html><body>
      <div id="app"></div>
      <div id="modal" class="modal"></div>
      <div id="toast"></div>
    </body></html>`,
    { url: 'http://127.0.0.1/#/navigator' }
  );
  const { window } = dom;
  window.RC_R = () => false;
  window.RC_TEST = true;
  const ctx = {
    window,
    document: window.document,
    console,
    setTimeout: window.setTimeout.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
    requestAnimationFrame: (fn) => (typeof window.requestAnimationFrame === 'function' ? window.requestAnimationFrame(fn) : window.setTimeout(fn, 0)),
    cancelAnimationFrame: (id) => (typeof window.cancelAnimationFrame === 'function' ? window.cancelAnimationFrame(id) : window.clearTimeout(id)),
    KeyboardEvent: window.KeyboardEvent,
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
      D: window.RC_DATA,
      NAV: window.NAV,
      esc: (s) => String(s ?? '').replace(/&/g, '&amp;'),
      fmt: (n) => String(n),
      money: (n) => String(n),
      moneyShort: (n) => String(n),
      plural: (n, one, few, many) => one,
      duration: () => '',
      dateRu: () => '',
      uid: () => 'uid-' + Math.random().toString(36).slice(2, 8),
      qs: (s, r) => (r || document).querySelector(s),
      qsa: (s, r) => Array.from((r || document).querySelectorAll(s)),
      go: () => {},
      icon: () => '',
      stageIcon: () => '',
      ROOM_ICONS: {},
      state: { projects: [], activeProjectId: null },
      activeProject: () => window.RC.state.projects.find((p) => p.id === window.RC.state.activeProjectId) || null,
      modal(html, opts = {}) {
        const m = document.querySelector('#modal');
        m.innerHTML = '<div class="modal__box" role="dialog">' + html + '</div>';
        m.classList.add('is-open');
        window.RC.qsa('[data-close]', m).forEach((b) => (b.onclick = () => window.RC.closeModal()));
        m.onclick = (e) => { if (e.target === m) window.RC.closeModal(); };
        if (opts.onOpen) opts.onOpen(m);
        return m;
      },
      closeModal() {
        window._closeModalCalls = (window._closeModalCalls || 0) + 1;
        const m = document.querySelector('#modal');
        m.classList.remove('is-open');
        m.innerHTML = '';
      },
      modalHead: (t, s) => '<h3>' + t + '</h3>' + (s ? '<p>' + s + '</p>' : ''),
      ask: async () => null,
      toast: (m) => { window._lastToast = m; },
      route: () => {},
      renderApp: () => {},
      parseHash: () => ({ path: '/navigator', params: {} }),
    };`,
    ctx
  );
  vm.runInContext(read('client-retained-memory.js'), ctx);
  vm.runInContext(read('delegation-demo.js'), ctx);
  vm.runInContext(read('navigator.js'), ctx);
  return {
    window,
    getCloseCalls: () => window._closeModalCalls || 0,
    resetCloseCalls: () => { window._closeModalCalls = 0; },
  };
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

test('wireModalA11y removes keydown listener after Escape (no leak on persistent #modal)', () => {
  const { window } = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  const l1 = window.RCNav.stages(p)[0];
  const btn = window.document.createElement('button');
  window.RCNavTest.bulkCompleteConfirmModal(p, l1, btn);
  const root = window.document.querySelector('#modal');
  assert.ok(root._navModalA11y, 'a11y state attached');
  root.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  assert.equal(root._navModalA11y, undefined, 'listener torn down after close');
  assert.equal(root.classList.contains('is-open'), false);
  root.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  assert.equal(root.classList.contains('is-open'), false);
});

test('task detail → delegate → backdrop close → unrelated Escape has no stale a11y', () => {
  const { window, getCloseCalls, resetCloseCalls } = loadHarness();
  resetCloseCalls();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  const l1 = window.RCNav.stages(p)[0];
  const l2 = l1.stages.find((s) => s.objectTypes.includes(p.objectType));
  const taskId = l2.tasks[0].id;
  const opener = window.document.createElement('button');
  opener.id = 'task-opener';
  window.document.body.appendChild(opener);
  window.RCNavTest.taskDetailModal(p, taskId, 'executor', opener);
  const root = window.document.querySelector('#modal');
  assert.ok(root._navModalA11y, 'task detail modal wired');
  const taskDetailKeydown = root._navModalA11y.onKeydown;
  root.querySelector('#m-deleg').click();
  assert.ok(root._navModalA11y, 'delegate modal wired via modalNav after handoff');
  assert.notEqual(root._navModalA11y.onKeydown, taskDetailKeydown, 'delegate replaced task-detail a11y handler');
  assert.match(root.innerHTML, /id="deleg-create"/);
  root.onclick({ target: root });
  assert.equal(root.classList.contains('is-open'), false);
  assert.equal(root._navModalA11y, undefined);
  const before = getCloseCalls();
  window.RCNavTest.bulkCompleteConfirmModal(p, l1, null);
  assert.ok(root._navModalA11y, 'unrelated nav modal wired');
  root.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  assert.equal(getCloseCalls(), before + 1);
  assert.equal(root._navModalA11y, undefined);
  assert.notEqual(window.document.activeElement, opener, 'must not return focus to task-detail opener');
});

test('repeated NAV modals: each Escape closes once; unrelated modal is not affected', () => {
  const { window, getCloseCalls, resetCloseCalls } = loadHarness();
  resetCloseCalls();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  const l1 = window.RCNav.stages(p)[0];
  const root = window.document.querySelector('#modal');
  window.RCNavTest.bulkCompleteConfirmModal(p, l1, null);
  assert.match(root.innerHTML, /bulk-ok/);
  root.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  assert.equal(getCloseCalls(), 1);
  window.RCNavTest.bulkCompleteConfirmModal(p, l1, null);
  assert.match(root.innerHTML, /skip-ok|bulk-ok/, 'second modal content mounted');
  const closeBtn = root.querySelector('[data-close]');
  closeBtn?.click();
  assert.equal(getCloseCalls(), 2);
  assert.equal(root._navModalA11y, undefined);
});

test('lite: stageCompletePanel without duplicate liteStageDone', () => {
  const { window } = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  p.ui = 'lite';
  const l1 = window.RCNav.stages(p)[0];
  p.currentL1 = l1.id;
  window.__RCNavUxTest.applyBulkStageDone(p, l1);
  window.RCNavTest.setNavView({ stageCompletePanel: l1.id });
  const html = window.RCNavTest.pageLite(p);
  assert.match(html, /stage-complete-panel/);
  assert.match(html, /data-n="stage-next"/);
  assert.doesNotMatch(html, /class="now now--ok"/);
  assert.doesNotMatch(html, /data-n="reopen-l1"/);
  assert.equal((html.match(/data-n="stage-next"/g) || []).length, 1, 'single next-stage primary');
  window.RCNavTest.setNavView({ stageCompletePanel: null });
  const after = window.RCNavTest.pageLite(p);
  assert.doesNotMatch(after, /stage-complete-panel/);
  assert.match(after, /class="now now--ok"/);
  assert.match(after, /К следующему этапу/);
  assert.match(after, /data-n="reopen-l1"/);
});

test('pageNavigator: all L1 done + stageCompletePanel shows undo panel, not pageCompletion', () => {
  const { window } = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  p.ui = 'full';
  const stages = window.RCNav.stages(p);
  const last = stages[stages.length - 1];
  stages.forEach((l1) => window.__RCNavUxTest.applyBulkStageDone(p, l1));
  window.RCNavTest.setNavView({ stageCompletePanel: last.id });
  p._bulkUndo = window.__RCNavUxTest.bulkCompleteSnapshot(p, last);
  const html = window.RCNavTest.pageNavigator({});
  assert.match(html, /stage-complete-panel/);
  assert.match(html, /data-n="bulk-undo"/);
  assert.doesNotMatch(html, /Итоги вашего проекта/);
});

test('bulk-undo click restores L1 completion via actual onClick handler', () => {
  const { window } = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  p.ui = 'full';
  const stages = window.RCNav.stages(p);
  const last = stages[stages.length - 1];
  stages.slice(0, -1).forEach((l1) => window.__RCNavUxTest.applyBulkStageDone(p, l1));
  const snap = window.__RCNavUxTest.bulkCompleteSnapshot(p, last);
  window.__RCNavUxTest.applyBulkStageDone(p, last);
  window.RCNavTest.setNavView({ stageCompletePanel: last.id });
  p._bulkUndo = snap;
  const html = window.RCNavTest.pageNavigator({});
  window.document.querySelector('#app').innerHTML = html;
  window.document.querySelector('#app').onclick = (ev) => window.RCNavTest.onClick(ev);
  const undo = window.document.querySelector('[data-n="bulk-undo"]');
  assert.ok(undo, 'undo button rendered');
  assert.equal(p.completedL1.has(last.id), true);
  undo.click();
  assert.equal(p.completedL1.has(last.id), false);
  assert.equal(p._bulkUndo, null);
});

test('lite-done does not bulk-mark L2 tasks (actual onClick)', () => {
  const { window } = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  const l1 = window.RCNav.stages(p)[0];
  p.currentL1 = l1.id;
  p.introSeen[l1.id] = true;
  const list = l1.stages.filter((s) => s.objectTypes.includes(p.objectType));
  const l2id = list[0]?.id;
  assert.ok(l2id, 'l2 id');
  const tasksBefore = [...p.completedTasks].length;
  window.document.querySelector('#app').onclick = (ev) => window.RCNavTest.onClick(ev);
  const fake = window.document.createElement('button');
  fake.dataset.n = 'lite-done';
  fake.dataset.a = l2id;
  window.RCNavTest.onClick({ target: fake, preventDefault() {} });
  assert.equal([...p.completedTasks].length, tasksBefore);
  assert.match(String(window._lastToast || ''), /чек-лист/i);
});

test('plan budget: formatPlanBudgetSum keeps ≤2 decimals; parse blocks unsafe input', () => {
  const { window } = loadHarness();
  const T = window.__RCNavUxTest;
  const labeled = T.formatPlanBudgetSum(12345.67).replace(/\s/g, '');
  assert.ok(labeled.includes('12345,67') && labeled.endsWith('₽'));
  assert.equal(T.formatPlanBudgetSum(0), '0 ₽');
  assert.ok(T.planBudgetLabel({ budget: 12345.67 }).replace(/\s/g, '').includes('12345,67'));
  assert.equal(T.parsePlanBudgetInput('12345.67').ok, true);
  assert.equal(T.parsePlanBudgetInput('12345.67').value, 12345.67);
  assert.equal(T.parsePlanBudgetInput('0').ok, true);
  assert.equal(T.parsePlanBudgetInput('0').value, 0);
  assert.equal(T.parsePlanBudgetInput('').ok, true);
  assert.equal(T.parsePlanBudgetInput('').clear, true);
  assert.equal(T.parsePlanBudgetInput('1e300').ok, false);
  assert.equal(T.parsePlanBudgetInput('1.234').ok, false);
  assert.equal(T.parsePlanBudgetInput('-1').ok, false);
});

test('taskDetailModal save blocked when shared; cancel keeps taskMeta', () => {
  const { window } = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  const l1 = window.RCNav.stages(p)[0];
  const l2 = l1.stages.find((s) => s.objectTypes.includes(p.objectType));
  const taskId = l2.tasks[0].id;
  p.taskMeta[taskId] = { budget: 100, executor: 'Было' };
  const opener = window.document.createElement('button');
  window.RCNavTest.taskDetailModal(p, taskId, 'budget', opener);
  const mo = window.document.querySelector('#modal');
  const budgetInp = mo.querySelector('#m-budget');
  budgetInp.value = '200.50';
  mo.querySelector('#m-exec').value = 'Стало';
  mo.querySelector('[data-close]').click();
  assert.equal(p.taskMeta[taskId].executor, 'Было');
  assert.equal(p.taskMeta[taskId].budget, 100);
  p.shared = true;
  window.RCNavTest.taskDetailModal(p, taskId, 'budget', opener);
  mo.querySelector('#m-budget').value = '300';
  mo.querySelector('#m-save').click();
  assert.equal(p.taskMeta[taskId].budget, 100);
  assert.match(String(window._lastToast || ''), /просмотр|изменил/i);
});

function assertNoVisiblePlanRowButtons(html) {
  assert.doesNotMatch(html, /class="task__plan-btn"/);
  assert.doesNotMatch(html, /task__plan--lite/);
  assert.doesNotMatch(html, /task__plan--focus/);
  assert.doesNotMatch(html, /data-f="executor"/);
  assert.doesNotMatch(html, /data-f="date"/);
  assert.doesNotMatch(html, /data-f="budget"/);
}

test('navigator.js source: no row plan chip helper; help copy via ⋯ / focus details', () => {
  const src = fs.readFileSync(path.join(protoDir, 'navigator.js'), 'utf8');
  assert.doesNotMatch(src, /function taskPlanButtonsHtml/);
  assert.doesNotMatch(src, /taskPlanButtonsHtml\s*\(/);
  assert.doesNotMatch(src, /на строке задачи/);
  assert.match(src, /меню «⋯»/);
  assert.match(src, /Подробнее о задаче/);
  assert.match(src, /function taskDetailModal/);
  assert.match(src, /id="m-date"/);
  assert.match(src, /id="m-budget"/);
  assert.match(src, /id="m-exec"/);
});

test('lite-only presentation: no plan row buttons; ⋯ task details; legacy ui full still renders lite', () => {
  const { window } = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  const l1 = window.RCNav.stages(p)[0];
  p.currentL1 = l1.id;
  p.introSeen[l1.id] = true;
  const l2 = l1.stages.find((s) => s.objectTypes.includes(p.objectType));
  const taskId = l2.tasks[0].id;
  p.taskMeta[taskId] = { executor: 'Было на строке' };
  p.ui = 'full';
  p.mode = 'list';
  p.stageModes[l1.id] = 'focus';

  const html = window.RCNavTest.pageNavigator({});
  assert.match(html, /class="[^"]*lite/);
  assert.doesNotMatch(html, /data-n="mode"/);
  assert.doesNotMatch(html, /data-n="stage-mode"/);
  assertNoVisiblePlanRowButtons(html);
  assert.match(html, /task__more/);
  assert.match(html, /data-n="task-detail"/);
  assert.equal(p.ui, 'full');
  assert.equal(p.mode, 'list');
  assert.equal(p.stageModes[l1.id], 'focus');
});

test('task details (⋯ path): save unicode/date/budget reopen; cancel discards draft', () => {
  const { window } = loadHarness();
  const unicode = 'ООО «Ремонт» · €100';
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  const l1 = window.RCNav.stages(p)[0];
  const l2 = l1.stages.find((s) => s.objectTypes.includes(p.objectType));
  const taskId = l2.tasks[0].id;
  const opener = window.document.createElement('button');
  opener.className = 'task__more';

  window.RCNavTest.taskDetailModal(p, taskId, undefined, opener);
  let mo = window.document.querySelector('#modal');
  assert.ok(mo.querySelector('#m-save'));
  mo.querySelector('#m-exec').value = unicode;
  mo.querySelector('#m-date').value = '2026-11-19';
  mo.querySelector('#m-budget').value = '1500.25';
  mo.querySelector('#m-save').click();
  assert.equal(p.taskMeta[taskId].executor, unicode);
  assert.equal(p.taskMeta[taskId].plannedDate, '2026-11-19');
  assert.equal(p.taskMeta[taskId].budget, 1500.25);

  window.RCNavTest.taskDetailModal(p, taskId, undefined, opener);
  mo = window.document.querySelector('#modal');
  assert.equal(mo.querySelector('#m-exec').value, unicode);
  assert.equal(mo.querySelector('#m-date').value, '2026-11-19');
  assert.equal(mo.querySelector('#m-budget').value, '1500.25');

  window.RCNavTest.taskDetailModal(p, taskId, 'budget', opener);
  mo = window.document.querySelector('#modal');
  mo.querySelector('#m-budget').value = '9999';
  mo.querySelector('#m-exec').value = 'Черновик';
  mo.querySelector('[data-close]').click();
  assert.equal(p.taskMeta[taskId].executor, unicode);
  assert.equal(p.taskMeta[taskId].budget, 1500.25);
});

test('motion: nav-fade-in only panel/focus-empty; nav-main-enter on rerenderNavMotion', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /\.stage-complete-panel\.nav-fade-in/s);
  assert.match(css, /\.nav-focus-empty\.nav-fade-in/s);
  assert.match(css, /#nav-main\.nav-main-enter[\s\S]*?navMainEnter 220ms/s);
  assert.doesNotMatch(css, /^\s*\.nav-fade-in\s*\{/m);
  const { window } = loadHarness();
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  p.ui = 'full';
  window.requestAnimationFrame = (fn) => fn();
  window.document.querySelector('#app').innerHTML = window.RCNavTest.pageNavigator({});
  window.RCNavTest.playNavMainEnter();
  assert.ok(window.document.querySelector('#nav-main.nav-main-enter'), 'nav-main-enter class on intentional motion');
  const html = window.RCNavTest.pageNavigator({});
  assert.doesNotMatch(html, /class="l1[^"]*nav-fade-in/);
});

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function relLuminance({ r, g, b }) {
  const f = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrastRatio(fgHex, bgHex) {
  const L1 = relLuminance(hexToRgb(fgHex));
  const L2 = relLuminance(hexToRgb(bgHex));
  const hi = Math.max(L1, L2);
  const lo = Math.min(L1, L2);
  return (hi + 0.05) / (lo + 0.05);
}

test('dark theme: task-meta modal fields distinct fill, border ≥3, text ≥4.5', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /\.modal__box--task-meta/);
  assert.match(
    css,
    /\[data-theme=dark\] \.modal__box\.modal__box--task-meta input[\s\S]*?background:\s*var\(--bg\)/s
  );
  assert.match(css, /border:\s*1px solid #6b7d74/);
  assert.match(css, /calendar-picker-indicator[\s\S]*?filter:\s*none/);
  assert.match(css, /@media \(max-width:\s*420px\)[\s\S]*modal__box--task-meta \.grid2[\s\S]*?grid-template-columns:\s*1fr/s);
  const surface = '#1c2421';
  const field = '#131917';
  const border = '#6b7d74';
  const ink = '#eaf0ec';
  const placeholder = '#b5c4bc';
  const primary = '#f3786d';
  assert.ok(contrastRatio(border, surface) >= 3, 'field border vs modal surface');
  assert.ok(contrastRatio(border, field) >= 3, 'field border vs field fill');
  assert.ok(contrastRatio(ink, field) >= 4.5, 'value text');
  assert.ok(contrastRatio(placeholder, field) >= 4.5, 'placeholder');
  assert.ok(contrastRatio(primary, field) >= 3, 'focus border');
  const { window } = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  const l1 = window.RCNav.stages(p)[0];
  const l2 = l1.stages.find((s) => s.objectTypes.includes(p.objectType));
  const taskId = l2.tasks[0].id;
  window.RCNavTest.taskDetailModal(p, taskId, 'budget', null);
  const box = window.document.querySelector('.modal__box');
  assert.ok(box.classList.contains('modal__box--task-meta'), 'task detail modal marker class');
  assert.ok(window.document.querySelector('#m-date'));
  assert.ok(window.document.querySelector('#m-budget'));
  assert.ok(window.document.querySelector('#m-exec'));
  assert.ok(window.document.querySelector('#m-note'));
});

test('light theme: nav-help and stage-complete-panel scoped ink ≥4.5:1 on local surfaces', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /\.nav-help ul\s*\{[^}]*color:\s*var\(--ink\)/s);
  assert.match(css, /\.stage-complete-panel p\.small\s*\{[^}]*color:\s*var\(--ink\)/s);
  const ink = '#252923';
  const offset = '#f2f1ee';
  const greenSoft = '#eef5ef';
  const muted = '#6c706a';
  assert.ok(contrastRatio(ink, offset) >= 4.5, 'nav-help list on offset');
  assert.ok(contrastRatio(ink, greenSoft) >= 4.5, 'stage-complete body on green-soft');
  assert.ok(contrastRatio(muted, offset) < 4.5, 'documents prior nav-help muted failure');
});

test('stylesheet: task row grid minmax without global overflow-x hidden (320/375)', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /\.task\s*\{[^}]*minmax\(0,\s*1fr\)/s);
  assert.doesNotMatch(css, /body\s*\{[^}]*overflow-x:\s*hidden/s);
});

test('stylesheet: task-detail ⋯ entry focus-visible 2px ink ring (keyboard)', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(
    css,
    /#nav-main \.task__more:focus-visible,\s*\n#nav-main \.btn\[data-n="task-detail"\]:focus-visible[\s\S]*?outline:\s*2px solid var\(--ink\);\s*outline-offset:\s*2px/s
  );
  assert.match(
    css,
    /\[data-theme=dark\] #nav-main \.task__more:focus-visible,\s*\n\[data-theme=dark\] #nav-main \.btn\[data-n="task-detail"\]:focus-visible[\s\S]*?outline-color:\s*#f8fcf8/s
  );
});

test('reduced-motion nav scroll uses instant behavior with temporary scroll-behavior auto', () => {
  const { window } = loadHarness();
  let scrolled;
  window.scrollTo = (opts) => { scrolled = opts; };
  window.matchMedia = (q) => ({
    matches: String(q).includes('reduce'),
    addEventListener() {},
    removeEventListener() {},
  });
  window.RCNavTest.navScrollToY(120);
  assert.equal(scrolled.behavior, 'instant');
  assert.equal(scrolled.top, 120);
  assert.equal(window.document.documentElement.style.scrollBehavior, '');
});

test('menu → summary: Escape closes modal and returns focus to Actions trigger', () => {
  const { window } = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  const trigger = window.document.createElement('button');
  trigger.className = 'lite-actions-btn';
  trigger.id = 'actions-trigger';
  window.document.body.appendChild(trigger);
  window.RCNavTest.menuModal(p, trigger);
  const root = window.document.querySelector('#modal');
  assert.ok(root._navModalA11y, 'menu modal wired');
  window.document.querySelector('#mm-summary').click();
  assert.match(root.innerHTML, /Полезные итоги/);
  assert.ok(root._navModalA11y, 'summary modal wired');
  root.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  assert.equal(root.classList.contains('is-open'), false);
  assert.equal(root._navModalA11y, undefined);
  assert.equal(window.document.activeElement, trigger);
});

test('rename Save refocuses connected lite Actions after DOM rerender', () => {
  const { window } = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  const app = window.document.querySelector('#app');
  app.innerHTML = window.RCNavTest.pageLite(p);
  const stale = window.document.querySelector('.lite-actions-btn[data-n="menu"]');
  assert.ok(stale);
  window.requestAnimationFrame = (cb) => {
    cb();
    return 1;
  };
  window.RCNavTest.menuModal(p, stale);
  window.document.querySelector('#mm-rename').click();
  window.document.querySelector('#rename-input').value = 'Стало';
  p.name = 'Стало';
  window.RCNavTest.closeModal();
  app.innerHTML = window.RCNavTest.pageLite(p);
  assert.ok(!window.document.contains(stale), 'rerender discards stale Actions node');
  window.RCNavTest.focusLiveLiteActionsAfterRender();
  const live = window.document.querySelector('.lite-actions-btn[data-n="menu"]');
  assert.ok(live);
  assert.ok(window.document.contains(live));
  assert.equal(window.document.activeElement, live);
});

test('menu → rename: Escape leaves project name unchanged and refocuses Actions', () => {
  const { window } = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  p.name = 'До переименования';
  window.RC.state.activeProjectId = p.id;
  const trigger = window.document.createElement('button');
  trigger.className = 'lite-actions-btn';
  window.document.body.appendChild(trigger);
  window.RCNavTest.menuModal(p, trigger);
  window.document.querySelector('#mm-rename').click();
  const root = window.document.querySelector('#modal');
  assert.match(root.innerHTML, /rename-input/);
  window.document.querySelector('#rename-input').value = 'Новое имя';
  root.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  assert.equal(p.name, 'До переименования');
  assert.equal(root.classList.contains('is-open'), false);
  assert.equal(root._navModalA11y, undefined);
  assert.equal(window.document.activeElement, trigger);
});

test('cancelNavScrollFocus bumps gen; full route renders #nav-stage-title focus target', () => {
  const { window } = loadHarness();
  const g0 = window.RCNavTest.getNavScrollFocusGen();
  window.__RCNavUxTest.cancelNavScrollFocus();
  assert.equal(window.RCNavTest.getNavScrollFocusGen(), g0 + 1);
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  p.ui = 'full';
  window.document.querySelector('#app').innerHTML = window.RCNavTest.pageNavigator({});
  assert.ok(window.document.querySelector('#nav-stage-title'), 'nav-stage-title for post-panel focus');
});

console.log(passed, 'navigator-nav-ux-dom tests passed');
if (process.exitCode) process.exit(process.exitCode);
