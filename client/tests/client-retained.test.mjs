#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');

const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');

// Wiring
assert.match(read('index.html'), /client-retained-memory\.js/);
assert.match(read('index.html'), /client-retained\.js/);
assert.match(read('core.js'), /#\/legal\/privacy/);
assert.match(read('core.js'), /\/me\/enquiry\//);

// Privacy self-link fix
const account = read('account.js');
assert.match(account, /href="#\/me\/privacy"/);
assert.doesNotMatch(account, /Мои данные и согласия[\s\S]*href="#\/me\/profile"/);

// Routes registered
const retained = read('client-retained.js');
for (const r of ['/legal/privacy', '/me/privacy', '/me/enquiry/:id', '/install', '/about']) {
  assert.match(retained, new RegExp(`route\\('${r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'`));
}

// Avatar validation (no DOM)
const ctx = {
  window: {},
  document: { addEventListener() {}, dispatchEvent() {} },
  console,
};
ctx.window.RC = {
  esc: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;'),
  qs: () => null,
  qsa: () => [],
  go: () => {},
  icon: () => '',
  modal: () => {},
  closeModal: () => {},
  modalHead: (t) => t,
  toast: () => {},
  route: () => {},
  renderApp: () => {},
  ask: async () => null,
  D: { partners: [] },
  state: {},
  activeProject: () => null,
  parseHash: () => ({ path: '/', params: {} }),
  dateRu: () => '',
};
vm.createContext(ctx);
vm.runInContext(read('client-retained-memory.js'), ctx);
vm.runInContext(retained, ctx);
assert.equal(ctx.window.RCRetained.validateAvatar({ type: 'image/png', size: 600 * 1024 }), 'До 512 КБ');
assert.equal(ctx.window.RCRetained.validateAvatar({ type: 'text/plain', size: 10 }), 'Допустимы JPEG, PNG или WebP');
assert.equal(ctx.window.RCRetained.validateAvatar(null), 'Файл не выбран');

assert.match(retained, /copyWithFallback/);
assert.match(retained, /draftCookieToggle/);
assert.doesNotMatch(retained, /id="retained-save-cloud"/);
assert.doesNotMatch(retained, /Сохранить \(демо\)/);
assert.doesNotMatch(retained, /Сохранить в аккаунт/);
assert.match(retained, /mm-project-save-info/);
assert.match(retained, /О сохранении проекта/);

// Navigator untouched: no new plan chips
assert.doesNotMatch(read('navigator.js'), /task__plan-btn/);

console.log('client-retained.test.mjs: ok');
