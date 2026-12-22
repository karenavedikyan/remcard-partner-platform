#!/usr/bin/env node
/**
 * Optional Chromium layout smoke (not part of default aggregate).
 * Requires a local Chrome/Chromium binary and network for first-time puppeteer-core vendor install.
 *
 *   CHROME_PATH=/path/to/chrome node docs/ui-v2/prototype/tests/run-navigator-lite-header-chromium.mjs
 *   RC_SKIP_CHROMIUM=1 node …  # exit 0 skip (CI without browser)
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../..');
const script = path.join(here, 'navigator-lite-header-chromium.mjs');

if (process.env.RC_SKIP_CHROMIUM === '1') {
  console.log('skip navigator-lite-header-chromium (RC_SKIP_CHROMIUM=1)');
  process.exit(0);
}

function resolveChrome() {
  const env = process.env.CHROME_PATH || process.env.PUPPETEER_EXECUTABLE_PATH;
  if (env && fs.existsSync(env)) return env;
  const candidates = [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
    '/usr/local/bin/google-chrome',
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

const chrome = resolveChrome();
if (!chrome) {
  console.error('No Chrome/Chromium found. Set CHROME_PATH or install a browser, then re-run this script.');
  console.error('Default aggregate (run-accepted-and-nav-ux.mjs) does not run this suite.');
  process.exit(1);
}

const r = spawnSync(process.execPath, [script], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, CHROME_PATH: chrome },
});
process.exit(r.status ?? 1);
