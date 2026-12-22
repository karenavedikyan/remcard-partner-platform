#!/usr/bin/env node
/** Lite «Знания»: quiet categories, accordion, on-demand via tools. */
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
  window.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  const ctx = { window, document: window.document, console, setTimeout: window.setTimeout.bind(window), URLSearchParams };
  vm.createContext(ctx);
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RCCalc = { applicableL1: () => window.NAV.stagesL1.filter((s) => s.applicableTo.includes('apartment-new')), pricingLevel: () => 'standard', durArea: (a) => a, by: (arr, id) => arr.find((x) => x.id === id), calculateEstimate: (i) => ({ input: i, level: 'standard', renovation: 1e6, min: 9e5, max: 1.1e6, dmin: 30, dmax: 60, breakdown: [] }) };
    window.RC = { D: window.RC_DATA, NAV: window.NAV, esc: (s) => String(s ?? ''), fmt: (n) => String(n), money: (n) => String(n), moneyShort: (n) => String(n), plural: (n,a,b,c) => c, duration: () => '', dateRu: () => '', uid: () => 'u1', qs: (s,r) => (r||document).querySelector(s), qsa: (s,r) => Array.from((r||document).querySelectorAll(s)), go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {}, state: { projects: [], activeProjectId: null }, activeProject: () => window.RC.state.projects.find((p) => p.id === window.RC.state.activeProjectId) || null, modal: () => {}, closeModal: () => {}, modalHead: (t) => t, ask: async () => null, toast: () => {}, route: () => {}, renderApp: () => { const p = window.RC.activeProject(); if (p) document.getElementById('app').innerHTML = window.RCNavTest.pageLite(p); }, parseHash: () => ({ path: '/navigator', params: {} }) };`,
    ctx
  );
  vm.runInContext(read('client-retained-memory.js'), ctx);
  vm.runInContext(read('delegation-demo.js'), ctx);
  vm.runInContext(read('navigator.js'), ctx);
  window.document.addEventListener('rc:rendered', (e) => {
    if (!e.detail.path.startsWith('/navigator')) return;
    const app = window.document.getElementById('app');
    window.RCNavTest.bindKnowledgeAccordion(app);
  });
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

test('knowledgeHtml lists all D.savingTips and D.commonMistakes without task icons', () => {
  const w = loadHarness();
  const D = w.RC.D;
  const html = w.RCNavTest.knowledgeHtml();
  for (const tip of D.savingTips) assert.match(html, new RegExp(tip.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  for (const m of D.commonMistakes) assert.match(html, new RegExp(m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(html, /lite-know-cat__count[^>]*>5</);
  assert.doesNotMatch(html, /data-n="qc"/);
  assert.doesNotMatch(html, /icon\('check'\)|icon\('x'\)/);
  assert.match(html, /Экономия/);
  assert.match(html, /Частые ошибки/);
});

test('adjacent tipsDisplay: sidebar «Советы по ремонту»; ondemand: panel hidden', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  p.tipsDisplay = 'adjacent';
  let html = w.RCNavTest.liteRetainedPanels(p);
  assert.match(html, /lite-panel--know/);
  assert.match(html, /Советы по ремонту/);
  assert.match(html, /data-testid="lite-know-panel"/);
  p.tipsDisplay = 'ondemand';
  html = w.RCNavTest.liteRetainedPanels(p);
  assert.doesNotMatch(html, /lite-panel--know/);
  assert.doesNotMatch(html, /data-testid="lite-know-panel"/);
  p.tipsDisplay = undefined;
  p.profile = 'beginner';
  assert.match(w.RCNavTest.liteRetainedPanels(p), /lite-panel--know/);
  p.profile = 'pro';
  assert.doesNotMatch(w.RCNavTest.liteRetainedPanels(p), /lite-panel--know/);
});

test('bindKnowledgeAccordion keeps one category open', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  p.tipsDisplay = 'adjacent';
  w.RC.renderApp();
  w.document.dispatchEvent(new w.CustomEvent('rc:rendered', { detail: { path: '/navigator' } }));
  const hosts = w.document.querySelectorAll('[data-lite-know-acc]');
  assert.ok(hosts.length >= 2, 'desktop and mobile side stacks each host Знания');
  hosts.forEach((h) => assert.equal(h.dataset.knowBound, '1', 'each know host bound'));
  const save = w.document.querySelector('[data-testid="lite-know-savings"]');
  const mis = w.document.querySelector('[data-testid="lite-know-mistakes"]');
  assert.ok(save && mis);
  assert.equal(save.hasAttribute('open'), false);
  save.setAttribute('open', '');
  save.dispatchEvent(new w.Event('toggle'));
  assert.equal(save.hasAttribute('open'), true);
  assert.equal(mis.hasAttribute('open'), false);
  mis.setAttribute('open', '');
  mis.dispatchEvent(new w.Event('toggle'));
  assert.equal(mis.hasAttribute('open'), true);
  assert.equal(save.hasAttribute('open'), false);
});

test('CSS: category summary 44px, body text >= 14px, focus ring', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  const block = css.slice(css.indexOf('.lite-know-panel {'), css.indexOf('.lite .fab {'));
  assert.match(block, /lite-know-cat__text[^}]*font-size:\s*max\(14px/);
  assert.match(css, /\.deleg-disclosure-summary[^}]*min-height:\s*2\.75rem/);
  assert.match(css, /\.deleg-disclosure-summary:focus-visible[^}]*box-shadow:\s*inset 0 0 0 2px var\(--green\)/);
});

console.log(`\n${passed} passed`);
if (process.exitCode) process.exit(process.exitCode);
