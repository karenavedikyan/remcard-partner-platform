#!/usr/bin/env node
/** Sidebar budget copy, single ledger, all records in budget modal. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');

function loadHarness() {
  const dom = new JSDOM(`<!DOCTYPE html><html data-theme="dark"><body><div id="app"></div><div id="modal"></div></body></html>`, {
    url: 'http://127.0.0.1/#/navigator',
  });
  const { window } = dom;
  window.RC_R = () => false;
  window.RC_RELEASE = 1;
  window.RC_TEST = true;
  const ctx = { window, document: window.document, console, setTimeout: window.setTimeout.bind(window), URLSearchParams, CustomEvent: window.CustomEvent };
  vm.createContext(ctx);
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RCCalc = { applicableL1: () => window.NAV.stagesL1.filter((s) => s.applicableTo.includes('apartment-new')), pricingLevel: () => 'standard', durArea: (a) => a, by: (arr, id) => arr.find((x) => x.id === id), calculateEstimate: (i) => ({ input: i, level: 'standard', renovation: 1e6, min: 9e5, max: 1.1e6, dmin: 30, dmax: 60, breakdown: [] }) };
    window.RC = { D: window.RC_DATA, NAV: window.NAV, esc: (s) => String(s ?? ''), fmt: (n) => String(n), money: (n) => String(n), moneyShort: (n) => String(n), plural: (n,a,b,c) => (n===1?a:c), duration: () => '', dateRu: (d) => String(d), uid: () => 'b-' + Math.random().toString(36).slice(2, 9), qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)), go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {}, state: { projects: [], activeProjectId: null }, activeProject: () => window.RC.state.projects.find((x) => x.id === window.RC.state.activeProjectId) || null, R: (n) => (window.RC_RELEASE || 1) >= n, modal: () => {}, closeModal: () => {}, modalHead: (t,s) => t+(s||''), ask: async () => null, toast: () => {}, route: () => {}, renderApp: () => {}, parseHash: () => ({ path: '/navigator', params: {} }) };`,
    ctx
  );
  vm.runInContext(read('client-retained-memory.js'), ctx);
  vm.runInContext(read('delegation-demo.js'), ctx);
  vm.runInContext(read('navigator.js'), ctx);
  return window;
}

function mountBudget(w, p) {
  const root = w.document.getElementById('modal');
  root.innerHTML = `<div class="modal__box">${w.RCNavTest.budgetModalMarkup(p)}</div>`;
  w.RCNavTest.bindBudgetModal(root, p, p.id);
  return root;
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

async function run() {
  await test('lite sidebar uses budget labels and helper', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    const l1 = w.RCNav.currentL1(p);
    const html = w.RCNavTest.liteSide(p, l1);
    assert.match(html, /Бюджет ремонта/);
    assert.doesNotMatch(html, /wallet[\s\S]*Деньги/);
    assert.match(html, /data-testid="lite-money-hint"[\s\S]*Расходы по всем этапам/);
    assert.match(html, /data-testid="lite-all-expenses-btn"[\s\S]*Все расходы/);
    assert.match(html, /data-n="expense"/);
    assert.doesNotMatch(html, /data-n="budget"[^>]*>Все</);
  });

  await test('expense form hints cross-stage entry', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    const html = w.RCNavTest.expenseModalMarkup(p, w.RCNav.currentL1(p).id);
    assert.match(html, /Можно выбрать любой этап ремонта/);
    assert.match(html, /id="e-stage-hint"/);
  });

  await test('budget modal lists all records (>8) with other stages', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    const stages = w.NAV.stagesL1.filter((s) => s.applicableTo.includes('apartment-new'));
    for (let i = 0; i < 10; i++) {
      p.expenses.push({
        id: `b${i}`,
        category: 'work',
        amount: 1000 + i,
        comment: `Запись ${i}`,
        date: `2026-02-${String((i % 28) + 1).padStart(2, '0')}`,
        stageL1Id: stages[i % stages.length].id,
      });
    }
    const html = w.RCNavTest.budgetAllRecordsHtml(p);
    assert.match(html, /data-testid="budget-all-records"/);
    assert.equal(html.split('class="budget-modal__record"').length - 1, 10);
    assert.match(html, /10[\s\S]*запис/);
    assert.doesNotMatch(html, /\.slice\(0,\s*8\)/);
    const fact = p.expenses.reduce((a, e) => a + e.amount, 0);
    assert.equal(fact, 10045);
    const catHtml = w.RCNavTest.expenseCategorySummaryHtml(p, 'work');
    assert.equal(catHtml.split('data-testid="expense-saved-record"').length - 1, 10);
  });

  await test('stylesheet: sidebar and budget touch targets', () => {
    const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
    assert.match(css, /\.lite-money-card__actions[\s\S]*min-height:\s*2\.75rem/);
    assert.match(css, /\.budget-modal__del[\s\S]*2\.75rem/);
  });

  await test('shared budget modal is readonly (no delete, no add)', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    p.shared = true;
    p.expenses.push({
      id: 'mock-x',
      category: 'work',
      amount: 1200,
      comment: 'Демо-запись',
      date: '2026-03-01',
      stageL1Id: w.RCNav.currentL1(p).id,
    });
    const html = w.RCNavTest.budgetModalMarkup(p);
    assert.doesNotMatch(html, /data-del=/);
    assert.doesNotMatch(html, /id="b-add"/);
    assert.match(w.RCNavTest.outcomeContent(p), /expenses-confirmed[^>]*disabled/);
  });

  await test('budget delete handler respects live-project guard', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    w.RC.state.activeProjectId = p.id;
    const expenseId = 'mock-del-1';
    p.expenses.push({
      id: expenseId,
      category: 'work',
      amount: 500,
      comment: 'Тест',
      date: '2026-03-02',
      stageL1Id: w.RCNav.currentL1(p).id,
    });
    const other = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality(), name: 'Другой' });
    const n0 = p.expenses.length;
    const root = mountBudget(w, p);
    w.RC.state.activeProjectId = other.id;
    const delBtn = root.querySelector('[data-del]');
    assert.ok(delBtn);
    delBtn.click();
    assert.equal(p.expenses.length, n0, 'stale budget modal must not delete');
    assert.ok(p.expenses.some((e) => e.id === expenseId));
    w.RC.state.activeProjectId = p.id;
    const liveRoot = mountBudget(w, p);
    liveRoot.querySelector('[data-del]').click();
    assert.equal(p.expenses.length, n0 - 1);
  });
}

run().then(() => {
  console.log(`\n${passed} passed`);
  if (process.exitCode) process.exit(process.exitCode);
});
