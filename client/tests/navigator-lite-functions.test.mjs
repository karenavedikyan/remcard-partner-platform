#!/usr/bin/env node
/**
 * Lite presentation retains side-card functions (calendar, weekly plan, level, knowledge, profile, FAB).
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
      plural: () => '', duration: () => '', dateRu: () => '1 янв', uid: () => 't1', qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)),
      go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {}, state: { projects: [], activeProjectId: null },
      activeProject: () => window.RC.state.projects.find((p) => p.id === window.RC.state.activeProjectId) || null,
      modal: (html, opts) => { const m = document.getElementById('modal'); m.innerHTML = html; opts?.onOpen?.(m); },
      closeModal: () => {}, modalHead: (t, s) => t + (s || ''), ask: async () => null, toast: () => {}, route: () => {}, renderApp: () => {}, parseHash: () => ({ path: '/navigator', params: {} }),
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

test('lite header exposes visible Actions control beside Tools', () => {
  const window = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  const html = window.RCNavTest.pageLite(p);
  assert.match(html, /lite-actions-btn[\s\S]*data-n="menu"/);
  assert.match(html, /Действия/);
  assert.match(html, /lite-tools-btn[\s\S]*Инструменты/);
  assert.doesNotMatch(html, /aria-label="Действия с проектом"/);
});

test('menu modal hides mutating actions in shared view', () => {
  const window = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  p.shared = true;
  const html = window.RCNavTest.menuModalMarkup(p);
  assert.match(html, /Просмотр маршрута/);
  assert.match(html, /mm-nav-settings/);
  assert.match(html, /mm-pdf/);
  assert.doesNotMatch(html, /mm-rename/);
  assert.doesNotMatch(html, /mm-reset/);
  assert.doesNotMatch(html, /mm-share/);
  assert.doesNotMatch(html, /mm-summary/);
});

test('tools modal source omits Ещё menu tile (header Actions owns project menu)', () => {
  const src = fs.readFileSync(path.join(protoDir, 'navigator.js'), 'utf8');
  assert.doesNotMatch(src, /\['menu',\s*'more-horizontal',\s*'Ещё'\]/);
});

test('menu modal keeps owner actions when project is editable', () => {
  const window = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  const html = window.RCNavTest.menuModalMarkup(p);
  assert.match(html, /mm-rename/);
  assert.match(html, /mm-share/);
  assert.match(html, /mm-reset/);
});

test('pageLite exposes retained function markup', () => {
  const window = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  p.profile = 'beginner';
  const html = window.RCNavTest.pageLite(p);
  assert.match(html, /data-n="start-date"/);
  assert.match(html, /lite-panel/);
  assert.match(html, /План на неделю/);
  assert.match(html, /Уровень и достижения/);
  assert.match(html, /lite-know-panel/);
  assert.match(html, /lite-know-cat__label[^>]*>Экономия</);
  assert.match(html, /Частые ошибки/);
  assert.doesNotMatch(html, /Советы по экономии/);
  assert.doesNotMatch(html, /data-n="lite-tips"/);
  assert.match(html, /data-n="fab"/);
  assert.doesNotMatch(html, /data-n="ui"/);
  assert.doesNotMatch(html, /data-n="mode"/);
});

test('room scope notice when roomType set', () => {
  const window = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  p.roomType = 'kitchen';
  window.RC.state.activeProjectId = p.id;
  const html = window.RCNavTest.pageLite(p);
  assert.match(html, /data-n="room-all"/);
  assert.match(html, /одной комнаты/);
});

test('profile select uses strong green focus ring (not global select shadow)', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  const block = css.slice(css.indexOf('.lite-profile-select {'), css.indexOf('.lite-level-pill'));
  assert.match(block, /\.lite-profile-select:focus-visible\s*\{[^}]*box-shadow:\s*inset 0 0 0 2px var\(--green\)/);
  assert.match(block, /\.lite-profile-select:focus,/);
  assert.match(css, /\.nav-settings-tips__pick:focus-visible\s*\{[^}]*box-shadow:\s*inset 0 0 0 2px var\(--green\)/);
});

test('level pill uses readable type size (>=12px)', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  const block = css.slice(css.indexOf('.lite-level-pill'), css.indexOf('.lite-tools-btn'));
  assert.match(block, /font-size:\s*var\(--text-sm\)/);
});

test('calendar modal includes explicit save control', () => {
  const src = fs.readFileSync(path.join(protoDir, 'navigator.js'), 'utf8');
  assert.match(src, /id="cal-start-save"/);
  assert.match(src, /function calendarSummaryHtml/);
  assert.match(src, /liteRetainedPanels/);
});

test('weekly goto-task bypasses stage intro without persisting introSeen', () => {
  const window = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  p.introSeen = {};
  assert.match(window.RCNavTest.pageLite(p), /Начать этап/);
  assert.doesNotMatch(window.RCNavTest.pageLite(p), /Кто будет делать\?/);
  const weekly = window.RCNavTest.weeklyPlanHtml(p);
  const m = weekly.match(/data-n="goto-task" data-a="([^"]+)" data-b="([^"]+)" data-c="([^"]+)"/);
  assert.ok(m, 'weekly plan should expose goto-task with task id');
  const btn = window.document.createElement('button');
  btn.dataset.n = 'goto-task';
  btn.dataset.a = m[1];
  btn.dataset.b = m[2];
  btn.dataset.c = m[3];
  window.RCNavTest.onClick({ target: btn, preventDefault() {} });
  assert.equal(p.introSeen[m[1]], undefined);
  assert.equal(window.RCNavTest.getNavView().liteSkipIntro, m[1]);
  assert.equal(window.RCNavTest.getNavView().liteTransientProjectId, p.id);
  assert.doesNotMatch(window.RCNavTest.pageLite(p), /Кто будет делать\?/);
});

test('lite-open selects substage after intro begin', () => {
  const window = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  p.introSeen = {};
  const l1 = window.RCNav.currentL1(p);
  const begin = window.document.createElement('button');
  begin.dataset.n = 'stage-begin';
  begin.dataset.a = l1.id;
  window.RCNavTest.onClick({ target: begin, preventDefault() {} });
  const list = window.RCNav.stages(p).length ? window.RCCalc.applicableL1(p.objectType, p.roomType).find((x) => x.id === l1.id) : null;
  const l1def = window.NAV.stagesL1.find((x) => x.id === l1.id);
  const l2list = l1def.stages.filter((s) => s.objectTypes.includes(p.objectType));
  assert.ok(l2list.length >= 2, 'fixture should have multiple substages');
  const firstTitle = l2list[0].title;
  const second = l2list[1];
  let html = window.RCNavTest.pageLite(p);
  assert.match(html, new RegExp(firstTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  const openBtn = window.document.createElement('button');
  openBtn.dataset.n = 'lite-open';
  openBtn.dataset.a = second.id;
  window.RCNavTest.onClick({ target: openBtn, preventDefault() {} });
  html = window.RCNavTest.pageLite(p);
  assert.match(html, new RegExp(second.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.equal(window.RCNavTest.getNavView().liteTransientProjectId, p.id);
  assert.equal(window.RCNavTest.getNavView().liteL2, second.id);
  const skipBtn = window.document.createElement('button');
  skipBtn.dataset.n = 'lite-skip';
  skipBtn.dataset.a = second.id;
  window.RCNavTest.onClick({ target: skipBtn, preventDefault() {} });
  assert.notEqual(window.RCNavTest.getNavView().liteL2, second.id);
});

test('lite skip intro does not leak across project switch', () => {
  const window = loadHarness();
  const locality = window.RCNavTest.defaultLocality();
  const a = window.RCNav.newProject({ objectType: 'apartment-new', locality });
  a.id = 'proj-a';
  a.name = 'Project A';
  a.introSeen = {};
  const execKeysA = Object.keys(a.exec).length;
  const b = window.RCNav.newProject({ objectType: 'apartment-new', locality });
  b.id = 'proj-b';
  b.name = 'Project B';
  b.introSeen = {};
  const execKeysB = Object.keys(b.exec).length;
  window.RC.state.activeProjectId = a.id;
  assert.match(window.RCNavTest.pageLite(a), /Начать этап/);
  const weekly = window.RCNavTest.weeklyPlanHtml(a);
  const m = weekly.match(/data-n="goto-task" data-a="([^"]+)" data-b="([^"]+)" data-c="([^"]+)"/);
  assert.ok(m, 'weekly plan should expose goto-task with task id');
  const btn = window.document.createElement('button');
  btn.dataset.n = 'goto-task';
  btn.dataset.a = m[1];
  btn.dataset.b = m[2];
  btn.dataset.c = m[3];
  window.RCNavTest.onClick({ target: btn, preventDefault() {} });
  assert.doesNotMatch(window.RCNavTest.pageLite(a), /Кто будет делать\?/);
  assert.ok(!(m[1] in a.introSeen));
  window.RC.state.activeProjectId = b.id;
  assert.match(window.RCNavTest.pageLite(b), /Начать этап/);
  assert.ok(!(m[1] in b.introSeen));
  assert.equal(Object.keys(a.exec).length, execKeysA);
  assert.equal(Object.keys(b.exec).length, execKeysB);
  window.RC.state.activeProjectId = a.id;
  assert.doesNotMatch(window.RCNavTest.pageLite(a), /Кто будет делать\?/);
});

test('liteSide restores master/concierge quick card', () => {
  const window = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  const l1 = window.RCNav.currentL1(p);
  const side = window.RCNavTest.liteSide(p, l1);
  assert.match(side, /Найти мастера/);
  assert.match(side, /Сделайте за меня/);
});

test('tools modal includes desktop current-step control', () => {
  const src = fs.readFileSync(path.join(protoDir, 'navigator.js'), 'utf8');
  const block = src.slice(src.indexOf('function toolsModal'), src.indexOf('// ---------- Завершение ----------'));
  assert.match(block, /\['fab', 'target', 'Текущий шаг'\]/);
  assert.match(block, /RENOVATION_ADVICE_TITLE/);
});

test('XSS fixtures escaped in date input; shared tips label ignores raw profile', () => {
  const window = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  p.startDate = '2024-01-01"><img src=x onerror=alert(1)>';
  p.profile = '"><script>alert(1)</script>';
  p.shared = true;
  window.RC.state.activeProjectId = p.id;
  const cal = window.RCNavTest.calendarSummaryHtml({ ...p, shared: false });
  assert.doesNotMatch(cal, /<img src=x onerror=alert\(1\)>/);
  assert.match(cal, /value="2024-01-01&quot;&gt;&lt;img/);
  const html = window.RCNavTest.pageLite(p);
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.doesNotMatch(html, /lite-tips-readonly/);
  assert.doesNotMatch(html, /&lt;script&gt;alert/);
});

test('shared project HTML has read-only start date', () => {
  const window = loadHarness();
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  p.shared = true;
  window.RC.state.activeProjectId = p.id;
  const html = window.RCNavTest.pageLite(p);
  assert.doesNotMatch(html, /data-n="start-date"/);
  assert.match(html, /lite-panel/);
});

console.log(passed, 'navigator-lite-functions tests passed');
if (process.exitCode) process.exit(process.exitCode);
