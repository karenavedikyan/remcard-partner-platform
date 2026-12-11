/* Общий выбор «Ремонт под ключ / отдельные виды работ».
   Один и тот же блок стоит в регистрации специалиста (шаг «Чем вы занимаетесь?») и в профиле («Как вы работаете»). */
import "../work-mode-core.js";
import { addDirection } from "./direction-options.js";
export const WM = globalThis.RCWorkMode;
const escDefault = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const label = (dictionary, id) => dictionary.services.find((x) => x.id === id)?.label || "";
export const emptyWorkMode = () => ({ turnkey: false, kinds: [], kindsOpen: false, q: "", own: "", ownError: "" });
export const workModeFrom = (ids) => ({ ...emptyWorkMode(), ...WM.toMode(ids), kindsOpen: WM.kinds(ids).length > 0 });
export const workModeIds = (m) => WM.fromMode({ turnkey: m.turnkey, kinds: workModeKindsOn(m) ? m.kinds : [] });
export const workModeKindsOn = (m) => m.kindsOpen ?? m.kinds.length > 0;
export const workModeValid = (m) => (m.turnkey || workModeKindsOn(m)) && (!workModeKindsOn(m) || m.kinds.length > 0);
export const workModeError = (m) => (workModeValid(m) ? "" : workModeKindsOn(m) ? "Отметьте хотя бы один вид работ." : "Выберите хотя бы один вариант.");
export function workModeSummary(ids, dictionary, max = 3) { return WM.describe(ids, (id) => label(dictionary, id), max); }
export function workModeHome(m) { return workModeKindsOn(m) && m.kinds.length ? "календарь заказов" : "проекты и дела на сегодня"; }
const kindsLabel = (m) => (m.turnkey ? "На какие работы берёте отдельные заказы?" : "Что именно? Можно несколько");
const kindsList = (dictionary) => dictionary.services.filter((x) => x.id !== WM.TURNKEY);
const kindShown = (m, x) => { const q = (m.q || "").trim().toLocaleLowerCase("ru"); return !q || x.label.toLocaleLowerCase("ru").includes(q) || m.kinds.includes(x.id); };
const chipHtml = (m, x, esc) => `<label class="wm-chip" data-wm-chip="${esc(x.id)}" ${kindShown(m, x) ? "" : "hidden"}><input type="checkbox" data-wm="kind" value="${esc(x.id)}" ${m.kinds.includes(x.id) ? "checked" : ""}><span>${esc(x.label)}</span></label>`;
const resultHtml = (m, dictionary, esc) => { const sum = workModeSummary(workModeIds(m), dictionary, 4); return sum.has ? `<p class="wm-label">Так вас увидят в каталоге клиенты и партнёры</p><strong>${esc(sum.short)}</strong>${sum.extra ? `<span>${esc(sum.extra)}</span>` : ""}<small>Главная в кабинете: ${workModeHome(m)}.</small>` : ""; };
const fold = (name, open, inner) => `<div class="wm-fold" data-wm-fold="${name}" ${open ? "data-open" : "inert"}><div class="wm-fold-in">${inner}</div></div>`;
/* Все части блока есть в разметке всегда: при выборе они плавно раскрываются и сворачиваются (workModeSync),
   экран не перерисовывается и не прыгает. */
export function workModePickerHtml({ mode: m, dictionary, esc = escDefault, showError = false, tid = "wm" }) {
  const kindsOn = workModeKindsOn(m);
  const all = kindsList(dictionary);
  const works = WM.WORKS.map((id) => label(dictionary, id)).filter(Boolean);
  const stages = WM.STAGES.map((id) => dictionary.stages.find((x) => x.id === id)?.label).filter(Boolean);
  const result = resultHtml(m, dictionary, esc);
  const err = showError ? workModeError(m) : "";
  return `<div class="wm" data-testid="${tid}-picker">
    <label class="wm-opt ${m.turnkey ? "is-on" : ""}" data-wm-opt="turnkey"><input type="checkbox" data-wm="turnkey" data-testid="${tid}-turnkey" ${m.turnkey ? "checked" : ""}><span><strong>Ремонт под ключ — от А до Я</strong><small>Веду объект целиком. Все ремонтные работы и этапы отметим за вас.</small></span></label>
    ${fold("auto", m.turnkey, `<div class="wm-auto" data-testid="${tid}-auto"><p class="wm-label">Отмечено автоматически: ${works.length} работ и ${stages.length} этапов</p><details class="wm-details"><summary>Что входит</summary><div class="wm-tags">${works.map((w) => `<span>${esc(w)}</span>`).join("")}</div><p class="wm-small">Этапы: ${esc(stages.join(", "))}.</p></details><p class="wm-small">Вас найдут по любой из этих работ и на любом этапе. Отмечать их по одной не нужно.</p></div>`)}
    <label class="wm-opt ${kindsOn ? "is-on" : ""}" data-wm-opt="kinds"><input type="checkbox" data-wm="kindsOn" data-testid="${tid}-kinds" ${kindsOn ? "checked" : ""}><span><strong>Отдельные виды работ</strong><small>Делаю свою часть: например, ставлю двери. Один вид или несколько.</small></span></label>
    ${fold("kinds", kindsOn, `<div class="wm-kinds" data-testid="${tid}-list"><div class="wm-kinds-head"><p class="wm-label" data-wm-el="kinds-label">${kindsLabel(m)}</p><input type="search" class="wm-search" data-wm="search" value="${esc(m.q || "")}" placeholder="Найти: двери, плитка…" aria-label="Найти вид работ"></div>
      <div class="wm-chips" data-wm-el="chips">${all.map((x) => chipHtml(m, x, esc)).join("")}</div><p class="wm-small" data-wm-el="none" ${all.some((x) => kindShown(m, x)) ? "hidden" : ""}>Ничего не найдено. Добавьте свой вариант ниже.</p>
      <div class="wm-own"><input type="text" maxlength="80" data-wm="own" value="${esc(m.own || "")}" placeholder="Свой вариант: например, монтаж перегородок" aria-label="Свой вариант вида работ"><button type="button" class="btn" data-wm="own-add" data-testid="${tid}-own-add">Добавить</button></div><p class="field-error" role="alert" data-wm-el="own-error">${esc(m.ownError || "")}</p></div>`)}
    ${fold("result", !!result, `<div class="wm-result" data-testid="${tid}-preview" data-wm-el="result" aria-live="polite">${result}</div>`)}
    <p class="field-error wm-error" role="alert" data-wm-el="error" data-testid="${tid}-error">${esc(err)}</p>
  </div>`;
}
/* Когда часть экрана сворачивается, страница становится короче и браузер сдвигает прокрутку.
   Держим высоту экрана ровно настолько, чтобы элемент под пальцем остался на месте. */
export function holdPageHeight(el) {
  const hold = el?.closest?.(".or-page, main");
  if (!hold) return;
  const slack = Math.max(0, document.documentElement.scrollHeight - (window.scrollY + window.innerHeight));
  hold.style.alignContent = "start";
  hold.style.minHeight = `${Math.max(0, hold.getBoundingClientRect().height - slack)}px`;
}
/* Обновляет уже нарисованный блок под текущий выбор, не перерисовывая экран: поэтому прокрутка и фокус остаются на месте. */
export function workModeSync(root, { mode: m, dictionary, esc = escDefault, showError = false }) {
  const box = root?.matches?.(".wm") ? root : root?.querySelector?.(".wm");
  if (!box) return false;
  holdPageHeight(box);
  const el = (name) => box.querySelector(`[data-wm-el="${name}"]`);
  const setFold = (name, open) => { const f = box.querySelector(`[data-wm-fold="${name}"]`); if (!f) return; f.toggleAttribute("data-open", open); f.toggleAttribute("inert", !open); };
  const kindsOn = workModeKindsOn(m);
  const set = (name, checked) => { const o = box.querySelector(`[data-wm-opt="${name}"]`); if (!o) return; o.classList.toggle("is-on", checked); const i = o.querySelector("input"); if (i.checked !== checked) i.checked = checked; };
  set("turnkey", !!m.turnkey); set("kinds", kindsOn);
  setFold("auto", !!m.turnkey); setFold("kinds", kindsOn);
  el("kinds-label").textContent = kindsLabel(m);
  const chips = el("chips"), all = kindsList(dictionary);
  for (const x of all) if (!chips.querySelector(`[data-wm-chip="${CSS.escape(x.id)}"]`)) chips.insertAdjacentHTML("beforeend", chipHtml(m, x, esc));
  let shown = 0;
  for (const x of all) { const c = chips.querySelector(`[data-wm-chip="${CSS.escape(x.id)}"]`), on = m.kinds.includes(x.id), vis = kindShown(m, x); c.hidden = !vis; if (vis) shown += 1; const i = c.querySelector("input"); if (i.checked !== on) i.checked = on; }
  el("none").hidden = shown > 0;
  const search = box.querySelector('[data-wm="search"]'), own = box.querySelector('[data-wm="own"]');
  if (search.value !== (m.q || "")) search.value = m.q || "";
  if (own.value !== (m.own || "")) own.value = m.own || "";
  el("own-error").textContent = m.ownError || "";
  const result = resultHtml(m, dictionary, esc);
  if (result) el("result").innerHTML = result;
  setFold("result", !!result);
  el("error").textContent = showError ? workModeError(m) : "";
  return true;
}
/* Применяет действие пользователя к черновику выбора. Возвращает true, если экран нужно перерисовать. */
export function workModeChange(m, el, dictionary) {
  const k = el?.dataset?.wm;
  if (!k) return false;
  if (k === "turnkey") { m.turnkey = el.checked; return true; }
  if (k === "kindsOn") { m.kindsOpen = el.checked; if (!el.checked) { m.q = ""; m.own = ""; m.ownError = ""; } return true; }
  if (k === "kind") { m.kinds = el.checked ? [...new Set([...m.kinds, el.value])] : m.kinds.filter((x) => x !== el.value); return true; }
  if (k === "search") { m.q = el.value; return true; }
  if (k === "own") { m.own = el.value; return false; }
  if (k === "own-add") {
    const res = addDirection(dictionary, "services", m.own);
    if (res.error) { m.ownError = res.error; return true; }
    m.kinds = [...new Set([...m.kinds, res.item.id])]; m.own = ""; m.ownError = ""; m.q = ""; return true;
  }
  return false;
}
