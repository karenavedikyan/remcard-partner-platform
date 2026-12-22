/* Путь проекта дизайнера и студии (С-4 «дизайнер интерьера», К-4 «студия»): от обращения до сдачи.
   Один проект — весь объект. Этапы 1–3 (обращение, замер, КП) ведутся здесь; с договора подключается общий экран объекта
   object-view.js (помещения, комплектация, файлы, согласования). Комплектация и надзор включаются, если клиент их берёт.
   Оплата по этапам — только отметка дизайнера, этапы она не блокирует (допущение макета, решение за Кареном). */
import { objBuild, objDealDoc, objApprovables, objCount } from "../object/object-data.js?v=ob3";

export const DF_PATH = ["Обращение", "Замер", "КП", "Договор", "Планировка", "Помещения", "Чертежи", "Сдача"];
export const DF_V = { section: "Проекты", list: "Проекты", item: ["проект", "проекта", "проектов"], main: ["plus", "Новое обращение"],
  muted: "Один проект ведёт клиента от обращения до сдачи.", clientsMuted: "Клиенты и их проекты: кто ждёт вашего ответа и что у клиента." };

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rub = (n) => `${Math.round(n || 0).toLocaleString("ru-RU")} ₽`;
const num = (v) => Number(String(v ?? "").replace(",", ".").replace(/[^\d.]/g, "")) || 0;
const TODAY = "22.12.2026";
const ROOMS = ["Кухня-гостиная", "Спальня", "Детская", "Санузел", "Прихожая", "Кабинет"];
const STYLES = ["Современный", "Скандинавский", "Минимализм", "Неоклассика", "Лофт", "Пока не знаю"];
const SOURCES = ["Сайт RemCard", "Рекомендация", "Звонок", "Мессенджер"];
const LOST = ["Дорого", "Выбрал другого", "Отложил ремонт", "Не подходим по срокам"];
const PAY = [["adv", "Аванс по договору", 0.3, 3], ["plan", "После планировки", 0.2, 4], ["rooms", "После помещений", 0.3, 5], ["final", "Чертежи и сдача", 0.2, 6]];

const kpRows = (a, extra = {}) => {
  const area = num(a.area) || 50, rooms = a.rooms?.length || 3;
  return [
    { id: "project", name: "Дизайн-проект: планировка и концепция", qty: area, unit: "м²", price: 1800, on: true },
    { id: "viz", name: "Визуализации помещений", qty: rooms, unit: "шт.", price: 9000, on: true },
    { id: "draws", name: "Чертежи для строителей", qty: area, unit: "м²", price: 700, on: true },
    { id: "comp", name: "Комплектация", qty: 1, unit: "услуга", price: 45000, on: !!extra.comp, opt: true },
    { id: "sup", name: "Авторский надзор", qty: 1, unit: "мес.", price: 30000, on: !!extra.sup, opt: true, monthly: true },
  ];
};
const kpTotal = (kp) => kp.rows.filter((r) => r.on && !r.monthly).reduce((s, r) => s + r.qty * r.price, 0);
const monthly = (kp) => kp.rows.find((r) => r.monthly && r.on)?.price || 0;

/* ───────── Данные проекта ───────── */
function make(o, seeded) {
  const demo = seeded ? { date: "24 декабря, 11:00", area: String((String(o.title).match(/(\d+)\s*м²/) || [0, 64])[1]), rooms: ROOMS.slice(0, 5), styles: ["Современный"], wishes: "Светлая кухня, много хранения, рабочее место в спальне.", budget: "2 500 000", due: "к сентябрю" } : { date: "", area: "", rooms: [], styles: [], wishes: "", budget: "", due: "" };
  const anketa = o.stage >= 2 ? demo : { ...demo, rooms: o.stage === 1 ? demo.rooms : [], area: o.stage === 1 ? demo.area : "", styles: [], wishes: "", budget: "", due: "" };
  const df = o.df = { msg: o.msg || "Нужен дизайн-проект квартиры в новостройке. Сдача дома в декабре, хотим начать ремонт весной.", source: o.source || "Сайт RemCard",
    anketa, kp: { status: o.stage > 2 ? "ok" : "draft", note: "", sent: o.stage > 2 ? "01.12.2026" : "", rows: null }, comp: seeded && o.stage >= 5, sup: seeded && o.stage >= 6,
    visits: seeded && o.stage >= 6 ? [{ date: "19.12.2026", text: "Проверили разводку электрики на кухне." }] : [], paid: {}, extra: [], lost: "", asking: "", err: "" };
  if (o.stage >= 2) df.kp.rows = kpRows(anketa, { comp: df.comp, sup: df.sup });
  if (seeded && o.stage === 2 && o.wait) Object.assign(df.kp, { status: "sent", sent: "20.12.2026" });
  if (seeded && o.stage > 3) PAY.filter((p) => p[3] < o.stage).forEach(([id]) => { df.paid[id] = true; });
  money(o);
  return df;
}
export const dfData = (o) => o.df || make(o, !o.blank);
function money(o) {
  const df = o.df;
  if (!df.kp.rows) { o.sum = 0; o.paid = 0; return; }
  const total = kpTotal(df.kp), extra = df.extra.reduce((s, x) => s + x.sum, 0);
  o.sum = total + extra;
  o.paid = PAY.reduce((s, [id, , part]) => s + (df.paid[id] ? Math.round(total * part) : 0), 0) + df.extra.reduce((s, x) => s + (x.paid ? x.sum : 0), 0);
}

/* Объект проекта: что лежит в нём на каждом этапе. */
const planDoc = (status = "work", date = "") => ({ id: "plan", name: "Планировочное решение", meta: status === "work" ? "готовится" : "2 варианта расстановки", status, date });
const drawDoc = (status = "work", date = "") => ({ id: "draw", name: "Альбом чертежей", meta: status === "work" ? "готовится" : "48 листов", status, date });
export function dfObject(o) {
  const df = dfData(o), s = o.closed ? DF_PATH.length : o.stage, sent = !!o.wait;
  let d;
  if (s < 3) d = Object.assign(objBuild({ title: o.title, addr: o.addr, stage: 0, set: "design" }), { docs: [] });
  else if (s === 3) { d = objBuild({ title: o.title, addr: o.addr, stage: 1, sent, set: "design" }); }
  else if (s === 4) { d = objBuild({ title: o.title, addr: o.addr, stage: 2, blank: true, set: "design" }); d.docs.push(planDoc(sent ? "wait" : "work", sent ? "18.12.2026" : "")); }
  else {
    d = objBuild({ title: o.title, addr: o.addr, stage: 2, sent: sent && s === 5, blank: !!o.blank, set: "design" });
    d.docs.push(planDoc("ok", "08.12.2026"));
    if (s >= 6) { [...d.rooms, ...d.sections].forEach((x) => Object.assign(x, { status: "ok", date: "16.12.2026", remark: "" })); d.docs.push(drawDoc(s > 6 ? "ok" : sent ? "wait" : "work", sent || s > 6 ? "19.12.2026" : "")); }
    if (s >= 7) d.docs.push(objDealDoc("act", o.closed ? "ok" : sent ? "wait" : "work", o.closed || sent ? "21.12.2026" : ""));
  }
  /* Площади демо-помещений подгоняются под площадь из названия проекта. */
  const want = Number((String(o.title).match(/(\d+)\s*м²/) || [])[1]), have = d.rooms.reduce((t, r) => t + r.area, 0);
  if (want && have) d.rooms = d.rooms.map((r) => ({ ...r, area: Math.round((r.area * want * 10) / have) / 10 }));
  df.made = true;
  return Object.assign(d, { path: DF_PATH, stage: s, roomsFrom: 5, changes: true, word: "клиент" });
}
/* Переход на следующий этап: добавляется то, что на нём согласуют. */
function advance(o) {
  const df = o.df, d = o.obj.d;
  o.stage += 1; o.wait = false;
  if (o.stage === 3) d.docs.push(objDealDoc("tz", "ok", TODAY), objDealDoc("deal"));
  if (o.stage === 4) d.docs.push(planDoc());
  if (o.stage === 5 && !d.rooms.length) df.anketa.rooms.forEach((name, n) => d.rooms.push({ id: `a${n + 1}`, name, area: Math.round(((num(df.anketa.area) || 50) / df.anketa.rooms.length) * 10) / 10, note: "из анкеты", sheets: "", gallery: [], draws: [], eng: [], plan: { w: 4, h: 3, door: ["b", 0.3, 1.2], floor: "Покрытие уточняется", f: [] }, status: "work" }));
  if (o.stage === 6) d.docs.push(drawDoc());
  if (o.stage === 7) d.docs.push(objDealDoc("act"));
  d.stage = o.stage; d.updated = TODAY;
}

/* Чей ход и что делать: считается из этапа, КП и согласований объекта. */
export function dfSync(o) {
  const df = o.df, d = o.obj.d, list = objApprovables(d), n = objCount(list);
  money(o);
  d.stage = o.closed ? DF_PATH.length : o.stage;
  o.cnt = n; o.hot = false; o.can = false; o.wait = false; o.todo = "";
  if (o.closed) return;
  if (o.stage === 0) { o.todo = "Ответить на обращение"; return; }
  if (o.stage === 1) { o.todo = "Провести замер и заполнить анкету"; return; }
  if (o.stage === 2) {
    const k = df.kp.status;
    if (k === "sent") { o.wait = true; o.todo = "Ждём ответ на КП"; } else if (k === "change") { o.hot = true; o.todo = "Клиент просит изменить КП"; } else o.todo = "Составить и отправить КП";
    return;
  }
  const of = (st, ready) => list.filter((a) => a.status === st && (!ready || a.ready));
  const say = (rows, one, many) => (rows.length === 1 ? `${one}: ${rows[0].name}` : `${many}: ${rows.length}`);
  const note = of("note"), ready = of("work", true), wait = of("wait");
  o.hot = note.length > 0;
  o.can = n.total > 0 && n.ok === n.total && (o.stage !== 5 || d.rooms.length > 0);
  o.wait = !note.length && !ready.length && !n.work && wait.length > 0;
  if (note.length) o.todo = say(note, "Исправить замечание", "Исправить замечания клиента");
  else if (ready.length) o.todo = say(ready, "Отправить клиенту", "Отправить клиенту на согласование");
  else if (o.wait) o.todo = say(wait, "Ждём ответ клиента", "Ждём ответ клиента");
  else if (o.can) o.todo = o.stage >= 7 ? "Всё подписано: закрыть проект" : `Всё согласовано: перейти к этапу «${DF_PATH[o.stage + 1]}»`;
  else o.todo = o.stage === 5 ? (d.rooms.length ? "Приложить материалы в помещения" : "Добавить помещения") : "Подготовить материалы этапа";
}

/* ───────── Экраны этапов ───────── */
const btn = (o, act, label, cls = "", icon = "") => `<button type="button" class="btn ${cls}" data-df="${act}" data-df-id="${o.id}" data-testid="df-${act.split(":")[0]}">${icon}${label}</button>`;
const chips = (o, key, all, on) => `<div class="or-chips">${all.map((v) => `<button type="button" class="or-chip-b or-fchip ${on.includes(v) ? "is-on" : ""}" aria-pressed="${on.includes(v)}" data-df="chip:${key}:${esc(v)}" data-df-id="${o.id}">${esc(v)}</button>`).join("")}</div>`;
const input = (o, key, label, value, ph, extra = "") => `<label class="or-f"><span>${label}</span><input data-df-field="${key}" data-df-id="${o.id}" data-testid="df-f-${key}" value="${esc(value)}" placeholder="${esc(ph)}" autocomplete="off" ${extra}></label>`;
const panel = (title, body, testid) => `<section class="panel stack df-panel" data-testid="${testid}"><h2>${title}</h2>${body}</section>`;
const err = (df) => (df.err ? `<p class="cv-err" role="alert">${esc(df.err)}</p>` : "");

function request(o) {
  const df = o.df;
  return panel("Обращение клиента", `<blockquote class="df-quote">${esc(df.msg)}<small>${esc(o.client)} · ${esc(df.source)}</small></blockquote>
    <div class="row cv-card-acts">${btn(o, "take", "Договориться о замере", "primary")}${btn(o, "ask-lost", "Отказ")}</div>
    ${df.asking === "lost" ? `<div class="stack"><p class="muted">Почему не берём в работу</p><div class="or-chips">${LOST.map((r) => `<button type="button" class="or-chip-b" data-df="lost:${esc(r)}" data-df-id="${o.id}" data-testid="df-lost">${esc(r)}</button>`).join("")}</div></div>` : ""}`, "df-request");
}
function anketa(o) {
  const a = o.df.anketa;
  return panel("Замер и анкета", `<div class="or-grid2">${input(o, "date", "Когда замер", a.date, "Например: 24 декабря, 11:00")}${input(o, "area", "Площадь, м²", a.area, "64", 'inputmode="decimal"')}</div>
    <div class="stack df-f"><span>Помещения</span>${chips(o, "rooms", ROOMS, a.rooms)}</div>
    <div class="stack df-f"><span>Стиль</span>${chips(o, "styles", STYLES, a.styles)}</div>
    <label class="or-f"><span>Пожелания</span><textarea rows="3" data-df-field="wishes" data-df-id="${o.id}" data-testid="df-f-wishes" placeholder="Кто будет жить, что важно, что не нравится">${esc(a.wishes)}</textarea></label>
    <div class="or-grid2">${input(o, "budget", "Бюджет ремонта, ₽", a.budget, "2 500 000", 'inputmode="numeric"')}${input(o, "due", "Когда хотят закончить", a.due, "к сентябрю")}</div>
    ${err(o.df)}<div class="row cv-card-acts">${btn(o, "to-kp", "Посчитать и составить КП", "primary")}</div>`, "df-anketa");
}
function kpView(o) {
  const df = o.df, kp = df.kp, edit = kp.status === "draft" || kp.status === "change";
  const rows = kp.rows.filter((r) => edit || r.on).map((r) => `<div class="df-kp-row${r.on ? "" : " is-off"}" data-testid="df-kp-row">
      ${r.opt && edit ? `<label class="check"><input type="checkbox" data-df-opt="${r.id}" data-df-id="${o.id}" data-testid="df-opt-${r.id}" ${r.on ? "checked" : ""}><span>${esc(r.name)}</span></label>` : `<b>${esc(r.name)}</b>`}
      <small>${r.qty} ${esc(r.unit)}</small>
      ${edit ? `<input inputmode="numeric" value="${r.price}" data-df-price="${r.id}" data-df-id="${o.id}" aria-label="Цена за ${esc(r.unit)}: ${esc(r.name)}">` : `<small>${rub(r.price)}</small>`}
      <strong data-df-sum="${r.id}">${rub(r.qty * r.price)}${r.monthly ? " / мес." : ""}</strong></div>`).join("");
  return panel("Расчёт и КП", `${kp.status === "change" ? `<p class="cv-ws-do is-note"><span>Клиент: «${esc(kp.note)}»</span></p>` : ""}
    <div class="df-kp">${rows}</div>
    <p class="df-total">Итого за проект <strong data-df-total data-testid="df-total">${rub(kpTotal(kp))}</strong>${monthly(kp) ? `<small>надзор отдельно, ${rub(monthly(kp))} в месяц</small>` : ""}</p>
    ${edit ? "" : `<p class="muted">Отправлено ${esc(kp.sent)}. Клиент может принять, попросить изменить или отказаться.</p>`}
    <div class="row cv-card-acts">${edit ? btn(o, "send-kp", kp.status === "change" ? "Отправить исправленное КП" : "Отправить КП клиенту", "primary") : btn(o, "edit-kp", "Изменить КП")}</div>`, "df-kp");
}
/* Что видит клиент по КП. */
export function dfClientKp(o) {
  const df = o.df, kp = df.kp;
  const back = `<div class="ob-as df-as" data-testid="df-as"><span><b>Так КП видит клиент.</b> В макете можно ответить за него.</span><button type="button" class="btn" data-df="studio" data-df-id="${o.id}" data-testid="df-back">Вернуться к работе</button></div>`;
  if (kp.status !== "sent") return `${back}${panel("Предложение готовится", '<p class="muted">Клиент увидит расчёт после отправки.</p>', "df-client")}`;
  return `${back}${panel(`Предложение: ${esc(o.title)}`, `<div class="df-kp">${kp.rows.filter((r) => r.on).map((r) => `<div class="df-kp-row is-view"><b>${esc(r.name)}</b><small>${r.qty} ${esc(r.unit)}</small><strong>${rub(r.qty * r.price)}${r.monthly ? " / мес." : ""}</strong></div>`).join("")}</div>
    <p class="df-total">Итого за проект <strong>${rub(kpTotal(kp))}</strong></p>
    <p class="muted">Оплата по этапам: ${PAY.map(([, name, part]) => `${name.toLowerCase()} — ${part * 100}%`).join(", ")}.</p>
    ${df.asking === "change" ? `<label class="or-f"><span>Что изменить</span><textarea rows="2" data-df-field="kpNote" data-df-id="${o.id}" data-testid="df-f-kpNote" placeholder="Например: без визуализации прихожей"></textarea></label>${err(df)}<div class="row cv-card-acts">${btn(o, "kp-change-send", "Отправить", "primary")}${btn(o, "cancel", "Отмена")}</div>`
    : df.asking === "refuse" ? `<p class="muted">Почему не подходит</p><div class="or-chips">${LOST.map((r) => `<button type="button" class="or-chip-b" data-df="lost:${esc(r)}" data-df-id="${o.id}">${esc(r)}</button>`).join("")}</div><div class="row">${btn(o, "cancel", "Отмена")}</div>`
    : `<div class="row cv-card-acts">${btn(o, "kp-ok", "Принять", "primary")}${btn(o, "kp-change", "Попросить изменить")}${btn(o, "kp-no", "Отказаться")}</div>`}`, "df-client")}`;
}
/* Панель этапа под путём. С договора материалы этапа — в самом объекте ниже. */
export function dfStage(o) {
  if (o.closed) return o.df.lost ? panel("Не взяли в работу", `<p class="muted">Причина: ${esc(o.df.lost)}. Клиент остаётся в «Клиентах».</p><div class="row">${btn(o, "reopen", "Вернуть в работу")}</div>`, "df-lost-box")
    : panel("После сдачи", `<p class="muted">Попросите отзыв и напомните, что вас можно порекомендовать знакомым.</p><div class="row cv-card-acts">${o.df.review ? `<p class="cv-ws-do is-ok"><span>Запрос отзыва отправлен.</span></p>` : btn(o, "review", "Попросить отзыв и рекомендацию", "primary")}</div>`, "df-after");
  return o.stage === 0 ? request(o) : o.stage === 1 ? anketa(o) : o.stage === 2 ? kpView(o) : "";
}
/* Комплектация, надзор, оплаты и то, что было на прошлых этапах. */
export function dfSide(o) {
  const df = o.df;
  if (o.stage < 3 || df.lost) return "";
  const total = kpTotal(df.kp), rooms = o.obj.d.rooms.length;
  const pays = `<section class="panel stack" data-testid="df-pays"><div class="row between"><h2>Оплаты</h2><strong>${rub(o.paid)} из ${rub(o.sum)}</strong></div>
    <div class="df-pays">${PAY.map(([id, name, part, from]) => `<div class="df-pay" data-testid="df-pay"><span><b>${name}</b><small>${rub(total * part)}${!df.paid[id] && o.stage > from ? " · пора получить" : ""}</small></span>${btn(o, `pay:${id}`, df.paid[id] ? "Оплачено" : "Отметить оплату", df.paid[id] ? "is-paid" : "", "")}</div>`).join("")}
    ${df.extra.map((x, n) => `<div class="df-pay" data-testid="df-pay"><span><b>Доплата: ${esc(x.name)}</b><small>${rub(x.sum)}</small></span>${btn(o, `pay-extra:${n}`, x.paid ? "Оплачено" : "Отметить оплату", x.paid ? "is-paid" : "")}</div>`).join("")}</div>
    ${o.closed ? "" : df.asking === "extra" ? `<div class="or-grid2">${input(o, "extraName", "За что доплата", "", "Например: переделка детской")}${input(o, "extraSum", "Сумма, ₽", "", "8 000", 'inputmode="numeric"')}</div>${err(df)}<div class="row cv-card-acts">${btn(o, "add-extra", "Добавить", "primary")}${btn(o, "cancel", "Отмена")}</div>` : `<div class="row">${btn(o, "ask-extra", "Добавить доплату за изменения")}</div>`}</section>`;
  const toggle = (key, label, sub) => `<label class="check df-toggle"><input type="checkbox" data-df-block="${key}" data-df-id="${o.id}" data-testid="df-block-${key}" ${df[key] ? "checked" : ""} ${o.closed ? "disabled" : ""}><span><b>${label}</b><small>${sub}</small></span></label>`;
  const extras = `<section class="panel stack" data-testid="df-extras"><h2>Комплектация и надзор</h2>
    ${toggle("comp", "Комплектация", "подбор и закупка мебели и материалов")}
    ${df.comp ? (rooms ? `<div class="row"><button type="button" class="btn" data-df="spec" data-df-id="${o.id}" data-testid="df-spec">Открыть список позиций</button></div>` : '<p class="muted">Позиции появятся на этапе «Помещения».</p>') : ""}
    ${toggle("sup", "Надзор", "выезды на стройку во время ремонта")}
    ${df.sup ? `<div class="df-pays" data-testid="df-visits">${df.visits.map((v) => `<div class="df-pay"><span><b>${esc(v.date)}</b><small>${esc(v.text)}</small></span></div>`).join("") || '<p class="muted">Выездов ещё не было.</p>'}</div>${o.closed ? "" : `<div class="df-visit">${input(o, "visit", "Что проверили на объекте", "", "Например: разводка электрики")}${btn(o, "add-visit", "Записать выезд")}</div>`}` : ""}</section>`;
  const a = df.anketa;
  const past = `<details class="panel df-past" data-testid="df-past"><summary>Обращение, анкета и КП</summary><div class="stack">
    <p><b>Обращение.</b> ${esc(df.msg)} <span class="muted">${esc(df.source)}</span></p>
    <p><b>Анкета.</b> ${[a.area ? `${esc(a.area)} м²` : "", a.rooms.join(", "), a.styles.join(", "), a.budget ? `бюджет ${esc(a.budget)} ₽` : "", a.due].filter(Boolean).join(" · ")}<br>${esc(a.wishes)}</p>
    <p><b>КП принято.</b> ${df.kp.rows.filter((r) => r.on).map((r) => esc(r.name.toLowerCase())).join(", ")} · ${rub(total)}</p></div></details>`;
  return `<div class="df-two">${pays}${extras}</div>${past}`;
}

/* ───────── Действия ───────── */
let bound = false;
/* env: find(id) → заказ, refresh(), notify(m). */
export function dfBind(env) {
  if (bound) return;
  bound = true;
  const get = (el) => env.find(el.dataset.dfId);
  document.addEventListener("input", (e) => {
    const el = e.target, key = el.dataset?.dfField, price = el.dataset?.dfPrice;
    if (!key && !price) return;
    const o = get(el); if (!o) return;
    if (key) { if (["kpNote", "extraName", "extraSum", "visit"].includes(key)) o.df[key] = el.value; else o.df.anketa[key] = el.value; return; }
    const r = o.df.kp.rows.find((x) => x.id === price), box = el.closest(".df-panel");
    r.price = num(el.value); money(o);
    box.querySelector(`[data-df-sum="${price}"]`).textContent = `${rub(r.qty * r.price)}${r.monthly ? " / мес." : ""}`;
    box.querySelector("[data-df-total]").textContent = rub(kpTotal(o.df.kp));
  });
  document.addEventListener("change", (e) => {
    const el = e.target, opt = el.dataset?.dfOpt, block = el.dataset?.dfBlock;
    if (!opt && !block) return;
    const o = get(el); if (!o) return;
    if (opt) { o.df.kp.rows.find((r) => r.id === opt).on = el.checked; o.df[opt] = el.checked; } else o.df[block] = el.checked;
    env.refresh();
  });
  document.addEventListener("click", (e) => {
    const el = e.target.closest?.("[data-df]");
    if (!el) return;
    const o = get(el); if (!o) return;
    e.preventDefault();
    const df = o.df, [act, ...rest] = el.dataset.df.split(":"), arg = rest.join(":");
    const done = (msg, top) => { env.refresh(); if (top) window.scrollTo(0, 0); if (msg) env.notify(msg); };
    df.err = "";
    if (act === "chip") { const [key, v] = [rest[0], rest.slice(1).join(":")], list = df.anketa[key]; df.anketa[key] = list.includes(v) ? list.filter((x) => x !== v) : [...list, v]; return done(); }
    if (act === "cancel") { df.asking = ""; return done(); }
    if (act === "take") { advance(o); df.asking = ""; return done("Этап «Замер»: запишите дату и заполните анкету.", true); }
    if (act === "ask-lost") { df.asking = "lost"; return done(); }
    if (act === "lost") { df.lost = arg; df.asking = ""; df.view = ""; o.closed = true; return done("Проект закрыт с причиной отказа.", true); }
    if (act === "reopen") { df.lost = ""; o.closed = false; if (df.kp.status === "sent") df.kp.status = "draft"; return done("Проект снова в работе."); }
    if (act === "to-kp") {
      if (!num(df.anketa.area) || !df.anketa.rooms.length) { df.err = "Укажите площадь и отметьте помещения: по ним считается КП."; return done(); }
      advance(o); df.kp.rows = kpRows(df.anketa, df); return done("Расчёт собран по анкете. Проверьте цены и отправьте.", true);
    }
    if (act === "send-kp") { Object.assign(df.kp, { status: "sent", sent: TODAY, note: "" }); return done("КП отправлено клиенту."); }
    if (act === "edit-kp") { df.kp.status = "draft"; return done(); }
    if (act === "client") { df.view = "client"; return done("", true); }
    if (act === "studio") { df.view = ""; df.asking = ""; return done("", true); }
    if (act === "kp-ok") { df.kp.status = "ok"; df.view = ""; advance(o); return done("Клиент принял КП. Дальше договор и аванс.", true); }
    if (act === "kp-change") { df.asking = "change"; return done(); }
    if (act === "kp-no") { df.asking = "refuse"; return done(); }
    if (act === "kp-change-send") {
      const t = String(df.kpNote || "").trim();
      if (!t) { df.err = "Напишите, что изменить."; return done(); }
      Object.assign(df.kp, { status: "change", note: t }); df.kpNote = ""; df.asking = ""; df.view = ""; return done("Клиент попросил изменить КП.", true);
    }
    if (act === "pay") { df.paid[arg] = !df.paid[arg]; return done(); }
    if (act === "pay-extra") { df.extra[arg].paid = !df.extra[arg].paid; return done(); }
    if (act === "ask-extra") { df.asking = "extra"; return done(); }
    if (act === "add-extra") {
      const name = String(df.extraName || "").trim(), sum = num(df.extraSum);
      if (!name || !sum) { df.err = "Напишите, за что доплата, и сумму."; return done(); }
      df.extra.push({ name, sum, paid: false }); df.extraName = df.extraSum = ""; df.asking = ""; return done("Доплата добавлена.");
    }
    if (act === "add-visit") { const t = String(df.visit || "").trim(); if (!t) return env.notify("Напишите, что проверили."); df.visits.push({ date: TODAY, text: t }); df.visit = ""; return done("Выезд записан."); }
    if (act === "review") { df.review = true; return done("Клиенту отправлена просьба об отзыве."); }
    if (act === "spec") return env.spec(o);
  });
}
export const dfNext = advance;
export const DF_SOURCES = SOURCES;
