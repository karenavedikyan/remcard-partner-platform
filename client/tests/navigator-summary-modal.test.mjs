#!/usr/bin/env node
/** Summary modal: rename same project, guards, metrics unchanged. */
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
  window.RC_TEST = true;
  const ctx = { window, document: window.document, console, setTimeout: window.setTimeout.bind(window), URLSearchParams, CustomEvent: window.CustomEvent };
  vm.createContext(ctx);
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RCCalc = { applicableL1: () => window.NAV.stagesL1.filter((s) => s.applicableTo.includes('apartment-new')), pricingLevel: () => 'standard', durArea: (a) => a, by: (arr, id) => arr.find((x) => x.id === id), calculateEstimate: (i) => ({ input: i, level: 'standard', renovation: 1e6, min: 9e5, max: 1.1e6, dmin: 30, dmax: 60, breakdown: [] }) };
    window.RC = { D: window.RC_DATA, NAV: window.NAV, esc: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), fmt: (n) => String(n), money: (n) => String(n), moneyShort: (n) => String(n), plural: (n,a,b,c) => (n===1?a:c), duration: () => '', dateRu: (d) => String(d), uid: () => 'p-' + Math.random().toString(36).slice(2, 9), qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)), go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {}, state: { projects: [], activeProjectId: null }, activeProject: () => window.RC.state.projects.find((x) => x.id === window.RC.state.activeProjectId) || null, R: (n) => (window.RC_RELEASE || 1) >= n, modal: () => {}, closeModal: () => {}, modalHead: (t, s) => '<div class="modal__head"><h3>'+t+'</h3>'+(s?'<p>'+s+'</p>':'')+'<button type="button" data-close>×</button></div>', ask: async () => null, toast: () => {}, route: () => {}, renderApp: () => {}, parseHash: () => ({ path: '/navigator', params: {} }) };`,
    ctx
  );
  vm.runInContext(read('client-retained-memory.js'), ctx);
  vm.runInContext(read('delegation-demo.js'), ctx);
  vm.runInContext(read('navigator.js'), ctx);
  return window;
}

function mountSummary(w, p, opener) {
  const root = w.document.getElementById('modal');
  root.innerHTML = `<div class="modal__box">${w.RCNavTest.summaryModalMarkup(p)}</div>`;
  w.RCNavTest.bindSummaryModal(root, p, p.id, opener);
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
  await test('save renames same project in state.projects list', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    w.RC.state.projects = [p];
    w.RC.state.activeProjectId = p.id;
    const beforeExpenses = p.expenses.length;
    const opener = w.document.createElement('button');
    const root = mountSummary(w, p, opener);
    const id = p.id;
    w.document.querySelector('#summary-rename-input').value = 'Новое имя для ЛК';
    w.document.querySelector('#summary-rename-save').click();
    assert.equal(p.name, 'Новое имя для ЛК');
    assert.equal(w.RC.state.projects.find((x) => x.id === id), p);
    assert.equal(w.RC.state.projects.find((x) => x.id === id).name, 'Новое имя для ЛК');
    assert.equal(p.expenses.length, beforeExpenses);
    const status = root.querySelector('[data-testid="summary-rename-status"]');
    assert.ok(status && !status.hidden);
    assert.match(status.textContent, /Мои проекты/);
    assert.ok(root.querySelector('[data-testid="summary-projects-link"][href="#/projects/calculations"]'));
  });

  await test('cancel close leaves name unchanged', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    p.name = 'До закрытия';
    mountSummary(w, p, null);
    w.document.querySelector('#summary-rename-input').value = 'После ввода';
    w.document.querySelector('[data-close]').click();
    assert.equal(p.name, 'До закрытия');
  });

  await test('overlong name rejected at max length', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    p.name = 'Короткое';
    mountSummary(w, p, null);
    const max = w.RCNavTest.PROJECT_NAME_MAX_LEN;
    w.document.querySelector('#summary-rename-input').value = 'а'.repeat(max + 5);
    w.document.querySelector('#summary-rename-save').click();
    assert.equal(p.name, 'Короткое');
    assert.match(w.document.querySelector('#summary-rename-error').textContent, new RegExp(String(max)));
  });

  await test('blank name shows error and does not save', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    p.name = 'Старое';
    mountSummary(w, p, null);
    w.document.querySelector('#summary-rename-input').value = '   ';
    w.document.querySelector('#summary-rename-save').click();
    assert.equal(p.name, 'Старое');
    assert.match(w.document.querySelector('#summary-rename-error').textContent, /Укажите название/);
  });

  await test('XSS name escaped in input value', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    p.name = '<script>alert(1)</script>';
    const html = w.RCNavTest.summaryModalMarkup(p);
    assert.doesNotMatch(html, /<script>alert/);
    assert.match(html, /&lt;script&gt;/);
  });

  await test('outcome metrics unchanged after rename', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    w.RC.state.activeProjectId = p.id;
    p.expenses.push({ id: 'e1', category: 'work', amount: 5000, comment: 'Работа', date: '2026-01-01', stageL1Id: w.RCNav.currentL1(p).id });
    const htmlBefore = w.RCNavTest.summaryModalMarkup(p);
    const spentBefore = (htmlBefore.match(/data-testid="outcome-spent"[^>]*>([^<]+)/) || [])[1];
    mountSummary(w, p, null);
    w.document.querySelector('#summary-rename-input').value = 'Другое имя';
    w.document.querySelector('#summary-rename-save').click();
    const htmlAfter = w.RCNavTest.summaryModalMarkup(p);
    const spentAfter = (htmlAfter.match(/data-testid="outcome-spent"[^>]*>([^<]+)/) || [])[1];
    assert.equal(spentBefore, spentAfter);
    assert.equal(p.expenses[0].amount, 5000);
  });

  await test('shared mode has no rename controls', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    p.shared = true;
    const html = w.RCNavTest.summaryModalMarkup(p);
    assert.doesNotMatch(html, /summary-rename-input/);
    assert.ok(html.includes('summary-readonly-name'));
    mountSummary(w, p, null);
    assert.equal(w.document.querySelector('#summary-rename-save'), null);
  });

  await test('expenses-confirmed guard blocks stale modal toggle', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    w.RC.state.activeProjectId = p.id;
    p.expensesConfirmed = false;
    w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality(), name: 'Другой' });
    mountSummary(w, p, null);
    const cb = w.document.querySelector('[data-n="expenses-confirmed"]');
    assert.ok(cb && !cb.disabled);
    w.RC.state.activeProjectId = w.RC.state.projects.at(-1).id;
    cb.checked = true;
    cb.dispatchEvent(new w.Event('change', { bubbles: true }));
    assert.equal(p.expensesConfirmed, false);
    assert.equal(cb.checked, false);
  });

  await test('shared summary keeps expenses-confirmed disabled', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    p.shared = true;
    mountSummary(w, p, null);
    const cb = w.document.querySelector('[data-n="expenses-confirmed"]');
    assert.ok(cb);
    assert.equal(cb.disabled, true);
  });

  await test('active project switch and removal block rename save', async () => {
    const w = loadHarness();
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    w.RC.state.activeProjectId = p.id;
    p.name = 'Было';
    const capturedId = p.id;
    const other = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality(), name: 'Другой' });
    mountSummary(w, p, null);
    w.RC.state.activeProjectId = other.id;
    w.document.querySelector('#summary-rename-input').value = 'Стало';
    w.document.querySelector('#summary-rename-save').click();
    assert.equal(p.name, 'Было');
    assert.match(w.document.querySelector('#summary-rename-error').textContent, /изменился/);
    w.RC.state.activeProjectId = capturedId;
    mountSummary(w, p, null);
    w.RC.state.projects = w.RC.state.projects.filter((x) => x.id !== capturedId);
    w.document.querySelector('#summary-rename-input').value = 'Удалён';
    w.document.querySelector('#summary-rename-save').click();
    assert.equal(p.name, 'Было');
  });

  await test('summary modal stylesheet has 44px controls', () => {
    const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
    assert.match(css, /\.summary-modal__save[\s\S]*min-height:\s*2\.75rem/);
    assert.match(css, /\.modal__box--summary/);
  });
}

run().then(() => {
  console.log(`\n${passed} passed`);
  if (process.exitCode) process.exit(process.exitCode);
});
