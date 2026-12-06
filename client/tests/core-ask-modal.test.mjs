#!/usr/bin/env node
/** Baseline RC.ask (no document Escape); no stale listeners after OK/Cancel. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');

function bootNav() {
  const dom = new JSDOM(
    `<!DOCTYPE html><html><body><header id="header"></header><main id="app"></main><footer id="footer"></footer><div id="modal" class="modal"></div><div id="toast"></div></body></html>`,
    { url: 'http://127.0.0.1/#/navigator', runScripts: 'outside-only' }
  );
  const { window } = dom;
  window.scrollTo = () => {};
  window.RC_R = () => false;
  window.RC_RELEASE = 1;
  window.RC_TEST = true;
  const ctx = {
    window,
    document: window.document,
    console,
    rcDemoMemory: rcDemoMemory,
    location: window.location,
    history: window.history,
    navigator: window.navigator,
    URLSearchParams,
    CustomEvent: window.CustomEvent,
    requestAnimationFrame: (fn) => setTimeout(fn, 0),
    setTimeout: window.setTimeout.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
    KeyboardEvent: window.KeyboardEvent,
  };
  vm.createContext(ctx);
  for (const f of ['nav-data.js', 'data.js', 'core.js']) vm.runInContext(read(f), ctx);
  window._closeModalCalls = 0;
  const origClose = window.RC.closeModal.bind(window.RC);
  window.RC.closeModal = () => {
    window._closeModalCalls += 1;
    return origClose();
  };
  vm.runInContext(read('calc.js'), ctx);
  vm.runInContext(read('navigator.js'), ctx);
  const p = window.RCNav.newProject({ objectType: 'apartment-new', locality: window.RCNavTest.defaultLocality() });
  window.RC.state.activeProjectId = p.id;
  return { window, p, resetCloseCalls: () => { window._closeModalCalls = 0; }, getCloseCalls: () => window._closeModalCalls || 0 };
}

const esc = (w, root) => {
  root.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
};

const { window: w1, resetCloseCalls: reset1, getCloseCalls: get1 } = bootNav();
const askCancelP = w1.RC.ask('After cancel');
await new Promise((r) => setTimeout(r, 0));
w1.document.querySelector('#modal [data-close]').click();
await askCancelP;
w1.RC.modal(`${w1.RC.modalHead('Unrelated')}<p id="unrelated-body">ok</p>`);
const root1 = w1.document.querySelector('#modal');
assert.ok(root1.classList.contains('is-open'));
reset1();
esc(w1, root1);
assert.equal(get1(), 0, 'ask cancel: Escape on unrelated modal does not call stale ask closeModal');
assert.ok(root1.classList.contains('is-open'), 'generic modal stays open without its own Escape handler');

const { window: w2, p: p2, resetCloseCalls: reset2, getCloseCalls: get2 } = bootNav();
const askP = w2.RC.ask('Before bulk', { value: 'saved' });
await new Promise((r) => setTimeout(r, 0));
w2.document.querySelector('#ask-ok').click();
await askP;
const l1 = w2.RCNav.stages(p2)[0];
w2.RCNavTest.bulkCompleteConfirmModal(p2, l1, null);
const root2 = w2.document.querySelector('#modal');
assert.ok(root2._navModalA11y, 'bulk modal wired');
reset2();
esc(w2, root2);
assert.equal(get2(), 1, 'ask OK then NAV bulk: single Escape → one closeModal');
assert.equal(root2.classList.contains('is-open'), false);

console.log('core-ask-modal.test.mjs: ok');
