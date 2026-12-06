#!/usr/bin/env node
/**
 * Selected calc record: RCDemoMem session adapter (no native rcDemoMemory in project-calcs.js).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
const CALC_LS = 'rc_project_calcs_v1';
const rid = 'rec_test_sess_1';

const src = read('project-calcs.js');
assert.doesNotMatch(src, /rcDemoMemory/, 'project-calcs.js must not reference native rcDemoMemory');

const memSrc = read('client-retained-memory.js');
assert.match(memSrc, /getSelectedRecord/);
assert.match(memSrc, /setSelectedRecord/);

function makeMemoryLocalStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
  };
}

const envelope = JSON.stringify({
  v: 1,
  records: [{
    id: rid,
    calcType: 'material-tile',
    title: 'Tile',
    projectId: null,
    incomplete: false,
    inputs: { area: 12, size: '60', lay: 'straight' },
    resultSnapshot: { total: 100, lines: [] },
  }],
});

function bootWithSelectedRecord() {
  const dom = new JSDOM('<!DOCTYPE html><body><div id="app"></div><div id="modal"></div></body></html>', {
    url: 'http://127.0.0.1/#/calc/materials/tile',
  });
  const { window } = dom;
  window.RC_R = () => false;
  const rcDemoMemory = makeMemoryLocalStorage({ [CALC_LS]: envelope });
  const ctx = { window, document: window.document, location: window.location, console, rcDemoMemory };
  vm.createContext(ctx);
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(read('core.js'), ctx);
  vm.runInContext(read('client-retained-memory.js'), ctx);
  vm.runInContext(`window.RCDemoMem.setSelectedRecord({ recordId: ${JSON.stringify(rid)}, savedAt: '2026-01-01T00:00:00.000Z' });`, ctx);
  vm.runInContext(read('project-calcs.js'), ctx);
  return window;
}

const w = bootWithSelectedRecord();
assert.equal(w.RC.state.activeCalcRecordByType['material-tile'], rid, 'restoreSession uses RCDemoMem on boot');
w.RCDemoMem.setSelectedRecord({ recordId: rid, savedAt: new Date().toISOString() });
assert.equal(w.RCDemoMem.getSelectedRecord()?.recordId, rid);
w.RCDemoMem.clearSelectedRecord();
assert.equal(w.RCDemoMem.getSelectedRecord(), null);

console.log('ok project-calcs session memory via RCDemoMem (no rcDemoMemory)');
console.log('1 passed');
