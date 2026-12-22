#!/usr/bin/env node
/** Renovation advice display: Действия settings, decoupled from profile. */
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
    `window.RCCalc = { applicableL1: () => window.NAV.stagesL1.filter((s) => s.applicableTo.includes('apartment-new')), pricingLevel: () => 'standard', durArea: (a) => a, by: (arr, id) => arr.find((x) => x.id === id), calculateEstimate: (i) => ({ input: i, level: 'standard', renovation: 1e6, min: 9e5, max: 1.1e6, dmin: 30, dmax: 60, breakdown: [] }) };
    window.RC = { D: window.RC_DATA, NAV: window.NAV, esc: (s) => String(s ?? ''), fmt: (n) => String(n), money: (n) => String(n), moneyShort: (n) => String(n), plural: (n,a,b,c) => c, duration: () => '', dateRu: () => '', uid: () => 'u1', qs: (s,r) => (r||document).querySelector(s), qsa: (s,r) => Array.from((r||document).querySelectorAll(s)), go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {}, state: { projects: [], activeProjectId: null }, activeProject: () => window.RC.state.projects.find((p) => p.id === window.RC.state.activeProjectId) || null, modal: (h,o) => { const m = document.getElementById('modal'); m.innerHTML = h; m.hidden = false; o?.onOpen?.(m); }, closeModal: () => { const m = document.getElementById('modal'); m.innerHTML = ''; m.hidden = true; }, modalHead: (t,s) => t + (s ? ' — ' + s : ''), ask: async () => null, toast: () => {}, route: () => {}, renderApp: () => { const p = window.RC.activeProject(); if (p) document.getElementById('app').innerHTML = window.RCNavTest.pageLite(p); }, parseHash: () => ({ path: '/navigator', params: {} }) };`,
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

test('lite header has no tips select or «О подсказках»', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const html = w.RCNavTest.pageLite(p);
  assert.doesNotMatch(html, /data-n="lite-tips"/);
  assert.doesNotMatch(html, /О подсказках/);
  assert.doesNotMatch(html, /lite-tips-setting/);
  assert.match(html, /aria-label="Настройки: режим, уровень и поиск"/);
});

test('menu modal includes navigator settings and preserves delegation actions', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const html = w.RCNavTest.menuModalMarkup(p);
  assert.match(html, /mm-nav-settings/);
  assert.match(html, /Настройки навигатора/);
  assert.match(html, /mm-delegate-project/);
  assert.match(html, /mm-deleg-work/);
  assert.match(html, /mm-rename/);
});

test('settings modal: radio cards, helper, back; profile unchanged on mode switch', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const tid = w.NAV.stagesL1[0].stages[0].tasks[0].id;
  p.completedTasks.add(tid);
  const l2id = w.NAV.stagesL1[0].stages[0].id;
  p.exec[l2id] = 'self';
  const ctx = w.RCNavTest.demoDelegScope(p, { taskIds: [w.NAV.stagesL1[0].stages[0].tasks[1].id], scopeKind: 'points' });
  D.startAssignment(p, ctx, 'Иван', ctx.taskIds);
  const asnN = D.ensureState(p).assignments.length;
  const profile0 = p.profile;
  const markup = w.RCNavTest.navigatorSettingsModalMarkup(p);
  assert.match(markup, /Показывать рядом/);
  assert.match(markup, /Открывать по кнопке/);
  assert.match(markup, /nav-settings-back/);
  assert.match(markup, /Задачи, поручения и прогресс останутся без изменений/);
  assert.match(markup, /data-testid="nav-settings-tips-ondemand"/);
  let settingsMo;
  const baseModal = w.RC.modal;
  w.RC.modal = (html, opts) => {
    baseModal(html, {
      ...opts,
      onOpen(mo) {
        settingsMo = mo;
        opts?.onOpen?.(mo);
      },
    });
  };
  w.RCNavTest.navigatorSettingsModal(p, null);
  const btn = w.RC.qs('[data-testid="nav-settings-tips-ondemand"]', settingsMo);
  assert.ok(btn);
  btn.click();
  assert.equal(p.profile, profile0);
  assert.equal(p.tipsDisplay, 'ondemand');
  assert.equal(p.completedTasks.has(tid), true);
  assert.equal(p.exec[l2id], 'self');
  assert.equal(D.ensureState(p).assignments.length, asnN);
  assert.equal(w.RCNavTest.liteRetainedPanels(p).includes('lite-panel--know'), false);
  p.tipsDisplay = 'adjacent';
  assert.match(w.RCNavTest.liteRetainedPanels(p), /lite-panel--know/);
});

test('tipsDisplayValue falls back from profile without mutating project', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  assert.equal(w.RCNavTest.tipsDisplayValue(p), 'adjacent');
  p.profile = 'pro';
  assert.equal(w.RCNavTest.tipsDisplayValue(p), 'ondemand');
  assert.equal(p.tipsDisplay, undefined);
  p.profile = 'control';
  assert.equal(w.RCNavTest.tipsDisplayValue(p), 'ondemand');
  p.tipsDisplay = 'garbage';
  assert.equal(w.RCNavTest.tipsDisplayValue(p), 'ondemand');
  p.tipsDisplay = 'adjacent';
  p.profile = 'pro';
  assert.equal(w.RCNavTest.tipsDisplayValue(p), 'adjacent');
  assert.equal(p.profile, 'pro');
});

test('shared project: read-only settings markup, no editable radios', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  p.shared = true;
  p.profile = 'pro';
  w.RC.state.activeProjectId = p.id;
  const markup = w.RCNavTest.navigatorSettingsModalMarkup(p);
  assert.match(markup, /nav-settings-tips-readonly/);
  assert.match(markup, /Советы: по кнопке/);
  assert.doesNotMatch(markup, /data-n="tips-display"/);
  const before = p.tipsDisplay;
  const fake = w.document.createElement('button');
  fake.dataset.n = 'tips-display';
  fake.dataset.a = 'adjacent';
  w.RCNavTest.onChange({ target: fake });
  assert.equal(p.tipsDisplay, before);
});

test('tools grid always lists Советы по ремонту', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  p.tipsDisplay = 'ondemand';
  const src = fs.readFileSync(path.join(protoDir, 'navigator.js'), 'utf8');
  assert.match(src, /\['knowledge', 'book-open', RENOVATION_ADVICE_TITLE\]/);
  assert.equal(w.RCNavTest.RENOVATION_ADVICE_TITLE, 'Советы по ремонту');
});

console.log(`\n${passed} passed`);
if (process.exitCode) process.exit(process.exitCode);
