#!/usr/bin/env node
/** Navigator re-entry: header same-hash click → go → scroll; routine rerender does not. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');

function delay(window, ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function loadHarness({ scrollLog } = {}) {
  const dom = new JSDOM(
    `<!DOCTYPE html><html><head></head><body><header id="header"></header><div id="app"></div><div id="modal"></div><footer id="footer"></footer><div id="toast"></div></body></html>`,
    { url: 'http://127.0.0.1/#/navigator' }
  );
  const { window } = dom;
  window.RC_R = () => false;
  window.RC_TEST = true;
  window.RC_RELEASE = 1;
  const calls = [];
  window.matchMedia = (q) => ({
    matches: q === '(prefers-reduced-motion: reduce)',
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
  });
  window.scrollTo = (...args) => {
    const entry = args.length === 1 ? args[0] : args;
    calls.push(entry);
    if (scrollLog) scrollLog.push(entry);
  };
  Object.defineProperty(window, 'innerHeight', { value: 762, configurable: true });
  const ctx = {
    window,
    document: window.document,
    console,
    setTimeout: window.setTimeout.bind(window),
    URLSearchParams,
    CustomEvent: window.CustomEvent,
    rcDemoMemory: rcDemoMemory,
    location: window.location,
    history: window.history,
    requestAnimationFrame: (fn) => window.setTimeout(fn, 0),
  };
  vm.createContext(ctx);
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RCCalc = { applicableL1: () => window.NAV.stagesL1.filter((s) => s.applicableTo.includes('apartment-new')), pricingLevel: () => 'standard', durArea: (a) => a, by: (arr, id) => arr.find((x) => x.id === id), calculateEstimate: (i) => ({ input: i, level: 'standard', renovation: 1e6, min: 9e5, max: 1.1e6, dmin: 30, dmax: 60, breakdown: [] }) };`,
    ctx
  );
  vm.runInContext(read('client-retained-memory.js'), ctx);
  vm.runInContext(read('delegation-demo.js'), ctx);
  vm.runInContext(read('core.js'), ctx);
  vm.runInContext(read('navigator.js'), ctx);
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
  return { window, scrollCalls: calls };
}

async function runTests() {
  let passed = 0;
  const test = async (name, fn) => {
    try {
      await fn();
      passed++;
      console.log('ok', name);
    } catch (e) {
      console.error('FAIL', name, e.message);
      process.exitCode = 1;
    }
  };

  await test('scrollToNavMain targets title below sticky offset when main is above viewport', async () => {
    const scrollLog = [];
    const { window: w } = loadHarness({ scrollLog });
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    w.RC.state.projects = [p];
    w.RC.state.activeProjectId = p.id;
    w.RC.renderApp();
    await delay(w, 5);
    w.document.dispatchEvent(new w.CustomEvent('rc:rendered', { detail: { path: '/navigator' } }));
    const main = w.document.getElementById('nav-main');
    assert.ok(main, '#nav-main');
    assert.ok(w.document.getElementById('nav-stage-title'), '#nav-stage-title');
    main.getBoundingClientRect = () => ({ top: -420, left: 0, right: 400, bottom: 200, width: 400, height: 620, x: 0, y: -420 });
    Object.defineProperty(w, 'scrollY', { value: 900, configurable: true });
    scrollLog.length = 0;
    const gen0 = w.RCNavTest.getNavScrollFocusGen();
    w.RCNavTest.scrollToNavMain();
    assert.ok(w.RCNavTest.getNavScrollFocusGen() > gen0);
    await delay(w, 35);
    assert.ok(scrollLog.length >= 1, 'window.scrollTo called');
    const top = scrollLog[0].top ?? scrollLog[0][0]?.top;
    assert.equal(top, 900 - 420 - 72, 'scroll aligns main title under sticky header');
  });

  await test('rc:rendered scrolls main only on same-hash navigator reselect flag', async () => {
    const scrollLog = [];
    const { window: w } = loadHarness({ scrollLog });
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    w.RC.state.projects = [p];
    w.RC.state.activeProjectId = p.id;
    w.RC.renderApp();
    await delay(w, 10);
    const main = w.document.getElementById('nav-main');
    assert.ok(main, '#nav-main');
    main.getBoundingClientRect = () => ({ top: -200, left: 0, right: 300, bottom: 400, width: 300, height: 600, x: 0, y: -200 });
    Object.defineProperty(w, 'scrollY', { value: 600, configurable: true });
    scrollLog.length = 0;
    w.RC.go('#/navigator');
    await delay(w, 250);
    assert.ok(scrollLog.length >= 1, 'reselect triggers scroll');
    scrollLog.length = 0;
    w.document.dispatchEvent(new w.CustomEvent('rc:rendered', { detail: { path: '/navigator' } }));
    await delay(w, 35);
    assert.equal(scrollLog.length, 0, 'plain rerender without flag keeps scroll');
  });

  await test('header Навигатор anchor same-hash calls go and scrolls main', async () => {
    const scrollLog = [];
    const { window: w } = loadHarness({ scrollLog });
    const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
    w.RC.state.projects = [p];
    w.RC.state.activeProjectId = p.id;
    w.RC.renderApp();
    await delay(w, 10);
    const main = w.document.getElementById('nav-main');
    assert.ok(main, '#nav-main from render');
    main.getBoundingClientRect = () => ({ top: -826, left: 0, right: 400, bottom: 0, width: 400, height: 420, x: 0, y: -826 });
    Object.defineProperty(w, 'scrollY', { value: 1017, configurable: true });
    const navLink = w.document.querySelector('#header nav a[href="#/navigator"]');
    const routeBtn = w.document.querySelector('#header a.hdr-route[href="#/navigator"]');
    assert.ok(navLink, 'header nav Навигатор anchor');
    assert.ok(routeBtn, 'header Мой маршрут anchor');
    scrollLog.length = 0;
    const applyMainRect = () => {
      const el = w.document.getElementById('nav-main');
      if (!el) return;
      el.getBoundingClientRect = () => ({
        top: -826,
        left: 0,
        right: 400,
        bottom: 0,
        width: 400,
        height: 420,
        x: 0,
        y: -826,
      });
    };
    const clickEv = new w.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    const ok = navLink.dispatchEvent(clickEv);
    assert.ok(clickEv.defaultPrevented, 'same-hash header click prevented default navigation');
    assert.equal(ok, false, 'handler ran (default prevented)');
    applyMainRect();
    await delay(w, 250);
    assert.ok(scrollLog.length >= 1, 'header re-entry scrolls after rc:rendered');
    const tops = scrollLog.map((s) => s.top ?? s[0]?.top);
    const want = 1017 - 826 - 72;
    assert.ok(tops.includes(want), `scroll aligns main under sticky header (${want}), got ${tops.join(', ')}`);
    const routeClick = new w.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    scrollLog.length = 0;
    const liveRoute = w.document.querySelector('#header a.hdr-route[href="#/navigator"]');
    liveRoute.dispatchEvent(routeClick);
    assert.ok(routeClick.defaultPrevented, 'hdr-route same-hash prevented default');
    applyMainRect();
    await delay(w, 250);
    const tops2 = scrollLog.map((s) => s.top ?? s[0]?.top);
    assert.ok(tops2.includes(want), `hdr-route scroll (${want}), got ${tops2.join(', ')}`);
  });

  await test('header same-hash ignores modifier and middle-button clicks', async () => {
    const { window: w } = loadHarness();
    w.location.hash = '#/navigator';
    w.RC.renderApp();
    await delay(w, 5);
    let renders = 0;
    w.document.addEventListener('rc:rendered', () => {
      renders += 1;
    });
    const navLink = w.document.querySelector('#header nav a[href="#/navigator"]');
    const base = renders;
    navLink.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, button: 1 }));
    navLink.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true }));
    await delay(w, 20);
    assert.equal(renders, base, 'modifier/middle click does not force go rerender');
  });

  await test('core wires header navigator same-hash click delegation', () => {
    const src = fs.readFileSync(path.join(protoDir, 'core.js'), 'utf8');
    assert.match(src, /wireHeaderNavigatorReselect/);
    assert.match(src, /closest\('a\[href="#\/navigator"\]'\)/);
    assert.match(src, /navigatorSameHashReselect\s*=\s*true/);
    assert.match(src, /path === '\/navigator'/);
  });

  console.log(`\n${passed} passed`);
  if (process.exitCode) process.exit(process.exitCode);
}

runTests();
