#!/usr/bin/env node
/** Task checkbox: check icon visible only when .task.is-done (CSS-only). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');

const css = read('style.css');
const lightRoot = css.match(/:root\s*\{[^}]+\}/s)?.[0] ?? '';
assert.match(
  lightRoot,
  /--pick-on:\s*var\(--pick-on\);\s*--hover:\s*var\(--hover\);\s*--box-line:\s*var\(--box-line\)/,
  'light :root pick-on/hover/box-line match accepted5b'
);
assert.match(css, /\.task:not\(\.is-done\)\s+\.task__box\s*>\s*\.i\s*\{[^}]*visibility:\s*hidden/, 'unchecked tasks hide check icon');
assert.match(css, /\.task\.is-done\s+\.task__box\s*>\s*\.i\s*\{[^}]*visibility:\s*visible/, 'done tasks show check icon');
assert.match(
  css,
  /\.task:not\(\.is-done\)\s+\.task__box\s*\{[^}]*border:\s*2px solid var\(--task-checkbox-outline/,
  'unchecked task box uses scoped outline token'
);
assert.match(css, /\.tasks\s*\{[^}]*--task-checkbox-outline:\s*#858b83/, 'light scoped unchecked outline');
assert.match(css, /\[data-theme=dark\]\s+\.tasks\s*\{[^}]*--task-checkbox-outline:\s*#75837b/, 'dark scoped unchecked outline');
assert.match(css, /\[data-theme=dark\]\s+\.tasks\s*\{[^}]*--task-checkbox-check:\s*#1c2421/, 'dark scoped checked tick');
assert.match(
  css,
  /\.task\.is-done\s+\.task__box\s*\{[^}]*color:\s*var\(--task-checkbox-check/,
  'checked box uses scoped tick color'
);

function relL(hex) {
  const h = (c) => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const rgb = hex.match(/\w\w/g).map((x) => parseInt(x, 16));
  return 0.2126 * h(rgb[0]) + 0.7152 * h(rgb[1]) + 0.0722 * h(rgb[2]);
}
function contrast(a, b) {
  const L1 = Math.max(relL(a), relL(b));
  const L2 = Math.min(relL(a), relL(b));
  return (L1 + 0.05) / (L2 + 0.05);
}
assert.ok(contrast('#858b83', '#ffffff') >= 3, 'light unchecked outline >= 3 on box surface');
assert.ok(contrast('#858b83', '#f2f1ee') >= 3, 'light unchecked outline >= 3 on Full hover row');
assert.ok(contrast('#75837b', '#1c2421') >= 3, 'dark unchecked outline token >= 3 on surface');
assert.ok(contrast('#1c2421', '#a4d2b1') >= 3, 'dark checked tick token >= 3 on green fill');

const dom = new JSDOM(
  `<!DOCTYPE html><html data-theme="dark"><head><style>${css}</style></head><body>
    <ul class="tasks tasks--big">
      <li class="task"><span class="task__box" role="checkbox" aria-checked="false" tabindex="0"><svg class="i"></svg></span><span class="task__title">Open</span></li>
      <li class="task is-done"><span class="task__box" role="checkbox" aria-checked="true" tabindex="0"><svg class="i"></svg></span><span class="task__title">Done</span></li>
    </ul></body></html>`,
  { url: 'http://127.0.0.1/' }
);
const { window } = dom;
const openBox = window.document.querySelector('.task:not(.is-done) .task__box');
const openIcon = openBox.querySelector('.i');
assert.notEqual(window.getComputedStyle(openBox).borderTopWidth, '0px', 'unchecked checkbox has visible border');
const doneIcon = window.document.querySelector('.task.is-done .task__box > .i');
const vis = (el) => window.getComputedStyle(el).visibility;
assert.equal(vis(openIcon), 'hidden', 'unchecked: check SVG not visible');
assert.equal(vis(doneIcon), 'visible', 'checked: check SVG visible');
const task = window.document.querySelector('.task:not(.is-done)');
task.classList.add('is-done');
task.querySelector('.task__box').setAttribute('aria-checked', 'true');
assert.equal(vis(openIcon), 'visible', 'toggled done: check visible');
task.classList.remove('is-done');
task.querySelector('.task__box').setAttribute('aria-checked', 'false');
assert.equal(vis(openIcon), 'hidden', 'reverted: check hidden again');

const navSrc = read('navigator.js');
assert.match(navSrc, /class="task \$\{done \? 'is-done'/, 'navigator task template toggles is-done');
assert.match(navSrc, /taskCheckboxA11y[\s\S]*role="checkbox"[\s\S]*aria-checked[\s\S]*aria-disabled/, 'lite task checkbox exposes aria-disabled for delegation');

console.log('checkbox-state.test.mjs: ok');
