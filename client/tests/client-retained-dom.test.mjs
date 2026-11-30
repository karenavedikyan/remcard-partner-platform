#!/usr/bin/env node
/**
 * DOM/route smoke for retained client — real render, not source-only.
 */
import assert from 'node:assert/strict';
// Top-level await for async clipboard assertions below.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { URL as NodeURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoDir = path.resolve(__dirname, '..');

const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');

const ME = {
  user: { name: 'Анна', surname: 'Петрова', city: 'Краснодар', phone: '+7', card: '2204', since: '2026-03-12', avatar: 'АП', links: { tg: true }, notify: { tg: true, email: false, sms: false } },
  balance: 100,
  purchases: [],
  leads: [
    { id: 'l1', partner: 'p8', what: 'Двери', status: 'accepted' },
    { id: 'l2', partner: 'c3', what: 'Кондиционер в спальню', status: 'thinking' },
    { id: 'l3', partner: 'p2', what: 'Дизайн-проект', status: 'done' },
  ],
  ledger: [],
  certs: [],
  reviews: [],
  favorites: [],
  notices: [],
};

function boot(hash, { extraScripts = [], beforeRender, clipboard = null, guest = false } = {}) {
  const dom = new JSDOM(
    `<!DOCTYPE html><html lang="ru" data-theme="light"><body>
      <header id="header"></header>
      <main id="app"></main>
      <footer id="footer"></footer>
      <div id="modal" class="modal"></div>
      <div id="toast"></div>
    </body></html>`,
    { url: `http://127.0.0.1/${hash}`, runScripts: 'outside-only' }
  );
  const { window } = dom;
  window.scrollTo = () => {};
  window.RC_R = () => false;
  window.RC_RELEASE = 1;
  if (!guest) rcDemoMemory.setItem('rc_me_v1', JSON.stringify(ME));
  if (clipboard) window.navigator.clipboard = clipboard;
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
    URL: NodeURL,
    MutationObserver: window.MutationObserver,
  };
  vm.createContext(ctx);
  const chain = ['nav-data.js', 'data.js', 'catalog-data.js', 'core.js', ...extraScripts, 'account.js', 'client-retained-memory.js', 'client-retained.js'];
  for (const f of chain) vm.runInContext(read(f), ctx);
  if (beforeRender) beforeRender(window);
  window.location.hash = hash;
  window.RC.renderApp();
  return window;
}

/** JSDOM does not emit hashchange on location.hash set — mirror the browser contract in tests only. */
function fireHashchange(window) {
  window.dispatchEvent(new window.HashChangeEvent('hashchange'));
}

assert.match(read('core.js'), /href="#\/legal\/terms">Условия/, 'footer template links to terms');
const wTerms = boot('#/legal/terms');
assert.ok(wTerms.document.querySelector('a[href="#/legal/privacy"]'), 'terms page crosslink privacy');
const wRoute = boot('#/legal/privacy');
assert.ok(wRoute.document.querySelector('a[href="#/legal/terms"]'), 'privacy page crosslink terms');

const wContact = boot('#/contacts');
wContact.document.querySelector('#ct-subj').value = 'QA <без отправки>';
wContact.document.querySelector('#ct-send').click();
assert.match(String(wContact.document.querySelector('#toast')?.textContent || ''), /QA <без отправки>/, 'contact toast does not double-escape subject');
assert.ok(!String(wContact.document.querySelector('#toast')?.textContent || '').includes('&lt;'), 'contact toast keeps literal angle brackets');

let routeRenders = 0;
wRoute.document.addEventListener('rc:rendered', () => { routeRenders += 1; });
const routeBase = routeRenders;
wRoute.RC.go('#/about');
assert.equal(routeRenders, routeBase, 'go(changed hash): no synchronous renderApp');
fireHashchange(wRoute);
assert.equal(routeRenders, routeBase + 1, 'go(changed hash): one render on hashchange');
assert.ok(wRoute.document.querySelector('h2')?.textContent?.includes('RemCard'), 'hashchange reached /about heading');
const routeMid = routeRenders;
wRoute.RC.go('#/about');
assert.equal(routeRenders, routeMid + 1, 'go(same hash): one synchronous rerender only (no hashchange in browser)');

const wProfile = boot('#/me/profile');
assert.ok(wProfile.document.querySelector('#retained-avatar-pick'), 'profile avatar control in DOM');
assert.ok(wProfile.document.querySelector('a[href="#/install"]'), 'install link on profile');
assert.equal(wProfile.document.querySelectorAll('#retained-avatar-pick .avatar, #retained-avatar-pick img').length, 1, 'single avatar visual');
assert.ok(wProfile.document.querySelector('.profile-head-row'), 'profile uses responsive head row');
assert.ok(wProfile.document.querySelector('.profile-fields-grow #pf-name'), 'name field in grow column');
assert.ok(!wProfile.document.querySelector('.profile-head-row')?.getAttribute('style')?.includes('nowrap'), 'no nowrap trap on profile row');

const wEnquiry = boot('#/me/enquiry/l1');
assert.ok(wEnquiry.document.querySelector('.retained-thread[data-enquiry-id="l1"]'), 'enquiry thread route renders');
assert.ok(!wEnquiry.document.querySelector('h1')?.textContent?.includes('Ремонт по шагам'), 'enquiry not home fallback');

const wLeads = boot('#/me/purchases?tab=leads');
const lead = wLeads.document.querySelector('a.prow--lead[data-lead="l1"]');
assert.ok(lead, 'lead row present');
lead.click();
fireHashchange(wLeads);
assert.match(wLeads.location.hash, /\/me\/enquiry\/l1/, 'lead click opens enquiry route');
assert.ok(wLeads.document.querySelector('.retained-thread[data-enquiry-id="l1"]'), 'lead click renders thread');

const wEnquiryL2 = boot('#/me/enquiry/l2');
assert.ok(wEnquiryL2.document.querySelector('.retained-thread[data-enquiry-id="l2"]'), 'enquiry l2');
const wEnquiryL3 = boot('#/me/enquiry/l3');
assert.ok(wEnquiryL3.document.querySelector('.retained-thread[data-enquiry-id="l3"]'), 'enquiry l3');
const wEnquiryBad = boot('#/me/enquiry/l99');
assert.ok(!wEnquiryBad.document.querySelector('.retained-thread'), 'unknown enquiry');

const wGuest = (() => {
  const dom = new JSDOM(`<!DOCTYPE html><html><body><header id="header"></header><main id="app"></main><footer id="footer"></footer><div id="modal"></div><div id="toast"></div></body></html>`, { url: 'http://127.0.0.1/#/me/enquiry/l1' });
  const { window } = dom;
  window.scrollTo = () => {};
  window.RC_R = () => false;
  window.RC_RELEASE = 1;
  const ctx = { window, document: window.document, console, rcDemoMemory: rcDemoMemory, location: window.location, history: window.history, navigator: { clipboard: null }, URLSearchParams, CustomEvent: window.CustomEvent, requestAnimationFrame: (fn) => setTimeout(fn, 0) };
  vm.createContext(ctx);
  for (const f of ['nav-data.js', 'data.js', 'catalog-data.js', 'core.js', 'account.js', 'client-retained-memory.js', 'client-retained.js']) vm.runInContext(read(f), ctx);
  window.RC.renderApp();
  return window;
})();
assert.ok(!wGuest.document.querySelector('.retained-thread'), 'guest enquiry hides thread');

// Cookie draft: toggle without commit; discard on leave
const wCk = boot('#/legal/cookies');
const analytics = wCk.document.querySelector('#ck-analytics');
const before = wCk.RCDemoMem.get().cookiePrefs.analytics;
analytics.click();
assert.notEqual(wCk.RCDemoMem.get().cookiePrefs.analytics, !before, 'toggle does not commit before save');
wCk.RC.go('#/about');
fireHashchange(wCk);
wCk.RC.go('#/legal/cookies');
fireHashchange(wCk);
assert.equal(wCk.RCDemoMem.beginCookieDraft().analytics, before, 'navigate away discards unsaved cookie draft');
wCk.document.querySelector('#ck-cancel').click();
assert.equal(wCk.RCDemoMem.get().cookiePrefs.analytics, before, 'cancel leaves committed prefs');

// Copy fallback when clipboard missing — no success toast
const wCopy = boot('#/legal/privacy');
wCopy._toasts = [];
const origToast = wCopy.RC.toast;
wCopy.RC.toast = (m) => wCopy._toasts.push(m);
wCopy.RCRetained.copyWithFallback('Тест', 'hello-copy', null);
assert.ok(wCopy.document.querySelector('#copy-fallback')?.value === 'hello-copy', 'clipboard fallback shows text');
assert.equal(wCopy._toasts.filter((t) => /скопирован/i.test(t)).length, 0, 'no fake success toast without clipboard');

let clipCalls = 0;
const wRef = boot('#/me', {
  clipboard: { writeText: () => { clipCalls += 1; return Promise.resolve(); } },
});
await wRef.RCRetained.copyWithFallback('Ссылка', 'https://remcard.ru/i/demo-ref', null);
assert.equal(clipCalls, 1, 'referral copy calls clipboard once');
await new Promise((r) => setTimeout(r, 0));
assert.match(String(wRef.document.querySelector('#toast')?.textContent || ''), /Ссылка скопирована/, 'referral success toast wording');

const escKey = (w, target) => {
  target.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
};

const wPrivModal = boot('#/me/privacy');
const privExport = wPrivModal.document.querySelector('#priv-export');
privExport.click();
const privModal = wPrivModal.document.querySelector('#modal');
const privBox = wPrivModal.document.querySelector('.modal__box');
assert.ok(privBox?.contains(wPrivModal.document.activeElement), 'priv-export modal moves focus inside');
escKey(wPrivModal, privModal);
assert.ok(!privModal.classList.contains('is-open'), 'priv-export Escape closes modal');
assert.equal(wPrivModal.document.activeElement, privExport, 'priv-export Escape returns focus to opener');

const wAsk = boot('#/about');
let askResolved = 'pending';
wAsk.RC.ask('QA cancellation', { value: 'x' }).then((v) => { askResolved = v; });
await new Promise((r) => setTimeout(r, 0));
assert.ok(wAsk.document.querySelector('#ask-input'), 'RC.ask opens modal');
escKey(wAsk, wAsk.document.querySelector('#modal'));
await new Promise((r) => setTimeout(r, 0));
assert.equal(askResolved, 'pending', 'baseline RC.ask: Escape does not resolve');
assert.ok(wAsk.document.querySelector('#ask-input'), 'baseline RC.ask: Escape leaves dialog open');

const wAskThenRetained = boot('#/me/privacy');
const askDone = wAskThenRetained.RC.ask('pre retained');
await new Promise((r) => setTimeout(r, 0));
wAskThenRetained.document.querySelector('#modal [data-close]').click();
await askDone;
const privBtn = wAskThenRetained.document.querySelector('#priv-export');
privBtn.click();
assert.ok(wAskThenRetained.document.querySelector('.modal__box')?.contains(wAskThenRetained.document.activeElement), 'retained after ask cancel: focus inside');
escKey(wAskThenRetained, wAskThenRetained.document.querySelector('#modal'));
assert.ok(!wAskThenRetained.document.querySelector('#modal.is-open'), 'retained after ask cancel: one Escape closes');
assert.equal(wAskThenRetained.document.activeElement, privBtn, 'retained after ask cancel: focus return');

assert.match(read('client-retained.css'), /\.retained-thread__msg--client[\s\S]*#444844/, 'client thread metadata contrast color');

// Lite navigator: save card without .tools row
const seedLiteProject = (window) => {
  const p = {
    id: 'p-lite-1',
    name: 'Квартира тест',
    objectType: 'apartment-new',
    roomType: null,
    locality: { city: 'krasnodar', localityName: '', localityRegion: '' },
    area: 60,
    level: 'standard',
    currentL1: 'L1-0',
    completedTasks: new Set(),
    completedL1: new Set(),
    skippedL1: new Set(),
    customTasks: [],
    taskMeta: {},
    delegations: [],
    expenses: [],
    expensesConfirmed: false,
    events: [],
    notes: {},
    photos: {},
    workers: {},
    qc: new Set(),
    timers: {},
    exec: {},
    materials: new Set(),
    shared: false,
    concierge: [],
    ui: 'lite',
    introSeen: { 'L1-0': true },
    documents: [],
    createdAt: Date.now(),
    startDate: '2026-01-01',
    mode: 'list',
    profile: 'beginner',
    stageModes: {},
    estimate: null,
  };
  window.RC.state.projects.push(p);
  window.RC.state.activeProjectId = p.id;
};
const wLite = boot('#/navigator', { extraScripts: ['calc.js', 'navigator.js'], beforeRender: seedLiteProject });
assert.equal(wLite.document.querySelectorAll('.tools').length, 0, 'lite navigator has no .tools row');
assert.ok(!wLite.document.querySelector('#retained-save-cloud'), 'lite navigator has no save-cloud sidebar card');
assert.ok(!wLite.document.querySelector('[data-retained-save]'), 'no fake save CTA in sidebar');

const wGuestSave = boot('#/navigator', {
  guest: true,
  extraScripts: ['calc.js', 'navigator.js'],
  beforeRender: seedLiteProject,
});
assert.ok(!wGuestSave.RCMe.logged(), 'guest save scenario logged=false');
const openMenuAndInject = (w) => {
  const actionsBtn = w.document.querySelector('.lite-actions-btn[data-n="menu"]');
  assert.ok(actionsBtn, 'header Actions for save-info');
  actionsBtn.click();
  w.document.dispatchEvent(new w.CustomEvent('rc:rendered', { detail: { path: '/navigator', params: {} } }));
};
openMenuAndInject(wGuestSave);
const guestInfoBtn = wGuestSave.document.querySelector('#mm-project-save-info');
assert.ok(guestInfoBtn, 'guest sees О сохранении проекта in Actions menu');
guestInfoBtn.click();
assert.match(wGuestSave.document.querySelector('.modal__box h3')?.textContent || '', /О сохранении проекта/i, 'guest info dialog title');
assert.doesNotMatch(wGuestSave.document.querySelector('.modal__box')?.textContent || '', /Войти/, 'guest info has no login CTA');
assert.doesNotMatch(wGuestSave.document.querySelector('.modal__box')?.textContent || '', /Сохранение в аккаунт/i, 'guest info is not legacy save framing');
wGuestSave.document.querySelector('#modal [data-close]')?.click();

const wNavWrap = boot('#/navigator', { extraScripts: ['calc.js', 'navigator.js'], beforeRender: seedLiteProject });
const navApp = wNavWrap.document.querySelector('#app');
assert.ok(navApp.onclick?.__retainedShareWrap, 'share wrap on first nav render');
wNavWrap.RC.renderApp();
assert.ok(navApp.onclick?.__retainedShareWrap, 'share wrap reapplied after NAV rerender');

const modalRoot = wNavWrap.document.querySelector('#modal');
modalRoot.classList.add('is-open');
modalRoot.innerHTML = `<div class="modal__box"><button type="button" class="btn btn--ghost" id="mm-share">Поделиться</button></div>`;
wNavWrap.document.dispatchEvent(new wNavWrap.CustomEvent('rc:rendered', { detail: { path: '/navigator', params: {} } }));
assert.ok(wNavWrap.document.querySelector('#mm-project-save-info'), 'save info injected in project menu');
assert.ok(wNavWrap.document.querySelector('#mm-project-save-info.menu-modal__row'), 'injected save-info uses grouped row chrome');
wNavWrap.document.querySelector('#mm-project-save-info').click();
assert.match(wNavWrap.document.querySelector('.modal__box h3')?.textContent || '', /О сохранении проекта/i, 'menu info opens truthful save dialog');
assert.doesNotMatch(wNavWrap.document.querySelector('.modal__box')?.textContent || '', /\bpj[-_]/i, 'info copy omits opaque project ids');
wNavWrap.document.querySelector('#modal [data-close]')?.click();
modalRoot.classList.add('is-open');
modalRoot.innerHTML = `<div class="modal__box"><button type="button" class="btn btn--ghost" id="mm-share">Поделиться</button></div>`;
wNavWrap.document.dispatchEvent(new wNavWrap.CustomEvent('rc:rendered', { detail: { path: '/navigator', params: {} } }));
wNavWrap.document.querySelector('#mm-share').click();
assert.ok(wNavWrap.document.querySelector('#sh-expiry'), 'project menu #mm-share opens retained share modal');

const openToolsModal = (w) => {
  w.document.querySelector('[data-n="lite-tools"]')?.click();
  assert.ok(w.document.querySelector('#modal.is-open .toolgrid'), 'Инструменты modal open');
};
const openActionsMenu = (w) => {
  const actionsBtn = w.document.querySelector('.lite-actions-btn[data-n="menu"]');
  assert.ok(actionsBtn, 'visible header Actions control');
  actionsBtn.click();
  assert.ok(w.document.querySelector('#mm-share'), 'header Actions opens project menu');
};
const clickToolsShare = (w) => {
  const toolsShare = w.document.querySelector('#modal button[data-n="share"]');
  assert.ok(toolsShare, 'tools modal has Поделиться');
  toolsShare.click();
};
openToolsModal(wNavWrap);
const liteToolsBtn = wNavWrap.document.querySelector('[data-n="lite-tools"]');
clickToolsShare(wNavWrap);
assert.ok(wNavWrap.document.querySelector('#sh-expiry'), 'tools modal data-n=share opens retained share');
escKey(wNavWrap, wNavWrap.document.querySelector('#modal'));
assert.equal(wNavWrap.document.activeElement, liteToolsBtn, 'tools→share Escape returns focus to Инструменты');
wNavWrap.document.querySelector('#modal [data-close]')?.click();
openActionsMenu(wNavWrap);
wNavWrap.document.querySelector('#mm-share').click();
assert.ok(wNavWrap.document.querySelector('#sh-expiry'), 'Actions → share opens retained share');
wNavWrap.RC.renderApp();
assert.ok(wNavWrap.document.querySelector('#app').onclick?.__retainedShareWrap, 'share wrap after NAV rerender');
openToolsModal(wNavWrap);
clickToolsShare(wNavWrap);
assert.ok(wNavWrap.document.querySelector('#sh-revoke'), 'retained share after rerender still has revoke');

// Privacy: visible consent history + export log
const wPriv = boot('#/me/privacy');
assert.ok(wPriv.document.querySelector('.retained-consent-hist'), 'consent history panel');
assert.ok(wPriv.document.querySelector('.retained-consent-hist__row'), 'consent history has rows');

// Share: shared project cannot open share modal
const wSh = boot('#/navigator', { extraScripts: ['calc.js', 'navigator.js'], beforeRender: seedLiteProject });
const sp = wSh.RC.activeProject();
sp.shared = true;
wSh.RCRetained.retainedShareModal(sp);
assert.match(String(wSh.document.querySelector('#toast')?.textContent || ''), /просмотр/i, 'shared blocks share modal');

// Unified cert: hide only pdf/share; printable works for all variants
for (const variant of ['card', 'coupon', 'sheet', 'now']) {
  const wCert = boot('#/cert/RC-TD-4F7K', {
    extraScripts: ['cert.js'],
    beforeRender: (win) => { win.rcDemoMemory.setItem('rc_cert_variant', variant); },
  });
  assert.equal(wCert.document.querySelectorAll('#retained-cert-unified').length, 1, `one unified btn (${variant})`);
  assert.equal(wCert.document.querySelectorAll('.cf-actions [data-cf="pdf"]:not([hidden])').length, 0, `pdf hidden (${variant})`);
  assert.equal(wCert.document.querySelectorAll('.cf-actions [data-cf="share"]:not([hidden])').length, 0, `share hidden (${variant})`);
  const root = wCert.document.querySelector('.cf');
  const printable = wCert.RCRetained.certPrintableHtml(root);
  assert.match(printable, /TD-4F7K/, `printable has code (${variant})`);
  assert.ok(wCert.RCRetained.certVisualRoot(root), `visual root (${variant})`);
  assert.ok(!/<button[\s>]/i.test(printable), `printable has no buttons (${variant})`);
  assert.ok(!/data-ct=/.test(printable), `printable has no contact handlers (${variant})`);
  assert.ok(!/class="[^"]*now-btn/i.test(printable), `printable has no faux CTAs (${variant})`);
}
const wSheetPrint = boot('#/cert/RC-TD-4F7K', {
  extraScripts: ['cert.js'],
  beforeRender: (win) => { win.rcDemoMemory.setItem('rc_cert_variant', 'sheet'); },
});
const sheetClone = wSheetPrint.RCRetained.certPrintableHtml(wSheetPrint.document.querySelector('.cf'));
assert.ok(!/<button[\s>]/i.test(sheetClone), 'sheet clone has no buttons');
assert.ok(!/data-ct=/.test(sheetClone), 'sheet clone has no data-ct');
assert.match(sheetClone, /КОД/, 'sheet clone keeps code block');
assert.match(sheetClone, /TD-4F7K/, 'sheet clone has promo code');
const wExp = boot('#/cert/RC-PH-7C3V', { extraScripts: ['cert.js'] });
assert.ok(wExp.RCRetained.certPrintableHtml(wExp.document.querySelector('.cf')).includes('PH-7C3V'), 'expired cert printable');

const wCertModal = boot('#/cert/RC-TD-4F7K', { extraScripts: ['cert.js'] });
const certUnified = wCertModal.document.querySelector('#retained-cert-unified');
certUnified.click();
assert.ok(wCertModal.document.querySelector('.modal__box')?.contains(wCertModal.document.activeElement), 'cert unified modal initial focus inside');
escKey(wCertModal, wCertModal.document.querySelector('#modal'));
assert.equal(wCertModal.document.activeElement, certUnified, 'cert unified Escape returns focus');
const wCertCopy = boot('#/cert/RC-TD-4F7K', {
  extraScripts: ['cert.js'],
  beforeRender: (win) => { win.navigator.clipboard = null; },
});
const certUnified2 = wCertCopy.document.querySelector('#retained-cert-unified');
certUnified2.click();
wCertCopy.document.querySelector('#cert-m-copy').click();
assert.ok(wCertCopy.document.querySelector('#copy-fallback'), 'cert copy opens manual fallback');
escKey(wCertCopy, wCertCopy.document.querySelector('#modal'));
assert.equal(wCertCopy.document.activeElement, certUnified2, 'cert copy fallback Escape returns to unified btn');

console.log('client-retained-dom.test.mjs: ok');
