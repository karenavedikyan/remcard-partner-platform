#!/usr/bin/env node
/**
 * Lite-only navigator: legacy stored ui/mode renders lite; no mode switch controls.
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
    `<!DOCTYPE html><html><body><div id="app"></div><div id="modal"></div></body></html>`,
    { url: 'http://127.0.0.1/#/navigator' }
  );
  const { window } = dom;
  window.RC_R = () => false;
  window.RC_TEST = true;
  const ctx = { window, document: window.document, console, setTimeout: window.setTimeout.bind(window), URLSearchParams };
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
      D: window.RC_DATA, NAV: window.NAV, esc: (s) => String(s ?? ''), fmt: (n) => String(n), money: (n) => String(n), moneyShort: (n) => String(n),
      plural: () => '', duration: () => '', dateRu: () => '', uid: () => 't1', qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)),
      go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {}, state: { projects: [], activeProjectId: null },
      activeProject: () => window.RC.state.projects.find((p) => p.id === window.RC.state.activeProjectId) || null,
      modal: () => {}, closeModal: () => {}, modalHead: (t) => t, ask: async () => null, toast: () => {}, route: () => {}, renderApp: () => {}, parseHash: () => ({ path: '/navigator', params: {} }),
    };`,
    ctx
  );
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

test('legacy project ui full opens lite without mutating stored ui/mode', () => {
  const window = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  p.ui = 'full';
  p.mode = 'steps';
  p.stageModes = { 'L1-0': 'focus' };
  p.taskMeta = { t1: { executor: 'Сохранено' } };
  const html = window.RCNavTest.pageNavigator({});
  assert.match(html, /class="[^"]*lite/);
  assert.match(html, /lite-mode-label/);
  assert.match(html, /Лёгкий режим/);
  assert.doesNotMatch(html, /data-n="ui"/);
  assert.doesNotMatch(html, /data-n="mode"/);
  assert.doesNotMatch(html, /data-n="stage-mode"/);
  assert.doesNotMatch(html, />Подробно</);
  assert.doesNotMatch(html, />По шагам</);
  assert.doesNotMatch(html, />Просто</);
  assert.equal(p.ui, 'full');
  assert.equal(p.mode, 'steps');
  assert.equal(p.stageModes['L1-0'], 'focus');
  assert.equal(p.taskMeta.t1.executor, 'Сохранено');
});

test('ui switch handler does not flip stored ui to full', () => {
  const window = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  p.ui = 'lite';
  const btn = window.document.createElement('button');
  btn.dataset.n = 'ui';
  btn.dataset.a = 'full';
  window.RCNavTest.onClick({ target: btn, preventDefault() {} });
  assert.equal(p.ui, 'lite');
});

test('tools modal source has no full-navigator exit control', () => {
  const src = fs.readFileSync(path.join(protoDir, 'navigator.js'), 'utf8');
  const toolsBlock = src.slice(src.indexOf('function toolsModal'), src.indexOf('// ---------- Завершение ----------'));
  assert.match(toolsBlock, /function toolsModal/);
  assert.doesNotMatch(toolsBlock, /Подробный режим/);
  assert.doesNotMatch(toolsBlock, /\['ui', 'list'/);
});

console.log(passed, 'navigator-lite-only tests passed');
if (process.exitCode) process.exit(process.exitCode);
