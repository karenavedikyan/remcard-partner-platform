#!/usr/bin/env node
/**
 * Материальные калькуляторы: подписи этапов в .mc-stages--route (без порядковых цифр).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');

const pluralCore = `(n, one, few, many) => {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}`;

function loadMatHarness() {
  const dom = new JSDOM(`<!DOCTYPE html><html><body></body></html>`, { url: 'http://127.0.0.1/#/calc/materials' });
  const { window } = dom;
  window.RC_R = () => false;
  window.RC_TEST = true;
  window.RCObjCalcs = [];
  const ctx = { window, document: window.document, console, setTimeout: window.setTimeout.bind(window), clearTimeout: window.clearTimeout.bind(window) };
  vm.createContext(ctx);
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RC = {
      esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
      fmt: (n) => Math.round(n).toLocaleString('ru-RU'),
      plural: ${pluralCore},
      qs: () => null, qsa: () => [], go: () => {}, icon: () => '',
      state: {}, toast: () => {}, route: () => {}, renderApp: () => {},
      activeProject: () => null, uid: () => 'u1', modal: () => {}, modalHead: (t) => t, closeModal: () => {}
    };`,
    ctx
  );
  vm.runInContext(read('matcalc.js'), ctx);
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

test('calcCountPhrase: Russian plural 0/1/2/5/20 and teens', () => {
  const { calcCountPhrase } = loadMatHarness().RCMatCalcTest;
  assert.equal(calcCountPhrase(0), '0 расчётов');
  assert.equal(calcCountPhrase(1), '1 расчёт');
  assert.equal(calcCountPhrase(2), '2 расчёта');
  assert.equal(calcCountPhrase(5), '5 расчётов');
  assert.equal(calcCountPhrase(11), '11 расчётов');
  assert.equal(calcCountPhrase(12), '12 расчётов');
  assert.equal(calcCountPhrase(14), '14 расчётов');
  assert.equal(calcCountPhrase(21), '21 расчёт');
  assert.equal(calcCountPhrase(22), '22 расчёта');
  assert.equal(calcCountPhrase(20), '20 расчётов');
});

test('stage strip: no ordinal i/em digits, explicit count spans', () => {
  const window = loadMatHarness();
  const html = window.RCMatCalcTest.pageIndex({});
  const dom = new JSDOM(`<div>${html}</div>`);
  const strip = dom.window.document.querySelector('.mc-stages--route');
  assert.ok(strip);
  assert.equal(strip.querySelectorAll('.mc-stage__count').length, strip.querySelectorAll('a.mc-stage').length);
  assert.equal(strip.querySelectorAll('a.mc-stage > i').length, 0);
  assert.equal(strip.querySelectorAll('a.mc-stage em').length, 0);
  const all = strip.querySelector('a.mc-stage');
  assert.match(all.textContent, /Все этапы/);
  assert.match(all.textContent, /20 расчётов/);
  strip.querySelectorAll('.mc-stage__count').forEach((el) => assert.match(el.textContent, /·\s*\d+\s+расч/));
});

test('stage strip: search q affects counts, stage links keep q param', () => {
  const window = loadMatHarness();
  const { pageIndex, allStageCount } = window.RCMatCalcTest;
  const html = pageIndex({ q: 'плитк', stage: 'L1-9' });
  assert.match(html, /stage=L1-9/);
  assert.match(html, /q=%D0%BF%D0%BB%D0%B8%D1%82%D0%BA/);
  const n = allStageCount({ q: 'плитк' });
  assert.ok(n < 20 && n >= 1);
  assert.match(html, new RegExp(`Все этапы[\\s\\S]*${n} расч`));
});

test('stage strip: each stage label uses title + labelled count', () => {
  const window = loadMatHarness();
  const { pageIndex, stageCount } = window.RCMatCalcTest;
  const html = pageIndex({});
  const dom = new JSDOM(`<div>${html}</div>`);
  const links = [...dom.window.document.querySelectorAll('.mc-stages--route a.mc-stage')].slice(1);
  const l19 = links.find((a) => a.querySelector('.mc-stage__label')?.textContent?.includes('Чистовая'));
  assert.ok(l19, 'Чистовая отделка stage present');
  const id = 'L1-9';
  const c = stageCount({}, id);
  assert.match(l19.textContent, new RegExp(`·\\s*${c}\\s+расч`));
});

test('stage links and search href preserve for + q + stage', () => {
  const window = loadMatHarness();
  const { pageIndex, materialsIndexHref } = window.RCMatCalcTest;
  const params = { for: 'electrical', q: 'каб', stage: 'L1-7' };
  const html = pageIndex(params);
  const dom = new JSDOM(`<div>${html}</div>`);
  dom.window.document.querySelectorAll('.mc-stages--route a.mc-stage').forEach((a) => {
    assert.match(a.getAttribute('href'), /for=electrical/);
    assert.match(a.getAttribute('href'), /q=%D0%BA%D0%B0%D0%B1/);
  });
  const allHref = dom.window.document.querySelector('.mc-stages--route a.mc-stage').getAttribute('href');
  assert.doesNotMatch(allHref, /stage=/);
  const onStage = dom.window.document.querySelector('.mc-stages--route a.mc-stage.is-on').getAttribute('href');
  assert.match(onStage, /stage=L1-7/);
  assert.equal(materialsIndexHref(params, { q: 'теп' }), '#/calc/materials?q=%D1%82%D0%B5%D0%BF&for=electrical&stage=L1-7');
});

test('for=electrical: pill counts match visible tiles after stage filter', () => {
  const window = loadMatHarness();
  const { pageIndex, stageCount, visibleTileCount } = window.RCMatCalcTest;
  const base = { for: 'electrical' };
  assert.equal(visibleTileCount(base), 2);
  let html = pageIndex(base);
  let dom = new JSDOM(`<div>${html}</div>`);
  const allPill = dom.window.document.querySelector('.mc-stages--route a.mc-stage');
  assert.match(allPill.textContent, /2 расчёта/);
  const engStage = 'L1-7';
  assert.equal(stageCount(base, engStage), 2);
  html = pageIndex({ ...base, stage: engStage });
  dom = new JSDOM(`<div>${html}</div>`);
  assert.equal(dom.window.document.querySelectorAll('a.mc-tile').length, 2);
  const stagePill = [...dom.window.document.querySelectorAll('.mc-stages--route a.mc-stage')].find((a) => a.classList.contains('is-on'));
  assert.match(stagePill.textContent, /2 расчёта/);
  assert.equal(visibleTileCount({ ...base, stage: engStage }), 2);
});

test('empty filter: zero labelled counts and no tiles', () => {
  const window = loadMatHarness();
  const { pageIndex, allStageCount } = window.RCMatCalcTest;
  const params = { for: 'electrical', q: 'zzznomatch' };
  assert.equal(allStageCount(params), 0);
  const html = pageIndex(params);
  const dom = new JSDOM(`<div>${html}</div>`);
  assert.match(dom.window.document.querySelector('.mc-stages--route a.mc-stage').textContent, /0 расчётов/);
  assert.equal(dom.window.document.querySelectorAll('a.mc-tile').length, 0);
  assert.match(html, /Ничего не нашли/);
});

test('tile compute() line quantities unchanged', () => {
  const window = loadMatHarness();
  const c = window.RCMatCalcTest.calc('tile');
  const v = Object.fromEntries(c.fields.map((f) => [f[0], f[2]]));
  const res = c.compute(v);
  const main = res.lines.find((l) => l.k === 'main');
  assert.equal(main.qty, 13.2);
  assert.equal(res.lines.length, 4);
  assert.equal(res.work.qty, 12);
});

console.log(`${passed} material-stage-ui tests passed`);
