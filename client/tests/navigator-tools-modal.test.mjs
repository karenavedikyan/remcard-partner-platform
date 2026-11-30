#!/usr/bin/env node
/** Tools modal: concise helper under header, scoped subtitle width, close target. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');

function loadHarness() {
  const dom = new JSDOM(`<!DOCTYPE html><html><body><div id="app"></div><div id="modal"></div></body></html>`, {
    url: 'http://127.0.0.1/#/navigator',
  });
  const { window } = dom;
  window.RC_R = () => false;
  window.RC_TEST = true;
  window.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  const ctx = { window, document: window.document, console, setTimeout: window.setTimeout.bind(window), URLSearchParams };
  vm.createContext(ctx);
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RCCalc = { applicableL1: () => window.NAV.stagesL1.filter((s) => s.applicableTo.includes('apartment-new')), pricingLevel: () => 'standard', durArea: (a) => a, by: (arr, id) => arr.find((x) => x.id === id), calculateEstimate: (i) => ({ input: i, level: 'standard', renovation: 1e6, min: 9e5, max: 1.1e6, dmin: 30, dmax: 60, breakdown: [] }) };
    window.RC = {
      D: window.RC_DATA, NAV: window.NAV, esc: (s) => String(s ?? '').replace(/&/g, '&amp;'), fmt: (n) => String(n), money: (n) => String(n), moneyShort: (n) => String(n), plural: () => '', duration: () => '', dateRu: () => '', uid: () => 't1', qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)), go: () => {}, icon: () => '<svg class="i"></svg>', stageIcon: () => '', ROOM_ICONS: {}, state: { projects: [], activeProjectId: null }, activeProject: () => window.RC.state.projects.find((p) => p.id === window.RC.state.activeProjectId) || null, modal: (html, opts) => { const m = document.getElementById('modal'); m.innerHTML = '<div class="modal__box">' + html + '</div>'; m.classList.add('is-open'); opts?.onOpen?.(m); }, closeModal: () => {}, modalHead: () => '', ask: async () => null, toast: () => {}, route: () => {}, renderApp: () => {}, parseHash: () => ({ path: '/navigator', params: {} }),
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

test('tools modal shows helper before toolgrid with project context subtitle', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  w.RCNavTest.toolsModal(p);
  const root = w.document.querySelector('#modal');
  const helper = root.querySelector('[data-testid="tools-modal-helper"]');
  const grid = root.querySelector('.toolgrid');
  assert.ok(helper, 'helper visible');
  assert.match(helper.textContent, /посчитать ремонт, записать расход, найти товары или мастера/);
  assert.ok(grid, 'toolgrid preserved');
  const helperIndex = Array.from(root.querySelector('.modal__box').children).indexOf(helper);
  const gridIndex = Array.from(root.querySelector('.modal__box').children).indexOf(grid);
  assert.ok(helperIndex >= 0 && gridIndex > helperIndex, 'helper precedes groups');
  assert.ok(root.querySelector('.tools-modal__subtitle')?.textContent.includes(p.name), 'subtitle keeps project context');
  assert.ok(root.querySelector('.modal__box--tools'), 'tools box class');
  assert.ok(root.querySelector('.toolgrid button[data-n="expense"]'), 'expense action retained');
});

test('tools modal stylesheet scopes head width and 44px close', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /\.tools-modal__helper[\s\S]*font-size:\s*max\(12px/);
  assert.match(css, /\.modal__box--tools[\s\S]*min-height:\s*2\.75rem/);
  assert.match(css, /\.tools-modal__subtitle[\s\S]*overflow-wrap:\s*break-word/);
});

console.log(`\n${passed} passed`);
if (process.exitCode) process.exit(process.exitCode);
