#!/usr/bin/env node
/**
 * UI: lite locality summary, setup pname draft, shared guard on setup-city.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');

function loadNavHarness() {
  const dom = new JSDOM(`<!DOCTYPE html><html><body><div id="app"></div></body></html>`, { url: 'http://127.0.0.1/#/navigator?setup=1' });
  const { window } = dom;
  window.RC_R = () => false;
  window.RC_TEST = true;
  window.location.hash = '#/navigator?setup=1';
  const ctx = { window, document: window.document, console, setTimeout: window.setTimeout.bind(window), URLSearchParams };
  vm.createContext(ctx);
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RCCalc = { applicableL1: () => window.NAV.stagesL1.filter(s => s.applicableTo.includes('apartment-new')), pricingLevel: () => 'standard', durArea: (a) => a, by: (arr, id) => arr.find(x => x.id === id) };
    window.RC = {
      D: window.RC_DATA, NAV: window.NAV, esc: (s) => String(s ?? ''), fmt: (n) => String(n), money: (n) => String(n), moneyShort: (n) => String(n),
      plural: () => '', duration: () => '', dateRu: () => '', uid: () => 't1', qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)),
      go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {}, state: { projects: [], activeProjectId: null },
      activeProject: () => window.RC.state.projects.find(p => p.id === window.RC.state.activeProjectId) || null,
      modal: () => {}, closeModal: () => {}, modalHead: (t) => t, ask: async () => null, toast: (m) => { window._lastToast = m; },
      route: () => {}, renderApp: () => {}, parseHash: () => ({ path: '/navigator', params: { setup: '1' } })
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

test('litePlaceSummary shows custom place for default lite flow', () => {
  const window = loadNavHarness();
  const L = window.RC_DATA.locality;
  const html = window.RCNavTest.litePlaceSummary({
    locality: { city: L.CUSTOM, localityName: 'Село Видимое', localityRegion: 'Краснодарский край' },
  });
  assert.match(html, /Село Видимое/);
  assert.match(html, /ориентировочн/i);
  assert.match(html, /lite-place-summary/);
});

test('setup pageSetup keeps pname draft after locality change', () => {
  const window = loadNavHarness();
  const L = window.RC_DATA.locality;
  const p = {
    objectType: 'apartment-new',
    roomType: null,
    area: 60,
    name: 'Квартира на Красной',
    locality: window.RCNavTest.defaultLocality(),
    currentL1: 'L1-0',
    estimate: null,
  };
  const html1 = window.RCNavTest.pageSetup(p);
  assert.match(html1, /Квартира на Красной/);
  p.name = 'Черновик до смены города';
  p.locality = { city: L.CUSTOM, localityName: 'Станица', localityRegion: '' };
  const html2 = window.RCNavTest.pageSetup(p);
  assert.match(html2, /Черновик до смены города/);
  assert.match(html2, /Станица/);
});

test('shared project blocks setup-city mutation', () => {
  const window = loadNavHarness();
  const L = window.RC_DATA.locality;
  const p = {
    id: 'sh1',
    shared: true,
    objectType: 'apartment-new',
    locality: { city: 'krasnodar', localityName: '', localityRegion: '' },
    completedTasks: new Set(),
    completedL1: new Set(),
    skippedL1: new Set(),
    customTasks: [],
    expenses: [],
    events: [],
    photos: {},
    workers: {},
    qc: new Set(),
    timers: {},
    exec: {},
    materials: new Set(),
    notes: {},
    stageModes: {},
    introSeen: {},
    delegations: [],
    documents: [],
    concierge: [],
    taskMeta: {},
    area: 60,
    name: 'Shared',
  };
  window.RC.state.projects = [p];
  window.RC.state.activeProjectId = 'sh1';
  const before = p.locality.city;
  window.document.getElementById('app').innerHTML = `<button type="button" data-n="setup-city" data-a="${L.CUSTOM}">Other</button>`;
  window.document.dispatchEvent(new window.CustomEvent('rc:rendered', { detail: { path: '/navigator' } }));
  window.document.querySelector('[data-n="setup-city"]').click();
  assert.equal(p.locality.city, before);
  assert.match(String(window._lastToast || ''), /просмотра/i);
});

console.log(`\n${passed} navigator ui tests passed`);
if (process.exitCode) process.exit(process.exitCode);
