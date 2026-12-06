#!/usr/bin/env node
/** Actions / project menu: grouped sections, retained ids, nav-settings back to menu. */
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
      D: window.RC_DATA, NAV: window.NAV, esc: (s) => String(s ?? '').replace(/&/g, '&amp;'), fmt: (n) => String(n), money: (n) => String(n), moneyShort: (n) => String(n), plural: () => '', duration: () => '', dateRu: () => '', uid: () => 't1', qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)), go: () => {}, icon: () => '<svg class="i"></svg>', stageIcon: () => '', ROOM_ICONS: {}, state: { projects: [{ id: 'p1' }], activeProjectId: 'p1' }, activeProject: () => window.RC.state.projects[0], modal: (html, opts) => { const m = document.getElementById('modal'); m.innerHTML = html; m.classList.add('is-open'); opts?.onOpen?.(m); }, closeModal: () => { const m = document.getElementById('modal'); m.classList.remove('is-open'); m.innerHTML = ''; }, modalHead: (t, s) => '<div class="modal__head"><h3>' + t + '</h3>' + (s ? '<p>' + s + '</p>' : '') + '<button data-close type="button">×</button></div>', ask: async () => null, toast: () => {}, route: () => {}, renderApp: () => {}, parseHash: () => ({ path: '/navigator', params: {} }),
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

test('editable menu groups project / team / progress sections with compact rows', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const html = w.RCNavTest.menuModalMarkup(p);
  assert.match(html, /menu-modal__section/);
  assert.match(html, /menu-sec-project/);
  assert.match(html, /menu-sec-team/);
  assert.match(html, /menu-sec-progress/);
  assert.match(html, /menu-modal__row/);
  assert.doesNotMatch(html, /btn btn--ghost" id="mm-rename"/);
  for (const id of ['mm-nav-settings', 'mm-rename', 'mm-projects', 'mm-project-save-info', 'mm-delegate-project', 'mm-deleg-work', 'mm-share', 'mm-pdf', 'mm-summary', 'mm-reset']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(html, /menu-modal__footer/);
  assert.match(html, /menu-modal__project-name/);
  assert.equal((html.match(/\bid="mm-project-save-info"/g) || []).length, 1, 'exactly one save-info id in markup');
  assert.match(html, /menu-modal__row[\s\S]*id="mm-project-save-info"/);
});

test('menuModal open exposes single save-info with grouped row (retained guard)', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  p.name = 'Длинное название проекта для проверки переноса';
  const trigger = w.document.createElement('button');
  trigger.className = 'lite-actions-btn';
  w.document.body.appendChild(trigger);
  w.RCNavTest.menuModal(p, trigger);
  const rows = w.document.querySelectorAll('#mm-project-save-info');
  assert.equal(rows.length, 1);
  assert.ok(rows[0].classList.contains('menu-modal__row'));
  assert.ok(w.document.querySelector('.menu-modal__project-name'));
});

test('shared menu keeps nav-settings, pdf; hides owner actions', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  p.shared = true;
  const html = w.RCNavTest.menuModalMarkup(p);
  assert.match(html, /Просмотр маршрута/);
  assert.match(html, /mm-nav-settings/);
  assert.match(html, /mm-pdf/);
  assert.doesNotMatch(html, /mm-reset/);
  assert.doesNotMatch(html, /mm-share/);
  assert.doesNotMatch(html, /mm-rename/);
  assert.doesNotMatch(html, /menu-sec-team/);
  const settingsMarkup = w.RCNavTest.navigatorSettingsModalMarkup(p);
  assert.match(settingsMarkup, /nav-settings-tips-readonly/);
});

test('navigator settings Back returns grouped actions menu', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const trigger = w.document.createElement('button');
  trigger.className = 'lite-actions-btn';
  w.document.body.appendChild(trigger);
  w.RCNavTest.navigatorSettingsModal(p, trigger);
  w.document.querySelector('#nav-settings-back').click();
  const root = w.document.querySelector('#modal');
  assert.ok(root.querySelector('[data-testid="menu-modal"]'), 'back opens grouped menu');
  assert.ok(root.querySelector('#mm-nav-settings'), 'menu retains settings entry');
});

test('menu modal stylesheet defines row min-height and section labels', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /\.menu-modal__row[\s\S]*min-height:\s*2\.75rem/);
  assert.match(css, /\.menu-modal__section-title[\s\S]*font-size:\s*max\(12px/);
  assert.match(css, /\.modal__box--menu/);
});

console.log(`\n${passed} passed`);
if (process.exitCode) process.exit(process.exitCode);
