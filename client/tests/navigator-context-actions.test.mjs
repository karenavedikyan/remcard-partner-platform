#!/usr/bin/env node
/** Context actions toolbar: goods/services/delegate; no Sam/Master; delegate Escape a11y. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');

function loadHarness() {
  const dom = new JSDOM(
    `<!DOCTYPE html><html><body><div id="app"></div><div id="modal" class="modal"></div><div id="toast"></div></body></html>`,
    { url: 'http://127.0.0.1/#/navigator' }
  );
  const { window } = dom;
  window.RC_R = () => false;
  window.RC_TEST = true;
  window.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeListener() {} });
  const ctx = { window, document: window.document, console, setTimeout: window.setTimeout.bind(window), KeyboardEvent: window.KeyboardEvent, URLSearchParams };
  vm.createContext(ctx);
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RCCalc = { applicableL1: () => window.NAV.stagesL1, pricingLevel: () => 'standard', durArea: (a) => a, by: (arr, id) => arr.find((x) => x.id === id), calculateEstimate: () => ({ breakdown: [], renovation: 1 }) };
    window.RC = {
      D: window.RC_DATA, NAV: window.NAV,
      esc: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;'),
      fmt: (n) => String(n), money: (n) => String(n), moneyShort: (n) => String(n),
      plural: (n, one) => one, duration: () => '', dateRu: () => '', uid: () => 'u1',
      qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)),
      go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {},
      state: { projects: [], activeProjectId: null },
      activeProject: () => window.RC.state.projects.find((p) => p.id === window.RC.state.activeProjectId) || null,
      modal(html, opts) {
        const m = document.getElementById('modal');
        m.innerHTML = '<div class="modal__box" role="dialog">' + html + '</div>';
        m.classList.add('is-open');
        if (opts?.onOpen) opts.onOpen(m);
      },
      closeModal() {
        window._closeModalCalls = (window._closeModalCalls || 0) + 1;
        const m = document.getElementById('modal');
        m.classList.remove('is-open');
        m.innerHTML = '';
      },
      modalHead: (t, s) => '<div class="modal__head"><h3>' + t + '</h3><button data-close type="button">×</button></div>' + (s || ''),
      ask: async () => null, toast: () => {}, route: () => {}, renderApp: () => {}, parseHash: () => ({ path: '/navigator', params: {} }),
    };`,
    ctx
  );
  vm.runInContext(read('client-retained-memory.js'), ctx);
  vm.runInContext(read('delegation-demo.js'), ctx);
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

test('stage intro: context toolbar, begin CTA, no Sam/Master question', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  p.introSeen = {};
  const html = w.RCNavTest.pageLite(p);
  assert.doesNotMatch(html, /Кто будет делать\?/);
  assert.doesNotMatch(html, /data-n="stage-exec"/);
  assert.match(html, /data-testid="nav-context-actions"/);
  assert.match(html, /Найти товары/);
  assert.match(html, /Найти услуги/);
  assert.match(html, /Начать этап/);
  assert.match(html, /sec=goods&stage=L1/);
  assert.match(html, /sec=services&stage=L1/);
  assert.match(html, /nrp=/);
  assert.match(html, /nrv=intro/);
});

test('lite header settings: desktop forces open; mobile collapse on breakpoint exit', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  w.document.getElementById('app').innerHTML = w.RCNavTest.pageLite(p);
  w.document.dispatchEvent(new w.CustomEvent('rc:rendered', { detail: { path: '/navigator' } }));
  const details = w.document.querySelector('[data-testid="lite-header-settings"]');
  assert.ok(details);
  let mqDesktop = true;
  w.matchMedia = (q) => ({
    matches: q === '(min-width: 761px)' ? mqDesktop : false,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
  });
  w.RCNavTest.bindLiteHeaderSettingsViewport(w.document.getElementById('app'));
  assert.equal(details.open, true);
  assert.equal(details.dataset.liteSettingsLayout, 'desktop');
  mqDesktop = false;
  w.RCNavTest.syncLiteHeaderSettingsOpen(w.document);
  assert.equal(details.open, false);
  assert.equal(details.dataset.liteSettingsLayout, 'mobile');
  mqDesktop = true;
  w.RCNavTest.syncLiteHeaderSettingsOpen(w.document);
  assert.equal(details.open, true);
  const search = w.document.querySelector('[data-n="search"]');
  assert.ok(search);
  assert.equal(w.document.querySelector('[data-n="lite-tips"]'), null);
});

test('lite header: single settings fold on mobile, desktop aux row preserved', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.doesNotMatch(css, /\.lite__actions-settings[\s\S]*display:\s*contents/);
  assert.match(css, /@media \(min-width: 761px\)[\s\S]*\.lite__actions-settings::details-content/);
  assert.match(css, /@media \(min-width: 761px\)[\s\S]*\.lite__actions-bundle[\s\S]*flex-wrap:\s*nowrap/);
  assert.match(css, /\.picks\.nav-settings-tips[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(css, /\.modal__box--nav-settings[\s\S]*btn--icon\[data-close\][\s\S]*min-height:\s*2\.75rem/);
  assert.match(css, /\.nav-settings-tips__pick[\s\S]*min-height:\s*2\.75rem/);
  assert.match(css, /\.nav-settings-tips__helper[\s\S]*font-size:\s*var\(--text-sm\)/);
  assert.match(css, /\.deleg-disclosure-summary::after/);
  assert.match(css, /\.deleg-scope-pick__sum-disclosure::after/);
  assert.match(css, /\.deleg-scope-pick__group summary[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s*2\.75rem/);
  assert.match(css, /@media \(max-width: 760px\)[\s\S]*\.lite__title[\s\S]*flex:\s*0\s+0\s+auto/);
  assert.match(css, /\.lite__actions-settings-gear/);
  assert.match(css, /\.lite \.navpage\.lite__grid > \.navpage__side[\s\S]*display:\s*none/);
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const html = w.RCNavTest.pageLite(p);
  assert.match(html, /data-testid="lite-header-settings"/);
  assert.match(html, /data-testid="lite-settings-gear"/);
  assert.match(html, /aria-label="Настройки: режим, уровень и поиск"/);
  assert.match(html, /data-n="menu"/);
  assert.match(html, /lite-actions-btn[\s\S]*Действия/);
  assert.match(html, /data-n="lite-tools"/);
  assert.doesNotMatch(html, /data-n="lite-tips"/);
  assert.doesNotMatch(html, /О подсказках/);
  assert.equal((html.match(/data-n="search"/g) || []).length, 1);
  assert.equal((html.match(/lite-mode-label/g) || []).length, 1);
});

test('stage intro layout: two-zone markup, L2 outline, scoped facts, bulk not primary', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /\.lite-intro__layout[\s\S]*grid-template-columns/);
  assert.match(css, /\.lite-intro-outline__num \{[^}]*font-size:\s*12px/);
  assert.match(css, /\.lite-intro__secondary \.link[\s\S]*min-height:\s*2\.75rem/);
  assert.doesNotMatch(css, /\.lite-intro-outline__num \{[^}]*font-size:\s*11px/);
  assert.match(css, /#nav-main \.nav-stage-facts[\s\S]*grid-template-columns:\s*repeat\(3/);
  assert.match(css, /\.lite-intro__compose--mobile[\s\S]*deleg-disclosure-summary/);
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  p.introSeen = {};
  const l1 = w.RCNav.currentL1(p);
  const l2titles = w.NAV.stagesL1.find((x) => x.id === l1.id).stages.map((s) => s.title);
  assert.ok(l2titles.length >= 2, 'fixture needs multiple L2 for outline');
  const html = w.RCNavTest.pageLite(p);
  assert.match(html, /data-testid="lite-stage-intro"/);
  assert.match(html, /Состав этапа/);
  assert.match(html, /data-testid="lite-intro-outline"/);
  assert.match(html, /data-testid="lite-intro-facts"/);
  assert.match(html, /nav-stage-facts/);
  assert.doesNotMatch(html, /lite-stage-intro[\s\S]*class="facts"/);
  for (const t of l2titles.slice(0, 2)) {
    assert.match(html, new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.match(html, /lite-intro__secondary[\s\S]*btn btn--ghost btn--sm" data-n="bulk-complete-ask"/);
  assert.match(html, /lite-intro__secondary/);
  assert.match(html, /lite-intro__compose--mobile/);
});

test('lite Подробнее: hierarchical panel, collapsed tips, retained handlers', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /\.lite-more-panel[\s\S]*\.lite-more-tips \.tip/);
  assert.match(css, /\.lite-more-fold > \.deleg-disclosure-summary/);
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l1 = w.RCNav.currentL1(p);
  p.introSeen[l1.id] = true;
  const l2id = w.NAV.stagesL1.find((x) => x.id === l1.id).stages[0].id;
  w.RCNavTest.setNavView({ liteMore: l2id });
  const html = w.RCNavTest.pageLite(p);
  assert.match(html, /data-testid="lite-more-panel"/);
  assert.match(html, /lite-more-fold--tips/);
  assert.doesNotMatch(html, /lite-more-fold--tips[^>]*\bopen\b/);
  assert.match(html, /data-n="note"/);
  assert.match(html, /data-n="worker"/);
  assert.match(html, /data-n="photo"/);
  assert.match(html, /data-n="add-task"/);
  assert.match(html, /data-n="l2-all"/);
  assert.doesNotMatch(html, /lite-more-panel[\s\S]*block block--soft" open/);
  assert.match(html, /tasks tasks--big/);
});

test('shared Подробнее: notes readonly and onChange blocked', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  p.shared = true;
  w.RC.state.activeProjectId = p.id;
  const l1 = w.RCNav.currentL1(p);
  p.introSeen[l1.id] = true;
  const l2id = w.NAV.stagesL1.find((x) => x.id === l1.id).stages[0].id;
  p.notes[l2id] = 'Было';
  w.RCNavTest.setNavView({ liteMore: l2id });
  const html = w.RCNavTest.pageLite(p);
  assert.match(html, /lite-more-notes__area[^>]*disabled/);
  assert.match(html, /lite-more-notes__area[^>]*readonly/);
  const fake = w.document.createElement('textarea');
  fake.dataset.n = 'note';
  fake.dataset.a = l2id;
  fake.value = 'Стало';
  w.RCNavTest.onChange({ target: fake });
  assert.equal(p.notes[l2id], 'Было');
});

test('lite-more panel a11y: 44px targets scoped in CSS', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /\.lite-more-panel \.lite-more-worker-btn[\s\S]*min-height:\s*2\.75rem/);
  assert.match(css, /\.lite-more-panel \.lite-more-link-row[\s\S]*min-height:\s*2\.75rem/);
  assert.match(css, /\.lite-more-panel \.lite-more-photo__cap[\s\S]*font-size:\s*max\(12px/);
  assert.match(css, /\.lite-more-panel__qc \.qc__item[\s\S]*min-height:\s*2\.75rem/);
});

test('active step: compact step shell class', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /\.now--step[\s\S]*gap:\s*\.65rem/);
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l1 = w.RCNav.currentL1(p);
  p.introSeen[l1.id] = true;
  const html = w.RCNavTest.pageLite(p);
  assert.match(html, /class="now now--step"/);
  assert.match(html, /now__step-title/);
});

test('active substage: toolbar before tasks; bottom only Подробнее and Пропустить', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l1 = w.RCNav.currentL1(p);
  p.introSeen[l1.id] = true;
  const html = w.RCNavTest.pageLite(p);
  assert.doesNotMatch(html, /seg seg--sm/);
  const linksBlock = html.match(/now__links--compact[\s\S]*?<\/div>/)?.[0] || '';
  assert.doesNotMatch(linksBlock, /Найти мастера/);
  assert.doesNotMatch(linksBlock, /Поручить/);
  const delegInBottom = linksBlock.match(/Поручить/);
  assert.equal(delegInBottom, null);
  assert.match(html, /Подбор для этапа/);
  assert.match(html, /data-n="delegate" data-a="l2:/);
});

test('stage-begin dismisses intro without writing exec metadata', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  p.introSeen = {};
  const keys = Object.keys(p.exec).length;
  const l1 = w.RCNav.currentL1(p);
  const btn = w.document.createElement('button');
  btn.dataset.n = 'stage-begin';
  btn.dataset.a = l1.id;
  w.RCNavTest.onClick({ target: btn, preventDefault() {} });
  assert.equal(p.introSeen[l1.id], true);
  assert.equal(Object.keys(p.exec).length, keys);
  assert.doesNotMatch(w.RCNavTest.pageLite(p), /Начать этап/);
});

test('deleg-report modal: scoped 44px close + channel chips (375px regression)', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /\.modal__box--deleg-report/);
  assert.match(css, /\.modal__box--deleg-report[\s\S]*modal__head[\s\S]*min-height:\s*2\.75rem/);
  assert.match(css, /\.modal__box--deleg-report[\s\S]*\.chips \.chip[\s\S]*min-height:\s*2\.75rem/);
  assert.match(css, /\.modal__box--deleg-report[\s\S]*\.chips \.chip:disabled[\s\S]*min-height:\s*2\.75rem/);
  assert.match(css, /\.deleg-disclosure-summary[\s\S]*min-height:\s*2\.75rem/);
  assert.doesNotMatch(css, /\.deleg-disclosure-summary[\s\S]*width:\s*calc\(100% \+ /);
  assert.doesNotMatch(css, /\.deleg-disclosure-summary[\s\S]*margin:[^;]*-\.25rem/);
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l2 = w.NAV.stagesL1[0].stages[0];
  const opener = w.document.createElement('button');
  w.document.body.appendChild(opener);
  w.RCNavTest.delegateModal(p, { l2 }, opener);
  const box = w.document.querySelector('.modal__box--deleg-report');
  assert.ok(box, 'delegate modal carries deleg-report scope class');
  assert.ok(box.classList.contains('modal__box--nav-ux'));
  assert.ok(w.document.querySelector('#deleg-scope-chips .chip'));
});

test('delegate modal: Escape closes and returns focus to opener', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const opener = w.document.createElement('button');
  opener.id = 'deleg-opener';
  w.document.body.appendChild(opener);
  const l1 = w.RCNav.currentL1(p);
  const l2 = w.NAV.stagesL1.find((x) => x.id === l1.id).stages[0];
  w.RCNavTest.delegateModal(p, { l2 }, opener);
  const root = w.document.getElementById('modal');
  assert.ok(root._navModalA11y, 'delegate modal wired');
  assert.match(root.innerHTML, /deleg-scope-picker/);
  root.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  assert.equal(root.classList.contains('is-open'), false);
  assert.equal(root._navModalA11y, undefined);
  assert.equal(w.document.activeElement, opener);
});

test('CSS: L2 toolbar uses 3-col grid; scope on full row at 375px', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /nav-ctx-actions--has-scope/);
  assert.match(css, /grid-template-columns:\s*repeat\(3,\s*minmax\(2\.75rem,\s*1fr\)\)/);
  assert.match(css, /\.nav-ctx-actions__scope[\s\S]*grid-column:\s*1\s*\/\s*-1/);
});

test('rendered L2 toolbar: scope after controls, scope not between buttons', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l1 = w.RCNav.currentL1(p);
  p.introSeen[l1.id] = true;
  w.RCNavTest.setNavView({ liteL2: w.NAV.stagesL1[0].stages[0].id });
  const html = w.RCNavTest.pageLite(p);
  assert.match(html, /nav-ctx-actions--has-scope/);
  const iGoods = html.indexOf('Найти товары');
  const iSvc = html.indexOf('Найти услуги');
  const iDeleg = html.indexOf('data-n="delegate" data-a="l2:');
  const iScope = html.indexOf('Подбор для этапа');
  assert.ok(iGoods < iSvc && iSvc < iDeleg && iDeleg < iScope, 'controls row before scope hint');
});

test('demo panel copy is session-honest, not opaque-origin jargon', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l2 = w.NAV.stagesL1[0].stages[0];
  const ctx = w.RCNavTest.demoDelegScope(p, { l2 });
  const D = w.RCNavDelegationDemo;
  const asnId = D.startAssignment(p, ctx, 'Иван', [ctx.taskIds[0]]).assignmentId;
  const panel = w.RCNavTest.demoDelegExecutorPanel(p, asnId);
  assert.match(panel, /только в этой сессии/);
  assert.doesNotMatch(panel, /opaque-origin|rcDemoMemory/);
});

test('shared: goods/services links remain; delegate hidden in toolbar', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  p.shared = true;
  p.introSeen[w.RCNav.currentL1(p).id] = true;
  const bar = w.RCNavTest.navContextActionsBar(p, w.RCNav.currentL1(p), { l2: w.NAV.stagesL1[0].stages[0] });
  assert.match(bar, /Найти товары/);
  assert.doesNotMatch(bar, /data-n="delegate"/);
});

test('shared: knowledge from tools opens readonly modal', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  p.shared = true;
  w.RC.state.activeProjectId = p.id;
  p.introSeen[w.RCNav.currentL1(p).id] = true;
  const tools = w.document.createElement('button');
  tools.dataset.n = 'lite-tools';
  w.RCNavTest.onClick({ target: tools });
  const knowBtn = w.document.querySelector('#modal button[data-n="knowledge"]');
  assert.ok(knowBtn);
  knowBtn.click();
  assert.match(w.document.getElementById('modal').innerHTML, /data-testid="lite-know-panel"/);
  assert.notEqual(w._lastToast, 'Режим просмотра — изменения недоступны');
});

console.log(`\n${passed} passed`);
if (process.exitCode) process.exit(process.exitCode);
