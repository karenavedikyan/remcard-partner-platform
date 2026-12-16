/* Режим мастера: калькулятор сайта внутри кабинета партнёра.
   Здесь общий диалог «Своя позиция» и связь с кабинетом: калькулятор сообщает итог («Расчёт») и своё состояние,
   кабинет показывает виды «Клиенту / Закупка / Монтажникам / Прибыль» и кнопки «Клиенту», «Коллеге», «В проект». */
(function () {
  'use strict';
  const RC = window.RC, { esc, icon, qs, qsa, modal, modalHead, closeModal, toast, uid, fmt, state } = RC;
  const HUB = !!(window.RC_HUB && window.RC_HUB.on);

  /* Одна форма своей позиции для всех калькуляторов. */
  function ownLineModal(onAdd, { keep = false, stages = null } = {}) {
    modal(`${modalHead('Своя позиция', 'Цену и количество можно поправить в смете')}
      <div class="mc-fields"><label class="mc-f mc-f--span"><span>Название</span><input id="ms-n-name" placeholder="Например, Вынос мусора"></label>
      ${stages ? `<label class="mc-f mc-f--span"><span>Этап</span><select id="ms-n-stage">${stages.map((x) => `<option value="${esc(x.id)}">${esc(x.title)}</option>`).join('')}</select></label>` : ''}
      <label class="mc-f"><span>Тип</span><select id="ms-n-type"><option value="m">Материал</option><option value="w">Работа</option></select></label>
      <label class="mc-f"><span>Единица</span><select id="ms-n-unit"><option>шт</option><option>м²</option><option>м</option><option>компл</option></select></label>
      <label class="mc-f"><span>Количество</span><input id="ms-n-qty" type="number" value="1" min="0" step="0.1"></label>
      <label class="mc-f"><span>Цена за единицу, ₽</span><input id="ms-n-price" type="number" value="0" min="0" step="10"></label></div>
      ${keep ? '<label class="cl-keep"><input type="checkbox" id="ms-n-keep" checked> Запомнить в моём прайсе</label>' : ''}
      <button type="button" class="btn btn--primary" id="ms-n-ok" style="margin-top:.8rem">Добавить в смету</button>`, { onOpen: () => {
      qs('#ms-n-ok').onclick = () => {
        const name = qs('#ms-n-name').value.trim(); if (!name) { toast('Введите название'); return; }
        const e = { id: 'x' + uid(), name, unit: qs('#ms-n-unit').value, qty: +qs('#ms-n-qty').value || 1, price: +qs('#ms-n-price').value || 0, work: qs('#ms-n-type').value === 'w' };
        const sg = qs('#ms-n-stage'); if (sg) e.stage = sg.value;
        const k = qs('#ms-n-keep'); closeModal(); onAdd(e, !!(k && k.checked));
      };
    } });
  }
  window.RCMaster = { on: HUB, ownLineModal };
  if (!HUB) return;

  /* ---------- связь с кабинетом ---------- */
  const post = (m) => { try { window.parent.postMessage(Object.assign({ rcHub: 1 }, m), '*'); } catch (e) { /* нет родителя */ } };
  const idOf = (path) => { if (path === '/calc' || path === '/estimate') return 'all'; if (path === '/calc/materials') return 'index'; const m = path.match(/^\/calc\/materials\/([\w-]+)$/); return m ? m[1] : ''; };
  const allowed = (path) => !!idOf(path);
  const hashPath = (h) => String(h || '').replace(/^#/, '').split('?')[0] || '/';

  /* «Весь ремонт»: свои пункты привязаны к этапу и входят в сумму этого этапа. */
  let ownAll = [];
  const ownRow = (o) => ({ k: (o.work ? 'xw_' : 'xm_') + o.stage, n: o.name, qty: o.qty, unit: o.unit, price: o.price, sum: Math.round(o.qty * o.price) });
  const ownSum = (list) => list.reduce((a, o) => a + Math.round(o.qty * o.price), 0);
  function estimateSummary() {
    const r = state.estimate; if (!r || !r.input) return null;
    const i = r.input, yard = i.objectType === 'yard';
    const lines = r.breakdown.map((b) => ({ k: 'm_' + b.id, n: b.title, qty: 1, unit: 'этап', price: b.material, sum: b.material })).concat(ownAll.filter((o) => !o.work).map(ownRow));
    const works = r.breakdown.map((b) => ({ k: 'w_' + b.id, n: b.title, qty: 1, unit: 'этап', price: b.work, sum: b.work })).concat(ownAll.filter((o) => o.work).map(ownRow));
    const mat = lines.reduce((s, l) => s + l.sum, 0), work = works.reduce((s, l) => s + l.sum, 0);
    return { calcId: 'all', title: 'Весь ремонт', meta: yard ? `${fmt(r.plot)} сот.` : `${fmt(i.area)} м² · ${r.breakdown.length} этапов`, total: mat + work, mat, work, lines, works, days: `${r.dmin}–${r.dmax} дн.` };
  }
  function snapshot() {
    const path = RC.parseHash().path, id = idOf(path);
    if (id === 'ceiling' && window.RCCeilingCalc) return { calcId: id, summary: window.RCCeilingCalc.hub.summary(), state: window.RCCeilingCalc.hub.get() };
    if (id === 'all') return { calcId: id, summary: path === '/estimate' ? estimateSummary() : null, state: { input: state.estimateInput, step: state.calcStep, done: path === '/estimate' && !!state.estimate, own: ownAll } };
    if (id && id !== 'index' && window.RCMatCalc && window.RCMatCalc.calc(id)) return { calcId: id, title: window.RCMatCalc.calc(id).title, summary: window.RCMatCalc.hub.summary(id), state: window.RCMatCalc.hub.get(id) };
    return { calcId: id, summary: null, state: null };
  }
  function restore(id, st) {
    if (!st) return;
    try {
      if (id === 'ceiling') window.RCCeilingCalc.hub.set(st);
      else if (id === 'all') { ownAll = Array.isArray(st.own) ? st.own.slice() : []; if (st.input) state.estimateInput = JSON.parse(JSON.stringify(st.input)); state.calcStep = st.step || 1; state.estimate = st.done && st.input && st.input.objectType ? window.RCCalc.calculateEstimate(state.estimateInput) : null; }
      else window.RCMatCalc.hub.set(id, st);
    } catch (e) { /* повреждённое состояние: открываем расчёт с начала */ }
  }
  const hashFor = (id, st) => (id === 'all' ? (st && st.done ? '#/estimate' : '#/calc') : id === 'index' ? '#/calc/materials' : `#/calc/materials/${id}`);

  let lastPath = null, lastOk = '#/calc/materials';
  document.addEventListener('rc:rendered', (e) => {
    const path = e.detail.path;
    if (!allowed(path) || !document.documentElement.hasAttribute('data-hub-ready')) return;
    lastOk = location.hash || lastOk;
    /* В кабинете не нужны клиентские блоки результата «Весь ремонт»: рассрочка и переходы на сайт. */
    if (path === '/estimate') { const f = qs('[data-fin]'); if (f && f.closest('.card')) f.closest('.card').hidden = true; ownCard(); }
    const nav = path !== lastPath; lastPath = path;
    post(Object.assign({ type: 'render', nav }, snapshot()));
  });
  /* Карточка «Свои пункты» под строками стоимости результата «Весь ремонт»: добавить, посмотреть, убрать. */
  function ownCard() {
    const r = state.estimate; if (!r || !r.breakdown) return;
    let box = qs('#ms-own'); if (!box) { const rows = qs('.est-grid .card .rows'); const host = rows && rows.closest('.card'); if (!host) return; box = document.createElement('div'); box.className = 'card'; box.id = 'ms-own'; box.dataset.testid = 'ms-own'; host.after(box); }
    const title = (id) => (r.breakdown.find((b) => b.id === id) || {}).title || '';
    box.innerHTML = `<div class="row" style="justify-content:space-between;align-items:center;gap:.75rem"><h4>Свои пункты${ownAll.length ? ` · +${fmt(ownSum(ownAll))} ₽` : ''}</h4><button type="button" class="btn btn--ghost btn--sm cl-addbtn" id="ms-add" data-testid="ms-add">${icon('plus')} Добавить позицию</button></div>
      ${ownAll.length ? `<div class="rows" style="margin-top:.75rem">${ownAll.map((o) => `<div><span>${esc(o.name)} <span class="xs muted">· ${esc(title(o.stage))} · ${fmt(o.qty)} ${esc(o.unit)}</span></span><b>${fmt(Math.round(o.qty * o.price))} ₽ <button type="button" class="btn btn--ghost btn--sm btn--icon" data-ms-del="${esc(o.id)}" aria-label="Убрать">${icon('x')}</button></b></div>`).join('')}</div>` : `<p class="small" style="margin-top:.5rem">Добавьте то, чего нет в расчёте: пункт попадёт в выбранный этап и в его сумму.</p>`}`;
    qs('#ms-add', box).onclick = () => ownLineModal((e) => { ownAll.push(e); ownCard(); later(); }, { stages: r.breakdown });
    qsa('[data-ms-del]', box).forEach((b) => { b.onclick = () => { ownAll = ownAll.filter((o) => o.id !== b.dataset.msDel); ownCard(); later(); }; });
  }
  /* Поля меняют итог без перерисовки страницы: кабинет получает свежий «Расчёт» после каждого изменения. */
  let tick = 0;
  const later = () => { clearTimeout(tick); tick = setTimeout(() => { const path = RC.parseHash().path; if (allowed(path) && document.documentElement.hasAttribute('data-hub-ready')) post(Object.assign({ type: 'render', nav: false }, snapshot())); }, 120); };
  ['input', 'change', 'click'].forEach((t) => document.addEventListener(t, later));
  /* Переходы наружу (каталог, навигатор, кабинет) в режиме мастера не открываются: расчёт остаётся в кабинете. */
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    const pick = a.getAttribute('data-hub-pick'); if (pick) { e.preventDefault(); post({ type: 'pick', calcId: pick }); return; }
    const h = a.getAttribute('href') || '';
    if (h === '#') return;
    if (h.charAt(0) === '#' && allowed(hashPath(h))) return;
    e.preventDefault(); toast('Этот раздел открывается на сайте для клиентов');
  }, true);
  window.addEventListener('hashchange', () => { if (!allowed(RC.parseHash().path)) location.hash = lastOk; });

  window.addEventListener('message', (e) => {
    const m = e.data; if (!m || m.rcHubCmd == null) return;
    if (m.rcHubCmd === 'viewport') { const s = document.documentElement.style; s.setProperty('--hub-top', Math.max(0, m.top) + 'px'); s.setProperty('--hub-h', Math.max(240, m.h) + 'px'); return; }
    if (m.rcHubCmd === 'theme') { if (RC.theme() !== m.theme) RC.setTheme(m.theme); return; }
    if (m.rcHubCmd === 'open') {
      closeModal();
      restore(m.calcId, m.state);
      const h = hashFor(m.calcId, m.state);
      document.documentElement.setAttribute('data-hub-ready', '1');
      if (location.hash === h) RC.renderApp(); else location.hash = h;
    }
  });
  const size = () => { const a = qs('#app'); if (a) post({ type: 'size', h: Math.ceil(a.getBoundingClientRect().height) }); };
  window.addEventListener('DOMContentLoaded', () => {
    if (window.ResizeObserver) new ResizeObserver(size).observe(qs('#app'));
    setTimeout(size, 0);
    post({ type: 'ready', app: 'client' });
  });
})();
