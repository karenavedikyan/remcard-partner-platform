/* Общий выбор «Чем вы занимаетесь?»: «Путь ремонта» (согласовано 13.12.2026).
   Один и тот же блок стоит в регистрации специалиста (шаг «Чем вы занимаетесь?») и в профиле («Как вы работаете»).
   Рисует общий компонент role-map.js по справочнику roles-data.js. В профиле хранится прежний формат:
   услуга «Ремонт под ключ» (специальность «Прораб») и отдельные виды работ. Пункты прежнего списка остаются:
   если специальность им соответствует (RCRoles.service) — пишется прежний пункт, иначе новый пункт r-NN.
   Своя специальность = «свой вариант» (direction-options.js): сразу в профиле, «на проверке», заявка администратору. */
import "../work-mode-core.js";
import "../roles-data.js?v=4m";
import "../role-map.js?v=10m";
import { addDirection, isOwnPending, OWN_PENDING, OWN_ADDED_NOTE } from "./direction-options.js";
export const WM = globalThis.RCWorkMode;
const R = () => globalThis.RCRoles, MAP = () => globalThis.RCRoleMap;
const FOREMAN = 7;
const escDefault = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const label = (dictionary, id) => dictionary.services.find((x) => x.id === id)?.label || "";
export const emptyWorkMode = () => ({ turnkey: false, kinds: [], kindsOpen: false });
export const workModeFrom = (ids) => ({ ...emptyWorkMode(), ...WM.toMode(ids), kindsOpen: WM.kinds(ids).length > 0 });
export const workModeIds = (m) => WM.fromMode({ turnkey: m.turnkey, kinds: m.kinds });
export const workModeKindsOn = (m) => m.kinds.length > 0;
export const workModeValid = (m) => m.turnkey || m.kinds.length > 0;
export const workModeError = (m) => (workModeValid(m) ? "" : "Выберите хотя бы одну специальность.");
export function workModeSummary(ids, dictionary, max = 3) { return WM.describe(ids, (id) => label(dictionary, id), max); }
export function workModeHome(m) { return m.kinds.length ? "календарь заказов" : "проекты и дела на сегодня"; }

/* Специальность ↔ пункт профиля. */
const roleServiceId = (role) => R().service[role] || `r-${role}`;
const serviceRole = (id) => { const hit = Object.keys(R().service).find((r) => R().service[r] === id); if (hit) return +hit; const m = /^r-(\d+)$/.exec(id); return m && R().roles[+m[1]] ? +m[1] : null; };
function ensureService(dictionary, role) {
  const id = roleServiceId(role);
  if (!dictionary.services.some((x) => x.id === id)) dictionary.services.push({ id, label: R().roles[role][0], role });
  return id;
}
/* Профиль → что отмечено на пути: специальности, свои варианты, пункты прежнего списка без пары на пути. */
function pathInit(m, dictionary) {
  const selected = m.turnkey ? [FOREMAN] : [], own = [], extra = [];
  for (const id of m.kinds) {
    const role = serviceRole(id), item = dictionary.services.find((x) => x.id === id);
    if (role != null) selected.push(role);
    else if (item?.custom) own.push({ name: item.label, stage: item.stage ?? "", pending: isOwnPending(item) });
    else if (item) extra.push({ id, label: item.label });
  }
  return { selected, own, extra };
}
/* Путь → профиль. Возвращает true, если свой вариант совпал с пунктом списка и путь нужно пересобрать. */
function pathApply(m, st, dictionary) {
  const ids = []; let resync = false;
  for (const role of st.roles) if (role !== FOREMAN) ids.push(ensureService(dictionary, role));
  ids.push(...st.extra);
  for (const o of st.ownItems) {
    const res = addDirection(dictionary, "services", o.name);
    if (!res.item) continue;
    if (res.created && o.stage !== "") res.item.stage = o.stage;
    if (!res.item.custom) resync = true;
    ids.push(res.item.id);
  }
  m.turnkey = st.roles.includes(FOREMAN); m.kinds = [...new Set(ids)]; m.kindsOpen = m.kinds.length > 0;
  return resync;
}

/* Магазин и компания: товары и услуги на том же пути. dirs = { products: [коды], services: [коды] }.
   Товары — коды справочника товаров (RCRoles.goods), услуги — те же специальности, что у специалиста. */
function dirsInit(dirs, dictionary) {
  const selected = [], goods = [], own = [], extra = [];
  for (const id of dirs.services || []) {
    const role = serviceRole(id), item = dictionary.services.find((x) => x.id === id);
    if (role != null) selected.push(role);
    else if (item?.custom) own.push({ name: item.label, stage: item.stage ?? "", group: "services", pending: isOwnPending(item) });
    else if (item) extra.push({ id, label: item.label });
  }
  for (const id of dirs.products || []) {
    const item = dictionary.products.find((x) => x.id === id);
    if (R().goods[id]) goods.push(id);
    else if (item) own.push({ name: item.label, stage: item.stage ?? "", group: "products", pending: isOwnPending(item) });
  }
  return { selected, goods, own, extra };
}
function dirsApply(dirs, st, dictionary) {
  const services = st.roles.map((role) => ensureService(dictionary, role)), products = [...st.goods]; let resync = false;
  services.push(...st.extra);
  for (const o of st.ownItems) {
    const res = addDirection(dictionary, o.group, o.name);
    if (!res.item) continue;
    if (res.created && o.stage !== "") res.item.stage = o.stage;
    if (!res.item.custom) resync = true;
    (o.group === "products" ? products : services).push(res.item.id);
  }
  dirs.products = [...new Set(products)]; dirs.services = [...new Set(services)];
  return resync;
}
/* Магазин начинает с товаров, компания — с услуг. */
export const directionSets = (role) => (role === "company" ? ["services", "products"] : ["products", "services"]);
export const DIRECTIONS_ERROR = "Отметьте хотя бы один товар или услугу.";

/* Блок встаёт в разметку строкой, сам себя рисует при появлении на экране. Выбор хранится в mode,
   поэтому при перерисовке экрана ничего не теряется. */
const live = new Map();
class RolePath extends HTMLElement {
  connectedCallback() {
    if (this.rcMap) return;
    const ctx = live.get(this.dataset.tid); if (!ctx) return;
    this.rcMap = MAP().mount(this, {
      mode: "pick", exclude: R().business, ...(ctx.dirs ? { sets: ctx.sets, ...dirsInit(ctx.dirs, ctx.dictionary) } : pathInit(ctx.mode, ctx.dictionary)),
      ownMark: OWN_PENDING, ownNote: OWN_ADDED_NOTE,
      note: ctx.dirs ? null : (ids) => (ids.includes(FOREMAN) ? "режим: ремонт под ключ" : ""),
      onChange: () => this.dispatchEvent(new Event("change", { bubbles: true })),
    });
  }
}
if (!customElements.get("rc-role-path")) customElements.define("rc-role-path", RolePath);

export function workModePickerHtml({ mode: m, dictionary, esc = escDefault, showError = false, tid = "wm" }) {
  live.set(tid, { mode: m, dictionary });
  return `<div class="wm wm--path" data-testid="${tid}-picker">
    <rc-role-path data-wm="path" data-tid="${esc(tid)}" data-testid="${tid}-path"></rc-role-path>
    <p class="field-error wm-error" role="alert" data-wm-el="error" data-testid="${tid}-error">${esc(showError ? workModeError(m) : "")}</p>
  </div>`;
}
/* Тот же блок для магазина и компании: вкладки «Товары» и «Услуги». */
export function directionsPickerHtml({ dirs, dictionary, sets, esc = escDefault, showError = false, tid = "dirs" }) {
  live.set(tid, { dirs, dictionary, sets });
  return `<div class="wm wm--path" data-testid="${tid}-picker">
    <rc-role-path data-wm="path" data-tid="${esc(tid)}" data-testid="${tid}-path"></rc-role-path>
    <p class="field-error wm-error" role="alert" data-wm-el="error" data-testid="${tid}-error">${esc(showError ? DIRECTIONS_ERROR : "")}</p>
  </div>`;
}
/* Переносит выбор с пути в dirs. Возвращает true, если выбор изменился. */
export function directionsChange(dirs, el, dictionary) {
  if (el?.dataset?.wm !== "path" || !el.rcMap) return false;
  const st = el.rcMap.get(), before = JSON.stringify([dirs.products, dirs.services]);
  if (dirsApply(dirs, st, dictionary)) { const hit = st.ownItems.map((o) => addDirection(dictionary, o.group, o.name).item).find((x) => x && !x.custom); el.rcMap.update({ ...dirsInit(dirs, dictionary), msg: hit ? `«${hit.label}» уже есть в списке — отметили его.` : "" }); }
  return before !== JSON.stringify([dirs.products, dirs.services]);
}
/* Этапы, которые горят на пути, в кодах справочника этапов. */
export function pathStageIds(el, dictionary) {
  const lit = el.rcMap.get().stages.map((n) => `L1-${n}`);
  return dictionary.stages.map((x) => x.id).filter((id) => lit.includes(id));
}
/* Для форм, которые читают значения из полей: переносит выбор с пути и отдаёт товары, услуги и этапы.
   null - событие пришло не от пути. */
export function directionsRead(el, dictionary) {
  const ctx = live.get(el?.dataset?.tid);
  if (el?.dataset?.wm !== "path" || !el.rcMap || !ctx?.dirs) return null;
  directionsChange(ctx.dirs, el, dictionary);
  return { products: [...ctx.dirs.products], services: [...ctx.dirs.services], stages: pathStageIds(el, dictionary) };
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
/* Обновляет подпись об ошибке под блоком. Сам путь не перерисовывается. */
export function workModeSync(root, { mode: m, showError = false }) {
  const box = root?.matches?.(".wm") ? root : root?.querySelector?.(".wm");
  if (!box) return false;
  box.querySelector('[data-wm-el="error"]').textContent = showError ? workModeError(m) : "";
  return true;
}
/* Переносит выбор с пути в черновик. Возвращает true, если выбор изменился. */
export function workModeChange(m, el, dictionary) {
  if (el?.dataset?.wm !== "path" || !el.rcMap) return false;
  const st = el.rcMap.get(), before = JSON.stringify([m.turnkey, m.kinds]);
  if (pathApply(m, st, dictionary)) { const hit = st.ownItems.map((o) => addDirection(dictionary, "services", o.name).item).find((x) => x && !x.custom); el.rcMap.update({ ...pathInit(m, dictionary), msg: hit ? `«${hit.label}» уже есть в списке — отметили его.` : "" }); }
  return before !== JSON.stringify([m.turnkey, m.kinds]);
}
