#!/usr/bin/env node
/**
 * Scoped layout contracts for unified calculations library (narrow viewport reflow).
 * node docs/ui-v2/prototype/tests/unified-project-calcs-layout.test.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'url';

const css = fs.readFileSync(
  path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'style.css'),
  'utf8',
);

assert.match(css, /\.proj-calcs__row\.evt[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
assert.match(css, /\.proj-calcs__open \.ink[\s\S]*overflow-wrap:\s*anywhere/);
assert.match(css, /\.proj-calcs__acts \.btn[\s\S]*flex:\s*1 1 100%/);
assert.match(css, /@media \(min-width:\s*640px\)[\s\S]*\.proj-calcs__open[\s\S]*flex-direction:\s*row/);
assert.doesNotMatch(css, /\.proj-calcs[\s\S]*overflow-x:\s*hidden/);
assert.doesNotMatch(css, /\.proj-calcs__open \.ink[\s\S]*text-overflow:\s*ellipsis/);
assert.match(css, /--proj-calcs-draft-pill-fg:\s*#585c56/);
assert.match(css, /\.proj-calcs__open \.pill\.proj-calcs__pill:not\(\.pill--dark\):not\(\.pill--amber\)[\s\S]*color:\s*var\(--proj-calcs-draft-pill-fg\)/);

console.log('ok unified project calcs library layout CSS contracts');
