#!/usr/bin/env node
/**
 * Unit proof for NAV UX on 700db1: five accepted prototype tests + two NAV UX suites.
 * Run from repo root: node docs/ui-v2/prototype/tests/run-accepted-and-nav-ux.mjs
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../..');

const steps = [
  ['node', [path.join(here, 'calc-city-ui.test.mjs')]],
  ['node', [path.join(here, 'estimate-locality-sync.test.mjs')]],
  ['node', [path.join(here, 'locality.test.mjs')]],
  ['node', [path.join(here, 'material-stage-ui.test.mjs')]],
  ['node', [path.join(here, 'navigator-ui.test.mjs')]],
  ['node', [path.join(here, 'navigator-nav-ux-dom.test.mjs')]],
  ['node', [path.join(here, 'navigator-lite-only.test.mjs')]],
  ['node', [path.join(here, 'navigator-lite-functions.test.mjs')]],
  ['node', [path.join(here, 'navigator-lite-tips-setting.test.mjs')]],
  ['node', [path.join(here, 'navigator-lite-week-plan.test.mjs')]],
  ['node', [path.join(here, 'navigator-lite-contractor-reports.test.mjs')]],
  ['node', [path.join(here, 'navigator-lite-knowledge.test.mjs')]],
  ['node', [path.join(here, 'navigator-context-actions.test.mjs')]],
  ['node', [path.join(here, 'navigator-scroll-reentry.test.mjs')]],
  ['node', [path.join(here, 'navigator-menu-modal.test.mjs')]],
  ['node', [path.join(here, 'navigator-tools-modal.test.mjs')]],
  ['node', [path.join(here, 'navigator-expense-modal.test.mjs')]],
  ['node', [path.join(here, 'navigator-summary-modal.test.mjs')]],
  ['node', [path.join(here, 'navigator-budget-sidebar.test.mjs')]],
  ['node', [path.join(here, 'navigator-release-level.test.mjs')]],
  ['node', [path.join(here, 'delegation-p0-hold.test.mjs')]],
  ['node', [path.join(here, 'client-retained.test.mjs')]],
  ['node', [path.join(here, 'client-retained-dom.test.mjs')]],
  ['node', [path.join(here, 'core-ask-modal.test.mjs')]],
  ['node', [path.join(here, 'checkbox-state.test.mjs')]],
];

let failed = 0;
for (const [cmd, args] of steps) {
  const label = args[args.length - 1];
  const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit' });
  if (r.status !== 0) {
    console.error(`FAIL: ${label}`);
    failed++;
  }
}
if (failed) {
  console.error(`${failed} test suite(s) failed`);
  process.exit(1);
}
console.log('All accepted + NAV UX unit suites passed');
