#!/usr/bin/env node
/** Expense modal: per-category drafts, full category lists, presets, guards. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');

function loadHarness(release = 1) {
  const dom = new JSDOM(`<!DOCTYPE html><html data-theme="dark"><body><div id="app"></div><div id="modal"></div><div id="toast"></div></body></html>`, {
    url: 'http://127.0.0.1/#/navigator',
  });
  const { window } = dom;
  window.RC_R = () => false;
  window.RC_RELEASE = release;
  window.RC_TEST = true;
  const ctx = { window, document: window.document, console, setTimeout: window.setTimeout.bind(window), URLSearchParams, CustomEvent: window.CustomEvent };
  vm.createContext(ctx);
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RCCalc = { applicableL1: () => window.NAV.stagesL1.filter((s) => s.applicableTo.includes('apartment-new')), pricingLevel: () => 'standard', durArea: (a) => a, by: (arr, id) => arr.find((x) => x.id === id), calculateEstimate: (i) => ({ input: i, level: 'standard', renovation: 1e6, min: 9e5, max: 1.1e6, dmin: 30, dmax: 60, breakdown: [] }) };
    window.RC = {
      D: window.RC_DATA, NAV: window.NAV, esc: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), fmt: (n) => String(n), money: (n) => String(n) + ' ₽', moneyShort: (n) => String(n), plural: (n,a,b,c) => (n === 1 ? a : c), duration: () => '', dateRu: (d) => String(d), uid: () => 'e-' + Math.random().toString(36).slice(2, 7), qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)), go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {}, state: { projects: [], activeProjectId: null }, activeProject: () => window.RC.state.projects.find((x) => x.id === window.RC.state.activeProjectId) || null, R: (n) => (window.RC_RELEASE || 1) >= n, modal: (html, opts) => { const m = document.getElementById('modal'); m.innerHTML = '<div class="modal__box">' + html + '</div>'; m.classList.add('is-open'); opts?.onOpen?.(m); }, closeModal: () => { const m = document.getElementById('modal'); m.classList.remove('is-open'); m.innerHTML = ''; }, modalHead: (t, s) => '<div class="modal__head"><h3>' + t + '</h3><p>' + (s || '') + '</p><button data-close type="button">×</button></div>', ask: async () => null, toast: () => {}, route: () => {}, renderApp: () => {}, parseHash: () => ({ path: '/navigator', params: {} }),
    };`,
    ctx
  );
  vm.runInContext(read('client-retained-memory.js'), ctx);
  vm.runInContext(read('delegation-demo.js'), ctx);
  vm.runInContext(read('navigator.js'), ctx);
  return window;
}

function mountExpense(w, p, l1Id) {
  const root = w.document.getElementById('modal');
  root.innerHTML = `<div class="modal__box">${w.RCNavTest.expenseModalMarkup(p, l1Id)}</div>`;
  w.RCNavTest.bindExpenseModal(root, p, l1Id, p.id);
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
  await test('category drafts round-trip without copying amounts', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    const l1 = w.RCNav.currentL1(p).id;
    const root = mountExpense(w, p, l1);
    w.document.querySelector('#e-amount').value = '15000';
    w.document.querySelector('#e-comment').value = 'Работы этапа';
    root.querySelector('[data-cat="materials"]').click();
    assert.equal(w.document.querySelector('#e-amount').value, '', 'materials draft starts empty');
    w.document.querySelector('#e-amount').value = '8000';
    root.querySelector('[data-cat="work"]').click();
    assert.equal(w.document.querySelector('#e-amount').value, '15000');
    assert.equal(w.document.querySelector('#e-comment').value, 'Работы этапа');
  });

  await test('lists all category records across stages (>8) without truncation', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    const stages = w.NAV.stagesL1.filter((s) => s.applicableTo.includes('apartment-new')).slice(0, 10);
    for (let i = 0; i < 10; i++) {
      p.expenses.push({
        id: `m${i}`,
        category: 'materials',
        amount: 1000 + i,
        comment: `Материал ${i}`,
        date: `2026-01-${String(i + 1).padStart(2, '0')}`,
        stageL1Id: stages[i % stages.length].id,
      });
    }
    p.expenses.push({ id: 'w1', category: 'work', amount: 500, comment: 'Работа', date: '2026-01-11', stageL1Id: stages[0].id });
    const l1 = stages[0].id;
    const root = mountExpense(w, p, l1);
    root.querySelector('[data-cat="materials"]').click();
    const records = root.querySelectorAll('[data-testid="expense-saved-record"]');
    assert.equal(records.length, 10);
    assert.ok(root.querySelector('[data-testid="expense-category-meta"]').textContent.includes('10'));
    assert.doesNotMatch(root.innerHTML, /Материал 0[\s\S]*data-del/);
  });

  await test('empty category shows explicit empty state', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    const l1 = w.RCNav.currentL1(p).id;
    const root = mountExpense(w, p, l1);
    root.querySelector('[data-cat="delivery"]').click();
    assert.ok(root.querySelector('[data-testid="expense-category-empty"]'));
    assert.match(root.querySelector('.expense-modal__saved-title').textContent, /Доставка/);
  });

  await test('preset fills only active category draft', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    const l1 = 'L1-8';
    p.currentL1 = l1;
    const root = mountExpense(w, p, l1);
    root.querySelector('[data-cat="materials"]').click();
    const preset = root.querySelector('[data-testid="expense-presets"] .chip');
    assert.ok(preset, 'materials preset visible');
    preset.click();
    assert.match(w.document.querySelector('#e-comment').value, /смесь|Цемент|Гипсокартон/i);
    assert.ok(Number(w.document.querySelector('#e-amount').value) > 0);
    root.querySelector('[data-cat="work"]').click();
    assert.equal(w.document.querySelector('#e-amount').value, '');
  });

  await test('save rejects non-positive amount; accepts exactly one record', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    w.RC.state.activeProjectId = p.id;
    const l1 = w.RCNav.currentL1(p).id;
    const n0 = p.expenses.length;
    const root = mountExpense(w, p, l1);
    w.document.querySelector('#e-amount').value = '0';
    w.document.querySelector('#e-save').click();
    assert.equal(p.expenses.length, n0);
    w.document.querySelector('#e-amount').value = '-5';
    w.document.querySelector('#e-save').click();
    assert.equal(p.expenses.length, n0);
    root.querySelector('[data-cat="materials"]').click();
    w.document.querySelector('#e-amount').value = '33000';
    w.document.querySelector('#e-comment').value = 'Плитка';
    w.document.querySelector('#e-date').value = '2026-02-01';
    w.document.querySelector('#e-save').click();
    assert.equal(p.expenses.length, n0 + 1);
    const saved = p.expenses.at(-1);
    assert.equal(saved.category, 'materials');
    assert.equal(saved.amount, 33000);
    assert.equal(saved.date, '2026-02-01');
    assert.equal(saved.comment, 'Плитка');
  });

  await test('cancel closes without writes', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    const l1 = w.RCNav.currentL1(p).id;
    const n0 = p.expenses.length;
    const root = mountExpense(w, p, l1);
    w.document.querySelector('#e-amount').value = '999';
    root.querySelector('[data-close]').click();
    assert.equal(p.expenses.length, n0);
  });

  await test('save actions appear before category history in markup', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    const l1 = w.RCNav.currentL1(p).id;
    const html = w.RCNavTest.expenseModalMarkup(p, l1);
    const savePos = html.indexOf('id="e-save"');
    const savedPos = html.indexOf('id="e-saved-wrap"');
    assert.ok(savePos > -1 && savedPos > -1);
    assert.ok(savePos < savedPos, 'Save/Cancel must precede saved history');
  });

  await test('presets follow selected stage not only open context', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    const openL1 = w.RCNav.currentL1(p).id;
    const otherL1 = (w.NAV.stagesL1.find((s) => s.applicableTo.includes('apartment-new') && s.id !== openL1) || {}).id;
    assert.ok(otherL1, 'second stage exists');
    const openPresets = (w.RC_DATA.expensePresets[openL1] || []).filter((pr) => pr[1] === 'work').map((pr) => pr[0]);
    const otherPresets = (w.RC_DATA.expensePresets[otherL1] || []).filter((pr) => pr[1] === 'work').map((pr) => pr[0]);
    assert.notDeepEqual(openPresets, otherPresets, 'fixture stages differ for work presets');
    const root = mountExpense(w, p, openL1);
    root.querySelector('[data-cat="work"]').click();
    const stageSel = w.document.querySelector('#e-stage');
    stageSel.value = otherL1;
    stageSel.dispatchEvent(new w.Event('change', { bubbles: true }));
    const labels = [...root.querySelectorAll('[data-testid="expense-presets"] .chip')].map((b) => b.textContent);
    for (const lab of otherPresets.slice(0, 2)) {
      assert.ok(labels.some((t) => t.includes(lab)), `preset for stage ${otherL1}: ${lab}`);
    }
  });

  await test('shared and live-project guard block save', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    w.RC.state.activeProjectId = p.id;
    const l1 = w.RCNav.currentL1(p).id;
    p.shared = true;
    w.RCNavTest.expenseModal(p, l1);
    assert.equal(w.document.getElementById('modal').innerHTML.trim(), '', 'shared project does not open expense modal');
    p.shared = false;
    const other = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality(), name: 'Другой' });
    const capturedId = p.id;
    const n0 = p.expenses.length;
    const nOther0 = other.expenses.length;
    mountExpense(w, p, l1);
    w.RC.state.activeProjectId = other.id;
    w.document.querySelector('#e-amount').value = '100';
    w.document.querySelector('#e-save').click();
    assert.equal(p.expenses.length, n0, 'switching active project blocks save on captured project');
    assert.equal(other.expenses.length, nOther0);
    w.RC.state.activeProjectId = capturedId;
    mountExpense(w, p, l1);
    w.RC.state.projects = w.RC.state.projects.filter((x) => x.id !== capturedId);
    w.document.querySelector('#e-amount').value = '200';
    w.document.querySelector('#e-save').click();
    assert.equal(p.expenses.length, n0, 'removing project from list blocks save');
  });

  await test('escaped comment rendered safely in category list', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    const l1 = w.RCNav.currentL1(p).id;
    p.expenses.push({
      id: 'x1',
      category: 'other',
      amount: 100,
      comment: '<img onerror=alert(1)>',
      date: '2026-03-01',
      stageL1Id: l1,
    });
    const html = w.RCNavTest.expenseCategorySummaryHtml(p, 'other');
    assert.doesNotMatch(html, /<img onerror/);
    assert.match(html, /&lt;img/);
  });

  await test('expense modal stylesheet meets touch and type minimums', () => {
    const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
    assert.match(css, /\.modal__box--expense[\s\S]*min-height:\s*2\.75rem/);
    assert.match(css, /\.expense-modal__record-comment[\s\S]*overflow-wrap:\s*anywhere/);
  });
}

run().then(() => {
  console.log(`\n${passed} passed`);
  if (process.exitCode) process.exit(process.exitCode);
});
