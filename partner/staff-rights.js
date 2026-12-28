/* Права сотрудника: один список и один набор галочек для «Добавить по ID», «Сотрудники» и кабинета сотрудника (23.12.2026).
   Новые права помечены fresh: по умолчанию выключены, у действующих сотрудников сами не появляются. */
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const STAFF_RIGHT_GROUPS = [
  ["Клиенты и продажи", [
    ["clients", "Клиенты и сертификаты"],
    ["requests", "Заявки", "Видеть обращения с сайта и от мастеров и отвечать на их заявки", true],
    ["orders", "Заказы", "Переводить просчёты в заказы и отмечать выполненными. Включает «Цены и КП»", true],
    ["quotes", "Цены и КП", "Видеть просчёты и заказы, суммы в проектах, составлять и отправлять КП", true],
    ["delete", "Удаление", "Удалять просчёты и заказы в корзину. Без права — только в архив", true],
    ["scan", "Сканирование"],
    ["sale", "Продажа и начисление"],
    ["own", "Свои операции"],
  ]],
  ["Проекты", [
    ["projects", "Создавать проекты", "Проект от имени компании, владелец видит его у себя", true],
    ["projectsAll", "Все проекты компании", "Видеть и вести чужие; без права только свои и порученные", true],
  ]],
  ["Расчёты с партнёрами", [["ledger", "Просмотр взаиморасчётов"], ["cash", "Выдача наличных"], ["transfer", "Фиксация перевода"]]],
  ["Управление", [["catalog", "Каталог"], ["terms", "Условия партнёрств"], ["team", "Доступы сотрудников"]]],
];
export const staffRightLabels = Object.fromEntries(STAFF_RIGHT_GROUPS.flatMap(([, list]) => list.map(([k, l]) => [k, l])));
/* У магазина нет «Проектов», у мастера нет просчётов дверей — этих прав им не показываем. */
const hiddenFor = (employer, key) => (employer === "store" && (key === "projects" || key === "projectsAll")) || (employer === "specialist" && key === "orders");
export const staffRightAllowed = (employer, key) => !hiddenFor(employer, key);
export function applyRightRules(set, key, on) {
  on ? set.add(key) : set.delete(key);
  if (on && (key === "cash" || key === "transfer")) set.add("ledger");
  if (!on && key === "ledger") { set.delete("cash"); set.delete("transfer"); }
  if (on && key === "orders") set.add("quotes");
  if (!on && key === "quotes") set.delete("orders");
  return set;
}
export function staffRightsFields(selected, employer, attr = "data-staff-right") {
  const has = new Set(selected);
  return STAFF_RIGHT_GROUPS.map(([title, list]) => {
    const rows = list.filter(([k]) => !hiddenFor(employer, k));
    if (!rows.length) return "";
    return `<div class="stack" style="gap:6px"><strong>${title}</strong>${rows.map(([k, l, hint, fresh]) => `<label class="check" style="display:flex;gap:10px;align-items:flex-start;width:100%"><input type="checkbox" ${attr}="${k}" data-testid="staff-right-${k}" ${has.has(k) ? "checked" : ""}><span>${l}${fresh ? ' <span class="pill">Новое</span>' : ""}${hint ? `<small style="display:block">${hint}</small>` : ""}</span></label>`).join("")}</div>`;
  }).join("");
}

/* Список сотрудников в «Сотрудники». Первый — тот же, что в сценарии «Сотрудник»: его права сразу видно в кабинете. */
let cfg = null, open = "", draft = null, saved = "";
const extra = [{ id: "s2", name: "Сергей Петров", position: "Прораб", rights: new Set(["own"]) }];
const people = () => [{ id: "s1", name: "Мария Орлова", position: "Менеджер по продажам", rights: cfg.get() }, ...extra];
export function renderStaffList(config) {
  cfg = config;
  const employer = cfg.employer();
  return `<section class="panel stack" data-testid="staff-list"><h2>Права сотрудников</h2><p class="small">Отметьте, что разрешено сотруднику. Новые права выключены, пока вы их не включите. Удалить или передать проект может только владелец.</p>${people().map((p) => {
    const names = [...p.rights].filter((k) => staffRightAllowed(employer, k)).map((k) => staffRightLabels[k]).filter(Boolean);
    const isOpen = open === p.id;
    return `<div class="stack" data-testid="staff-row-${p.id}" style="border-top:1px solid var(--line,#8884);padding-top:12px;gap:10px"><div class="row between"><div><strong>${esc(p.name)}</strong><small style="display:block">${esc(p.position)} · ${esc(names.join(", ") || "Права пока не назначены")}</small></div><button type="button" class="btn" data-staff-action="toggle:${p.id}" data-testid="staff-edit-${p.id}" aria-expanded="${isOpen}">${isOpen ? "Закрыть" : "Права"}</button></div>${isOpen ? `${staffRightsFields(draft, employer)}<div class="row"><button type="button" class="btn primary" data-staff-action="save:${p.id}" data-testid="staff-save">Сохранить</button></div>` : saved === p.id ? '<p class="small" role="status">Права сохранены в макете.</p>' : ""}</div>`;
  }).join("")}</section>`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-staff-action]");
  if (!b || !cfg) return;
  const [act, id] = b.dataset.staffAction.split(":"), p = people().find((x) => x.id === id);
  if (!p) return;
  if (act === "toggle") { open = open === id ? "" : id; draft = new Set(p.rights); saved = ""; }
  else { p.rights.clear(); draft.forEach((k) => p.rights.add(k)); open = ""; saved = id; }
  cfg.refresh();
});
document.addEventListener("change", (e) => {
  const key = e.target.dataset?.staffRight;
  if (!key || !draft) return;
  applyRightRules(draft, key, e.target.checked);
  cfg.refresh();
});

/* Без права «Цены и КП» суммы и кнопки КП сотруднику не показываются. */
export function hideMoney(html) {
  return `<div class="staff-nomoney" data-testid="staff-nomoney"><p class="small">Суммы и КП скрыты: нет права «Цены и КП».</p>${html.replace(/\d[\d\u00a0\u202f .,]*(?:(?:млн|тыс\.)[\u00a0 ])?₽/g, "—\u00a0₽")}</div><style>.staff-nomoney [data-rt-action^="offer"],.staff-nomoney [data-testid*="offer"],.staff-nomoney [data-testid*="-kp"],.staff-nomoney [data-ch-action*="kp"]{display:none!important}</style>`;
}
