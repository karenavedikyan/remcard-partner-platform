#!/usr/bin/env node
/** R1 hides level/achievements chrome; R2 keeps it; task progress remains visible. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');

function loadNavHarness(release) {
  const dom = new JSDOM(`<!DOCTYPE html><html data-theme="dark"><body><div id="app"></div><div id="modal"></div></body></html>`, {
    url: 'http://127.0.0.1/#/navigator',
  });
  const { window } = dom;
  window.RC_R = () => false;
  window.RC_RELEASE = release;
  window.RC_TEST = true;
  const ctx = { window, document: window.document, console, setTimeout: window.setTimeout.bind(window), URLSearchParams, CustomEvent: window.CustomEvent };
  vm.createContext(ctx);
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RCCalc = { applicableL1: () => window.NAV.stagesL1.filter((s) => s.applicableTo.includes('apartment-new')), pricingLevel: () => 'standard', durArea: (a) => a, by: (arr, id) => arr.find((x) => x.id === id), calculateEstimate: (i) => ({ input: i, level: 'standard', renovation: 1e6, min: 9e5, max: 1.1e6, dmin: 30, dmax: 60, breakdown: [] }) };
    window.RC = { D: window.RC_DATA, NAV: window.NAV, esc: (s) => String(s ?? '').replace(/&/g, '&amp;'), fmt: (n) => String(n), money: (n) => String(n), moneyShort: (n) => String(n), plural: (n,a,b,c) => (n===1?a:c), duration: () => '', dateRu: () => '', uid: () => 'id', qs: (s,r)=>(r||document).querySelector(s), qsa: (s,r)=>Array.from((r||document).querySelectorAll(s)), go: ()=>{}, icon: ()=>'', stageIcon: ()=>'', ROOM_ICONS: {}, state: { projects: [], activeProjectId: null }, activeProject: () => window.RC.state.projects.find((x) => x.id === window.RC.state.activeProjectId) || null, R: (n) => (window.RC_RELEASE || 1) >= n, modal: (html) => { window.__lastModalHtml = html; const m = document.getElementById('modal'); m.innerHTML = '<div class="modal__box">'+html+'</div>'; }, closeModal: ()=>{}, modalHead: (t, s)=>'<div class="modal__head"><h3>'+t+'</h3>'+(s?'<p class="tools-modal__subtitle small">'+s+'</p>':'')+'</div>', ask: async()=>null, toast: ()=>{}, route: ()=>{}, renderApp: ()=>{}, parseHash: ()=>({ path:'/navigator', params:{} }) };`,
    ctx
  );
  vm.runInContext(read('client-retained-memory.js'), ctx);
  vm.runInContext(read('delegation-demo.js'), ctx);
  vm.runInContext(read('navigator.js'), ctx);
  return window;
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
  await test('R1 omits level sidebar panels and lite pill', async () => {
    const w = loadNavHarness(1);
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    const l1 = w.RCNav.currentL1(p);
    const side = w.RCNavTest.liteRetainedPanels(p);
    assert.doesNotMatch(side, /Уровень и достижения/);
    const cards = w.RCNavTest.sideCards(p);
    assert.doesNotMatch(cards, /Уровень и достижения/);
    const liteHtml = w.RCNavTest.pageLite(p);
    assert.doesNotMatch(liteHtml, /lite-level-pill/);
    const t = w.RCNav.totals(p);
    assert.match(liteHtml, new RegExp(`${t.percent}`), 'completion percent still visible');
    w.RCNavTest.toolsModal(p);
    const subMatch = (w.__lastModalHtml || '').match(/tools-modal__subtitle[^>]*>([^<]+)/);
    assert.ok(subMatch, 'tools subtitle present');
    const sub = subMatch[1];
    for (const [name] of w.RC_DATA.levels) {
      assert.doesNotMatch(sub, new RegExp(name), 'R1 tools subtitle must not show gamification level');
    }
    assert.match(sub, new RegExp(`${t.percent}`));
    assert.doesNotMatch(w.RCNavTest.liteSide(p, l1), /Уровень и достижения/);
  });

  await test('R2 shows level sidebar and lite pill', async () => {
    const w = loadNavHarness(2);
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    const side = w.RCNavTest.liteRetainedPanels(p);
    assert.match(side, /Уровень и достижения/);
    const cards = w.RCNavTest.sideCards(p);
    assert.match(cards, /Уровень и достижения/);
    const liteHtml = w.RCNavTest.pageLite(p);
    assert.match(liteHtml, /lite-level-pill/);
  });

  await test('RC_RELEASE flip toggles level panel without mutating projects', async () => {
    const w = loadNavHarness(1);
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality(), name: 'Один' });
    const n0 = w.RC.state.projects.length;
    assert.doesNotMatch(w.RCNavTest.liteRetainedPanels(p), /Уровень и достижения/);
    w.RC_RELEASE = 2;
    assert.match(w.RCNavTest.liteRetainedPanels(p), /Уровень и достижения/);
    assert.equal(w.RC.state.projects.length, n0);
    assert.equal(w.RC.state.activeProjectId, p.id);
  });
}

run().then(() => {
  console.log(`\n${passed} passed`);
  if (process.exitCode) process.exit(process.exitCode);
});
