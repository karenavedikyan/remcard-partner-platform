#!/usr/bin/env node
/** HOLD fixes: bulk stage, no silent reassign, legacy backfill, multi-report review, unified banner */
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
  window.__demoFocusSync = true;
  window.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  const ctx = {
    window,
    document: window.document,
    console,
    setTimeout: window.setTimeout.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
    requestAnimationFrame: (fn) => window.setTimeout(fn, 0),
    cancelAnimationFrame: (id) => window.clearTimeout(id),
    navigator: { clipboard: null },
    URLSearchParams,
  };
  vm.createContext(ctx);
  ctx.window.__uidSeq = 0;
  const read = (f) => fs.readFileSync(path.join(protoDir, f), 'utf8');
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('nav-data.js'), ctx);
  vm.runInContext(
    `window.RCCalc = { applicableL1: () => window.NAV.stagesL1.filter((s) => s.applicableTo.includes('apartment-new')), pricingLevel: () => 'standard', durArea: (a) => a, by: (arr, id) => arr.find((x) => x.id === id), calculateEstimate: (input) => ({ input, level: 'standard', renovation: 1e6, min: 9e5, max: 1.1e6, dmin: 30, dmax: 60, breakdown: [] }) };
    window.RC = {
      D: window.RC_DATA, NAV: window.NAV,
      esc: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
      fmt: (n) => String(n), money: (n) => String(n), moneyShort: (n) => String(n),
      plural: (n, one, few, many) => (n === 1 ? one : many), duration: () => '', dateRu: () => '', uid: () => 'u' + (++window.__uidSeq),
      qs: (s, r) => (r || document).querySelector(s), qsa: (s, r) => Array.from((r || document).querySelectorAll(s)),
      go: () => {}, icon: () => '', stageIcon: () => '', ROOM_ICONS: {},
      state: { projects: [], activeProjectId: null },
      activeProject: () => window.RC.state.projects.find((p) => p.id === window.RC.state.activeProjectId) || null,
      modal(html, opts) { const m = document.getElementById('modal'); m.innerHTML = '<div class="modal__box">' + html + '</div>'; m.classList.add('is-open'); if (opts?.onOpen) opts.onOpen(m); },
      closeModal() { const m = document.getElementById('modal'); m.classList.remove('is-open'); m.innerHTML = ''; },
      modalHead: (t, s) => '<h3>' + t + '</h3>' + (s ? '<p>' + s + '</p>' : ''),
      ask: async () => null, toast: (m) => { window._lastToast = m; }, route: () => {},
      renderApp: () => { const p = window.RC.activeProject(); if (p) document.getElementById('app').innerHTML = window.RCNavTest.pageLite(p); },
      parseHash: () => ({ path: '/navigator', params: {} }),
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

test('bulk stage does not close L1 while delegated tasks remain', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l1 = w.NAV.stagesL1[0];
  const l2 = l1.stages[0];
  const ctx = w.RCNavTest.demoDelegScope(p, { l1 });
  const delegated = ctx.taskIds[0];
  D.startAssignment(p, ctx, 'Иван', [delegated]);
  w.RCNavTest.setNavView({ stageCompletePanel: null, liteL2: l2.id });
  p.introSeen = { [l1.id]: true };
  w.RC.state.activeProjectId = p.id;
  w.RCNavTest.bulkCompleteConfirmModal(p, l1, null);
  w.document.querySelector('#bulk-ok').click();
  assert.equal(p.completedL1.has(l1.id), false);
  assert.equal(w.RCNavTest.getNavView().stageCompletePanel, null);
  assert.equal(p.completedTasks.has(delegated), false);
  assert.ok(p._bulkUndo?.addedTasks?.length);
  w.RC.renderApp();
  const undoBtn = w.document.querySelector('[data-testid="lite-bulk-undo"] [data-n="bulk-undo"]');
  assert.ok(undoBtn, 'visible undo control on lite step');
  const sample = p._bulkUndo.addedTasks[0];
  assert.ok(p.completedTasks.has(sample));
  w.RCNavTest.onClick({ target: undoBtn, preventDefault() {} });
  assert.equal(p.completedTasks.has(sample), false);
  assert.equal(p.completedTasks.has(delegated), false);
  assert.equal(p._bulkUndo, null);
});

test('same-scope reassignment rejected without executor rename', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctx = w.RCNavTest.demoDelegScope(p, { l2: w.NAV.stagesL1[0].stages[0] });
  const id = ctx.taskIds[0];
  D.startAssignment(p, ctx, 'Иван', [id]);
  const ex = D.assignmentById(D.ensureState(p), D.ensureState(p).assignments[0].id).executor;
  const again = D.startAssignment(p, ctx, 'Пётр', [id]);
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'exists');
  assert.equal(D.assignmentById(D.ensureState(p), D.ensureState(p).assignments[0].id).executor, ex);
  const same = D.startAssignment(p, ctx, 'Иван', [id]);
  assert.equal(same.ok, true);
  assert.equal(same.idempotent, true);
});

test('legacy taskDemo without assignmentId backfills and blocks overlap', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const tid = w.NAV.stagesL1[0].stages[0].tasks[0].id;
  const legacy = {
    projectId: p.id,
    assignment: { id: 'asg-old', sig: 'x', taskIds: [tid], executor: 'Legacy', startedAt: 1, status: 'active' },
    pendingReport: null,
    history: [],
    taskDemo: { [tid]: { phase: 'assigned', executor: 'Legacy' } },
  };
  p._demoDelegation = legacy;
  D.migrateLegacyState(legacy);
  assert.equal(legacy.taskDemo[tid].assignmentId, 'asg-old');
  const ctx = w.RCNavTest.demoDelegScope(p, { taskIds: [tid], scopeKind: 'points' });
  const r = D.startAssignment(p, ctx, 'Новый', [tid]);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'overlap');
});

test('second pending report opens in review modal', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l1 = w.NAV.stagesL1[0];
  const l2a = l1.stages[0];
  const l2b = l1.stages[1];
  const ctxA = w.RCNavTest.demoDelegScope(p, { l2: l2a });
  const ctxB = w.RCNavTest.demoDelegScope(p, { l2: l2b });
  const rA = D.startAssignment(p, ctxA, 'Иван', [ctxA.taskIds[0]]);
  const rB = D.startAssignment(p, ctxB, 'Пётр', [ctxB.taskIds[0]]);
  const repA = D.simulateReport(p, { ...ctxA, assignmentId: rA.assignmentId }, { taskIds: [ctxA.taskIds[0]], comment: '' });
  const repB = D.simulateReport(p, { ...ctxB, assignmentId: rB.assignmentId }, { taskIds: [ctxB.taskIds[0]], comment: '' });
  w.RCNavTest.demoReportReviewModal(p, repB.report.id, null);
  assert.match(w.document.getElementById('modal').innerHTML, /Пётр/);
});

test('scoped banner is single card without duplicate summary', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctx = w.RCNavTest.demoDelegScope(p, { l2: w.NAV.stagesL1[0].stages[0] });
  D.startAssignment(p, ctx, 'Иван', [ctx.taskIds[0]]);
  D.simulateReport(p, { ...ctx, assignmentId: D.ensureState(p).assignments[0].id }, { taskIds: [ctx.taskIds[0]], comment: '' });
  const l1 = w.NAV.stagesL1[0];
  p.introSeen = { [l1.id]: true };
  w.RCNavTest.setNavView({ liteL2: w.NAV.stagesL1[0].stages[0].id });
  const html = w.RCNavTest.pageLite(p);
  const n = (html.match(/data-testid="demo-deleg-banner"/g) || []).length;
  assert.equal(n, 1);
  assert.doesNotMatch(html, /demo-deleg-summary/);
});

test('fresh project stage picker includes L1-0 and L1-1', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l1a = w.NAV.stagesL1[0];
  const l1b = w.NAV.stagesL1[1];
  assert.ok(l1a && l1b, 'fixture needs two L1 stages');
  w.RCNavTest.delegateModal(p, { l2: l1a.stages[0] });
  w.document.querySelector('[data-deleg-scope="l1"]').click();
  const picks = w.document.querySelectorAll('.deleg-pick-l1');
  const ids = [...picks].map((x) => x.value);
  assert.ok(ids.includes(l1a.id), 'L1-0 selectable in picker');
  assert.ok(ids.includes(l1b.id), 'L1-1 selectable in picker');
  assert.ok(picks.length >= 2);
});

test('switching scope chip preserves manual point refinement preview', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l2 = w.NAV.stagesL1[0].stages[0];
  const tid = l2.tasks[0].id;
  w.RCNavTest.delegateModal(p, { taskIds: [tid], l2 });
  const names = w.document.querySelector('[data-testid="deleg-scope-picker-names"]');
  assert.match(names.innerHTML, /deleg-preview-names/);
  w.document.querySelector('[data-deleg-scope="l2"]').click();
  assert.match(names.innerHTML, /deleg-preview-names/);
  const create = w.document.querySelector('#deleg-create');
  assert.equal(create.disabled, false);
});

test('hierarchical picker: two L1 parents, exclude one child, clear disables create', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l1a = w.NAV.stagesL1[0];
  const l1b = w.NAV.stagesL1[1];
  w.RCNavTest.delegateModal(p, { wholeRepair: true });
  const mo = w.document.getElementById('modal');
  const pickL1 = (id, on) => {
    const inp = mo.querySelector(`.deleg-pick-l1[value="${id}"]`);
    assert.ok(inp, `l1 ${id}`);
    if (inp.checked !== on) {
      inp.checked = on;
      inp.dispatchEvent(new w.Event('change', { bubbles: true }));
    }
  };
  const countPreview = () => {
    const t = mo.querySelector('#deleg-scope-preview')?.textContent || '';
    const m = t.match(/В поручение:\s*(\d+)/);
    return m ? Number(m[1]) : 0;
  };
  mo.querySelector('#deleg-pick-clear').click();
  pickL1(l1a.id, true);
  pickL1(l1b.id, true);
  const n = countPreview();
  assert.ok(n > 3, 'multi-L1 selection has tasks');
  mo.querySelector('[data-deleg-scope="points"]').click();
  const child = mo.querySelector(`.deleg-pick-task[value="${l1a.stages[0].tasks[0].id}"]`);
  assert.ok(child);
  child.checked = false;
  child.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.ok(countPreview() < n, `preview count should drop after child uncheck (${countPreview()} < ${n})`);
  mo.querySelector('#deleg-pick-clear').click();
  assert.equal(countPreview(), 0);
  const createBtn = mo.querySelector('#deleg-create');
  assert.ok(createBtn?.disabled || createBtn?.hasAttribute('disabled'), 'clear should disable create');
});

test('delegate create uses exact task snapshot after refinement', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l2 = w.NAV.stagesL1[0].stages[0];
  const ids = l2.tasks.slice(0, 2).map((t) => t.id);
  w.RCNavTest.delegateModal(p, { taskIds: ids, l2 });
  const mo = w.document.getElementById('modal');
  mo.querySelector('#d-name').value = 'Иван';
  mo.querySelector('#deleg-create').click();
  const asn = D.ensureState(p).assignments.slice(-1)[0];
  assert.deepEqual([...asn.taskIds].sort(), [...ids].sort());
  assert.doesNotMatch(asn.scopeTitle || '', /весь этап/i);
});

test('delegation picker scoped meta contrast on soft card (modal only)', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /\.modal__box\.modal__box--deleg-report \.deleg-scope-pick[\s\S]*--deleg-pick-meta:/);
  assert.match(css, /\.deleg-scope-pick__select-all \.muted[\s\S]*--deleg-pick-meta/);
  assert.match(css, /\.deleg-scope-pick__parent b[\s\S]*--deleg-pick-title/);
});

test('deleg-create disabled keeps readable contrast (scoped, not global .btn)', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  const block = css.slice(
    css.indexOf('.modal__box.modal__box--deleg-report .modal__foot #deleg-create:disabled'),
    css.indexOf('.modal__box.modal__box--deleg-report .deleg-modal-body')
  );
  assert.match(block, /opacity:\s*1/);
  assert.match(block, /color:\s*var\(--ink\)/);
  assert.match(css, /\.modal__box\.modal__box--deleg-report \.modal__foot \.btn[\s\S]*min-height:\s*2\.75rem/);
});

test('delegLeafIds: explicit empty points never expands to project', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const empty = w.RCNavTest.delegLeafIds(p, { scopeKind: 'points', taskIds: [] });
  const all = w.RCNavTest.delegLeafIds(p, { scopeKind: 'project', taskIds: [] });
  assert.equal(empty.length, 0);
  assert.ok(all.length > empty.length, 'project scope still expands when not exact pick');
  const exact = w.RCNavTest.demoDelegScope(p, { scopeKind: 'points', taskIds: [], exactTaskPick: true, forAssign: true });
  assert.equal(exact.taskIds.length, 0);
});

test('picker draft does not leak across different opener contexts', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l2a = w.NAV.stagesL1[0].stages[0];
  const l2b = w.NAV.stagesL1[0].stages[1];
  assert.ok(l2b, 'second substage for contrast');
  const singleId = l2a.tasks[0].id;
  const allN = w.RCNavTest.delegSelectableAllProjectIds(p).length;
  const previewIn = (root) => Number(root.querySelector('[data-testid="deleg-scope-preview-count"]')?.textContent || '0');
  w.RCNavTest.delegateModal(p, { l2: l2a });
  let mo = w.document.getElementById('modal');
  mo.querySelector('#deleg-pick-clear').click();
  mo.querySelector('#deleg-pick-all').click();
  const dropId = l2a.tasks[0].id;
  const leaf = mo.querySelector(`.deleg-pick-task[value="${dropId}"]`);
  leaf.checked = false;
  leaf.dispatchEvent(new w.Event('change', { bubbles: true }));
  const wantN = allN - 1;
  assert.equal(previewIn(mo), wantN);
  mo.querySelector('[data-close]').click();
  w.RCNavTest.delegateModal(p, { taskIds: [singleId] });
  mo = w.document.getElementById('modal');
  assert.equal(previewIn(mo), 1, 'single-task opener must not restore L2 draft');
  mo.querySelector('[data-close]').click();
  w.RCNavTest.delegateModal(p, { l2: l2b });
  mo = w.document.getElementById('modal');
  const previewB = previewIn(mo);
  assert.notEqual(previewB, wantN, 'different L2 opener must not reuse prior refined count');
  assert.ok(previewB > 0, 'different L2 seeds its own substage scope');
  const sigA = w.RCNavTest.delegPickerOpenerSig(p, { l2: l2a });
  const sigTask = w.RCNavTest.delegPickerOpenerSig(p, { taskIds: [singleId] });
  const sigB = w.RCNavTest.delegPickerOpenerSig(p, { l2: l2b });
  assert.notEqual(sigA, sigTask);
  assert.notEqual(sigA, sigB);
});

test('task-detail delegate after cancelled L2 draft opens single-task scope', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l2 = w.NAV.stagesL1[0].stages[0];
  const taskId = l2.tasks[0].id;
  const allN = w.RCNavTest.delegSelectableAllProjectIds(p).length;
  w.RCNavTest.delegateModal(p, { l2 });
  const mo = w.document.getElementById('modal');
  mo.querySelector('#deleg-pick-clear').click();
  mo.querySelector('#deleg-pick-all').click();
  const leaf = mo.querySelector(`.deleg-pick-task[value="${taskId}"]`);
  leaf.checked = false;
  leaf.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.equal(Number(mo.querySelector('[data-testid="deleg-scope-preview-count"]')?.textContent), allN - 1);
  mo.querySelector('[data-close]').click();
  w.RCNavTest.taskDetailModal(p, taskId, null, null);
  const deleg = w.document.querySelector('#m-deleg');
  assert.ok(deleg, 'task detail delegate control');
  deleg.click();
  const mo2 = w.document.getElementById('modal');
  assert.equal(Number(mo2.querySelector('[data-testid="deleg-scope-preview-count"]')?.textContent), 1);
});

test('picker: view chips never mutate draft; explicit select-all and cancel/reopen', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l2 = w.NAV.stagesL1[0].stages[0];
  const allN = w.RCNavTest.delegSelectableAllProjectIds(p).length;
  w.RCNavTest.delegateModal(p, { l2 });
  const mo = w.document.getElementById('modal');
  assert.equal(mo.querySelector('#deleg-pick-all')?.dataset.delegPickAllWired, '1', 'select-all wired');
  const previewCount = () => Number(mo.querySelector('[data-testid="deleg-scope-preview-count"]')?.textContent || '0');
  const checkedLeaves = () => mo.querySelectorAll('.deleg-pick-task:checked').length;
  assert.ok(mo.querySelector('[data-testid="deleg-pick-select-all"]'));
  assert.doesNotMatch(mo.innerHTML, /data-deleg-scope="project"/);
  assert.match(mo.innerHTML, /Показать/);
  mo.querySelector('#deleg-pick-clear').click();
  assert.equal(previewCount(), 0, 'after clear');
  assert.ok(mo.querySelector('#deleg-create')?.disabled);
  mo.querySelector('#deleg-pick-all').click();
  assert.equal(previewCount(), allN, 'after select-all');
  assert.ok(mo.querySelector('#deleg-pick-all').checked, 'select-all tri-state checked when full');
  assert.match(mo.textContent, /Все доступные работы/);
  const dropId = l2.tasks[0].id;
  const leaf = mo.querySelector(`.deleg-pick-task[value="${dropId}"]`);
  assert.ok(leaf);
  leaf.checked = false;
  leaf.dispatchEvent(new w.Event('change', { bubbles: true }));
  const wantN = allN - 1;
  assert.equal(previewCount(), wantN, 'exclude one leaf');
  for (const kind of ['l2', 'l1', 'points']) {
    mo.querySelector(`[data-deleg-scope="${kind}"]`).click();
    assert.equal(previewCount(), wantN, `view ${kind} preserves pick count`);
  }
  mo.querySelector('[data-close]').click();
  w.RCNavTest.delegateModal(p, { l2 });
  const moRe = w.document.getElementById('modal');
  const reopened = Number(moRe.querySelector('[data-testid="deleg-scope-preview-count"]')?.textContent);
  assert.equal(reopened, wantN, `cancel/reopen keeps draft (got ${reopened}, want ${wantN})`);
  moRe.querySelector('#d-name').value = 'Иван';
  moRe.querySelector('#deleg-create').click();
  const asn = D.ensureState(p).assignments.slice(-1)[0];
  assert.equal(asn.taskIds.length, wantN, 'create uses exact refined snapshot');
  assert.doesNotMatch(asn.scopeTitle || '', /весь ремонт/i);
});

test('picker checkbox refocuses same task after toggle', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l2 = w.NAV.stagesL1[0].stages[0];
  w.RCNavTest.delegateModal(p, { l2 });
  const mo = w.document.getElementById('modal');
  const box = mo.querySelector('.deleg-pick-task');
  assert.ok(box);
  box.focus();
  const id = box.value;
  box.checked = !box.checked;
  box.dispatchEvent(new w.Event('change', { bubbles: true }));
  const again = mo.querySelector(`.deleg-pick-task[value="${id}"]`);
  assert.equal(w.document.activeElement, again, 'focus stays on toggled task checkbox');
});

test('delegate modal shows named preview and points chip enabled', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l2 = w.NAV.stagesL1[0].stages[0];
  w.RCNavTest.delegateModal(p, { l2 });
  const html = w.document.getElementById('modal').innerHTML;
  assert.match(html, /deleg-scope-pick__sum-main[\s\S]*deleg-scope-pick__sum-disclosure/);
  assert.match(html, /data-deleg-scope="points"/);
  assert.doesNotMatch(html, /data-deleg-scope="points" disabled/);
  assert.doesNotMatch(html, /листов/);
  assert.match(html, /пункт/);
  assert.match(html, /<details class="deleg-scope-pick-wrap[^"]*" open/);
  assert.match(html, /data-testid="deleg-pick-summary"/);
  assert.match(html, /Выбрать пункты/);
  const pointsBtn = w.document.querySelector('[data-deleg-scope="points"]');
  pointsBtn.click();
  assert.match(w.document.getElementById('modal').innerHTML, /deleg-preview-names/);
  const checked = w.document.querySelectorAll('.deleg-pick-task:checked').length;
  assert.ok(checked > 0, 'points mode seeds current substage checklist');
  assert.doesNotMatch(w.document.getElementById('modal').innerHTML, /Уточнить выбор/);
  assert.match(w.document.getElementById('modal').innerHTML, /Новые пункты можно будет поручить отдельно/);
});

test('assignment detail simulate report opens wired report modal', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l2 = w.NAV.stagesL1[0].stages[0];
  const ctx = w.RCNavTest.demoDelegScope(p, { l2 });
  const r = D.startAssignment(p, ctx, 'Иван', [ctx.taskIds[0]]);
  w.RCNavTest.demoAssignmentDetailModal(p, r.assignmentId, null);
  const sim = w.document.querySelector('[data-n="demo-sim-report"]');
  assert.ok(sim, 'simulate control present');
  sim.click();
  const root = w.document.getElementById('modal').innerHTML;
  assert.match(root, /id="demo-rpt-send"/);
  assert.match(root, /Отчёт исполнителя/);
});

test('toolbar delegate create then simulate report from assignment detail', () => {
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l2 = w.NAV.stagesL1[0].stages[0];
  w.RCNavTest.delegateModal(p, { l2 });
  w.document.querySelector('#d-name').value = 'Иван';
  w.document.querySelector('#deleg-create').click();
  const sim = w.document.querySelector('[data-n="demo-sim-report"]');
  assert.ok(sim, 'detail opens after create');
  sim.click();
  assert.match(w.document.getElementById('modal').innerHTML, /id="demo-rpt-send"/);
});

test('withdraw rejects wrong project at model and confirm click', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const loc = w.RCNavTest.defaultLocality();
  const p1 = w.RCNav.newProject({ objectType: 'apartment-new', locality: loc, name: 'P1' });
  const p2 = w.RCNav.newProject({ objectType: 'apartment-new', locality: loc, name: 'P2' });
  assert.notEqual(p1.id, p2.id);
  w.RC.state.activeProjectId = p1.id;
  const ctx = w.RCNavTest.demoDelegScope(p1, { l2: w.NAV.stagesL1[0].stages[0] });
  const r = D.startAssignment(p1, ctx, 'Иван', [ctx.taskIds[0]]);
  const ctxAsn = D.openCtxFromAssignment(p1, D.assignmentById(D.ensureState(p1), r.assignmentId));
  const modelBlock = D.withdrawAssignment(p2, r.assignmentId, ctxAsn);
  assert.equal(modelBlock.ok, false);
  assert.equal(modelBlock.reason, 'project');
  w.RCNavTest.demoAssignmentDetailModal(p1, r.assignmentId, null);
  w.document.querySelector('#demo-withdraw-ask').click();
  assert.ok(w.document.querySelector('#demo-withdraw-ok'), 'confirm modal open');
  w.RC.state.activeProjectId = p2.id;
  assert.equal(w.RC.activeProject().id, p2.id);
  w.document.querySelector('#demo-withdraw-ok').click();
  assert.match(String(w._lastToast || ''), /Проект изменился|Нельзя снять|недоступно/i);
  w.RC.state.activeProjectId = p1.id;
  assert.equal(D.assignmentById(D.ensureState(p1), r.assignmentId).status, 'active');
});

test('scoped banner skips unrelated substage pending report', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const l1 = w.NAV.stagesL1[0];
  const ctxA = w.RCNavTest.demoDelegScope(p, { l2: l1.stages[0] });
  const ctxB = w.RCNavTest.demoDelegScope(p, { l2: l1.stages[1] });
  const idA = ctxA.taskIds[0];
  const rAsn = D.startAssignment(p, ctxA, 'Иван', [idA]);
  D.simulateReport(p, { ...ctxA, assignmentId: rAsn.assignmentId }, { taskIds: [idA], comment: '' });
  const bannerB = D.scopedDelegationBanner(p, ctxB);
  assert.doesNotMatch(bannerB, /Проверить результат/);
});

const HIT_PAD = 44;
const HIT_PROBE = [
  [-20, 0],
  [20, 0],
  [0, -20],
  [0, 20],
  [-20, -20],
  [20, -20],
  [-20, 20],
  [20, 20],
];
function liteHitTargetAt(el, padW, padH, x, y) {
  const r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const hit = { left: cx - padW / 2, top: cy - padH / 2, right: cx + padW / 2, bottom: cy + padH / 2 };
  if (x < hit.left || x > hit.right || y < hit.top || y > hit.bottom) return null;
  return el;
}
function mockRect(el, left, top, width, height) {
  el.getBoundingClientRect = () => ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON() {},
  });
}

test('lite compact: 26px visual, 44px centered hit pad on box and more', () => {
  const css = fs.readFileSync(path.join(protoDir, 'style.css'), 'utf8');
  assert.match(css, /\.tasks--big \.task__box\s*\{[^}]*width:\s*26px[^}]*height:\s*26px/s);
  assert.match(css, /\.tasks--big \.task__box::before[\s\S]*width:\s*2\.75rem[\s\S]*height:\s*2\.75rem/);
  assert.match(css, /\.tasks--big \.task__more::before[\s\S]*width:\s*2\.75rem[\s\S]*height:\s*2\.75rem/);
  const w = loadHarness();
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l2 = w.NAV.stagesL1[0].stages[0];
  p.introSeen = { [w.NAV.stagesL1[0].id]: true };
  w.RCNavTest.setNavView({ liteL2: l2.id });
  w.RC.renderApp();
  const box = w.document.querySelector('.tasks--big .task__box');
  const more = w.document.querySelector('.tasks--big .task__more');
  assert.ok(box && more);
  mockRect(box, 40, 120, 26, 26);
  mockRect(more, 300, 120, 32, 32);
  for (const [dx, dy] of HIT_PROBE) {
    const br = box.getBoundingClientRect();
    const bx = br.left + br.width / 2 + dx;
    const by = br.top + br.height / 2 + dy;
    assert.equal(liteHitTargetAt(box, HIT_PAD, HIT_PAD, bx, by), box, `box hit probe ${dx},${dy}`);
    const mr = more.getBoundingClientRect();
    const mx = mr.left + mr.width / 2 + dx;
    const my = mr.top + mr.height / 2 + dy;
    assert.equal(liteHitTargetAt(more, HIT_PAD, HIT_PAD, mx, my), more, `more hit probe ${dx},${dy}`);
  }
});

test('own lite task checkbox toggles; more opens detail (delegated unchanged)', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l1 = w.NAV.stagesL1[0];
  const l2 = l1.stages[0];
  const ctx = w.RCNavTest.demoDelegScope(p, { l2 });
  const delegatedId = ctx.taskIds[0];
  const ownId = ctx.taskIds[1];
  D.startAssignment(p, ctx, 'Иван', [delegatedId]);
  p.introSeen = { [l1.id]: true };
  w.RCNavTest.setNavView({ liteL2: l2.id });
  w.RC.renderApp();
  const ownBox = w.document.querySelector(`#lite-task-${ownId} .task__box`);
  assert.equal(ownBox.getAttribute('aria-disabled'), 'false');
  w.RCNavTest.onClick({ target: ownBox, preventDefault() {} });
  assert.equal(p.completedTasks.has(ownId), true);
  const more = w.document.querySelector(`#lite-task-${ownId} .task__more`);
  w.RCNavTest.onClick({ target: more, preventDefault() {} });
  assert.match(w.document.getElementById('modal').innerHTML, /Подробнее|задач/i);
  const blocked = w.document.querySelector(`#lite-task-${delegatedId} .task__box`);
  w.RCNavTest.onClick({ target: blocked, preventDefault() {} });
  assert.equal(p.completedTasks.has(delegatedId), false);
});

test('delegated lite checkbox has aria-disabled and click does not complete', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  w.RC.state.activeProjectId = p.id;
  const l1 = w.NAV.stagesL1[0];
  const l2 = l1.stages[0];
  const ctx = w.RCNavTest.demoDelegScope(p, { l2 });
  const id = ctx.taskIds[0];
  D.startAssignment(p, ctx, 'Иван', [id]);
  p.introSeen = { [l1.id]: true };
  w.RCNavTest.setNavView({ liteL2: l2.id });
  const html = w.RCNavTest.pageLite(p);
  assert.match(html, /aria-disabled="true"/);
  assert.match(html, /Поручено исполнителю — отметка недоступна/);
  assert.match(html, /aria-disabled="false"/);
  w.RC.renderApp();
  w.document.dispatchEvent(new w.CustomEvent('rc:rendered', { detail: { path: '/navigator' } }));
  const box = w.document.querySelector(`#lite-task-${id} .task__box`);
  assert.ok(box);
  assert.equal(box.getAttribute('aria-disabled'), 'true');
  w.RCNavTest.onClick({ target: box, preventDefault() {} });
  assert.equal(p.completedTasks.has(id), false);
  box.dispatchEvent(new w.KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
  assert.equal(p.completedTasks.has(id), false);
});

test('returned work shows rework on task line and assignment detail', () => {
  const w = loadHarness();
  const D = w.RCNavDelegationDemo;
  const p = w.RCNav.newProject({ objectType: 'apartment-new', locality: w.RCNavTest.defaultLocality() });
  const ctx = w.RCNavTest.demoDelegScope(p, { l2: w.NAV.stagesL1[0].stages[0] });
  const id = ctx.taskIds[0];
  const rAsn = D.startAssignment(p, ctx, 'Иван', [id]);
  const rRep = D.simulateReport(p, { ...ctx, assignmentId: rAsn.assignmentId }, { taskIds: [id], comment: '' });
  D.returnReport(p, rRep.report.id, 'Переделать угол');
  assert.match(D.taskAttributionLine(p, id), /На доработке/);
  assert.match(D.taskAttributionLine(p, id), /Переделать угол/);
  w.RCNavTest.demoAssignmentDetailModal(p, rAsn.assignmentId, null);
  assert.match(w.document.getElementById('modal').innerHTML, /demo-assign-return-note/);
  assert.match(w.document.getElementById('modal').innerHTML, /На доработке:/);
  assert.match(w.document.getElementById('modal').innerHTML, /Переделать угол/);
  const r2 = D.simulateReport(p, { ...ctx, assignmentId: rAsn.assignmentId }, { taskIds: [id], comment: 'Исправлено' });
  D.acceptReport(p, r2.report.id);
  w.RCNavTest.demoAssignmentDetailModal(p, rAsn.assignmentId, null);
  assert.match(w.document.getElementById('modal').innerHTML, /Предыдущее замечание:/);
});

console.log(`\n${passed} passed`);
if (process.exitCode) process.exit(process.exitCode);
