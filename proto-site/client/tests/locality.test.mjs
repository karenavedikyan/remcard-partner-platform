#!/usr/bin/env node
/**
 * Прототипные тесты «Другой населённый пункт» (без product src).
 * Запуск: node docs/ui-v2/prototype/tests/locality.test.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');

function loadPrototypeCalc() {
  const window = { RC_R: () => false };
  const document = { addEventListener: () => {} };
  const context = { window, document, globalThis: window };
  vm.createContext(context);
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('data.js'), context);
  vm.runInContext(read('nav-data.js'), context);
  if (!window.NAV) throw new Error('nav-data.js did not set window.NAV');
  const rcStub = `window.RC = {
    D: window.RC_DATA,
    NAV: window.NAV,
    esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    fmt: (n) => Math.round(n).toLocaleString('ru-RU'),
    money: (n) => Math.round(n) + ' ₽',
    moneyShort: (n) => String(n),
    plural: (n, one) => (n === 1 ? one : one + 's'),
    duration: (d) => d + 'd',
    durationRange: (a, b) => a + '-' + b,
    qs: () => null,
    qsa: () => [],
    go: () => {},
    icon: () => '',
    stageIcon: () => '',
    ROOM_ICONS: {},
    state: { estimateInput: {}, calcStep: 1, estimate: null },
    route: () => {},
    renderApp: () => {},
    toast: () => {},
  };`;
  vm.runInContext(rcStub, context);
  vm.runInContext(read('calc.js'), context);
  return { D: window.RC_DATA, RCCalc: window.RCCalc };
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const { D, RCCalc } = loadPrototypeCalc();
const L = D.locality;
const E = D.est;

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

test('preset cityStepValid unchanged', () => {
  for (const c of E.cities) {
    assert.equal(L.cityStepValid({ city: c.id }, E.cities), true);
    assert.equal(L.isCustom({ city: c.id }), false);
  }
});

test('custom validation length and HTML chars', () => {
  assert.equal(L.validateName('  аб ').ok, true);
  assert.equal(L.validateName('а').ok, false);
  assert.equal(L.validateName('x'.repeat(101)).ok, false);
  assert.equal(L.validateName('<script>').ok, false);
  assert.equal(L.validateRegion('').ok, true);
  assert.equal(L.validateRegion('Краснодарский край').ok, true);
});

test('pricing uses Krasnodar for custom not unknown key', () => {
  const customInp = { city: L.CUSTOM, localityName: 'Станица Тест', localityRegion: '' };
  const kras = L.pricingCity(E.cities, customInp);
  assert.equal(kras.id, 'krasnodar');
  const sochi = L.pricingCity(E.cities, { city: 'sochi' });
  assert.equal(sochi.id, 'sochi');
});

test('display label and caveat text', () => {
  const label = L.displayLabel({ city: L.CUSTOM, localityName: 'Старощербиновская', localityRegion: 'Краснодарский край' }, E.cities);
  assert.equal(label, 'Старощербиновская, Краснодарский край');
  assert.ok(L.CAVEAT.includes('Краснодара'));
  const html = esc(`<b>${label}</b>`);
  assert.ok(!html.includes('<b>'));
});

test('forSegment: custom vs krasnodar preset same coefficient', () => {
  const base = { objectType: 'apartment-new', scope: 'full', stage: 'bare', style: null, options: [], area: 60, rooms: 2 };
  const k = RCCalc.forSegment({ ...base, city: 'krasnodar' }, 'comfort');
  const c = RCCalc.forSegment({ ...base, city: L.CUSTOM, localityName: 'Дальнее село', localityRegion: '' }, 'comfort');
  assert.equal(k.total, c.total);
});

test('forSegment: novorossiysk still differs from custom', () => {
  const base = { objectType: 'apartment-new', scope: 'full', stage: 'bare', style: null, options: [], area: 60, rooms: 2 };
  const n = RCCalc.forSegment({ ...base, city: 'novorossiysk' }, 'comfort');
  const c = RCCalc.forSegment({ ...base, city: L.CUSTOM, localityName: 'Село', localityRegion: '' }, 'comfort');
  assert.notEqual(n.total, c.total);
});

test('calculateEstimate factors include caveat for custom', () => {
  const inp = {
    objectType: 'apartment-new',
    scope: 'full',
    stage: 'bare',
    style: null,
    options: [],
    area: 60,
    rooms: 2,
    city: L.CUSTOM,
    localityName: 'Посёлок Южный',
    localityRegion: '',
    segment: 'comfort',
    furniture: 'none',
    appliance: 'none',
  };
  const r = RCCalc.calculateEstimate(inp);
  assert.ok(r.factors.some((f) => f === L.CAVEAT));
});

test('snapshot strips whitespace', () => {
  const s = L.snapshot({ city: L.CUSTOM, localityName: '  Станица  ', localityRegion: '  Край  ' });
  assert.equal(s.localityName, 'Станица');
  assert.equal(s.localityRegion, 'Край');
});

test('unicode place names', () => {
  const name = 'Ёжиково-Вёшки';
  assert.equal(L.validateName(name).ok, true);
  assert.equal(L.displayLabel({ city: L.CUSTOM, localityName: name, localityRegion: '' }, E.cities), name);
});

function quickForSegment(area, city, localityName = '') {
  const base = {
    objectType: 'apartment-new',
    scope: 'full',
    stage: 'bare',
    style: null,
    options: [],
    area,
    rooms: 2,
    city,
    localityName,
    localityRegion: '',
  };
  return RCCalc.forSegment(base, 'comfort');
}

test('quick calc area 60→120 preset: price and duration both increase', () => {
  const a60 = quickForSegment(60, 'krasnodar');
  const a120 = quickForSegment(120, 'krasnodar');
  assert.ok(a120.total > a60.total, 'preset price must grow with area');
  assert.ok(a120.days > a60.days, 'preset duration must grow with area');
});

test('quick calc area 60→120 custom: price and duration both increase', () => {
  const a60 = quickForSegment(60, L.CUSTOM, 'Станица Тест');
  const a120 = quickForSegment(120, L.CUSTOM, 'Станица Тест');
  assert.ok(a120.total > a60.total, 'custom price must grow with area');
  assert.ok(a120.days > a60.days, 'custom duration must grow with area');
});

console.log(`\n${passed} tests passed`);
if (process.exitCode) process.exit(process.exitCode);
