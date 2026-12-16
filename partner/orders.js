/* Раздел «Заказы» кабинета специалиста-установщика (страницы 193–198 общего прототипа).
   Главная монтажника — календарь заказов. Модуль подключается из roles.js так же, как routes.js. */

import "../doc-view.js?v=7m";
import "../share-link.js?v=1";
import { announceOwn, reviewOwn, ownPendingSelected, ownReviewDemo, OWN_PENDING } from "./direction-options.js";
import { WM, workModeFrom, workModeIds, workModeValid, workModePickerHtml, workModeChange, workModeSync, workModeSummary } from "./work-mode.js?v=wm7";

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const rub = (n) => `${Math.round(n || 0).toLocaleString("ru-RU").replace(/\u00a0|\u202f| /g, "\u00a0")}\u00a0₽`;
let ic = (name) => `<i data-lucide="${name}" aria-hidden="true"></i>`;

/* ——— Даты: демонстрационные заказы привязаны к сегодняшнему дню ——— */
const base = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const dayAt = (off) => { const d = base(); d.setDate(d.getDate() + off); return d; };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const offOf = (isoStr) => { const [y, m, d] = String(isoStr).split("-").map(Number); if (!y || !m || !d) return null; return Math.round((new Date(y, m - 1, d) - base()) / 864e5); };
const WD = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const dm = (d) => d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
const dayLabel = (off) => (off === 0 ? "сегодня" : off === 1 ? "завтра" : off === -1 ? "вчера" : `${WD[dayAt(off).getDay()].toLowerCase()}, ${dm(dayAt(off))}`);
const whenLabel = (o) => (o.day == null ? "без даты" : `${dayLabel(o.day)}${o.time ? `, ${o.time}` : ""}${o.span > 1 ? ` · ${o.span} дня` : ""}`);
const monthName = (d) => d.toLocaleDateString("ru-RU", { month: "long" });
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/* ——— Справочники ——— */
const STATUSES = [["accepted", "Принят"], ["working", "В работе"], ["paused", "На паузе"], ["done", "Завершён"]];
const statusRu = (id) => STATUSES.find((x) => x[0] === id)?.[1] || "Принят";
/* Виды работ берутся из общего словаря направлений кабинета (тот же, что в профиле и регистрации). */
let dict = { products: [], services: [], stages: [] };
const SRC_COLORS = ["#3b6fb5", "#276648", "#c98a1a", "#7a4fb0", "#b5483b", "#2f8f8f"];

const demoSources = () => [
  { id: "own", name: "Свой клиент", color: SRC_COLORS[0] },
  { id: "yug", name: "Салон «Двери Юга»", color: SRC_COLORS[1], partner: true, rate: 10, terms: "10 % от суммы услуг" },
  { id: "avito", name: "Авито", color: SRC_COLORS[2] },
  { id: "pr", name: "Проект: Андрей Ковалёв", color: SRC_COLORS[3], partner: true },
];

const demoOrders = () => [
  { id: "o1", no: 14, work: "Установка 3 дверей", client: "Ирина Соколова", phone: "+7 918 111 22 33", addr: "Краснодар, ул. Красная, 120, кв. 45", extra: "подъезд 2, этаж 7, домофон 45", day: 0, time: "10:00", span: 1, src: "yug", status: "accepted", sum: 18500, paid: [], exp: 0, measure: { n: 3, total: 18500 }, kp: "ok", link: true, photos: 0 },
  { id: "o2", no: 15, work: "Замер, 5 проёмов", client: "Олег Петров", phone: "+7 918 222 33 44", addr: "Краснодар, ул. Северная, 255, кв. 12", extra: "", day: 0, time: "15:30", span: 1, src: "own", status: "accepted", sum: 0, paid: [], exp: 0, measure: null, needMeasure: true, kp: "none", link: false, photos: 0 },
  { id: "o3", no: 16, work: "Установка 2 дверей и портала", client: "Марина Ким", phone: "+7 918 333 44 55", addr: "Краснодар, ул. Ставропольская, 80, кв. 3", extra: "", day: 1, time: "09:00", span: 1, src: "avito", status: "accepted", sum: 14000, paid: [{ d: -2, a: 5000, t: "аванс" }], exp: 0, measure: { n: 3, total: 14000 }, kp: "ok", link: true, photos: 0 },
  { id: "o4", no: 17, work: "Установка 7 дверей", client: "Сергей Орлов", phone: "+7 918 444 55 66", addr: "Краснодар, ЖК «Аврора», корп. 2, кв. 118", extra: "этаж 12", day: 2, time: "09:00", span: 2, src: "yug", status: "accepted", sum: 42000, paid: [], exp: 0, measure: { n: 7, total: 42000 }, kp: "ok", link: true, photos: 0 },
  { id: "o5", no: 13, work: "Установка входной двери", client: "Анна Белова", phone: "+7 918 555 66 77", addr: "Краснодар, ул. Тургенева, 14, кв. 9", extra: "", day: -1, time: "11:00", span: 1, src: "own", status: "done", sum: 9000, paid: [{ d: -1, a: 4000, t: "оплата" }], exp: 600, measure: { n: 1, total: 9000 }, kp: "ok", link: true, photos: 4, warranty: 12 },
  { id: "o6", no: 12, work: "Установка 4 дверей", client: "Павел Назаров", phone: "+7 918 666 77 88", addr: "Краснодар, ул. Кубанская Набережная, 37, кв. 60", extra: "", day: -3, time: "10:00", span: 1, src: "yug", status: "done", sum: 24000, paid: [{ d: -5, a: 8000, t: "аванс" }, { d: -3, a: 16000, t: "оплата" }], exp: 1200, measure: { n: 4, total: 24000 }, kp: "ok", link: true, photos: 6, warranty: 12 },
  { id: "o7", no: 18, work: "Установка 3 дверей", client: "Виктор Рябов", phone: "+7 918 777 88 99", addr: "Краснодар, ЖК «Парус», кв. 204", extra: "", day: null, time: "", span: 1, src: "own", status: "accepted", sum: 16500, paid: [], exp: 0, measure: { n: 3, total: 16500 }, kp: "ok", link: true, photos: 0, note: "Ждём двери с фабрики, клиент позвонит." },
  { id: "o9", no: 11, work: "Установка 6 дверей", client: "Елена Громова", phone: "+7 918 999 00 11", addr: "Краснодар, ул. Московская, 59, кв. 31", extra: "", day: 6, time: "10:00", span: 1, src: "own", status: "accepted", sum: 31000, paid: [], exp: 0, measure: { n: 6, total: 31000 }, kp: "none", link: false, photos: 0 },
  { id: "o8", no: 19, work: "Доборы и наличники, 4 проёма", client: "Семён и Ольга Роговы", phone: "+7 918 888 99 00", addr: "Краснодар, ЖК «Аврора», корп. 1, кв. 64", extra: "", day: 5, time: "10:00", span: 1, src: "pr", status: "accepted", sum: 8000, paid: [], exp: 0, measure: { n: 4, total: 8000 }, kp: "ok", link: true, photos: 0, project: { to: "Андрей Ковалёв", name: "Квартира 64 м² · ЖК «Аврора»", pay: "foreman", state: "ok" } },
];

/* Просчёты мастера: расчёты, которые ещё не стали заказом. d: сколько дней назад создан (отрицательное число). */
/* «Покупки» мастера: та же логика, что в «Покупках» этапа общих «Проектов». Заказ или просчёт играет роль этапа. */
/* Направления мастера. Двери: полная версия. Плитка и обои: у направления есть калькулятор, к нему подключены заказ, просчёт, расценки и покупки.
   Сантехника: калькулятора нет, работает общая облегчённая форма «Свой расчёт». */
const DIR_OF_MODE = { doors: "doors", tiles: "tiles", painting: "wallpaper", plumbing: "plumbing" };
const DIRS = {
  doors: { n: "Двери", step: "Монтаж", unit: "проём", mline: (n) => `Проёмов: ${n}`, calc: "", works: ["Замер", "Установка дверей", "Доборы и наличники", "Входная дверь"], memo: null, rates: [] },
  tiles: { n: "Плитка", step: "Укладка", unit: "м²", mline: (n) => `Площадь: ${n} м²`, calc: "../door-calc/dir-calc.html?ctx=lk&as=inst&dir=tiles", calcName: "Плитка и керамогранит", sample: "Например, укладка плитки в ванной", works: ["Замер", "Укладка плитки", "Затирка швов", "Гидроизоляция"],
    memo: [["m1", "Плиточный клей, мешок", "Один мешок на 4–5 м²"], ["m2", "Затирка, кг", "Около 0,5 кг на м²"], ["m3", "Крестики или СВП, уп.", "Для ровных швов"], ["m4", "Грунтовка, канистра", "Перед клеем на стены и пол"], ["m5", "Профиль и уголки, шт", "Для углов и стыков"]],
    rates: [["Укладка плитки до 60 см", "м²", 1800], ["Укладка крупного формата", "м²", 2800], ["Затирка швов", "м²", 350], ["Гидроизоляция", "м²", 450], ["Подрезка плитки", "пог. м", 250]] },
  wallpaper: { n: "Обои", step: "Поклейка", unit: "м²", mline: (n) => `Площадь стен: ${n} м²`, calc: "../door-calc/dir-calc.html?ctx=lk&as=inst&dir=wallpaper", calcName: "Обои", sample: "Например, поклейка обоев в комнате", works: ["Замер", "Поклейка обоев", "Подготовка стен", "Снятие старых обоев"],
    memo: [["m1", "Клей для обоев, пачка", "Одна пачка на 2–3 рулона"], ["m2", "Грунтовка, канистра", "Перед поклейкой"], ["m3", "Малярная лента, шт", "Защита плинтусов и розеток"], ["m4", "Валик и шпатель, комплект", "Прикатка швов"]],
    rates: [["Поклейка флизелиновых обоев", "м²", 450], ["Поклейка под покраску", "м²", 380], ["Снятие старых обоев", "м²", 120], ["Шпаклёвка под обои", "м²", 400]] },
  plumbing: { n: "Сантехника", step: "Монтаж", unit: "точка", mline: (n) => `Точек: ${n}`, calc: "../door-calc/dir-calc.html?ctx=lk&as=inst&dir=plumbing", calcName: "Сантехника", sample: "Например, установка сантехники в ванной", works: ["Замер", "Установка сантехники", "Разводка труб", "Замена смесителя"],
    memo: [["m1", "Гибкая подводка, шт", "На каждый смеситель и унитаз"], ["m2", "Сифон, шт", "Для раковины, ванны, мойки"], ["m3", "Фум-лента и герметик", "Для резьбовых соединений"], ["m4", "Крепёж и хомуты, комплект", "Для труб и инсталляции"]],
    rates: [["Установка унитаза", "шт", 2500], ["Установка раковины со смесителем", "шт", 2200], ["Установка ванны", "шт", 4500], ["Разводка труб, точка", "точка", 1800], ["Установка стиральной машины", "шт", 1500]] },
};
/* Участок специалиста в общем навигаторе: номер этапа (L2) из единого справочника. Работы внутри нумеруются 9.3.1, 9.3.2 и так далее. */
const STG = { doors: ["10.3", "Межкомнатные двери"], tiles: ["9.3", "Плитка"], wallpaper: ["9.5", "Обои"], painting: ["9.4", "Покраска"], plumbing: ["10.1", "Чистовая сантехника"] };
const stgTag = (d) => STG[d] ? `<span class="or-stg" title="Этап ${STG[d][0]} общего проекта: ${STG[d][1]}" data-testid="or-stg-${d}">Этап ${STG[d][0]}</span>` : "";
const dirOf = (x) => (x && x.dir) || "doors";
const dirMemo = (d) => DIRS[d]?.memo || REQ_MEMO;
const visDir = (s, x) => (!s.dirs || (s.dirs.includes(dirOf(x)) && (s.dir === "all" || dirOf(x) === s.dir)));
const visBase = (s, x) => (!s.dirs || s.dirs.includes(dirOf(x)));
function dirExtras() {
  const O = (id, no, dir, work, client, phone, addr, day, time, src, sum, measure, extra = {}) => ({ id, no, dir, work, client, phone, addr, extra: "", day, time, span: 1, src, status: "accepted", sum, paid: [], exp: 0, measure, kp: measure ? "ok" : "none", link: !!measure, photos: 0, ...extra });
  return {
    orders: [
      O("t1", 21, "tiles", "Плитка в ванной, 14 м²", "Мария Орехова", "+7 918 210 11 22", "Краснодар, ул. Атарбекова, 44, кв. 12", 0, "13:00", "own", 39200, { n: 14, total: 39200 }),
      O("t2", 22, "tiles", "Керамогранит в коридоре, 32 м²", "Денис Крылов", "+7 918 210 33 44", "Краснодар, ЖК «Лето», кв. 87", 3, "09:00", "avito", 0, null, { needMeasure: true }),
      O("w1", 23, "wallpaper", "Поклейка обоев, 48 м²", "Алла Мишина", "+7 918 210 55 66", "Краснодар, ул. Сормовская, 120, кв. 33", 0, "17:00", "own", 28800, { n: 48, total: 28800 }),
      O("p1", 24, "plumbing", "Сантехника в ванной, 6 точек", "Руслан Гаспарян", "+7 918 210 77 88", "Краснодар, ул. Бершанской, 5, кв. 9", 0, "19:00", "own", 0, null, { needMeasure: true }),
    ],
    quotes: [
      { id: "q8", dir: "tiles", client: "Инна Сорокина", phone: "+7 918 211 10 10", work: "Плитка, 20 м²", n: 20, sum: 36000, src: "avito", d: -3, status: "think" },
      { id: "q9", dir: "wallpaper", client: "Павел Тихонов", phone: "+7 918 211 20 20", work: "Обои, 36 м²", n: 36, sum: 21600, src: "own", d: -6, status: "draft" },
      { id: "q10", dir: "plumbing", client: "Кира Лим", phone: "+7 918 211 30 30", work: "Замена сантехники, 5 точек", n: 5, sum: 18500, src: "own", d: -1, status: "think" },
    ],
  };
}
const REQ_SELLERS = [
  { id: "sl4", name: "Тандор", about: "Двери, фурнитура, погонаж", city: "Краснодар" },
  { id: "sl1", name: "Стройбаза «Южная» · демо", about: "Крепёж, пена, расходники", city: "Краснодар" },
  { id: "sl5", name: "Дом Дверей · демо", about: "Межкомнатные и входные двери", city: "Краснодар" },
];
const REQ_ST = { draft: ["Черновик", ""], sent: ["Отправлена", "think"], replied: ["Есть ответы", "think"], chosen: ["Выбран продавец", "think"], bought: ["Куплено", "order"] };
const REQ_MEMO = [["m1", "Монтажная пена, баллон", "На один проём обычно один баллон"], ["m2", "Саморезы 4,2×70, уп.", "Для коробки и наличников"], ["m3", "Дюбель-гвозди 6×80, шт", "По 8 штук на дверь"], ["m4", "Петли, комплект", "Если не идут в комплекте с полотном"], ["m5", "Герметик, туба", "Для швов у пола и стены"]];
const REQ_DAYS = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const rItem = (name, q, unit, g, sum = 0, from = "", done = false, id = "") => ({ id: id || `i${Math.random().toString(36).slice(2, 7)}`, name, q, unit, g, sum, from, done });
const reqKit = (n, from, goods) => [
  ...(goods ? [rItem("Полотно двери", n, "шт", "calc", 9500 * n, from), rItem("Коробка с уплотнителем", n, "шт", "calc", 1600 * n, from), rItem("Наличник, комплект", n, "компл.", "calc", 1800 * n, from), rItem("Добор", n, "шт", "calc", 700 * n, from)] : []),
  ...REQ_MEMO.slice(0, 3).map(([, name], k) => rItem(name, k === 0 ? n : k === 1 ? Math.ceil(n / 2) : 8 * n, "", "own")),
];
const dirKit = (dir, n, from, goods) => {
  if (dir === "doors") return reqKit(n, from, goods);
  const calc = dir === "tiles" ? [rItem("Плитка", n, "м²", "calc", 1900 * n, from)] : dir === "wallpaper" ? [rItem("Обои, рулон", Math.ceil(n / 5), "шт", "calc", 1400 * Math.ceil(n / 5), from)] : [];
  return [...(goods ? calc : []), ...DIRS[dir].memo.slice(0, 3).map(([, name], k) => rItem(name, k === 0 ? Math.max(1, Math.ceil(n / 5)) : Math.max(1, Math.ceil(n / 10)), "", "own"))];
};
const mkReq = (id, num, client, work, ref, d, status, items, extra = {}) => ({ id, num, client, work, ref, d, status, items, need: REQ_DAYS(3), get: "delivery", note: "", off: {}, sellers: [], sent: {}, replies: [], pick: "", log: [], ...extra });
const demoReplies = (x) => (x.sellers.length ? x.sellers : ["sl4"]).slice(0, 2).map((sid, k) => { const sl = REQ_SELLERS.find((y) => y.id === sid); const sum = x.items.filter((i) => !i.done).reduce((a, i) => a + (i.sum || 600 * i.q), 0); return { id: `p${k + 1}`, sid, name: sl.name.replace(" · демо", ""), sum: Math.round(sum * (k ? 1.06 : 1)), term: k ? "3 дня" : "завтра", avail: k ? "не всё в наличии" : "всё в наличии" }; });
const demoReqs = () => [
  mkReq("r1", "ЗМ-021", "Татьяна Лебедева", "4 двери", "q1", -2, "replied", reqKit(4, "Установка 4 дверей", true), { sellers: ["sl4", "sl5"], sent: { sl4: 1, sl5: 1 }, replies: [], pick: "" }),
  mkReq("r2", "ЗМ-022", "Игорь Седов", "2 двери", "q2", -1, "draft", reqKit(2, "Двери и установка, 2 шт.", false)),
  mkReq("r3", "ЗМ-023", "Виктор Рябов", "3 двери", "o7", -9, "bought", reqKit(3, "Установка 3 дверей", true).map((i) => ({ ...i, done: true })), { sellers: ["sl4"], sent: { sl4: 1 }, pick: "p1", replies: [{ id: "p1", sid: "sl4", name: "Тандор", sum: 41600, term: "завтра", avail: "всё в наличии" }] }),
];
demoReqs.fix = (list) => { const x = list.find((y) => y.id === "r1"); if (x) { x.replies = demoReplies(x); } return list; };
const demoQuotes = () => [
  { id: "q1", client: "Татьяна Лебедева", phone: "+7 918 101 20 30", work: "Установка 4 дверей", n: 4, sum: 21500, src: "avito", d: -2, status: "think" },
  { id: "q2", client: "Игорь Седов", phone: "+7 918 102 30 40", work: "Двери и установка, 2 шт.", n: 2, sum: 38000, src: "own", d: -9, status: "think" },
  { id: "q3", client: "Наталья Фомина", phone: "+7 918 103 40 50", work: "Замер и расчёт, 6 проёмов", n: 6, sum: 52400, src: "yug", d: -16, status: "think" },
  { id: "q4", client: "Артём Власов", phone: "+7 918 104 50 60", work: "Установка входной двери", n: 1, sum: 12000, src: "avito", d: -5, status: "draft" },
  { id: "q5", client: "Лариса Гусева", phone: "+7 918 105 60 70", work: "Установка 3 дверей", n: 3, sum: 17800, src: "own", d: -21, status: "lost" },
  { id: "q6", client: "Виктор Рябов", phone: "+7 918 777 88 99", work: "Установка 3 дверей", n: 3, sum: 16500, src: "own", d: -12, status: "order", orderId: "o7" },
  { id: "q7", client: "Анна Белова", phone: "+7 918 555 66 77", work: "Установка входной двери", n: 1, sum: 9000, src: "own", d: -30, status: "order", orderId: "o5" },
];

const demoAssign = () => ({ id: "a1", from: "Салон «Двери Юга»", fromSrc: "yug", work: "Установка 3 дверей с доборами", client: "Клиент салона", addr: "Краснодар, ул. Дальняя, 39/3, кв. 77", extra: "этаж 4, лифт есть", day: 3, time: "10:00", openings: 3, pay: 6000, basis: "2 000 ₽ за проём × 3 проёма", payer: "shop", note: "Двери на объекте с пятницы. Ключи у консьержа." });

/* ——— Состояние ——— */
const store = new Map();
/* Ответ на вопрос «Как вы работаете?» живёт в памяти страницы: хранилище браузера в прототипе не используется. */
const readMode = () => ({ turnkey: true, kinds: [] });
/* После сохранения формата работы: новый свой вариант — уведомление партнёру и заявка администратору. */
const saveMode = (key, mode) => { announceOwn(dict, mode.kinds); };

function st(key) {
  if (!store.has(key)) {
    const kind = kindOf(key), parts = String(key).split(":");
    const common = { key, kind, role: parts[0], view: "home", host: "home", pipeTab: "orders", pipeStage: "all", cal: "auto", day: 0, q: "", edit: null, attOpen: false, period: "month", mode: readMode(key), modeDraft: null };
    store.set(key, kind === "lead" ? { ...common, orderId: "l3", sources: leadSources(), orders: leadOrders(), assign: null, appeals: 0, seq: 47, team: demoTeam(), does: "goods", doesDraft: null, filter: "all", teamDay: 0, attOpen: true }
      : kind === "emp" ? { ...common, attOpen: true, role: parts[1] === "company" ? "company" : "store", orderId: "m1", sources: [{ id: "org", name: "Дом материалов · демо", color: SRC_COLORS[0] }], orders: empOrders(), assign: empAssign("Дом материалов · демо"), appeals: 0, seq: 48, empOn: false, org: "" }
      : { ...common, orderId: "o1", sources: demoSources(), orders: demoOrders(), assign: demoAssign(), appeals: 1, seq: 20, quotes: demoQuotes(), qStage: "open", qSrc: "all", qPer: "all", qSort: "new", qQ: "", qDoc: "kp", reqs: demoReqs.fix(demoReqs()), rStage: "buy", rOrd: "all", rSeq: 23 });
  }
  return store.get(key);
}
const srcOf = (s, id) => s.sources.find((x) => x.id === id) || s.sources[0];
const orderOf = (s) => s.orders.find((o) => o.id === s.orderId) || s.orders[0];

/* ——— Деньги по заказу ——— */
const paidOf = (o) => o.paid.reduce((a, p) => a + p.a, 0);
const rewardOf = (s, o) => { if (o.assigned) return 0; const src = srcOf(s, o.src); return src.rate ? Math.round((o.sum * src.rate) / 100) : 0; };
const netOf = (s, o) => o.sum - rewardOf(s, o) - (o.exp || 0) - (o.exec ? o.exec.pay : 0);
const dueOf = (o) => Math.max(0, o.sum - paidOf(o));

function totals(s) {
  const got = s.orders.reduce((a, o) => a + paidOf(o), 0);
  const gave = s.orders.filter((o) => o.status === "done").reduce((a, o) => a + rewardOf(s, o) + (o.exp || 0), 0);
  const wait = s.orders.filter((o) => ["done", "working"].includes(o.status)).reduce((a, o) => a + dueOf(o), 0);
  const owe = s.orders.filter((o) => o.status === "done").reduce((a, o) => a + rewardOf(s, o), 0);
  const owed = s.orders.filter((o) => o.status === "done" && o.project?.pay === "foreman").reduce((a, o) => a + dueOf(o), 0);
  return { got, gave, net: got - gave, wait, owe, owed };
}

/* ——— Что дальше по заказу: одна главная кнопка ——— */
function nextStep(s, o) {
  if (o.status === "done") {
    if (dueOf(o) > 0) return { act: "pay", label: "Записать оплату", hint: `Осталось получить ${rub(dueOf(o))}.`, icon: "banknote" };
    return { act: "", label: "", hint: "Заказ закрыт: работа сдана, оплата получена. Гарантия и кнопка «Оставить отзыв» уже на странице клиента.", icon: "check" };
  }
  if (o.day == null) return { act: "move", label: "Назначить дату", hint: "Заказ без даты не попадает в календарь.", icon: "calendar-plus" };
  if (!o.measure) return { act: "measure", label: "Сделать замер", hint: "Замер открывает калькулятор дверей. Итог расчёта станет суммой заказа.", icon: "ruler" };
  if (o.measure.blank) return { act: "measure", label: "Сделать расчёт", hint: "Бланк замера сохранён. Расчёт услуг по нему станет суммой заказа.", icon: "calculator" };
  if (o.kp === "none") return { act: "send", label: "Отправить КП клиенту", hint: "Клиент получит одну ссылку: сейчас в ней расчёт, после согласия появятся дата и ваши контакты.", icon: "send" };
  if (o.status === "paused") return { act: "status:working", label: "Продолжить работу", hint: "Заказ на паузе.", icon: "play" };
  if (o.status === "working") return { act: "status:done", label: "Завершить заказ", hint: "После завершения клиент увидит гарантию, а расчёты с партнёром попадут в кошелёк.", icon: "check-check" };
  return { act: "status:working", label: "Начать работу", hint: `Работа назначена: ${whenLabel(o)}.`, icon: "play" };
}

/* ——— Требует внимания ——— */
function attention(s) {
  if (s.kind === "lead") return attentionLead(s);
  const list = [];
  if (s.kind === "emp") { if (s.assign) list.push({ icon: "inbox", title: `Новое поручение: ${s.assign.work}`, sub: `${dayLabel(s.assign.day)}, ${s.assign.time}${s.assign.pay ? ` · вам ${rub(s.assign.pay)}` : ""}`, attr: 'data-or-action="open-assign"', test: "or-att-assign" }); return list; }
  if (s.assign) list.push({ icon: "inbox", title: `Новое поручение: ${s.assign.from}`, sub: `${s.assign.work} · ${dayLabel(s.assign.day)} · вам ${rub(s.assign.pay)}`, attr: 'data-or-action="open-assign"', test: "or-att-assign" });
  if (s.appeals) list.push({ icon: "message-circle", title: `Новое обращение клиента: ${s.appeals}`, sub: "Клиент ждёт ответа", attr: 'data-action="nav:clients"', test: "or-att-appeal" });
  s.orders.filter((o) => o.day == null && o.status !== "done").forEach((o) => list.push({ icon: "calendar-x", title: `Без даты: ${o.work}`, sub: `${o.client} · ${o.note || "назначьте день"}`, attr: `data-or-action="open:${o.id}"`, test: "or-att-nodate" }));
  s.orders.filter((o) => o.status === "done" && rewardOf(s, o) > 0 && !o.rewardOk).slice(0, 1).forEach((o) => list.push({ icon: "wallet", title: `Кошелёк: вознаграждение ${rub(rewardOf(s, o))}`, sub: `${srcOf(s, o.src).name} · заказ №${o.no} · ждёт подтверждения`, attr: 'data-action="nav:wallet"', test: "or-att-wallet" }));
  return list;
}

/* ——— Мелкие части экрана ——— */
/* Ссылка для передачи: одна подписанная карточка с «Скопировать» и «Поделиться» (share-link.js). Адрес и телефон клиента в подпись не входят. */
const shareLink = (o, kind) => {
  const city = String(o.addr || "").split(",")[0].trim(), code = ((o.no * 7919 + 1301) % 46656).toString(36).padStart(3, "0");
  if (kind === "client") { const url = `https://remcard.ru/zakaz/${o.no}-${code}`; return window.rcShare.html({ id: "or-share-client", url, title: `Ваш заказ: ${o.work || "установка"}`, sub: "Расчёт, дата мастера, ход работы и гарантия", text: `Здравствуйте! Ваш заказ «${o.work || "установка"}»: расчёт, дата мастера и ход работы здесь: ${url}` }); }
  const url = `https://remcard.ru/peredacha/${o.no}-${code}`;
  return window.rcShare.html({ id: "or-share-foreman", url, title: `Заказ №${o.no}: ${o.work || "установка дверей"}`, sub: `${city ? city + " · " : ""}замер, расчёт, дата и фото`, text: `Передаю заказ в ваш проект: ${o.work || "установка дверей"}${city ? ", " + city : ""}. Замер, расчёт, дата и фото по ссылке, примите заказ в свой проект: ${url}` });
};
const btn = (label, action, cls = "", extra = "") => `<button type="button" class="btn ${cls}" data-or-action="${action}" ${extra}>${label}</button>`;
const telHref = (p) => `tel:${String(p).replace(/[^\d+]/g, "")}`;
const mapHref = (a) => `https://yandex.ru/maps/?text=${encodeURIComponent(a)}`;
const dot = (c) => `<span class="or-dot" style="background:${c}"></span>`;
let calcTail = ""; /* хвост ссылки на калькулятор: тип специалиста и раздел, из которого открыт расчёт */
let backHome = "К календарю"; /* куда ведёт «назад» из карточки и формы: календарь на главной или список в «Проектах» */
// Один блок «Дата и время приезда» для формы заказа и окон переноса: поле времени подписано, час выбирается одной кнопкой.
const TIMES = ["09:00", "10:00", "12:00", "14:00", "16:00", "18:00"];
const whenFields = (dateVal, timeVal, { required = false, dateTest = "", timeTest = "" } = {}) => `<div class="or-grid2"><label class="or-f"><span>Дата</span><input name="date" type="date" value="${dateVal}" data-or-input="date" ${required ? "required" : ""} ${dateTest ? `data-testid="${dateTest}"` : ""}></label>
        <label class="or-f"><span>Время приезда</span><input name="time" type="time" value="${esc(timeVal || "")}" data-or-input="time" ${timeTest ? `data-testid="${timeTest}"` : ""}></label>
        <div class="or-times" role="group" aria-label="Время приезда: быстрый выбор" data-testid="or-times">${TIMES.map((t) => `<button type="button" class="or-time" data-or-action="time:${t}" aria-pressed="${timeVal === t}">${t}</button>`).join("")}</div></div>`;
const syncTimes = (form) => { const v = form?.querySelector('input[name="time"]')?.value || ""; form?.querySelectorAll(".or-time").forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === v))); };
const back = (label = backHome) => `<button type="button" class="linkbtn or-back" data-or-action="home" data-testid="or-back">${ic("arrow-left")} ${label}</button>`;
const onDay = (s, off) => shown(s).filter((o) => o.day != null && off >= o.day && off < o.day + (o.span || 1)).sort((a, b) => (a.time || "").localeCompare(b.time || ""));

function orderRow(s, o, withDate) {
  const src = srcOf(s, o.src);
  const right = o.sum ? rub(o.sum) : s.kind === "self" ? "бесплатно" : "без расчёта";
  const warn = s.kind === "lead" && o.status !== "done" && (!o.ex || ["no", "date"].includes(o.ex.state));
  const sub = s.kind === "lead" ? `${dot(dotColor(s, o))}${esc(exLabel(s, o))} · ${right}` : s.kind === "emp" ? (o.sum ? `вам ${rub(o.sum)}` : esc(src.name)) : `${dot(src.color)}${esc(src.name)} · ${right}`;
  return `<button type="button" class="or-row" data-or-action="open:${o.id}" data-testid="or-row-${o.id}">
    <span class="or-row-time">${withDate ? esc(o.day == null ? "—" : `${dayAt(o.day).getDate()}.${String(dayAt(o.day).getMonth() + 1).padStart(2, "0")}`) : esc(o.time || "—")}</span>
    <span class="or-row-main"><strong>${esc(o.work)}</strong><small class="${warn ? "or-warn" : ""}">${s.dirs && s.dirs.length > 1 ? `<b class="or-dirtag">${DIRS[dirOf(o)].n}</b> ` : ""}${sub}${withDate && o.time ? ` · ${esc(o.time)}` : ""}</small><small class="or-row-addr">${esc(o.addr.replace(/^Краснодар, /, ""))} · ${esc(o.client)}</small></span>
    <span class="or-row-state or-st-${o.status}">${statusRu(o.status)}</span>${ic("chevron-right")}
  </button>`;
}

function nextCard(s) {
  if (s.kind === "lead" && !s.cab) return "";
  const now = new Date(), hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const active = shown(s).filter((o) => o.day != null && o.status !== "done" && o.status !== "paused");
  const o = active.filter((x) => x.day === 0 && (x.time || "23:59") >= hm).sort((a, b) => (a.time || "").localeCompare(b.time || ""))[0]
    || active.filter((x) => x.day === 0).sort((a, b) => (b.time || "").localeCompare(a.time || ""))[0]
    || active.filter((x) => x.day > 0).sort((a, b) => a.day - b.day || (a.time || "").localeCompare(b.time || ""))[0];
  if (!o) return "";
  return `<section class="or-next" data-testid="or-next">
    <p class="or-eyebrow">Ближайший заказ · ${esc(dayLabel(o.day))}</p>
    <h2>${o.time ? `${esc(o.time)} · ` : ""}${esc(o.work)}</h2>
    <p class="or-next-addr">${esc(o.addr.replace(/^Краснодар, /, ""))} · ${esc(o.client)}${s.kind === "lead" ? ` · ${esc(exLabel(s, o))}` : ""}</p>
    <div class="or-next-actions"><a class="btn primary" href="${telHref(o.phone)}" data-testid="or-next-call">${ic("phone")} Позвонить</a><a class="btn" href="${mapHref(o.addr)}" target="_blank" rel="noopener" data-testid="or-next-route">${ic("navigation")} Маршрут</a>${btn("Открыть", `open:${o.id}`, "", 'data-testid="or-next-open"')}</div>
  </section>`;
}

function attentionBlock(s) {
  const list = attention(s);
  if (!list.length) return "";
  return `<section class="or-att ${s.attOpen ? "is-open" : ""}" data-testid="or-attention">
    <button type="button" class="or-att-head" data-or-action="att" aria-expanded="${s.attOpen}"><span>Требует внимания <b>${list.length}</b></span>${ic(s.attOpen ? "chevron-up" : "chevron-down")}</button>
    ${s.attOpen ? `<div class="or-att-list">${list.map((x) => `<button type="button" class="or-att-item" ${x.attr} data-testid="${x.test}"><span class="or-ico">${ic(x.icon)}</span><span><strong>${esc(x.title)}</strong><small>${esc(x.sub)}</small></span>${ic("chevron-right")}</button>`).join("")}</div>` : ""}
  </section>`;
}

function weekStrip(s) {
  const d0 = dayAt(s.day), shift = (d0.getDay() + 6) % 7, start = s.day - shift;
  const cells = Array.from({ length: 7 }, (_, i) => start + i).map((off) => {
    const d = dayAt(off), list = onDay(s, off);
    return `<button type="button" class="or-wd ${off === s.day ? "is-on" : ""} ${off === 0 ? "is-today" : ""}" data-or-action="day:${off}" aria-pressed="${off === s.day}" aria-label="${dm(d)}, заказов: ${list.length}"><small>${WD[d.getDay()]}</small><strong>${d.getDate()}</strong><span class="or-dots">${list.slice(0, 3).map((o) => dot(dotColor(s, o))).join("")}</span></button>`;
  }).join("");
  const a = dayAt(start), b = dayAt(start + 6);
  const range = a.getMonth() === b.getMonth() ? `${a.getDate()}–${dm(b)}` : `${dm(a)} – ${dm(b)}`;
  return `<div class="or-week" data-testid="or-week"><div class="or-month-head"><button type="button" class="or-nav" data-or-action="day:${s.day - 7}" aria-label="Предыдущая неделя">${ic("chevron-left")}</button><strong>${range}</strong><button type="button" class="or-nav" data-or-action="day:${s.day + 7}" aria-label="Следующая неделя">${ic("chevron-right")}</button></div><div class="or-week-days">${cells}</div></div>`;
}

function monthGrid(s) {
  const d0 = dayAt(s.day), first = new Date(d0.getFullYear(), d0.getMonth(), 1), firstOff = Math.round((first - base()) / 864e5);
  const lead = (first.getDay() + 6) % 7, days = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<span class="or-md is-void"></span>');
  for (let n = 0; n < days; n++) {
    const off = firstOff + n, list = onDay(s, off);
    cells.push(`<button type="button" class="or-md ${off === s.day ? "is-on" : ""} ${off === 0 ? "is-today" : ""}" data-or-action="day:${off}" aria-pressed="${off === s.day}" aria-label="${n + 1} ${monthName(d0)}, заказов: ${list.length}"><strong>${n + 1}</strong><span class="or-dots">${list.slice(0, 3).map((o) => dot(dotColor(s, o))).join("")}</span></button>`);
  }
  return `<div class="or-month" data-testid="or-month"><div class="or-month-head"><button type="button" class="or-nav" data-or-action="day:${firstOff - 1}" aria-label="Предыдущий месяц">${ic("chevron-left")}</button><strong>${cap(monthName(d0))} ${d0.getFullYear()}</strong><button type="button" class="or-nav" data-or-action="day:${firstOff + days}" aria-label="Следующий месяц">${ic("chevron-right")}</button></div><div class="or-month-wd">${["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((x) => `<small>${x}</small>`).join("")}</div><div class="or-month-grid">${cells.join("")}</div></div>`;
}

function dayList(s) {
  const list = onDay(s, s.day);
  return `<section class="or-day" data-testid="or-day"><div class="or-day-head"><h3>${cap(dayLabel(s.day))}${s.day === 0 || Math.abs(s.day) === 1 ? `, ${dm(dayAt(s.day))}` : ""}</h3>${s.kind === "emp" ? "" : `<button type="button" class="linkbtn" data-or-action="new:${s.day}" data-testid="or-day-add">${ic("plus")} Заказ на этот день</button>`}</div>
    ${list.length ? `<div class="or-rows">${list.map((o) => orderRow(s, o)).join("")}</div>` : '<p class="muted or-empty-day">На этот день заказов нет.</p>'}</section>`;
}

function listView(s) {
  const q = s.q.trim().toLowerCase();
  const hit = (o) => !q || [o.work, o.client, o.phone, o.addr, `№${o.no}`, srcOf(s, o.src).name, s.kind === "lead" ? exOf(s, o)?.name || "" : ""].join(" ").toLowerCase().includes(q) || o.phone.replace(/\D/g, "").includes(q.replace(/\D/g, "") || "#");
  const all = shown(s).filter(hit);
  const group = (title, items, test) => (items.length ? `<section class="or-group" data-testid="${test}"><h3>${title} <span class="muted">${items.length}</span></h3><div class="or-rows">${items.map((o) => orderRow(s, o, true)).join("")}</div></section>` : "");
  const nodate = all.filter((o) => o.day == null), next = all.filter((o) => o.day != null && o.day >= 0).sort((a, b) => a.day - b.day), past = all.filter((o) => o.day != null && o.day < 0).sort((a, b) => b.day - a.day);
  return `<div class="or-list" data-testid="or-list"><label class="or-search">${ic("search")}<input type="search" value="${esc(s.q)}" placeholder="Имя, телефон, адрес, работа или номер" data-or-input="q" data-testid="or-search" aria-label="Поиск по заказам"></label>
    ${all.length ? group("Без даты", nodate, "or-group-nodate") + group("Предстоящие", next, "or-group-next") + group("Прошедшие", past, "or-group-past") : '<p class="muted or-empty-day">Ничего не найдено.</p>'}</div>`;
}

function moneyLine(s) {
  const t = totals(s);
  return `<button type="button" class="or-money" data-or-action="totals" data-testid="or-money"><span>${cap(monthName(base()))}: заработано <b>${rub(t.net)}</b></span><span>ждёт оплаты ${rub(t.wait)} ${ic("chevron-right")}</span></button>`;
}

const modeIds = (m) => WM.fromMode(m);
const modeText = (m) => { const d = workModeSummary(modeIds(m), dict, 4); return [d.turnkey ? "ремонт под ключ" : "", d.kinds.length ? `отдельные виды работ: ${d.kinds.join(", ").toLowerCase()}` : ""].filter(Boolean).join(" и "); };

/* ——— 209. «Проекты» мастера по дверям: заказы по цепочке «замер → расчёт → монтаж → оплата» ———
   Каждый заказ — проект с одним своим этапом. Этап определяется данными заказа, следующий шаг — тот же, что в карточке. */
const PIPE = [["measure", "Замер"], ["calc", "Расчёт"], ["work", "Монтаж"], ["pay", "Оплата"]];
const stageOf = (o) => (o.status === "done" ? (dueOf(o) > 0 ? "pay" : "closed") : !o.measure ? "measure" : o.measure.blank || o.kp === "none" ? "calc" : "work");
function pipeCard(s, o) {
  const stage = stageOf(o), at = stage === "closed" ? PIPE.length : PIPE.findIndex((x) => x[0] === stage), nx = nextStep(s, o), src = srcOf(s, o.src);
  const steps = PIPE.map(([id, label0], n) => { const label = id === "work" ? DIRS[dirOf(o)].step : label0; return `<li class="${n < at ? "is-done" : n === at ? "is-now" : ""}"><i></i><span>${label}</span></li>`; }).join("");
  const from = o.project ? `${ic("git-branch")} в проекте · ${esc(o.project.to)}` : `${dot(src.color)}${esc(src.name)}`;
  return `<button type="button" class="or-pipe-card" data-or-action="open:${o.id}" data-testid="or-pipe-${o.id}" data-or-stage="${stage}">
    <span class="or-pipe-top"><strong>${esc(o.work)}</strong><b>${o.sum ? rub(o.sum) : "без расчёта"}</b></span>
    <small class="or-pipe-who">${s.dirs && s.dirs.length > 1 ? `<b class="or-dirtag">${DIRS[dirOf(o)].n}</b> ` : ""}${esc(o.client)} · ${esc(o.addr.replace(/^Краснодар, /, ""))}</small>
    <small class="or-pipe-meta"><span>${ic("calendar")} ${esc(whenLabel(o))}</span><span>${from}</span></small>
    <ol class="or-pipe-steps" aria-label="Этап: ${stage === "closed" ? "закрыт" : PIPE[at][1].toLowerCase()}">${steps}</ol>
    <span class="or-pipe-next ${nx.act ? "" : "is-done"}">${nx.act ? `Дальше: ${esc(nx.label.charAt(0).toLowerCase() + nx.label.slice(1))}` : `${ic("check")} Закрыт`}${ic("chevron-right")}</span>
  </button>`;
}
const Q_ST = { draft: "Не отправлен", think: "Клиент думает", lost: "Отказ", order: "Стал заказом" };
const Q_PER = [["all", "За всё время"], ["7", "7 дней"], ["30", "30 дней"], ["90", "90 дней"]];
const agoLabel = (d) => (d === 0 ? "сегодня" : d === -1 ? "вчера" : `${-d} дн. назад`);
function renderQuotes(s, config) {
  ensureDirs(s, config);
  const all = config.empty ? [] : s.quotes.filter((x) => visDir(s, x)), q = s.qQ.trim().toLowerCase();
  const base = all.filter((x) => (s.qSrc === "all" || x.src === s.qSrc) && (s.qPer === "all" || -x.d <= +s.qPer) && (!q || `${x.client} ${x.work} ${x.phone}`.toLowerCase().includes(q)));
  const inSt = (x, id) => (id === "open" ? x.status === "draft" || x.status === "think" : id === "all" ? true : x.status === id);
  const list = base.filter((x) => inSt(x, s.qStage)).sort((a, b) => (s.qSort === "old" ? a.d - b.d : s.qSort === "sum" ? b.sum - a.sum : b.d - a.d));
  const chip = (id, label) => `<button type="button" class="or-chip-b or-fchip ${s.qStage === id ? "is-on" : ""}" aria-pressed="${s.qStage === id}" data-or-action="q-stage:${id}" data-testid="or-q-stage-${id}">${label}<b>${base.filter((x) => inSt(x, id)).length}</b></button>`;
  const ordered = base.filter((x) => x.status === "order").length, total = base.reduce((a, x) => a + x.sum, 0);
  const srcRows = s.sources.filter((x) => x.id !== "pr").map((x) => { const l = base.filter((y) => y.src === x.id), k = l.filter((y) => y.status === "order").length; return `<div class="or-tr" role="row"><span role="cell">${dot(x.color)}${esc(x.name)}</span><span role="cell">${l.length}</span><span role="cell">${k}${l.length ? ` · ${Math.round((k / l.length) * 100)} %` : ""}</span><span role="cell">${rub(l.reduce((a, y) => a + y.sum, 0))}</span></div>`; }).join("");
  const sel = (key, name, opts, cur, tid) => `<label class="or-qsel"><span>${name}</span><select data-or-input="${key}" data-testid="${tid}">${opts.map(([v, l]) => `<option value="${v}" ${String(cur) === String(v) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
  const nd = s.dir !== "all" && s.dir !== "doors" ? s.dir : "", add = nd ? (DIRS[nd].calc ? `<a class="btn primary or-pipe-new" href="${DIRS[nd].calc}${calcTail}" data-testid="or-quote-new">${ic("plus")}<span>Новый просчёт</span></a>` : btn(`${ic("plus")}<span>Новый просчёт</span>`, `own-calc::${nd}`, "primary or-pipe-new", 'data-testid="or-quote-new"')) : s.dirs && s.dirs.length > 1 && s.dir === "all" ? btn(`${ic("plus")}<span>Новый просчёт</span>`, "calc-pick", "primary or-pipe-new", 'data-testid="or-quote-new"') : `<a class="btn primary or-pipe-new" href="../door-calc/wizard.html?ctx=lk&as=inst${calcTail}&quote=1" data-testid="or-quote-new">${ic("plus")}<span>Новый просчёт</span></a>`;
  if (!all.length) return `<section class="panel or-start" data-testid="or-q-empty"><p class="or-eyebrow">Просчёты</p><h2>Здесь будут расчёты без заказа</h2><p class="muted">Посчитайте для клиента, который ещё думает. Расчёт сохранится здесь, а когда клиент согласится, станет заказом одной кнопкой.</p><div class="row or-start-actions">${add}</div></section>`;
  const cards = list.map((x) => { const src = srcOf(s, x.src), nxt = { think: "напомнить клиенту", draft: "отправить клиенту", lost: "вернуть в работу", order: "открыть заказ" }[x.status];
    return `<button type="button" class="or-pipe-card or-qcard" data-or-action="q-open:${x.id}" data-testid="or-q-${x.id}" data-q-status="${x.status}">
      <span class="or-pipe-top"><strong>${esc(x.client)}</strong><b>${rub(x.sum)}</b></span>
      <small class="or-pipe-who">${s.dirs && s.dirs.length > 1 ? `<b class="or-dirtag">${DIRS[dirOf(x)].n}</b> ` : ""}${esc(x.work)}</small>
      <small class="or-pipe-meta"><span>${ic("calendar")} ${agoLabel(x.d)}</span><span>${dot(src.color)}${esc(src.name)}</span><span class="or-qpill is-${x.status}">${Q_ST[x.status]}${x.status === "order" ? ` №${(s.orders.find((o) => o.id === x.orderId) || { no: x.orderNo }).no}` : ""}</span></small>
      <span class="or-pipe-next">Дальше: ${nxt}${ic("chevron-right")}</span></button>`; }).join("");
  return `<div class="or-pipe-head"><div class="or-filter" role="group" aria-label="Состояние просчёта" data-testid="or-q-stages">${chip("open", "Открытые")}${chip("think", "Думает")}${chip("draft", "Не отправлены")}${chip("lost", "Отказ")}${chip("order", "В заказе")}${chip("all", "Все")}</div>${add}</div>
    <div class="or-qf1" data-testid="or-q-filters"><label class="or-f or-qsearch"><span>Поиск</span><input type="search" value="${esc(s.qQ)}" placeholder="Имя, телефон или что считали" data-or-input="qq" data-testid="or-q-search" autocomplete="off"></label></div>
    <details class="or-qmore" data-testid="or-q-more" ${s.qMore || s.qSrc !== "all" || s.qPer !== "all" || s.qSort !== "new" ? "open" : ""}><summary>Источник, период, порядок</summary><div class="or-qf">${sel("qsrc", "Источник", [["all", "Все источники"], ...s.sources.filter((x) => x.id !== "pr").map((x) => [x.id, x.name])], s.qSrc, "or-q-src")}${sel("qper", "Период", Q_PER, s.qPer, "or-q-per")}${sel("qsort", "Порядок", [["new", "Сначала новые"], ["old", "Сначала старые"], ["sum", "По сумме"]], s.qSort, "or-q-sort")}</div></details>
    ${(() => { const nOrd = ordered, nLost = base.filter((x) => x.status === "lost").length, nOpen = base.length - nOrd - nLost, pct = base.length ? Math.round((nOrd / base.length) * 100) : 0, w = (n) => (base.length ? (n / base.length) * 100 : 0).toFixed(1);
      return `<section class="or-qviz" data-testid="or-q-sum" aria-label="Из просчётов в заказы"><div class="or-qviz-top"><div class="or-qviz-pct"><b data-testid="or-q-pct">${pct} %</b><span>стали заказом</span></div><div class="or-qviz-tot"><b>${base.length}</b> просчётов<br>на <b>${rub(total)}</b></div></div>
      <div class="or-qviz-bar" role="img" aria-label="Заказ ${nOrd}, думают ${nOpen}, отказ ${nLost}"><i class="is-order" style="width:${w(nOrd)}%"></i><i class="is-open" style="width:${w(nOpen)}%"></i><i class="is-lost" style="width:${w(nLost)}%"></i></div>
      <ul class="or-qviz-leg"><li><i class="is-order"></i>Заказ <b>${nOrd}</b></li><li><i class="is-open"></i>Ждём решения <b>${nOpen}</b></li><li><i class="is-lost"></i>Отказ <b>${nLost}</b></li></ul></section>`; })()}
    ${list.length ? `<div class="or-pipe-list" data-testid="or-q-list">${cards}</div>` : `<p class="muted or-empty-day" data-testid="or-q-none">По этим условиям просчётов нет.</p>`}
    <details class="panel or-card or-qsrc" data-testid="or-q-bysrc" ${s.qBy ? "open" : ""}><summary>Откуда приходят просчёты</summary><div class="row or-qsrc-bar"><button type="button" class="btn" data-or-action="q-srcs" data-testid="or-q-srcs">${ic("pencil")} Изменить источники</button></div><div class="or-table" role="table"><div class="or-tr or-th" role="row"><span role="cell">Источник</span><span role="cell">Всего</span><span role="cell">В заказ</span><span role="cell">Сумма</span></div>${srcRows || '<p class="muted">Нет данных.</p>'}</div></details>`;
}
const srcUse = (s, id) => s.quotes.filter((q) => q.src === id).length + s.orders.filter((o) => o.src === id).length;
function sourcesDialog(s, config) {
  const rows = s.sources.filter((x) => x.id !== "pr").map((x) => { const n = srcUse(s, x.id), fixed = !!x.partner, del = !fixed && x.id !== "own";
    return `<div class="or-srow" data-testid="or-srow-${x.id}">${dot(x.color)}<input name="n:${x.id}" value="${esc(x.name)}" maxlength="40" ${fixed ? "disabled" : ""} aria-label="Название источника" data-testid="or-sname-${x.id}"><small>${fixed ? "партнёр" : n ? `${n} шт.` : "пока пусто"}</small>${del ? `<button type="button" class="btn or-sdel" data-or-action="q-src-del:${x.id}" aria-label="Удалить источник «${esc(x.name)}»" data-testid="or-sdel-${x.id}">${ic("trash-2")}</button>` : `<span class="or-sdel-ph"></span>`}</div>`; }).join("");
  return config.openDialog("Источники клиентов", `<div class="stack or-dialog"><form class="stack" data-or-form="srcs"><p class="muted">Откуда приходят просчёты и заказы. Те же источники выбираются в новом заказе.</p><div class="or-srows">${rows}</div><label class="or-f"><span>Новый источник</span><input name="new" maxlength="40" placeholder="Например, 2ГИС, сарафан или Instagram" autocomplete="off" data-testid="or-snew"></label><div class="row"><button type="submit" class="btn primary" data-testid="or-ssave">Сохранить</button></div></form></div>`);
}
/* Документы не-дверей (бланк замера, заявка на материалы, лист исполнителя): тот же шаблон, что у дверей, тексты по направлению. */
const DOCK = {
  tiles: { site: "укладка плитки", lab: { per: "Помещения", c2: "Помещение", c3: "Площадь", c4: "Основание и работы", model: "Материалы", kit: "Материалы", blankNote: "Площади в квадратных метрах, сняты на объекте. Вопросы по замеру задавайте мастеру." }, room: "Помещение 1", unit: "м²",
    blank: (n) => ["Формат плитки: уточнить", "Раскладка: прямая", "Основание: проверить ровность"], inst: ["Основание: ровное, грунтовка", "Гидроизоляция при необходимости", "Швы: затирка"],
    works: (n) => [["Укладка плитки", `${n} м²`], ["Затирка швов", `${n} м²`], ["Подрезка плитки", "по месту"]], mats: (n) => [["Плитка", `${Math.ceil(n * 1.1)} м²`], ["Клей плиточный, 25 кг", `${Math.ceil(n * 4.5 / 25)} меш.`], ["Затирка, 2 кг", `${Math.ceil(n * 0.4 / 2)} уп.`], ["Система выравнивания, 100 шт", `${Math.ceil(n / 6)} уп.`]] },
  wallpaper: { site: "поклейка обоев", lab: { per: "Помещения", c2: "Помещение", c3: "Площадь стен", c4: "Стены и работы", model: "Материалы", kit: "Материалы", blankNote: "Площади в квадратных метрах, сняты на объекте. Вопросы по замеру задавайте мастеру." }, room: "Комната 1", unit: "м²",
    blank: (n) => ["Тип обоев: уточнить", "Раппорт: уточнить", "Стены: проверить ровность"], inst: ["Стены: шпаклёвка и грунтовка", "Снятие старых обоев при необходимости", "Поклейка с прикаткой швов"],
    works: (n) => [["Подготовка стен", `${n} м²`], ["Поклейка обоев", `${n} м²`], ["Снятие старых обоев", `${n} м²`]], mats: (n) => [["Обои, рулон", `${Math.ceil(n / 10.6 * 1.1)} шт`], ["Клей для обоев, пачка", `${Math.ceil(Math.ceil(n / 10.6 * 1.1) / 2.5)} шт`], ["Грунтовка, 10 л", `${Math.ceil(n / 50)} шт`]] },
  plumbing: { site: "установка сантехники", lab: { per: "Точки", c2: "Место", c3: "Количество", c4: "Подключение и работы", model: "Материалы", kit: "Материалы", blankNote: "Количество и места сняты на объекте. Вопросы по замеру задавайте мастеру." }, room: "Санузел", unit: "точек",
    blank: (n) => ["Подвод воды: уточнить", "Слив: уточнить", "Перекрывающие краны: проверить"], inst: ["Подключение воды и слива", "Проверка на протечки", "Запуск"],
    works: (n) => [["Установка сантехники", `${n} точек`], ["Разводка труб", "по месту"], ["Проверка и запуск", `${n} точек`]], mats: (n) => [["Гибкая подводка", `${n * 2} шт`], ["Сифон", `${Math.max(1, Math.round(n / 3))} шт`], ["Фум-лента и герметик", "1 компл."], ["Крепёж и хомуты", `${Math.max(1, Math.ceil(n / 4))} компл.`]] },
};
function dirDocHref(kind, d, x) {
  const K = DOCK[d], n = Math.max(1, +(x.n || x.measure?.n || 1)), qn = String(x.id || x.no || "1").replace(/\D/g, "") || "1";
  const data = { doc: kind === "req" ? "req" : kind, by: "inst", order: qn, site: K.site, lab: { ...K.lab, editNote: "Документ замера: данные объекта, материалы и заметки. Цен, работ и оплаты в нём нет." }, obj: { client: x.client, phone: x.phone || "", address: x.addr || "Адрес уточняется" }, model: { name: "", maker: "" } };
  if (kind === "blank") Object.assign(data, { per: [{ n: 1, room: K.room, type: DIRS[d].n, size: `${n} ${K.unit}`, lines: K.blank(n), note: "", photos: 0 }], rows: [] });
  else if (kind === "sheet") Object.assign(data, { goods: false, per: [{ n: 1, room: K.room, type: x.work || DIRS[d].n, size: `${n} ${K.unit}`, lines: K.mats(n).map(([a, b]) => `${a}: ${b}`), inst: K.inst, note: "", photos: 0 }], rows: [], svc: { rows: K.works(n), exec: { who: "Игорь Волков" }, total: 0 } });
  else Object.assign(data, { mat: true, per: [], rows: K.mats(n) });
  const hash = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
  return kind === "req" ? `../door-calc/offer.html#${hash}` : `../door-calc/sheet.html${kind === "blank" ? "?doc=blank" : ""}#${hash}`;
}
function quoteDialog(s, x, config) {
  const src = srcOf(s, x.src), ord = x.orderId ? s.orders.find((o) => o.id === x.orderId) : null, digits = String(x.phone).replace(/\D/g, "");
  const facts = `<dl class="or-qfacts"><div><dt>Что считали</dt><dd>${esc(x.work)}</dd></div><div><dt>Сумма</dt><dd>${rub(x.sum)}</dd></div><div><dt>Создан</dt><dd>${agoLabel(x.d)}</dd></div><div><dt>Источник</dt><dd>${dot(src.color)}${esc(src.name)}</dd></div><div><dt>Телефон</dt><dd><a href="tel:+${digits}" data-testid="or-q-tel">${esc(x.phone)}</a></dd></div>${x.addr ? `<div><dt>Адрес</dt><dd>${esc(x.addr)}</dd></div>` : ""}<div><dt>Состояние</dt><dd><span class="or-qpill is-${x.status}">${Q_ST[x.status]}</span></dd></div></dl>${x.note ? `<p class="or-qnote" data-testid="or-q-note">${esc(x.note)}</p>` : ""}`;
  const calc = dirOf(x) !== "doors" ? (DIRS[dirOf(x)].calc ? `<a class="btn" href="${DIRS[dirOf(x)].calc}${calcTail}" data-testid="or-q-calc">${ic("calculator")} Открыть калькулятор</a>` : "") : `<a class="btn" href="../door-calc/wizard.html?ctx=lk&as=inst${calcTail}&client=${encodeURIComponent(x.client)}&demo=1&step=2" data-testid="or-q-calc">${ic("ruler")} Открыть расчёт</a>`;
  const qn = x.id.replace(/\D/g, ""), code = ((qn * 7919 + 2203) % 46656).toString(36).padStart(3, "0"), first = x.client.split(" ")[0];
  const reqPl = { doc: "req", order: qn, obj: { client: x.client, phone: x.phone, address: x.addr || "Адрес уточняется" }, model: { name: "Скандинавия 01", maker: "Фабрика «Север»" }, disc: 0, per: [{ n: 1, room: "Проём 1", type: "Межкомнатная", size: "870 × 2050, стена 300", lines: ["Полотно 800 мм", "Коробка", "Наличник 5 шт"] }, { n: 2, room: "Проём 2", type: "Межкомнатная", size: "770 × 2070, стена 100", lines: ["Полотно 600 мм", "Коробка", "Наличник 5 шт"] }], rows: [["Полотно 800 мм", 1, 9800], ["Полотно 600 мм", 1, 9800], ["Коробка", 2, 1570], ["Наличник", 10, 590]] };
  const DOCS = {
    kp: { chip: "КП", title: "КП клиенту", slug: "kp", href: `../kp/index.html?kind=install${dirOf(x) === "doors" ? "" : `&dir=${dirOf(x)}`}`, sub: `${rub(x.sum)} · расчёт, состав и стоимость`, text: (u) => `${first}, здравствуйте! Ваше коммерческое предложение: ${x.work}, ${rub(x.sum)}. Посмотрите по ссылке и сообщите решение: ${u}` },
    blank: { chip: "Бланк замера", title: "Бланк замера", slug: "zamer", href: dirOf(x) === "doors" ? "../door-calc/sheet.html?doc=blank" : dirDocHref("blank", dirOf(x), x), sub: dirOf(x) === "doors" ? "размеры и комплектация, без цен" : "площади и основание, без цен", text: (u) => `${first}, здравствуйте! Бланк замера: ${x.work}. Проверьте размеры и комплектацию: ${u}` },
    req: { chip: "Заявка", title: "Заявка продавцу", slug: "zayavka", href: dirOf(x) === "doors" ? "../door-calc/offer.html#" + btoa(unescape(encodeURIComponent(JSON.stringify(reqPl)))) : dirDocHref("req", dirOf(x), x), sub: "материалы и количество, без цен и услуг", text: (u) => `Заявка на товары: ${x.work}. Размеры и состав по ссылке: ${u}` },
    sheet: { chip: "Лист установщика", title: "Лист установщика", slug: "list", href: dirOf(x) === "doors" ? "../door-calc/sheet.html" : dirDocHref("sheet", dirOf(x), x), sub: "замер, материалы и работы", text: (u) => `Лист установщика: ${x.work}. Замер, комплектация и работы по ссылке: ${u}` },
  };
  const dk = DOCS[s.qDoc] ? s.qDoc : "kp", D = DOCS[dk], url = `https://remcard.ru/${D.slug}/${code}-${qn}`;
  const chips = Object.entries(DOCS).map(([k, v]) => `<button type="button" class="or-chip-b or-fchip ${dk === k ? "is-on" : ""}" aria-pressed="${dk === k}" data-or-action="q-doc:${k}:${x.id}" data-testid="or-q-doc-${k}">${v.chip}</button>`).join("");
  const docs = `<section class="or-qkp" data-testid="or-q-docs"><h4>Отправить клиенту</h4><div class="or-filter or-qdocs" role="group" aria-label="Документ" data-testid="or-q-doc-chips">${chips}</div>${window.rcShare.html({ id: `${dk === "kp" ? "or-share-quote" : "or-share-doc"}-${x.id}`, url, title: `${D.title}: ${x.work}`, sub: D.sub, text: D.text(url) })}<a class="btn" href="${D.href}" data-doc-view="${D.title}" data-testid="or-q-doc-open">${ic("file-text")} Открыть PDF</a><p class="muted or-hint">Ссылкой делитесь выше. PDF откроется здесь же: его можно скачать или отправить файлом.</p></section>`;
  const kp = "";
  const acts = x.status === "order" ? `${ord ? btn("Открыть заказ", `open:${ord.id}`, "primary", 'data-testid="or-q-go"') : ""}${calc}`
    : x.status === "lost" ? `${btn("Вернуть в работу", `q-back:${x.id}`, "primary", 'data-testid="or-q-back"')}${calc}`
    : `${btn("Сделать заказом", `q-order:${x.id}`, "primary", 'data-testid="or-q-order"')}${calc}${btn("Клиент отказался", `q-lost:${x.id}`, "", 'data-testid="or-q-lost"')}`;
  const edit = btn(`${ic("pencil")} Изменить данные`, `q-edit:${x.id}`, "", 'data-testid="or-q-edit"');
  return config.openDialog(x.client, `<div class="stack">${facts}${kp}${docs}<div class="row or-qacts">${acts}${edit}</div></div>`);
}
function quoteEditDialog(s, x, config) {
  const f = (name, label, val, extra = "") => `<label class="or-f"><span>${label}</span><input name="${name}" value="${esc(val ?? "")}" autocomplete="off" ${extra}></label>`;
  return config.openDialog("Данные просчёта", `<div class="stack or-dialog"><form class="stack" data-or-form="qedit" data-q="${x.id}">${f("client", "Клиент", x.client, 'data-testid="or-qe-client"')}${f("phone", "Телефон", x.phone, 'type="tel" inputmode="tel" placeholder="+7 ___ ___ __ __" data-testid="or-qe-phone"')}${f("addr", "Адрес (можно позже)", x.addr, 'placeholder="Улица, дом, квартира" data-testid="or-qe-addr"')}${f("work", "Что считали", x.work, 'data-testid="or-qe-work"')}${f("sum", "Сумма, ₽", x.sum, 'inputmode="numeric" data-testid="or-qe-sum"')}<label class="or-f"><span>Источник</span><select name="src" data-testid="or-qe-src">${s.sources.filter((y) => y.id !== "pr").map((y) => `<option value="${y.id}" ${y.id === x.src ? "selected" : ""}>${esc(y.name)}</option>`).join("")}</select></label><label class="or-f"><span>Заметка</span><textarea name="note" rows="3" placeholder="О чём договорились, что важно клиенту" data-testid="or-qe-note">${esc(x.note || "")}</textarea></label><div class="row"><button type="submit" class="btn primary" data-testid="or-qe-save">Сохранить</button>${btn("Отмена", `q-open:${x.id}`, "", 'data-testid="or-qe-cancel"')}</div></form></div>`);
}
const reqOpen = (x) => x.items.filter((i) => !i.done);
const reqQty = (i) => `${i.q}${i.unit ? ` ${i.unit}` : ""}`;
const reqPill = (st) => `<span class="or-qpill ${REQ_ST[st][1] ? `is-${REQ_ST[st][1]}` : ""}">${REQ_ST[st][0]}</span>`;
function renderReqs(s, config) {
  ensureDirs(s, config);
  const all = config.empty ? [] : (s.reqs || []).filter((x) => visDir(s, x)), flt = s.rOrd && s.rOrd !== "all" ? all.filter((x) => x.id === s.rOrd) : all;
  const add = btn(`${ic("plus")}<span>Новый список</span>`, "r-new", "primary or-pipe-new", 'data-testid="or-req-new"');
  if (!all.length) return `<section class="panel or-start" data-testid="or-r-empty"><p class="or-eyebrow">Покупки</p><h2>Что купить для заказов</h2><p class="muted">Соберите список: из расчёта и расходники. Отправьте заявку продавцам RemCard, ссылкой или PDF.</p><div class="row or-start-actions">${add}</div></section>`;
  const buy = flt.reduce((a, x) => a + reqOpen(x).length, 0), done = flt.reduce((a, x) => a + x.items.length - reqOpen(x).length, 0);
  const chip = (id, label, n) => `<button type="button" class="or-chip-b or-fchip ${s.rStage === id ? "is-on" : ""}" aria-pressed="${s.rStage === id}" data-or-action="r-stage:${id}" data-testid="or-r-stage-${id}">${label}<b>${n}</b></button>`;
  const list = flt.filter((x) => (s.rStage === "done" ? x.items.length - reqOpen(x).length > 0 : reqOpen(x).length > 0)).sort((a, b) => b.d - a.d);
  const cards = list.map((x) => { const open = reqOpen(x), sum = x.items.reduce((a, i) => a + i.sum, 0);
    return `<button type="button" class="or-pipe-card or-qcard" data-or-action="r-open:${x.id}" data-testid="or-r-${x.id}" data-r-status="${x.status}">
      <span class="or-pipe-top"><strong>${esc(x.client)}</strong>${reqPill(x.status)}</span>
      <small class="or-pipe-who">${s.dirs && s.dirs.length > 1 ? `<b class="or-dirtag">${DIRS[dirOf(x)].n}</b> ` : ""}${esc(x.work)}</small>
      <small class="or-pipe-meta"><span>Купить ${open.length} из ${x.items.length}</span>${sum ? `<span>по расчётам ${rub(sum)}</span>` : ""}${x.replies.length && x.status !== "bought" ? `<span class="or-qpill is-think">Ответы · ${x.replies.length}</span>` : ""}</small>
      <span class="or-pipe-next">Открыть список${ic("chevron-right")}</span></button>`; }).join("");
  return `<div class="or-pipe-head"><div class="or-filter" role="group" aria-label="Покупки" data-testid="or-r-stages">${chip("buy", "Купить", buy)}${chip("done", "Куплено", done)}</div>${add}</div>
    <label class="or-qsel or-rord"><span>Заказ</span><select data-or-input="rord" data-testid="or-r-ord"><option value="all">Все заказы</option>${all.map((x) => `<option value="${x.id}" ${s.rOrd === x.id ? "selected" : ""}>${esc(x.client)}, ${esc(x.work)}</option>`).join("")}</select></label>
    <div class="or-pipe-list" data-testid="or-r-list">${cards || '<p class="muted">В этом разделе пока ничего нет.</p>'}</div>`;
}
/* Покупки одного заказа: как вкладка «Покупки» этапа. */
function reqDialog(s, x, config) {
  const open = reqOpen(x), sum = x.items.reduce((a, i) => a + i.sum, 0), made = x.status !== "draft" || x.touched;
  const row = (i, k) => `<div class="or-ritem ${i.done ? "is-done" : ""}" data-testid="or-r-item"><label class="or-ritem-c"><input type="checkbox" ${i.done ? "checked" : ""} data-or-action="r-chk:${x.id}:${k}" aria-label="Куплено: ${esc(i.name)}"><span class="or-ritem-t"><strong>${esc(i.name)}</strong><small>${i.g === "calc" ? `${esc(reqQty(i))} · ${rub(i.sum)} · расчёт «${esc(i.from)}»` : i.nav ? "из памятки" : "своя позиция"}</small></span></label>${i.g === "own" ? `<span class="or-step"><button type="button" class="btn" aria-label="Меньше" data-or-action="r-qty:${x.id}:${k}:-1">${ic("minus")}</button><b>${i.q}</b><button type="button" class="btn" aria-label="Больше" data-or-action="r-qty:${x.id}:${k}:1">${ic("plus")}</button></span><button type="button" class="btn or-ritem-x" aria-label="Убрать позицию" data-or-action="r-del:${x.id}:${k}">${ic("x")}</button>` : ""}</div>`;
  const grp = (g, title) => { const l = x.items.map((i, k) => [i, k]).filter(([i]) => i.g === g); return l.length ? `<div class="stack" data-testid="or-r-${g}"><p class="rt-label or-rlabel">${title} · ${l.length}</p>${l.map(([i, k]) => row(i, k)).join("")}${g === "calc" ? '<small class="muted">Количество и цены меняются в расчёте: список обновится сам.</small>' : ""}</div>` : ""; };
  const memoOpen = s.rMemo != null ? s.rMemo : !x.items.length;
  const memo = `<details class="or-qmore or-rmemo" data-testid="or-r-memo" ${memoOpen ? "open" : ""}><summary>Памятка: что обычно покупают${dirOf(x) === "doors" ? " при установке" : ` для работы «${esc(DIRS[dirOf(x)].n.toLowerCase())}»`}</summary>${dirMemo(dirOf(x)).map(([id, name, hint]) => `<div class="or-rmemo-row"><span><strong>${esc(name)}</strong><small>${esc(hint)}</small></span>${x.items.some((i) => i.nav === id) ? `<span class="muted">${ic("check")} В списке</span>` : `<button type="button" class="btn" data-or-action="r-memo:${x.id}:${id}" data-testid="or-r-memo-add">${ic("plus")} В список</button>`}</div>`).join("")}</details>`;
  const cmp = x.status === "replied";
  const banner = `<div class="or-rbanner" data-testid="or-r-banner"><span class="or-ico">${ic("clipboard-list")}</span><div><strong>Заявка на материалы${made ? ` № ${esc(x.num)}` : ""}</strong><small>${made && x.status !== "draft" ? `${REQ_ST[x.status][0]}. Позиций в заявке: ${open.length}.` : "Лист с разбивкой: что и сколько нужно. Отправьте продавцам RemCard, ссылкой или PDF-файлом."}</small></div>${btn(`${ic(cmp ? "scale" : made ? "eye" : "file-plus-2")} ${cmp ? "Сравнить ответы" : made ? "Открыть заявку" : "Сформировать заявку"}`, `r-req:${x.id}:${cmp ? "replies" : "form"}`, cmp || !made ? "primary" : "", 'data-testid="or-r-req"')}</div>`;
  return config.openDialog("Покупки по заказу", `<div class="stack or-dialog" data-testid="or-r-dialog"><dl class="or-qfacts"><div><dt>Клиент</dt><dd>${esc(x.client)}, ${esc(x.work)}</dd></div><div><dt>Куплено</dt><dd>${x.items.length - open.length} из ${x.items.length}</dd></div>${sum ? `<div><dt>Материалы по расчётам</dt><dd>${rub(sum)}</dd></div>` : ""}</dl>${open.length || made ? banner : ""}
    <section class="stack" data-testid="or-r-items">${grp("calc", "Из расчёта")}${grp("own", "Добавлено вручную")}${x.items.length ? "" : '<p class="muted">Список пока пуст. Добавьте позиции или возьмите их из памятки.</p>'}</section>${memo}
    <form class="or-radd" data-or-form="radd" data-r="${x.id}"><input name="name" placeholder="Что купить" autocomplete="off" aria-label="Что купить" data-testid="or-r-name"><input name="q" value="1" inputmode="numeric" aria-label="Сколько" data-testid="or-r-q"><button class="btn" type="submit" data-testid="or-r-add">${ic("plus")} Добавить</button></form>
    <div class="row"><button type="button" class="btn" data-or-action="r-find" data-testid="or-r-find">${ic("shopping-bag")} Найти товары в каталоге</button></div>
    <small class="muted">Список видите вы и исполнители заказа, клиент его не видит. Что купили, внесите в расходы заказа, чтобы сумма попала в «Деньги».</small>
    <div class="row or-qacts">${x.status === "draft" && !x.touched ? btn("Удалить список", `r-rm:${x.id}`, "", 'data-testid="or-r-rm"') : ""}</div></div>`);
}
/* Заявка на материалы: что в заявке, лист, отправка (продавцам RemCard, ссылкой, PDF) и ответы. */
function reqScreen(s, x, config, view = "form") {
  x.touched = true;
  const open = reqOpen(x), items = open.filter((i) => !x.off[i.id]), noQty = items.filter((i) => !i.q).length;
  const url = `remcard.ru/z/${x.num.slice(3)}-DEMO`, first = x.client.split(" ")[0];
  const groups = [["calc", "Из расчёта"], ["own", "Дополнительно"]].map(([g, t]) => ({ t, l: items.filter((i) => i.g === g) })).filter((g) => g.l.length);
  const pl = { doc: "req", mat: 1, order: x.num.slice(3), obj: { client: x.client, phone: "", address: "" }, model: { name: "", maker: "" }, disc: 0, per: [], rows: items.map((i) => [i.name, reqQty(i), 0]) };
  const href = "../door-calc/offer.html#" + btoa(unescape(encodeURIComponent(JSON.stringify(pl))));
  const tabs = x.status === "draft" ? "" : `<div class="or-filter or-rtabs" role="tablist">${[["form", "Заявка"], ["replies", `Ответы${x.replies.length ? ` · ${x.replies.length}` : ""}`]].map(([k, l]) => `<button type="button" class="or-chip-b or-fchip ${view === k ? "is-on" : ""}" role="tab" aria-selected="${view === k}" data-or-action="r-req:${x.id}:${k}" data-testid="or-r-tab-${k}">${l}</button>`).join("")}</div>`;
  const pick = s.rPick ? `<div class="stack or-rpick">${[["calc", "Из расчёта"], ["own", "Дополнительно"]].map(([g, t]) => { const l = open.filter((i) => i.g === g); return l.length ? `<p class="rt-label or-rlabel">${t}</p>${l.map((i) => `<label class="or-rchk"><input type="checkbox" ${x.off[i.id] ? "" : "checked"} data-or-action="r-off:${x.id}:${i.id}"><span><b>${esc(i.name)}</b><small>${esc(reqQty(i))}</small></span></label>`).join("")}` : ""; }).join("")}</div>` : "";
  const set = `<section class="stack" data-testid="or-r-set"><h4>Что в заявке</h4><details class="or-qmore" ${s.rPick ? "open" : ""}><summary data-or-action="r-pick">Позиции: ${items.length} из ${open.length}<small class="muted"> · купленное в заявку не попадает</small></summary>${pick}</details>
    <label class="or-f"><span>Нужно к</span><input type="date" value="${esc(x.need)}" data-or-input="rneed:${x.id}" data-testid="or-r-need"></label>
    <label class="or-f"><span>Получение</span><select data-or-input="rget:${x.id}" data-testid="or-r-get"><option value="delivery" ${x.get === "delivery" ? "selected" : ""}>Доставка на объект</option><option value="pickup" ${x.get === "pickup" ? "selected" : ""}>Самовывоз</option></select></label>
    <label class="or-f"><span>Комментарий для продавца</span><textarea rows="3" maxlength="400" data-or-input="rnote:${x.id}" placeholder="Например: нужен счёт на ИП, разгрузка до квартиры" data-testid="or-r-note">${esc(x.note)}</textarea></label>
    <button type="button" class="btn" data-or-action="r-open:${x.id}" data-testid="or-r-edit">${ic("pencil")} Изменить список покупок</button></section>`;
  const sheet = `<section class="or-rsheet" data-testid="or-r-sheet"><small>Заявка на материалы · № ${esc(x.num)}</small><strong>${esc(x.client)}, ${esc(x.work)}</strong><span>${items.length} позиций · нужно к ${esc(x.need.split("-").reverse().join("."))} · ${x.get === "pickup" ? "самовывоз" : "доставка на объект"}</span>${groups.map((g) => `<p class="rt-label or-rlabel">${g.t} · ${g.l.length}</p>${g.l.map((i, k) => `<div class="or-rsheet-row"><span>${k + 1}. ${esc(i.name)}</span><b>${esc(reqQty(i))}</b></div>`).join("")}`).join("")}<small class="or-rsheet-ft">Заявка сформирована в RemCard. Ответьте по ссылке ${esc(url)}: цена, наличие и срок по каждой позиции.</small></section>`;
  const seller = (y) => `<label class="or-rchk"><input type="checkbox" ${x.sellers.includes(y.id) ? "checked" : ""} data-or-action="r-sel:${x.id}:${y.id}"><span><b>${esc(y.name)}</b><small>${esc(y.about)} · ${esc(y.city)}</small></span>${x.replies.some((p) => p.sid === y.id) ? "<em>Ответил</em>" : x.sent[y.id] ? "<em>Ждём ответа</em>" : ""}</label>`;
  const fresh = x.sellers.filter((id) => !x.sent[id]).length;
  const send = `<section class="stack or-rsend" data-testid="or-r-send"><div class="row between"><h4>Отправить заявку</h4>${reqPill(x.status)}</div>${noQty ? `<p class="notice">Не у всех позиций указано количество. Впишите его в списке покупок.</p>` : ""}
    <div class="stack"><p><strong>${ic("store")} Продавцам RemCard</strong><br><small class="muted">Заявка придёт в кабинет продавца. Цены, наличие и срок он пришлёт вам в ответ.</small></p>${REQ_SELLERS.map(seller).join("")}${btn(`${ic("send")} ${fresh ? `Отправить · ${fresh}` : "Отправить"}`, `r-send:${x.id}`, fresh ? "primary" : "", `data-testid="or-r-send-sellers" ${fresh ? "" : "disabled"}`)}</div>
    <div class="stack"><p><strong>${ic("link")} Ссылкой</strong><br><small class="muted">Для любого продавца: откроет заявку в браузере и ответит без регистрации.</small></p>${window.rcShare.html({ id: `or-share-req-${x.id}`, url: `https://${url}`, title: `Заявка на материалы ${x.num}`, sub: `${items.length} поз., без цен`, text: `Здравствуйте! Заявка на материалы для ${first}: ${x.work}. Состав и ответ по ссылке: https://${url}` })}</div>
    <div class="stack"><p><strong>${ic("file-down")} PDF-файлом</strong><br><small class="muted">Лист А4: приложить к письму, переслать в мессенджере или распечатать.</small></p><a class="btn" href="${href}" data-doc-view="Заявка на материалы" data-testid="or-r-pdf">${ic("file-text")} Открыть PDF</a></div>
    ${x.log.length ? `<ul class="or-rlog" data-testid="or-r-log">${x.log.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}</section>`;
  const cheapest = x.replies.length ? x.replies.reduce((a, b) => (b.sum < a.sum ? b : a)).id : "";
  const replies = `<section class="stack" data-testid="or-r-replies">${x.replies.length ? x.replies.map((p) => `<article class="or-rrep ${x.pick === p.id ? "is-pick" : ""}" data-testid="or-r-reply"><div class="row between"><strong>${esc(p.name)}</strong><b>${rub(p.sum)}</b></div><small class="muted">${esc(p.avail)} · срок: ${esc(p.term)}${p.id === cheapest ? " · дешевле всех" : ""}</small>${x.status === "bought" ? (x.pick === p.id ? "<span class=\"or-qpill is-order\">Куплено здесь</span>" : "") : x.pick === p.id ? `<span class="or-qpill is-think">Выбран</span> ${btn("Отменить выбор", `r-unpick:${x.id}`, "")}` : btn("Выбрать продавца", `r-choose:${x.id}:${p.id}`, "primary", 'data-testid="or-r-choose"')}</article>`).join("") : '<p class="muted">Ответов пока нет. Они появятся здесь, когда продавцы откликнутся.</p>'}
    ${!x.replies.length && x.sellers.length ? btn("Показать ответы продавцов (демо)", `r-demo:${x.id}`, "", 'data-testid="or-r-demo"') : ""}
    ${x.status === "chosen" ? btn(`${ic("shopping-cart")} Куплено`, `r-bought:${x.id}`, "primary", 'data-testid="or-r-bought"') : ""}</section>`;
  return config.openDialog("Заявка на материалы", `<div class="stack or-dialog" data-testid="or-r-reqdlg"><small class="muted">${esc(x.client)} · ${esc(x.work)} · № ${esc(x.num)}</small>${tabs}${view === "replies" ? replies : `${set}${sheet}${send}`}</div>`);
}
function newReqDialog(s, config) {
  const refs = [...s.quotes.filter((q) => q.status !== "lost" && visDir(s, q)).map((q) => [q.id, `Просчёт: ${q.client}, ${q.work}`]), ...s.orders.filter((o) => o.status !== "done" && o.client && visDir(s, o)).slice(0, 8).map((o) => [o.id, `Заказ №${o.no}: ${o.client}`])];
  return config.openDialog("Новый список покупок", `<form class="stack or-dialog" data-or-form="rnew" data-testid="or-r-newform">
    <label class="or-f"><span>Для какого заказа или просчёта</span><select name="ref" data-testid="or-r-ref">${refs.map(([id, l]) => `<option value="${id}">${esc(l)}</option>`).join("")}</select></label>
    <label class="or-rkind"><input type="checkbox" name="goods" data-testid="or-r-goods"> Продаю товар клиенту: добавить товары из расчёта</label>
    <p class="muted or-hint">Расходники подставятся по объёму работ. Состав можно править.</p><button class="btn primary" type="submit" data-testid="or-r-create">Создать список</button></form>`);
}
function ensureDirs(s, config) {
  if (s.kind !== "self") return;
  const want = (config.dirs || ["doors"]).map((m) => DIR_OF_MODE[m]).filter(Boolean), ids = Object.keys(DIRS).filter((d) => want.includes(d));
  s.dirs = ids.length ? ids : ["doors"];
  if (!s.dir || (s.dir !== "all" && !s.dirs.includes(s.dir))) s.dir = "all";
  if (s.dirs.length > 1 && !s.multi) {
    s.multi = 1; const x = dirExtras(); s.orders.push(...x.orders); s.quotes.push(...x.quotes); s.qSeq = 11; s.seq = Math.max(s.seq, 25);
    const t1 = x.orders[0], w1 = x.orders[2], p1 = x.orders[3];
    s.reqs.push(mkReq("r4", "ЗМ-024", t1.client, "14 м²", "t1", -1, "draft", dirKit("tiles", 14, "Плитка в ванной", true), { dir: "tiles" }), mkReq("r5", "ЗМ-025", w1.client, "48 м²", "w1", -2, "draft", dirKit("wallpaper", 48, "Поклейка обоев", false), { dir: "wallpaper" }), mkReq("r6", "ЗМ-026", p1.client, "6 точек", "p1", 0, "draft", dirKit("plumbing", 6, "Сантехника", false), { dir: "plumbing" }));
  }
}
const dirBar = (s) => (s.dirs && s.dirs.length > 1 ? `<div class="or-filter or-dirs" role="group" aria-label="Направление" data-testid="or-dirs">${[["all", "Все"], ...s.dirs.map((d) => [d, DIRS[d].n])].map(([id, l]) => `<button type="button" class="or-chip-b or-fchip ${s.dir === id ? "is-on" : ""}" aria-pressed="${s.dir === id}" data-or-action="dir:${id}" data-testid="or-dir-${id}">${l}</button>`).join("")}</div>` : "");
function dirRates(s) {
  s.rates = s.rates || {};
  if (s.dir === "all") return `<section class="panel or-card" data-testid="or-drates-all"><p class="or-eyebrow">Мои расценки</p><h3>Выберите направление</h3><p class="muted">У каждого направления свои единицы: проём, квадратный метр, точка.</p><div class="stack">${s.dirs.map((d) => `<button type="button" class="or-pipe-card" data-or-action="dir:${d}" data-testid="or-drate-go-${d}"><span class="or-pipe-top"><strong>${DIRS[d].n}</strong><b>за ${DIRS[d].unit}</b></span><span class="or-pipe-next">Открыть расценки${ic("chevron-right")}</span></button>`).join("")}</div></section>`;
  const D = DIRS[s.dir], list = s.rates[s.dir] || (s.rates[s.dir] = D.rates.map(([n, u, p]) => ({ n, u, p })));
  const sg = STG[s.dir];
  return `<section class="stack" data-testid="or-drates">${sg ? `<div class="or-mypart" data-testid="or-mypart"><span class="or-stg">Этап ${sg[0]}</span><div><strong>Ваш участок в общем проекте: ${esc(sg[1])}</strong><small class="muted">Работы нумеруются ${sg[0]}.1, ${sg[0]}.2 и так далее. У других специалистов номера другие, при передаче в проект они не пересекутся.</small></div></div>` : ""}<p class="muted">Ваши цены на работы: ${esc(D.n.toLowerCase())}. Они подставляются в просчёты и заказы.</p>
    <div class="or-table" role="table">${list.map((r, k) => `<div class="or-tr or-drate" role="row"><span role="cell"><strong>${sg ? `<em class="or-wn">${sg[0]}.${k + 1}</em>` : ""}${esc(r.n)}</strong><small class="muted">за ${esc(r.u)}</small></span><span role="cell"><b>${rub(r.p)}</b></span><button type="button" class="or-x" aria-label="Удалить расценку" data-or-action="rate-del:${k}">${ic("x")}</button></div>`).join("")}</div>
    <form class="or-radd or-rateadd" data-or-form="rateadd" data-testid="or-rate-form"><input name="name" placeholder="Своя расценка" autocomplete="off" aria-label="Название расценки"><input name="p" inputmode="numeric" placeholder="₽" aria-label="Цена"><button class="btn" type="submit" data-testid="or-rate-add">${ic("plus")} Добавить</button></form></section>`;
}
function ownCalcDialog(s, config, id, dir) {
  const D = DIRS[dir], list = (s.rates && s.rates[dir]) || D.rates.map(([n, u, p]) => ({ n, u, p })), o = id ? s.orders.find((y) => y.id === id) : null;
  const rows = list.slice(0, 5).map((r, k) => `<div class="or-own-row"><span><strong>${esc(r.n)}</strong><small class="muted">${rub(r.p)} за ${esc(r.u)}</small></span><input name="q${k}" inputmode="numeric" placeholder="0" aria-label="Сколько: ${esc(r.n)}"><input type="hidden" name="p${k}" value="${r.p}"></div>`).join("");
  return config.openDialog(`Свой расчёт · ${D.n}`, `<form class="stack or-dialog" data-or-form="owncalc" data-id="${id || ""}" data-dir="${dir}" data-testid="or-own-form">
    ${o ? `<p class="muted">${esc(o.client)}, ${esc(o.work)}</p>` : `<label class="or-f"><span>Клиент</span><input name="client" placeholder="Имя" autocomplete="off" data-testid="or-own-client"></label>`}
    <p class="muted or-hint">Впишите, сколько чего нужно. Цены берутся из «Моих расценок».</p>${rows}
    <div class="or-own-row or-own-x"><input name="xn" placeholder="Своя позиция" aria-label="Своя позиция"><input name="xq" inputmode="numeric" placeholder="Сколько" aria-label="Сколько"><input name="xp" inputmode="numeric" placeholder="Цена ₽" aria-label="Цена"></div>
    <button class="btn primary" type="submit" data-testid="or-own-save">${o ? "Сохранить расчёт" : "Сохранить просчёт"}</button></form>`);
}
function renderPipe(s, config) {
  ensureDirs(s, config);
  const tabs = `<div class="or-tabs" role="tablist" aria-label="Раздел «Проекты»">${[["orders", "Заказы"], ["quotes", "Просчёты"], ["reqs", "Покупки"], ["rates", "Мои расценки"]].map(([id, label]) => `<button type="button" role="tab" class="or-tab ${s.pipeTab === id ? "is-on" : ""}" aria-selected="${s.pipeTab === id}" data-or-action="pipe-tab:${id}" data-testid="or-pipe-tab-${id}">${label}</button>`).join("")}</div>${dirBar(s)}`;
  if (s.pipeTab === "quotes") return `<div class="or-pipe" data-testid="or-pipe" data-or-pipe="quotes">${tabs}${s.flash ? `<p class="or-flash" role="status" data-testid="or-flash">${ic("check")} ${esc(s.flash)}</p>` : ""}${renderQuotes(s, config)}</div>`;
  if (s.pipeTab === "reqs") return `<div class="or-pipe" data-testid="or-pipe" data-or-pipe="reqs">${tabs}${s.flash ? `<p class="or-flash" role="status" data-testid="or-flash">${ic("check")} ${esc(s.flash)}</p>` : ""}${renderReqs(s, config)}</div>`;
  if (s.pipeTab === "rates") return `<div class="or-pipe" data-testid="or-pipe" data-or-pipe="rates">${tabs}${s.dirs && s.dirs.length > 1 && s.dir !== "doors" ? dirRates(s) : config.doorRates ? config.doorRates() : ""}</div>`;
  const all0 = config.empty ? [] : s.orders.filter((o) => visBase(s, o)), all = all0.filter((o) => visDir(s, o)), sortKey = (o) => (o.status === "done" ? 2e4 - (o.day ?? 0) : o.day == null ? 1e4 : o.day * 1e2 + (parseInt(o.time, 10) || 0));
  const list = all.filter((o) => (s.pipeStage === "all" ? true : stageOf(o) === s.pipeStage)).sort((a, b) => sortKey(a) - sortKey(b));
  const count = (id) => all.filter((o) => stageOf(o) === id).length;
  const chip = (id, label, n) => `<button type="button" class="or-chip-b or-fchip ${s.pipeStage === id ? "is-on" : ""}" aria-pressed="${s.pipeStage === id}" data-or-action="pipe-stage:${id}" data-testid="or-pipe-stage-${id}">${label}<b>${n}</b></button>`;
  const add = `<button type="button" class="btn primary or-pipe-new" data-or-action="new:" data-testid="or-pipe-new">${ic("plus")}<span>Новый заказ</span></button>`;
  if (!all0.length) return `<div class="or-pipe" data-testid="or-pipe" data-or-pipe="orders">${tabs}
    <section class="panel or-start" data-testid="or-pipe-empty"><p class="or-eyebrow">С чего начать</p><h2>Добавьте первый заказ</h2><p class="muted">Заказ начинается с замера. Дальше расчёт, монтаж и оплата: каждый шаг подсказывает следующий.</p>
      <ol class="or-steps"><li class="is-now"><b>Замер</b><small>Проёмы и размеры по каждому.</small></li><li><b>Расчёт</b><small>Только услуги или двери вместе с установкой. Клиент получает КП одной ссылкой.</small></li><li><b>Монтаж</b><small>Дата в календаре, лист установщика, фото.</small></li><li><b>Оплата</b><small>Оплаты клиента и расчёты с партнёром в кошельке.</small></li></ol>
      <div class="row or-start-actions">${add}</div></section></div>`;
  const assign = s.assign ? `<button type="button" class="or-att-item or-pipe-assign" data-or-action="open-assign" data-testid="or-pipe-assign"><span class="or-ico">${ic("inbox")}</span><span><strong>Вам поручают заказ: ${esc(s.assign.from)}</strong><small>${esc(s.assign.work)} · ${dayLabel(s.assign.day)} · вам ${rub(s.assign.pay)}</small></span>${ic("chevron-right")}</button>` : "";
  return `<div class="or-pipe" data-testid="or-pipe" data-or-pipe="orders">${tabs}
    <div class="or-pipe-head"><div class="or-filter" role="group" aria-label="Этап заказа" data-testid="or-pipe-stages">${chip("all", "Все", all.length)}${PIPE.map(([id, label]) => chip(id, label, count(id))).join("")}${chip("closed", "Закрыты", count("closed"))}</div>${add}</div>
    ${s.pipeStage === "all" && (s.dir === "all" || s.dir === "doors") ? assign : ""}
    ${list.length ? `<div class="or-pipe-list" data-testid="or-pipe-list">${list.map((o) => pipeCard(s, o)).join("")}</div>` : `<p class="muted or-empty-day" data-testid="or-pipe-none">На этом этапе заказов нет.</p>`}
  </div>`;
}

/* ——— 193. Главная монтажника ——— */
function dirHome(s, config) {
  if (!s.dirs || s.dirs.length < 2) return "";
  const cards = s.dirs.map((d) => {
    const D = DIRS[d], mine = s.orders.filter((o) => dirOf(o) === d && o.status !== "done"), today = mine.filter((o) => o.day != null && 0 >= o.day && 0 < o.day + (o.span || 1)).length;
    const href = d === "doors" ? `../door-calc/wizard.html?ctx=lk&as=inst${config.calcTail || ""}` : `${D.calc}${config.calcTail || ""}`;
    const calc = href ? `<a class="btn or-dh-calc" href="${href}" data-testid="or-dh-calc-${d}">${ic("calculator")}<span>Расчёт</span></a>` : `<button type="button" class="btn or-dh-calc" data-or-action="own-calc::${d}" data-testid="or-dh-calc-${d}">${ic("calculator")}<span>Расчёт</span></button>`;
    return `<div class="or-dh ${s.dir === d ? "is-on" : ""}" data-testid="or-dh-${d}"><button type="button" class="or-dh-main" aria-pressed="${s.dir === d}" data-or-action="dir:${s.dir === d ? "all" : d}"><strong>${D.n} ${stgTag(d)}</strong><small>${mine.length ? `в работе: ${mine.length}${today ? ` · сегодня: ${today}` : ""}` : "заказов нет"}</small></button>${calc}</div>`;
  }).join("");
  return `<section class="or-dirhome" data-testid="or-dirhome"><div class="or-dh-head"><h2>Направления</h2>${s.dir !== "all" ? `<button type="button" class="linkbtn" data-or-action="dir:all" data-testid="or-dh-all">Показать все</button>` : ""}</div><div class="or-dh-grid">${cards}</div></section>`;
}
function renderHome(s, empty, config) {
  const lead = s.kind === "lead", emp = s.kind === "emp";
  const fab = emp || s.kind === "self" || s.cab ? "" : `<button type="button" class="btn primary or-fab" data-or-action="create" data-testid="or-create" aria-label="Создать">${ic("plus")}<span>Создать</span></button>`;
  const foot = lead && s.cab ? "" : lead ? `<p class="or-foot muted">Вы отметили: ${doesRu(s.does).toLowerCase()}. <button type="button" class="linkbtn" data-or-action="does" data-testid="or-does-link">Изменить</button></p>`
    : emp ? `<p class="or-foot muted">Заказы вам поручает ${orgW(s, "n")}. Сумму заказа и цены товара вы не видите.</p>`
    : `<p class="or-foot muted">Вы работаете: ${esc(modeText(s.mode))}. <button type="button" class="linkbtn" data-or-action="mode" data-testid="or-mode-link">Изменить</button></p>`;
  if (lead && (empty || !s.orders.length)) return `<div class="or-home is-empty" data-testid="or-home">
    <section class="panel or-start" data-testid="or-start"><p class="or-eyebrow">С чего начать</p><h2>Настройте службу сервиса</h2><p class="muted">Три шага, и заказы на установку можно вести здесь: от расчёта до оплаты исполнителю.</p>
      <ol class="or-steps"><li class="is-now"><b>Впишите цены на услуги</b><small>Один раз. Дальше расчёт собирается сам по замеру.</small></li><li><b>Добавьте исполнителей</b><small>Своих сотрудников и партнёров-монтажников.</small></li><li><b>Создайте первый заказ</b><small>Клиент, адрес и дата. Потом расчёт и поручение исполнителю.</small></li></ol>
      <div class="row or-start-actions">${btn("Расценки", "tab:rates", "primary", 'data-testid="or-start-rates"')}${btn("Исполнители", "tab:team")}${btn(`${ic("plus")} Добавить заказ`, "new", "", 'data-testid="or-start-new"')}</div></section>${foot}</div>`;
  if (emp && !s.orders.length) return `<div class="or-home is-empty" data-testid="or-home">${attentionBlock(s)}<section class="panel or-start"><h2>Заказов пока нет</h2><p class="muted">Когда ${orgW(s, "n")} поручит вам заказ, он появится здесь и в календаре.</p></section>${foot}</div>`;
  if (empty || !s.orders.length) return `<div class="or-home is-empty" data-testid="or-home">
    <section class="panel or-start" data-testid="or-start"><p class="or-eyebrow">С чего начать</p><h2>Добавьте первый заказ</h2><p class="muted">Заказ — это клиент, адрес и дата. Остальное допишете позже: замер, расчёт, оплату.</p>
      <ol class="or-steps"><li class="is-now"><b>Добавьте заказ</b><small>Он появится в календаре, а накануне вы увидите его на главной.</small></li><li><b>Впишите свои цены на установку</b><small>Один раз. Дальше расчёт собирается сам по замеру.</small></li><li><b>Найдите магазины-партнёров</b><small>Они смогут поручать вам заказы, а расчёты с ними будут в кошельке.</small></li></ol>
      <div class="row or-start-actions">${btn(`${ic("plus")} Добавить заказ`, "new", "primary", 'data-testid="or-start-new"')}<button type="button" class="btn" data-or-action="rates" data-testid="or-start-rates">Мои цены</button><button type="button" class="btn" data-action="nav:partners">Найти магазины</button></div></section>${foot}${fab}</div>`;
  const cal = s.cal === "list" ? listView(s) : `<div class="or-cal-body">${weekStrip(s)}${monthGrid(s)}</div>`;
  return `<div class="or-home ${emp || s.kind === "self" || s.cab ? "or-home--nofab" : ""}" data-testid="or-home" data-or-cal="${s.cal}">
    <div class="or-col-main">
      ${dirHome(s, config)}${nextCard(s)}${attentionBlock(s)}
      <section class="or-cal" data-testid="or-cal"><div class="or-cal-head"><h2>Календарь</h2><div class="or-seg" role="group" aria-label="Вид календаря">${[["week", "Неделя"], ["month", "Месяц"], ["list", "Список"]].map(([id, label]) => `<button type="button" class="or-seg-b or-seg-${id} ${s.cal === id ? "is-on" : ""}" data-or-action="cal:${id}" aria-pressed="${s.cal === id}" data-testid="or-cal-${id}">${label}</button>`).join("")}</div></div>${lead ? leadFilter(s) : ""}${cal}</section>
    </div>
    <div class="or-col-side">${s.cal === "list" ? "" : dayList(s)}${lead ? (s.cab ? leadMoneyLine(s) : "") : emp ? empMonth(s) : moneyLine(s)}${foot}</div>${fab}
  </div>${config.quick || ""}`;
}

/* ——— 194. Новый заказ ——— */
function renderNew(s) {
  const e = s.edit || {}, isEdit = !!e.id;
  const dayVal = e.day != null ? iso(dayAt(e.day)) : "";
  const busy = e.day != null ? onDay(s, e.day).filter((o) => o.id !== e.id).length : 0;
  const srcChips = s.sources.filter((x) => x.id !== "pr").map((x) => `<label class="or-chip"><input type="radio" name="src" value="${x.id}" ${(e.src || (s.kind === "self" ? "own" : s.sources[0].id)) === x.id ? "checked" : ""}><span>${dot(x.color)}${esc(x.name)}</span></label>`).join("") + `<label class="or-chip"><input type="radio" name="src" value="__new"><span>${ic("plus")} Другой</span></label>`;
  const works = DIRS[e.dir || "doors"].works, multi = s.dirs && s.dirs.length > 1 && !isEdit;
  return `<div class="or-page" data-testid="or-new">${back(isEdit ? "К заказу" : backHome)}
    <form class="panel stack or-form" data-or-form="order" novalidate>
      ${multi ? `<fieldset class="or-fs"><legend>Направление</legend><div class="or-chips" data-testid="or-f-dir">${s.dirs.map((d) => `<button type="button" class="or-chip-b or-fchip ${(e.dir || "doors") === d ? "is-on" : ""}" aria-pressed="${(e.dir || "doors") === d}" data-or-action="new-dir:${d}" data-testid="or-f-dir-${d}">${DIRS[d].n}</button>`).join("")}</div></fieldset>` : ""}
      <fieldset class="or-fs"><legend>Клиент</legend>
        <div class="or-grid2"><label class="or-f"><span>Имя</span><input name="client" value="${esc(e.client || "")}" placeholder="Например, Ирина" autocomplete="off" data-testid="or-f-client"></label>
        <label class="or-f"><span>Телефон</span><input name="phone" type="tel" inputmode="tel" value="${esc(e.phone || "")}" placeholder="+7 ___ ___ __ __" autocomplete="off" data-testid="or-f-phone"></label></div>
        <p class="or-hint">Достаточно имени или телефона.</p></fieldset>
      <fieldset class="or-fs"><legend>Адрес</legend>
        <label class="or-f"><span class="or-sr">Адрес</span><input name="addr" value="${esc(e.addr || "")}" placeholder="Улица, дом, квартира" autocomplete="off" data-testid="or-f-addr"></label></fieldset>
      <fieldset class="or-fs"><legend>Когда</legend>
        ${whenFields(dayVal, e.time, { dateTest: "or-f-date", timeTest: "or-f-time" })}
        <p class="or-hint"><span data-or-busy data-testid="or-busy">${e.day != null ? (busy ? `В этот день уже есть заказы: ${busy}.` : "День свободен.") : "Выберите день — покажем, свободен ли он."}</span> Время можно не указывать.</p>
        <label class="or-check"><input type="checkbox" name="nodate" ${isEdit && e.day == null ? "checked" : ""} data-testid="or-f-nodate"><span>Без даты, день назначу позже</span></label></fieldset>
      <fieldset class="or-fs"><legend>От кого заказ</legend><div class="or-chips" data-testid="or-f-src">${srcChips}</div>
        <label class="or-f or-src-new" hidden><span>Название источника</span><input name="srcName" placeholder="Например, 2ГИС или сарафан" autocomplete="off"></label>${s.kind === "lead" ? '<p class="or-hint">Исполнителя назначите в заказе, когда будут расчёт и дата.</p>' : ""}</fieldset>
      <fieldset class="or-fs"><legend>Что за работа</legend><div class="or-chips" data-or-works>${works.map((w) => `<button type="button" class="or-chip-b" data-or-action="work:${esc(w)}">${esc(w)}</button>`).join("")}</div>
        <label class="or-f"><span class="or-sr">Работа</span><input name="work" value="${esc(e.work || "")}" placeholder="${esc(e.dir && DIRS[e.dir].sample ? DIRS[e.dir].sample : "Например, установка 3 дверей")}" autocomplete="off" data-testid="or-f-work"></label></fieldset>
      <details class="or-more" ${isEdit ? "open" : ""} data-testid="or-more"><summary>${ic("plus")} Добавить подробности <small class="muted">сумма, аванс, подъезд, заметка, фото</small></summary>
        <div class="stack or-more-body">
          <div class="or-grid2"><label class="or-f"><span>Сумма заказа, ₽</span><input name="sum" inputmode="numeric" value="${e.sum || ""}" placeholder="Появится после расчёта" data-testid="or-f-sum"></label>
          <label class="or-f"><span>Аванс получен, ₽</span><input name="adv" inputmode="numeric" value="" placeholder="0"></label></div>
          <label class="or-f"><span>Подъезд, этаж, домофон</span><input name="extra" value="${esc(e.extra || "")}" placeholder="Подъезд 2, этаж 7, домофон 45" autocomplete="off"></label>
          <label class="or-f"><span>Заметка для себя</span><textarea name="note" rows="2" placeholder="Клиент её не увидит">${esc(e.note || "")}</textarea></label>
          <button type="button" class="btn or-photo" data-or-action="photo-stub">${ic("camera")} Добавить фото</button>
        </div></details>
      <p class="notice or-err" role="alert" hidden data-or-err></p>
      <div class="row or-form-actions"><button type="submit" class="btn primary" data-testid="or-f-save">${isEdit ? "Сохранить" : "Создать заказ"}</button>${btn("Отмена", isEdit ? `open:${e.id}` : "home")}</div>
    </form></div>`;
}

/* ——— 195. Карточка заказа ——— */
function renderOrder(s) {
  const lead = s.kind === "lead", emp = s.kind === "emp";
  const o = orderOf(s), D = { ...DIRS[dirOf(o)], calc: "" }, other = !lead && !emp && dirOf(o) !== "doors", src = srcOf(s, o.src), nx0 = lead ? nextLead(s, o) : emp ? nextEmp(o) : nextStep(s, o), nx = other && nx0.act === "measure" ? { ...nx0, label: D.calc ? `Рассчитать: ${D.calcName}` : "Сделать расчёт", icon: "calculator", hint: D.calc ? `Откроется калькулятор «${D.calcName}». Можно и свой расчёт по вашим расценкам.` : "Для этого направления нет калькулятора: впишите объёмы, цены возьмутся из «Моих расценок»." } : nx0, reward = rewardOf(s, o), paid = paidOf(o), due = dueOf(o);
  const calcBase = `../door-calc/wizard.html?ctx=lk&as=${lead ? `svc${s.role === "company" ? "&org=company" : ""}&mode=${s.does === "svc" ? "svc" : "both"}${s.cab ? `&cab=${s.cab}` : ""}` : `inst${calcTail}`}&order=${encodeURIComponent(o.id)}&no=${o.no}&client=${encodeURIComponent(o.client)}`;
  const calcHref = o.measure ? `${calcBase}&demo=1&step=${o.measure.blank ? 4 : 2}` : calcBase;
  const calcParts = o.measure && !o.measure.blank ? [o.measure.goods ? `товары ${rub(o.measure.goods)}` : "", o.measure.goods && o.measure.svc ? `услуги ${rub(o.measure.svc)}` : ""].filter(Boolean).join(", ") : "";
  const nextBlock = `<section class="or-what ${nx.act ? "" : "is-done"}" data-testid="or-what"><p class="or-eyebrow">Что дальше</p>${nx.act ? (nx.act === "measure" ? (other ? `${D.calc ? `<a class="btn primary or-what-btn" href="${D.calc}" data-testid="or-what-btn">${ic(nx.icon)} ${nx.label}</a>` : ""}${btn(`${ic("pencil")} Свой расчёт`, `own-calc:${o.id}:${dirOf(o)}`, D.calc ? "or-what-btn" : "primary or-what-btn", 'data-testid="or-own-calc"')}` : `<a class="btn primary or-what-btn" href="${calcHref}" data-testid="or-what-btn">${ic(nx.icon)} ${nx.label}</a>`) : btn(`${ic(nx.icon)} ${nx.label}`, nx.act, "primary or-what-btn", 'data-testid="or-what-btn"')) : ""}<p class="or-what-hint">${esc(nx.hint)}</p></section>`;
  const client = `<section class="panel or-card" data-testid="or-client"><div class="or-card-head"><h3>${esc(o.client)}</h3><span class="muted">${esc(o.phone)}</span></div>${s.dirs && s.dirs.length > 1 || dirOf(o) !== "doors" ? `<p class="or-stgline">${stgTag(dirOf(o))} <span class="muted">${esc(STG[dirOf(o)][1])}</span></p>` : ""}
    <p class="or-addr">${ic("map-pin")} <span>${esc(o.addr)}${o.extra ? `<small class="muted">${esc(o.extra)}</small>` : ""}</span></p>
    <div class="or-quick"><a class="btn" href="${telHref(o.phone)}" data-testid="or-call">${ic("phone")} Позвонить</a><a class="btn" href="${mapHref(o.addr)}" target="_blank" rel="noopener" data-testid="or-route">${ic("navigation")} Маршрут</a>${btn(`${ic("message-circle")} Написать`, "write", "", 'data-testid="or-write"')}</div></section>`;
  const when = `<section class="panel or-card or-when" data-testid="or-when"><div><p class="or-label">Дата</p><strong>${cap(whenLabel(o))}</strong></div>${emp ? `<span class="muted or-when-note">дату назначает ${orgW(s, "n")}</span>` : btn(o.day == null ? "Назначить" : "Перенести", "move", "", 'data-testid="or-move"')}</section>`;
  const docLink = (href, title, label, test) => `<a class="or-doc" href="${href}" data-doc-view="${title}" data-testid="${test}">${ic("file-text")}<span>${label}</span></a>`;
  const measure = !o.measure && nx.act === "measure" ? "" : `<section class="panel or-card" data-testid="or-measure"><div class="or-card-head"><h3>Замер и расчёт</h3>${o.measure ? `<span class="pill ${o.measure.blank ? "" : "ok"}">${o.measure.blank ? "только замер" : `${ic("check")} готово`}</span>` : ""}</div>
    ${o.measure ? `<p data-testid="or-measure-sum">${D.mline(o.measure.n)} · ${o.measure.blank ? "бланк замера сохранён, расчёта пока нет" : `расчёт ${rub(o.measure.total)}${calcParts ? ` (${calcParts})` : ""}`}</p>${o.exec ? `<p class="muted" data-testid="or-exec">${ic("lock")} Исполнитель: ${esc(o.exec.who)}. Его оплату видите только вы.</p>` : ""}<div class="or-docs" data-testid="or-docs">${docLink(other ? dirDocHref("blank", dirOf(o), { ...o, n: o.measure.n }) : "../door-calc/sheet.html?doc=blank", "Бланк замера", "Бланк замера", "or-doc-blank")}${o.measure.blank ? "" : docLink(`../kp/index.html?kind=install${other ? `&dir=${dirOf(o)}` : ""}`, "КП клиенту", "КП", "or-doc-kp")}${docLink(other ? dirDocHref("sheet", dirOf(o), { ...o, n: o.measure.n }) : "../door-calc/sheet.html", "Лист установщика", "Лист установщика", "or-sheet")}</div><p class="or-hint">Документ открывается здесь же, из него можно скачать PDF.</p><div class="or-links">${other ? `<button type="button" class="linkbtn" data-or-action="own-calc:${o.id}:${dirOf(o)}" data-testid="or-calc-edit">${ic("pencil")} Изменить расчёт</button>${D.calc ? ` <a class="linkbtn" href="${D.calc}">${ic("calculator")} Калькулятор</a>` : ""}` : `<a class="linkbtn" href="${calcBase}&demo=1&step=${o.measure.blank ? 2 : 4}" data-testid="or-calc-edit">${ic("pencil")} ${o.measure.blank ? "Изменить замер" : "Изменить расчёт"}</a>`}</div>` : `<p class="muted">Замера пока нет.</p><a class="btn" href="${calcHref}" data-testid="or-measure-open">${ic("ruler")} Сделать замер</a>`}</section>`;
  const money = lead ? leadMoney(s, o) : `<section class="panel or-card" data-testid="or-money-card"><div class="or-card-head"><h3>Деньги</h3>${btn(`${ic("plus")} Оплата`, "pay", "", 'data-testid="or-pay"')}</div>
    <dl class="or-dl"><div><dt>Сумма заказа</dt><dd>${o.sum ? rub(o.sum) : "бесплатно"}</dd></div>
      ${o.paid.map((p) => `<div class="or-sub"><dt>${cap(p.t || "оплата")} · ${dayLabel(p.d)}</dt><dd>${rub(p.a)}</dd></div>`).join("")}
      <div><dt>Получено</dt><dd>${rub(paid)}</dd></div><div class="${due ? "or-due" : ""}"><dt>Осталось получить</dt><dd>${rub(due)}</dd></div>
      ${o.exp ? `<div><dt>Расходы</dt><dd>− ${rub(o.exp)}</dd></div>` : ""}
      ${reward ? `<div data-testid="or-reward"><dt>Вознаграждение источнику<small class="muted">${esc(src.name)} · ${esc(src.terms || "")} · из кошелька</small></dt><dd>− ${rub(reward)}</dd></div>` : ""}
      ${o.exec ? `<div data-testid="or-exec-pay"><dt>Исполнителю<small class="muted">${esc(o.exec.who)} · по условиям расчёта</small></dt><dd>− ${rub(o.exec.pay)}</dd></div>` : ""}
      ${o.project?.pay === "foreman" ? `<div><dt>Оплата через прораба<small class="muted">${esc(o.project.to)} · после завершения запись в кошельке</small></dt><dd></dd></div>` : ""}
      <div class="or-net"><dt>Себе</dt><dd>${rub(netOf(s, o))}</dd></div></dl>${wlRow(s, o)}</section>`;
  const steps = [["Расчёт", true], ["Дата и мастер", o.kp === "ok" && o.day != null], ["Ход работы", ["working", "done"].includes(o.status)], ["Гарантия и отзыв", o.status === "done"]];
  const link = `<section class="panel or-card" data-testid="or-link"><div class="or-card-head"><h3>Страница клиента</h3>${o.link ? (o.kp === "none" && o.measure && !o.measure.blank ? `<span class="pill">расчёт обновлён</span>` : `<span class="pill ok">${ic("check")} отправлена</span>`) : ""}</div>
    <p class="muted">Одна ссылка на весь заказ. Клиент видит на ней то, что уже готово.</p>
    <ol class="or-linksteps">${steps.map(([t, on]) => `<li class="${on ? "is-on" : ""}">${ic(on ? "check" : "circle")} ${t}</li>`).join("")}</ol>
    ${o.link ? shareLink(o, "client") : ""}<div class="row">${o.link ? `<a class="btn" href="../kp/index.html?kind=install${other ? `&dir=${dirOf(o)}` : ""}&stage=${o.status === "done" ? "done" : ["working", "paused"].includes(o.status) ? "work" : o.kp === "ok" && o.day != null ? "date" : "calc"}" data-doc-view="Страница клиента" data-doc-nopdf data-testid="or-link-open">${ic("external-link")} Открыть</a>` : btn(`${ic("send")} Отправить клиенту`, "send", "", 'data-testid="or-send"')}</div></section>`;
  const pj = o.project;
  const project = `<section class="panel or-card" data-testid="or-project"><div class="or-card-head"><h3>Проект</h3>${pj ? `<span class="pill ${pj.state === "ok" ? "ok" : ""}">${pj.state === "ok" ? "в проекте" : "ждёт принятия"}</span>` : ""}</div>
    ${pj ? `<p>${pj.state === "ok" ? `Заказ встроен в проект «${esc(pj.name || "проект прораба")}».` : "Приглашение отправлено."} Прораб: ${esc(pj.to)}.</p><p class="muted">${pj.pay === "foreman" ? "Оплата через прораба: после завершения в кошельке появится запись «прораб должен вам»." : "Клиент платит вам напрямую. В проекте этап помечен «оплачивается отдельно»."}</p>${pj.state === "ok" ? "" : `${shareLink(o, "foreman")}<div class="row">${btn("Отозвать", "transfer-cancel", "", 'data-testid="or-transfer-cancel"')}</div><div class="or-terms-demo" role="group" aria-label="Демонстрация ответа прораба"><span class="or-eyebrow">Ответ прораба · демо</span><div class="row">${btn("Принял", "transfer-demo-ok", "", 'data-testid="or-transfer-demo-ok"')}${btn("Отклонил", "transfer-demo-no", "", 'data-testid="or-transfer-demo-no"')}</div></div>`}` : `<p class="muted">Если у клиента идёт ремонт с прорабом, передайте ему свою часть: он встроит её в общий проект, а вы продолжите работать здесь.</p><div class="row">${btn(`${ic("share-2")} Передать в проект`, "transfer", "", 'data-testid="or-transfer"')}</div>`}</section>`;
  const others = s.orders.filter((x) => x.id !== o.id && x.client === o.client);
  const rest = `<details class="panel or-card or-rest" data-testid="or-rest"><summary>Фото${o.photos ? `: ${o.photos}` : ""} · Гарантия${o.warranty ? `: ${o.warranty} мес.` : ""}${emp ? "" : ` · Другие заказы клиента${others.length ? `: ${others.length}` : ""}`}${o.note ? (emp ? " · Комментарий" : " · Заметка") : ""}</summary>
    <div class="stack or-rest-body"><div><p class="or-label">Фото до и после</p><p class="muted">${o.photos ? `Загружено: ${o.photos}.` : "Пока нет."} <button type="button" class="linkbtn" data-or-action="photo-stub">Добавить фото</button></p></div>
      <div><p class="or-label">Гарантия</p><p class="muted">${o.warranty ? `${o.warranty} месяцев с даты завершения.` : "Срок появится после завершения заказа."}</p></div>
      ${emp ? "" : `<div><p class="or-label">Другие заказы клиента</p><p class="muted">${others.length ? others.map((x) => `№${x.no} · ${esc(x.work)}`).join("; ") : "Других заказов нет."}</p></div>`}
      ${o.note ? `<div><p class="or-label">${emp ? `Комментарий ${orgW(s, "g")}` : "Заметка для себя"}</p><p class="muted">${esc(o.note)}</p></div>` : ""}</div></details>`;
  const status = `<section class="panel or-card" data-testid="or-status"><p class="or-label">Статус</p><div class="or-seg or-seg-wide" role="group" aria-label="Статус заказа">${STATUSES.map(([id, label]) => `<button type="button" class="or-seg-b ${o.status === id ? "is-on" : ""}" data-or-action="status:${id}" aria-pressed="${o.status === id}" data-testid="or-status-${id}">${label}</button>`).join("")}</div></section>`;
  return `<div class="or-page or-order" data-testid="or-order">${back()}
    <div class="or-order-head"><div><h2>${esc(o.work)}</h2><p class="muted">${dot(src.color)}${esc(src.name)} · заказ №${o.no}</p></div>${emp ? "" : btn(`${ic("pencil")} Изменить`, `edit:${o.id}`, "", 'data-testid="or-edit"')}</div>
    ${s.flash ? `<p class="or-flash" role="status" data-testid="or-flash">${ic("check")} ${esc(s.flash)}</p>` : ""}<div class="or-order-grid">${lead ? `<div class="stack">${nextBlock}${execCard(s, o)}${client}${when}${measure}</div><div class="stack">${money}${link}${status}${rest}</div>` : emp ? `<div class="stack">${nextBlock}${client}${when}${empTask(s, o)}</div><div class="stack">${empPay(s, o)}${status}${rest}</div>` : `<div class="stack">${nextBlock}${client}${when}${measure}</div><div class="stack">${money}${link}${project}${status}${rest}</div>`}</div></div>`;
}

/* ——— 196. Итоги ——— */
function renderTotals(s) {
  const t = totals(s);
  const bySrc = s.sources.map((x) => { const list = s.orders.filter((o) => o.src === x.id); return { x, n: list.length, got: list.reduce((a, o) => a + paidOf(o), 0), gave: list.filter((o) => o.status === "done").reduce((a, o) => a + rewardOf(s, o) + (o.exp || 0), 0) }; }).filter((r) => r.n);
  const paidOrders = s.orders.filter((o) => paidOf(o) > 0);
  return `<div class="or-page" data-testid="or-totals">${back()}
    <div class="or-seg" role="group" aria-label="Период">${[["month", cap(monthName(base()))], ["own", "Свой период"]].map(([id, label]) => `<button type="button" class="or-seg-b ${s.period === id ? "is-on" : ""}" data-or-action="period:${id}" aria-pressed="${s.period === id}">${label}</button>`).join("")}</div>
    ${s.period === "own" ? `<div class="or-grid2 or-period"><label class="or-f"><span>С</span><input type="date" value="${iso(dayAt(-30))}"></label><label class="or-f"><span>По</span><input type="date" value="${iso(base())}"></label></div>` : ""}
    <div class="or-kpis" data-testid="or-kpis"><div class="or-kpi"><small>Получил</small><strong>${rub(t.got)}</strong></div><div class="or-kpi"><small>Отдал</small><strong>${rub(t.gave)}</strong><span class="muted">вознаграждения и расходы</span></div><div class="or-kpi is-net"><small>Осталось себе</small><strong>${rub(t.net)}</strong></div></div>
    <p class="or-hint">Считается по датам, когда деньги получены, а не по датам заказов.</p>
    <section class="panel or-card"><h3>По источникам</h3><div class="or-table" role="table">${bySrc.map((r) => `<div class="or-tr" role="row"><span role="cell">${dot(r.x.color)}${esc(r.x.name)}<small class="muted">заказов: ${r.n}</small></span><span role="cell"><small class="muted">получил</small>${rub(r.got)}</span><span role="cell"><small class="muted">отдал</small>${rub(r.gave)}</span><span role="cell"><small class="muted">себе</small><b>${rub(r.got - r.gave)}</b></span></div>`).join("")}</div></section>
    <section class="panel or-card"><h3>По заказам</h3><div class="or-rows">${paidOrders.map((o) => `<button type="button" class="or-row" data-or-action="open:${o.id}"><span class="or-row-time">№${o.no}</span><span class="or-row-main"><strong>${esc(o.work)}</strong><small>${esc(o.client)} · получено ${rub(paidOf(o))} из ${rub(o.sum)}</small></span>${ic("chevron-right")}</button>`).join("")}</div></section>
    <button type="button" class="or-wallet" data-action="nav:wallet" data-testid="or-totals-wallet">${ic("wallet")}<span><strong>Кошелёк</strong><small>Мне должны ${rub(t.owed)} · я должен ${rub(t.owe)} · фильтр «Установка»</small></span>${ic("chevron-right")}</button></div>`;
}

/* ——— 197. Вопрос после регистрации «Как вы работаете?» ——— */
function renderMode(s) {
  const m = s.modeDraft || (s.modeDraft = workModeFrom(modeIds(s.mode)));
  const ok = workModeValid(m);
  return `<div class="or-page or-mode" data-testid="or-mode">
    <p class="notice or-proto-note">Этот же выбор специалист делает при регистрации, на шаге «Чем вы занимаетесь?». Здесь его можно изменить.</p>
    <form class="panel stack or-form" data-or-form="mode">
      <p class="muted">От ответа зависит, как вас видят в каталоге и что будет на главной. Можно выбрать несколько специальностей.</p>
      ${workModePickerHtml({ mode: m, dictionary: dict, esc, showError: true, tid: "or-mode" })}
      <div class="row or-form-actions"><button type="submit" class="btn primary" ${ok ? "" : "disabled"} data-testid="or-mode-save">Сохранить</button>${btn("Отмена", "mode-cancel")}</div>
    </form></div>`;
}

/* ——— 198. Поручение ——— */
function renderAssign(s) {
  const a = s.assign;
  if (!a) return `<div class="or-page" data-testid="or-assign">${back()}<p class="muted">Новых поручений нет.</p></div>`;
  const busy = onDay(s, a.day).length, emp = !!a.emp;
  const payBox = emp ? (a.pay ? `<div class="or-pay" data-testid="or-assign-pay"><small>Вам за заказ</small><strong>${rub(a.pay)}</strong><span class="muted">${esc(a.basis)}</span><span class="muted">Начислится после завершения заказа и войдёт в итог за месяц.</span></div>` : "")
    : `<div class="or-pay" data-testid="or-assign-pay"><small>Вам за заказ</small><strong>${rub(a.pay)}</strong><span class="muted">${esc(a.basis)} · по условиям сотрудничества</span><span class="muted">${a.payer === "shop" ? "Клиент платит салону. Салон платит вам после завершения, запись появится в кошельке." : `Получить с клиента на месте: ${rub(a.collect || 0)}.`}</span></div>`;
  return `<div class="or-page" data-testid="or-assign">${back()}
    <section class="panel stack or-assign">
      <div class="or-card-head"><div><p class="or-eyebrow">${emp ? `Поручение от ${orgW(s, "g")}` : "Поручение от партнёра"}</p><h2>${esc(a.work)}</h2><p class="muted">${dot(srcOf(s, a.fromSrc).color)}${esc(a.from)}</p></div></div>
      ${payBox}
      <dl class="or-dl"><div><dt>Когда</dt><dd>${cap(dayLabel(a.day))}, ${esc(a.time)}<small class="muted">${busy ? `у вас в этот день заказов: ${busy}` : "день у вас свободен"}</small></dd></div>
        <div><dt>Адрес</dt><dd>${esc(a.addr)}<small class="muted">${esc(a.extra)}</small></dd></div>
        <div><dt>Объём</dt><dd>Проёмов: ${a.openings}<small class="muted">замер и лист установщика приложены</small></dd></div>
        <div><dt>Комментарий</dt><dd>${esc(a.note)}</dd></div></dl>
      <div class="or-links"><a class="linkbtn" href="../door-calc/sheet.html" data-doc-view="Лист установщика" data-testid="or-assign-sheet">${ic("file-text")} Лист установщика</a></div>
      <div class="or-assign-actions">${btn(`${ic("check")} Принять`, "assign-ok", "primary", 'data-testid="or-assign-ok"')}${btn("Предложить другую дату", "assign-date", "", 'data-testid="or-assign-date"')}${btn(emp ? "Не могу взять" : "Отклонить", "assign-no", "", 'data-testid="or-assign-no"')}</div>
      <p class="or-hint">${emp ? `Принятое поручение появится в вашем календаре. Сумму заказа и цены товара ${orgW(s, "n")} не показывает.` : "Принятое поручение станет заказом в календаре. Цены товара и полную сумму заказа клиента салон не показывает."}</p>
    </section></div>`;
}

/* ——— Раздел «Расчёт» (нижняя панель). Содержимое дорисовывается в блоке «Калькулятор дверей». ——— */
/* Расчёт из калькулятора дверей становится замером и суммой заказа (передаётся параметром URL). */
function applyCalc(s, id, c) {
  const num = (v) => Math.max(0, Math.round(Number(v) || 0));
  const m = { n: num(c.n), total: num(c.total), goods: num(c.goods), svc: num(c.svc), blank: !!c.blank };
  const exec = c.exec && c.exec.who ? { who: String(c.exec.who).slice(0, 60), pay: num(c.exec.pay) } : null;
  let o = s.orders.find((x) => x.id === id);
  if (!o) {
    s.seq += 1;
    o = { id: `o${s.seq}`, no: s.seq, work: "", client: String(c.client || "").slice(0, 60) || "Новый клиент", phone: "", addr: "Адрес не указан", extra: "", day: null, time: "", span: 1, src: s.kind === "lead" ? s.sources[0].id : "own", status: "accepted", sum: 0, paid: [], exp: 0, measure: null, kp: "none", link: false, photos: 0, ex: null, note: "Создан из расчёта. Назначьте дату." };
    s.orders.push(o);
    s.orderId = o.id;
  }
  o.measure = m; o.needMeasure = false; o.exec = s.kind === "lead" ? null : exec;
  if (s.kind === "lead" && !m.blank) {
    /* Исполнитель, выбранный в расчёте, становится черновиком поручения: отправляет его магазин из заказа. */
    const mem = exec ? s.team.find((x) => exec.who.indexOf(x.name) === 0) : null, free = !o.ex || ["draft", "no"].includes(o.ex.state);
    if (mem && free) { const v = num(c.exec.v), pay = v ? { v, u: c.exec.u === "pct" ? "pct" : "door" } : mem.pay; o.ex = { id: mem.id, state: "draft", pay, sum: exec.pay || payCalc(o, pay), payer: mem.payer || "shop" }; }
    else if (o.ex && !free) o.ex.sum = payCalc(o, o.ex.pay);
  }
  if (c.work && (!o.work || /^Замер/.test(o.work))) o.work = String(c.work).slice(0, 80);
  if (!m.blank) { o.sum = m.total; if (o.kp === "ok") o.kp = "none"; }
  s.flash = m.blank ? "Бланк замера сохранён в заказе." : `Расчёт сохранён: сумма заказа ${rub(m.total)}.`;
}


/* ═════════ Блок 3. Служба сервиса магазина и компании (стр. 203–208) ═════════
   Магазин, компания и сотрудник работают на тех же календаре, карточке заказа и поручении, что и монтажник.
   Отличия: у заказа есть исполнитель; оплату исполнителю видит только тот, кто поручил; сотрудник видит только свою оплату. */
const kindOf = (key) => { const r = String(key).split(":")[0]; return r === "store" || r === "company" ? "lead" : r === "employee" ? "emp" : "self"; };
const orgW = (s, f) => (s.role === "company" ? { n: "компания", d: "компании", g: "компании" } : { n: "магазин", d: "магазину", g: "магазина" })[f];
const initials = (name) => String(name).split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join("").toUpperCase();

const demoTeam = () => [
  { id: "e1", name: "Алексей Иванов", kind: "staff", post: "установщик", phone: "+7 918 010 20 30", pay: { v: 60, u: "pct" }, color: SRC_COLORS[0] },
  { id: "e2", name: "Денис Крылов", kind: "staff", post: "установщик, на окладе", phone: "+7 918 010 20 31", pay: null, color: SRC_COLORS[1] },
  { id: "p1", name: "Игорь Волков", kind: "partner", post: "монтажник", phone: "+7 918 400 10 10", pay: { v: 2000, u: "door" }, payer: "shop", color: SRC_COLORS[3] },
  { id: "p2", name: "Павел Жуков", kind: "partner", post: "монтажник", phone: "+7 918 400 20 20", pay: { v: 2000, u: "door" }, payer: "inst", color: SRC_COLORS[2] },
];
const TEAM_POOL = { staff: ["Марина Орлова, продавец", "Сергей Ким, кладовщик"], partner: ["Бригада «Проём», монтаж дверей", "Алексей Денисов, монтажник"] };
const leadSources = () => [
  { id: "shop", name: "Продажа в магазине", color: SRC_COLORS[0] },
  { id: "site", name: "Заявка с сайта RemCard", color: SRC_COLORS[1] },
  { id: "cert", name: "По сертификату партнёра", color: SRC_COLORS[3] },
];
const LO = (o) => ({ extra: "", span: 1, paid: [], exp: 0, photos: 0, link: true, kp: "ok", status: "accepted", ex: null, ...o });
const leadOrders = () => [
  LO({ id: "l1", no: 41, work: "Установка 3 дверей с доборами", client: "Наталья Громова", phone: "+7 918 301 11 22", addr: "Краснодар, ул. Дальняя, 39/3, кв. 77", extra: "этаж 4, лифт есть", day: 3, time: "10:00", src: "shop", sum: 107900, paid: [{ d: -1, a: 86400, t: "оплата дверей" }], measure: { n: 3, total: 107900, goods: 86400, svc: 21500 }, ex: { id: "p1", state: "wait", pay: { v: 2000, u: "door" }, sum: 6000, payer: "shop", note: "Двери на объекте с пятницы. Ключи у консьержа." } }),
  LO({ id: "l2", no: 42, work: "Установка 5 дверей", client: "Вера Мельникова", phone: "+7 918 302 22 33", addr: "Краснодар, ул. Красных Партизан, 18, кв. 5", day: 0, time: "11:00", src: "site", status: "working", sum: 28500, paid: [{ d: -3, a: 10000, t: "аванс" }], measure: { n: 5, total: 28500, goods: 0, svc: 28500 }, ex: { id: "e1", state: "ok", pay: { v: 60, u: "pct" }, sum: 17100, payer: "shop" } }),
  LO({ id: "l3", no: 43, work: "Установка входной двери", client: "Роман Беляев", phone: "+7 918 303 33 44", addr: "Краснодар, ул. Тургенева, 110, кв. 31", extra: "этаж 2", day: 1, time: "14:00", src: "shop", sum: 54900, paid: [{ d: 0, a: 48900, t: "оплата двери" }], measure: { n: 1, total: 54900, goods: 48900, svc: 6000 } }),
  LO({ id: "l4", no: 44, work: "Установка 2 дверей", client: "Алина Котова", phone: "+7 918 304 44 55", addr: "Краснодар, ул. Московская, 59, кв. 140", day: 2, time: "09:00", src: "cert", sum: 41800, paid: [{ d: -2, a: 32000, t: "оплата дверей" }], measure: { n: 2, total: 41800, goods: 32000, svc: 9800 }, ex: { id: "p2", state: "date", pay: { v: 2000, u: "door" }, sum: 4000, payer: "inst", propose: { day: 4, time: "12:00" } } }),
  LO({ id: "l5", no: 45, work: "Установка 4 дверей и портала", client: "Тимур Сафин", phone: "+7 918 305 55 66", addr: "Краснодар, ЖК «Парус», кв. 88", day: null, time: "", src: "shop", kp: "sent", sum: 133600, measure: { n: 5, total: 133600, goods: 104800, svc: 28800 }, note: "Ждём согласия клиента по КП." }),
  LO({ id: "l6", no: 40, work: "Установка 2 дверей", client: "Елена Широкова", phone: "+7 918 306 66 77", addr: "Краснодар, ул. Атарбекова, 7, кв. 12", day: -2, time: "10:00", src: "site", status: "done", sum: 9000, paid: [{ d: -2, a: 9000, t: "оплата" }], measure: { n: 2, total: 9000, goods: 0, svc: 9000 }, photos: 5, warranty: 12, ex: { id: "e1", state: "ok", pay: { v: 60, u: "pct" }, sum: 5400, payer: "shop" } }),
  LO({ id: "l7", no: 39, work: "Установка 6 дверей", client: "Григорий Панов", phone: "+7 918 307 77 88", addr: "Краснодар, ЖК «Аврора», корп. 3, кв. 201", extra: "этаж 16", day: 4, time: "09:00", span: 2, src: "shop", sum: 33000, measure: { n: 6, total: 33000, goods: 0, svc: 33000 }, ex: { id: "e2", state: "ok", pay: null, sum: 0, payer: "shop" } }),
  LO({ id: "l8", no: 46, work: "Установка 3 дверей", client: "Ольга Дёмина", phone: "+7 918 308 88 99", addr: "Краснодар, ул. Селезнёва, 204, кв. 9", day: 1, time: "10:00", src: "site", sum: 16500, measure: { n: 3, total: 16500, goods: 0, svc: 16500 }, ex: { id: "p1", state: "no", pay: { v: 2000, u: "door" }, sum: 6000, payer: "shop", reason: "В этот день занят на другом объекте." } }),
];
const empOrders = () => [
  LO({ id: "m1", no: 42, work: "Установка 5 дверей", client: "Вера Мельникова", phone: "+7 918 302 22 33", addr: "Краснодар, ул. Красных Партизан, 18, кв. 5", day: 0, time: "11:00", src: "org", status: "working", sum: 17100, basis: "60 % от суммы услуг", measure: { n: 5, total: 17100 }, link: false }),
  LO({ id: "m2", no: 47, work: "Установка 2 дверей", client: "Кирилл Лаптев", phone: "+7 918 309 10 20", addr: "Краснодар, ул. Зиповская, 34, кв. 56", day: 2, time: "15:00", src: "org", sum: 5400, basis: "60 % от суммы услуг", measure: { n: 2, total: 5400 }, link: false }),
  LO({ id: "m3", no: 40, work: "Установка 2 дверей", client: "Елена Широкова", phone: "+7 918 306 66 77", addr: "Краснодар, ул. Атарбекова, 7, кв. 12", day: -2, time: "10:00", src: "org", status: "done", sum: 5400, basis: "60 % от суммы услуг", measure: { n: 2, total: 5400 }, photos: 5, warranty: 12, link: false }),
];
const empAssign = (from) => ({ id: "a1", from, fromSrc: "org", emp: true, work: "Установка 4 дверей", client: "Клиент магазина", addr: "Краснодар, ул. Кубанская Набережная, 52, кв. 18", extra: "этаж 9, грузовой лифт", day: 3, time: "10:00", openings: 4, pay: 10800, basis: "60 % от суммы услуг", payer: "shop", note: "Двери привезём накануне. Старые полотна клиент снимет сам." });

/* Исполнитель заказа */
const memberOf = (s, id) => (s.team || []).find((m) => m.id === id) || null;
const exOf = (s, o) => (o.ex ? memberOf(s, o.ex.id) : null);
const payText = (p) => (p && p.v ? (p.u === "pct" ? `${p.v} % от услуг` : `${rub(p.v)} за проём`) : "не указана");
const svcOf = (o) => (o.measure ? (o.measure.svc || (o.measure.goods ? 0 : o.measure.total)) : o.sum) || 0;
const payCalc = (o, p) => (p && p.v ? (p.u === "pct" ? Math.round((svcOf(o) * p.v) / 100) : p.v * (o.measure?.n || 1)) : 0);
const payBasis = (o, p) => (p && p.v ? (p.u === "pct" ? `${p.v} % от суммы услуг` : `${rub(p.v)} за проём × ${o.measure?.n || 1}`) : "оплата не указана");
const EX_STATE = { draft: ["не отправлено", ""], wait: ["ждёт ответа", ""], ok: ["принял", "ok"], date: ["другая дата", "warn"], no: ["отклонил", "warn"] };
const exLabel = (s, o) => { const m = exOf(s, o); return m ? `${m.name}${o.ex.state === "ok" ? "" : ` · ${EX_STATE[o.ex.state][0]}`}` : "без исполнителя"; };
const dotColor = (s, o) => (s.kind === "lead" ? exOf(s, o)?.color || "var(--line-strong, #b9b6ad)" : srcOf(s, o.src).color);
const shown = (s) => (s.kind === "lead" && s.filter && s.filter !== "all" ? s.orders.filter((o) => (s.filter === "none" ? !o.ex : o.ex?.id === s.filter)) : s.orders);
const busyOf = (s, id, off, skip) => s.orders.filter((o) => o.id !== skip && o.ex?.id === id && o.ex.state !== "no" && o.day != null && off >= o.day && off < o.day + (o.span || 1)).length;
const DOES = [["goods", "Продаём товары", "Двери, материалы, оборудование. Установку не делаем."], ["svc", "Оказываем услуги", "Ставим двери и выполняем монтаж. Свой товар не продаём."], ["both", "И то и другое", "Продаём товар и ставим его своей службой сервиса."]];
const doesRu = (d) => DOES.find((x) => x[0] === d)?.[1] || DOES[0][1];
const calcLead = (s) => `../door-calc/wizard.html?ctx=lk&as=svc${s.role === "company" ? "&org=company" : ""}${s.does === "svc" ? "&mode=svc" : ""}${s.cab ? `&cab=${s.cab}` : ""}`;

/* ——— Кабинет по специализации у магазина и компании (16.12.2026): двери. М-3 салон, К-2 служба установки, К-3 производство ———
   Заказы, исполнители и расценки те же, что в «Установке» (стр. 203–208). Вариант добавляет путь заказа по стадиям и шаги поставки товара.
   sup — что с товаром: need → ordered → stock → done. У заказа без товара шага поставки нет. */
const LEAD_CAB = {
  m3: { does: "both", src: "Продажа в салоне", goods: true, muted: "Заказы по шагам: замер, КП, заказ поставщику, доставка и установка.",
    path: [["measure", "Замер"], ["kp", "КП"], ["supply", "Заказ поставщику"], ["delivery", "Доставка"], ["install", "Установка"]],
    sup: { need: ["sup:ordered", "Заказать у поставщика", "send", "Клиент согласовал КП. Состав заказа поставщику берётся из расчёта."], ordered: ["sup:stock", "Товар получен", "package-check", "Заказ у поставщика. Отметьте, когда товар придёт на склад."], stock: ["sup:done", "Доставлено клиенту", "truck", "Товар на складе. Отметьте, когда он будет у клиента: дальше установка."] },
    said: { ordered: "Заказ поставщику отправлен.", stock: "Товар на складе. Дальше доставка клиенту.", done: "Товар у клиента. Дальше установка." }, att: { need: "Заказать у поставщика", stock: "Доставить клиенту" } },
  k2: { does: "svc", src: "Свой клиент", goods: false, muted: "Заказы по шагам: заказ, исполнитель, монтаж и оплата исполнителю.",
    path: [["order", "Заказ"], ["exec", "Исполнитель"], ["work", "Монтаж"], ["payex", "Оплата исполнителю"]] },
  k3: { does: "both", src: "Свой клиент", goods: true, muted: "Заказы по шагам: замер, КП, производство, доставка и монтаж.",
    path: [["measure", "Замер"], ["kp", "КП"], ["make", "Производство"], ["delivery", "Доставка"], ["install", "Монтаж"]],
    sup: { need: ["sup:ordered", "Передать в производство", "factory", "Клиент согласовал КП. В производство уходит состав из расчёта."], ordered: ["sup:stock", "Изделие готово", "package-check", "Заказ в производстве. Отметьте, когда изделие будет готово."], stock: ["sup:done", "Доставлено клиенту", "truck", "Изделие готово. Отметьте, когда оно будет у клиента: дальше монтаж."] },
    said: { ordered: "Заказ передан в производство.", stock: "Изделие готово. Дальше доставка клиенту.", done: "Изделие у клиента. Дальше монтаж." }, att: { need: "Передать в производство", stock: "Доставить клиенту" } },
};
const supOf = (o) => (o.measure && o.measure.goods > 0 ? o.sup || "need" : "done");
/* К-2: расчёт с исполнителем-партнёром ждёт подтверждения в кошельке. Сотруднику платят внутри компании, в кошелёк это не попадает. */
const exDebt = (s, o) => { const r = o.status === "done" ? wlOf(s, o) : null; return r && ["wait", "hold"].includes(r.state) ? r : null; };
function leadStage(s, o) {
  if (s.cab === "k2") {
    if (o.status === "done") return dueOf(o) > 0 ? "work" : exDebt(s, o) ? "payex" : "closed";
    if (!o.measure || o.measure.blank || o.kp !== "ok" || o.day == null) return "order";
    return !o.ex || o.ex.state !== "ok" ? "exec" : "work";
  }
  if (o.status === "done") return dueOf(o) > 0 ? "install" : "closed";
  if (!o.measure || o.measure.blank) return "measure";
  if (o.kp !== "ok") return "kp";
  const sup = supOf(o);
  return sup === "done" ? "install" : sup === "stock" ? "delivery" : LEAD_CAB[s.cab].path[2][0];
}
/* Демо-заказы варианта. Салон и производство продают двери вместе с установкой; служба установки своего товара не продаёт. */
const CAB_GOODS = { l1: ["3 двери с доборами", 0, "done"], l2: ["5 дверей", 140000, "done"], l3: ["Входная дверь", 0, "stock"], l4: ["2 двери", 0, "ordered"], l5: ["4 двери и портал", 0, "need"], l6: ["2 двери", 48000, "done"], l7: ["6 дверей", 168000, "ordered"], l8: ["3 двери", 84000, "done"] };
function applyLeadCab(s, cab) {
  const c = LEAD_CAB[cab];
  s.cab = cab; s.does = c.does; s.sources[0].name = c.src; s.attOpen = true;
  s.orders.forEach((o) => {
    if (c.goods) {
      const [work, goods, sup] = CAB_GOODS[o.id];
      o.work = work; o.sup = sup;
      if (goods) { const svc = o.measure.total; o.measure = { ...o.measure, goods, svc, total: goods + svc }; o.sum = goods + svc; o.paid = [{ d: o.status === "done" ? o.day : -12, a: o.status === "done" ? o.sum : goods, t: o.status === "done" ? "оплата" : "оплата дверей" }]; }
    } else if (o.measure.goods) {
      const svc = o.measure.svc; o.measure = { ...o.measure, goods: 0, svc, total: svc }; o.sum = svc; o.paid = [];
    }
  });
  if (c.goods) {
    s.orders.push(LO({ id: "l9", no: 47, work: cab === "k3" ? "Замер: двери в дом" : "Замер: 4 двери", client: "Денис Аксёнов", phone: "+7 918 310 20 30", addr: "Краснодар, ул. Гаражная, 67, кв. 15", day: 0, time: "15:00", src: "site", sum: 0, kp: "none", measure: null, link: false }),
      LO({ id: "l10", no: 48, work: "7 дверей из массива", client: "Лариса Вершинина", phone: "+7 918 311 30 40", addr: "Краснодар, пос. Северный, ул. Садовая, 7", day: null, time: "", src: "shop", sum: 268000, paid: [{ d: -1, a: 120000, t: "аванс" }], measure: { n: 7, total: 268000, goods: 229500, svc: 38500 }, sup: "need" }));
    s.seq = 49;
  } else {
    /* Завершённый заказ у партнёра: показывает шаг «Оплата исполнителю». */
    s.orders.push(LO({ id: "l9", no: 38, work: "Установка 4 дверей", client: "Денис Аксёнов", phone: "+7 918 310 20 30", addr: "Краснодар, ул. Гаражная, 67, кв. 15", day: -1, time: "10:00", src: "site", status: "done", sum: 22000, paid: [{ d: -1, a: 22000, t: "оплата" }], measure: { n: 4, total: 22000, goods: 0, svc: 22000 }, photos: 4, warranty: 12, ex: { id: "p1", state: "ok", pay: { v: 2000, u: "door" }, sum: 8000, payer: "shop" } }));
  }
}
/* Вариант кабинета включается и выключается целиком: у каждого варианта свой набор данных, общий кабинет при этом не меняется. */
const cabStates = new Map();
export function setInstallCab(key, cab) {
  const cur = st(key);
  if (cur.kind !== "lead") return;
  const now = cur.cab || "", next = LEAD_CAB[cab] ? cab : "";
  if (now === next) return;
  cabStates.set(`${key}|${now}`, cur);
  let state = cabStates.get(`${key}|${next}`);
  if (!state) { store.delete(key); state = st(key); if (next) applyLeadCab(state, next); }
  store.set(key, state);
  state.view = "home"; state.edit = null; state.flash = ""; state.pipeStage = "all"; state.day = 0; state.filter = "all";
}
export const installCab = (key) => st(key).cab || "";

function nextLead(s, o) {
  const m = exOf(s, o), c = LEAD_CAB[s.cab];
  if (o.status === "done") {
    if (dueOf(o) > 0) return { act: "pay", label: "Записать оплату", hint: `Осталось получить ${rub(dueOf(o))}.`, icon: "banknote" };
    const debt = s.cab === "k2" ? exDebt(s, o) : null;
    if (debt) return { act: `wallet:${debt.id}`, label: "Открыть расчёт в кошельке", hint: debt.dir === "out" ? `Вы должны исполнителю ${rub(debt.sum)}: ${debt.partner}. Подтвердите запись в кошельке, и заказ закроется.` : `Исполнитель должен вам ${rub(debt.sum)}: ${debt.partner}. Ждём его подтверждения в кошельке.`, icon: "wallet" };
    return { act: "", label: "", hint: "Заказ закрыт: работа сдана, оплата получена. Гарантия и кнопка «Оставить отзыв» уже на странице клиента.", icon: "check" };
  }
  if (!o.measure) return { act: "measure", label: "Сделать расчёт", hint: "Расчёт открывает калькулятор: двери, установка и КП клиенту в одном месте.", icon: "calculator" };
  if (o.measure.blank) return { act: "measure", label: "Сделать расчёт", hint: "Бланк замера сохранён. Расчёт по нему станет суммой заказа.", icon: "calculator" };
  if (o.kp === "none") return { act: "send", label: "Отправить КП клиенту", hint: "Клиент получит одну ссылку: сейчас в ней расчёт, после согласия появятся дата и мастер.", icon: "send" };
  if (c && o.kp === "sent") return { act: "kp-ok", label: "Клиент согласовал КП", hint: "КП у клиента. Он согласует расчёт на своей странице. Если согласовал по телефону, отметьте здесь.", icon: "check" };
  if (c?.sup && supOf(o) !== "done") { const [act, label, icon, hint] = c.sup[supOf(o)]; return { act, label, hint, icon }; }
  if (o.day == null) return { act: "move", label: "Назначить дату", hint: o.kp === "sent" ? "КП у клиента. Когда он согласует расчёт, назначьте дату и поручите заказ исполнителю." : "Заказ без даты не попадает в календарь и не поручается.", icon: "calendar-plus" };
  if (!o.ex) return { act: "assign", label: "Поручить исполнителю", hint: "Исполнитель увидит адрес, дату, замер и свою оплату. Цены товара и сумму заказа он не видит.", icon: "user-check" };
  if (o.ex.state === "draft") return { act: "assign", label: "Отправить поручение", hint: `Исполнитель выбран в расчёте: ${m?.name || ""}. Проверьте оплату и отправьте.`, icon: "send" };
  if (o.ex.state === "no") return { act: "assign", label: "Поручить другому", hint: `${m?.name || "Исполнитель"} отклонил поручение${o.ex.reason ? `: «${o.ex.reason}»` : "."}`, icon: "user-check" };
  if (o.ex.state === "date") return { act: "ex-date-ok", label: `Перенести на ${dayLabel(o.ex.propose.day)}, ${o.ex.propose.time}`, hint: `${m?.name || "Исполнитель"} предложил другую дату. Можно оставить прежнюю или поручить заказ другому.`, icon: "calendar-check" };
  if (o.ex.state === "wait") return { act: "", label: "", hint: `Поручение отправлено: ${m?.name || ""}. Ждём ответа. Когда он примет заказ, клиент увидит мастера на своей странице.`, icon: "clock" };
  if (o.status === "working") return { act: "", label: "", hint: `Работа идёт: ${m?.name || ""}. Статус и фото исполнитель ведёт сам, вы видите их здесь.`, icon: "play" };
  return { act: "", label: "", hint: `Заказ принят: ${m?.name || ""}, ${whenLabel(o)}. Статус и фото исполнитель ведёт сам.`, icon: "check" };
}
function nextEmp(o) {
  if (o.status === "done") return { act: "", label: "", hint: "Заказ завершён. Клиент видит гарантию и может оставить отзыв.", icon: "check" };
  if (o.status === "paused") return { act: "status:working", label: "Продолжить работу", hint: "Заказ на паузе.", icon: "play" };
  if (o.status === "working") return { act: "status:done", label: "Завершить заказ", hint: "Перед завершением добавьте фото работ. Магазин и клиент увидят, что заказ сдан.", icon: "check-check" };
  return { act: "status:working", label: "Начать работу", hint: `Работа назначена: ${whenLabel(o)}.`, icon: "play" };
}
function attentionLead(s) {
  const list = [], live = s.orders.filter((o) => o.status !== "done");
  live.filter((o) => o.ex?.state === "no").forEach((o) => list.push({ icon: "user-x", title: `Отклонено: ${o.work}`, sub: `${exOf(s, o)?.name} не может взять · ${whenLabel(o)} · поручите другому`, attr: `data-or-action="open:${o.id}"`, test: "or-att-no" }));
  live.filter((o) => o.ex?.state === "date").forEach((o) => list.push({ icon: "calendar-clock", title: `Предложена другая дата: ${o.work}`, sub: `${exOf(s, o)?.name} · ${dayLabel(o.ex.propose.day)}, ${o.ex.propose.time} вместо ${whenLabel(o)}`, attr: `data-or-action="open:${o.id}"`, test: "or-att-date" }));
  live.filter((o) => !o.ex && o.day != null && o.measure && !o.measure.blank && o.kp !== "none").forEach((o) => list.push({ icon: "user-plus", title: `Без исполнителя: ${o.work}`, sub: `${o.client} · ${whenLabel(o)}`, attr: `data-or-action="open:${o.id}"`, test: "or-att-noex" }));
  const c = LEAD_CAB[s.cab], ready = (o) => o.measure && !o.measure.blank && o.kp === "ok";
  if (c?.sup) live.filter((o) => ready(o) && c.att[supOf(o)]).forEach((o) => list.push({ icon: supOf(o) === "need" ? "send" : "truck", title: `${c.att[supOf(o)]}: ${o.work}`, sub: `${o.client} · ${rub(o.measure.goods)}`, attr: `data-or-action="open:${o.id}"`, test: `or-att-sup-${supOf(o)}` }));
  if (s.cab === "k2") s.orders.filter((o) => exDebt(s, o)?.dir === "out").forEach((o) => list.push({ icon: "wallet", title: `Оплата исполнителю: ${rub(exDebt(s, o).sum)}`, sub: `${exDebt(s, o).partner} · заказ №${o.no} · подтвердите в кошельке`, attr: `data-or-action="open:${o.id}"`, test: "or-att-payex" }));
  /* В кабинете по специализации дата нужна, когда дело дошло до монтажа: до этого заказ ждёт клиента или товар. */
  live.filter((o) => o.day == null && (!c || (ready(o) && supOf(o) === "done"))).forEach((o) => list.push({ icon: "calendar-x", title: `Без даты: ${o.work}`, sub: `${o.client} · ${o.note || "назначьте день"}`, attr: `data-or-action="open:${o.id}"`, test: "or-att-nodate" }));
  return list;
}

/* Вкладки раздела «Установка» и фильтр по исполнителю */
function leadTabs(s) {
  return `<div class="or-tabs" role="tablist" aria-label="Раздел «${s.cab ? "Заказы" : "Установка"}»">${[["home", "Заказы"], ["team", "Исполнители"], ["rates", "Расценки"]].map(([id, label]) => `<button type="button" role="tab" class="or-tab ${s.view === id ? "is-on" : ""}" aria-selected="${s.view === id}" data-or-action="tab:${id}" data-testid="or-tab-${id}">${label}</button>`).join("")}</div>`;
}
/* Раздел «Заказы» варианта: заказы по стадиям пути. Стадию определяют данные заказа, «Дальше» — та же кнопка, что в карточке. */
function leadPipeCard(s, o) {
  const c = LEAD_CAB[s.cab], stage = leadStage(s, o), at = stage === "closed" ? c.path.length : c.path.findIndex((x) => x[0] === stage), nx = nextLead(s, o);
  const waitText = stage === "closed" ? "Закрыт" : o.ex?.state === "wait" ? "Ждём ответа исполнителя" : o.status === "working" ? "Работа идёт" : "Принят исполнителем";
  return `<button type="button" class="or-pipe-card" data-or-action="open:${o.id}" data-testid="or-lp-${o.id}" data-or-stage="${stage}">
    <span class="or-pipe-top"><strong>${esc(o.work)}</strong><span class="cv-stage${stage === "closed" ? " is-closed" : ""}">${stage === "closed" ? "Закрыт" : c.path[at][1]}</span></span>
    <small class="or-pipe-who">${esc(o.client)} · ${esc(o.addr.replace(/^Краснодар, /, ""))} · ${o.sum ? rub(o.sum) : "без расчёта"}</small>
    <small class="or-pipe-meta"><span>${ic("calendar")} ${esc(whenLabel(o))}</span><span>${dot(dotColor(s, o))}${esc(exLabel(s, o))}</span></small>
    <ol class="or-pipe-steps or-lp-steps" style="grid-template-columns:repeat(${c.path.length},1fr)" aria-label="Шаг ${Math.min(at + 1, c.path.length)} из ${c.path.length}">${c.path.map((_, n) => `<li class="${n < at ? "is-done" : n === at ? "is-now" : ""}"><i></i></li>`).join("")}</ol>
    <span class="or-pipe-next ${nx.act ? "" : "is-done"}">${nx.act ? `Дальше: ${esc(nx.label.charAt(0).toLowerCase() + nx.label.slice(1))}` : `${ic(stage === "closed" ? "check" : "clock")} ${waitText}`}${ic("chevron-right")}</span>
  </button>`;
}
function leadPipe(s, empty) {
  const c = LEAD_CAB[s.cab], all = empty ? [] : s.orders, sortKey = (o) => (o.status === "done" ? 2e4 - (o.day ?? 0) : o.day == null ? 1e4 : o.day * 1e2 + (parseInt(o.time, 10) || 0));
  const ids = ["all", ...c.path.map((x) => x[0]), "closed"];
  if (!ids.includes(s.pipeStage)) s.pipeStage = "all";
  const list = all.filter((o) => s.pipeStage === "all" || leadStage(s, o) === s.pipeStage).sort((a, b) => sortKey(a) - sortKey(b));
  const count = (id) => all.filter((o) => leadStage(s, o) === id).length;
  const chip = (id, label, n) => `<button type="button" class="or-chip-b or-fchip ${s.pipeStage === id ? "is-on" : ""}" aria-pressed="${s.pipeStage === id}" data-or-action="pipe-stage:${id}" data-testid="or-lp-stage-${id}">${label}<b>${n}</b></button>`;
  const add = `<button type="button" class="btn primary or-pipe-new" data-or-action="new:" data-testid="or-lp-new">${ic("plus")}<span>Новый заказ</span></button>`;
  if (!all.length) return `<div class="or-pipe" data-testid="or-lead-pipe"><section class="panel or-start" data-testid="or-lp-empty"><p class="or-eyebrow">С чего начать</p><h2>Добавьте первый заказ</h2><p class="muted">Каждый шаг подсказывает следующий.</p><ol class="or-steps">${c.path.map(([, label], n) => `<li class="${n ? "" : "is-now"}"><b>${label}</b></li>`).join("")}</ol><div class="row or-start-actions">${add}</div></section></div>`;
  return `<div class="or-pipe" data-testid="or-lead-pipe">
    <div class="or-pipe-head"><div class="or-filter" role="group" aria-label="Стадия заказа" data-testid="or-lp-stages">${chip("all", "Все", all.length)}${c.path.map(([id, label]) => chip(id, label, count(id))).join("")}${chip("closed", "Закрыты", count("closed"))}</div>${add}</div>
    ${list.length ? `<div class="or-pipe-list" data-testid="or-lp-list">${list.map((o) => leadPipeCard(s, o)).join("")}</div>` : `<p class="muted or-empty-day" data-testid="or-lp-none">На этой стадии заказов нет.</p>`}
  </div>`;
}
function leadMoneyLine(s) {
  const got = s.orders.reduce((a, o) => a + paidOf(o), 0), wait = s.orders.reduce((a, o) => a + dueOf(o), 0);
  return `<button type="button" class="or-money" data-action="nav:wallet" data-testid="or-lead-money"><span>Получено от клиентов <b>${rub(got)}</b></span><span>осталось получить ${rub(wait)} ${ic("chevron-right")}</span></button>`;
}
function leadFilter(s) {
  const noex = s.orders.filter((o) => !o.ex && o.status !== "done").length;
  const chip = (id, label, color) => `<button type="button" class="or-chip-b or-fchip ${s.filter === id ? "is-on" : ""}" aria-pressed="${s.filter === id}" data-or-action="filter:${id}" data-testid="or-filter-${id}">${color ? dot(color) : ""}${label}</button>`;
  return `<div class="or-filter" role="group" aria-label="Исполнитель" data-testid="or-filter">${chip("all", "Все")}${noex ? chip("none", `Без исполнителя · ${noex}`) : ""}${s.team.map((m) => chip(m.id, esc(m.name), m.color)).join("")}</div>`;
}

/* ——— 208. Карточка заказа магазина: блок «Исполнитель» ——— */
function execCard(s, o) {
  const m = exOf(s, o), x = o.ex, dup = nextLead(s, o).act === "assign"; /* главная кнопка уже в «Что дальше» — здесь её не повторяем */
  if (!m) return `<section class="panel or-card" data-testid="or-exec-card"><div class="or-card-head"><h3>Исполнитель</h3></div>
    <p class="muted">Пока не назначен. Поручите заказ своему сотруднику или партнёру-монтажнику.</p>
    ${dup ? "" : `<div class="row">${btn(`${ic("user-check")} Поручить исполнителю`, "assign", "", 'data-testid="or-assign-open"')}</div>`}</section>`;
  const [label, cls] = EX_STATE[x.state];
  const acts = x.state === "date" ? `<p class="or-exnote" data-testid="or-ex-propose">${ic("calendar-clock")}<span>Предлагает: <strong>${cap(dayLabel(x.propose.day))}, ${esc(x.propose.time)}</strong>. В этот день у него заказов: ${busyOf(s, m.id, x.propose.day, o.id)}.</span></p><div class="row">${btn("Согласиться", "ex-date-ok", "primary", 'data-testid="or-ex-date-ok"')}${btn("Оставить прежнюю дату", "ex-date-no", "", 'data-testid="or-ex-date-no"')}${btn("Поручить другому", "assign")}</div>`
    : x.state === "no" ? `${x.reason ? `<p class="or-exnote">${ic("message-circle")}<span>«${esc(x.reason)}»</span></p>` : ""}${dup ? "" : `<div class="row">${btn(`${ic("user-check")} Поручить другому`, "assign", "", 'data-testid="or-assign-open"')}</div>`}`
    : x.state === "draft" ? (dup ? "" : `<div class="row">${btn(`${ic("send")} Отправить поручение`, "assign", "", 'data-testid="or-assign-open"')}</div>`)
    : x.state === "wait" ? `<div class="row">${btn("Напомнить", "ex-remind", "", 'data-testid="or-ex-remind"')}${btn("Отозвать", "ex-cancel", "", 'data-testid="or-ex-cancel"')}</div>`
    : `<div class="row"><a class="btn" href="${telHref(m.phone)}">${ic("phone")} Позвонить</a>${o.status === "done" ? "" : btn("Сменить", "assign", "", 'data-testid="or-assign-open"')}</div>`;
  return `<section class="panel or-card" data-testid="or-exec-card"><div class="or-card-head"><h3>Исполнитель</h3><span class="pill ${cls}" data-testid="or-ex-state">${x.state === "ok" ? ic("check") + " " : ""}${label}</span></div>
    <div class="or-person"><span class="or-ava" style="--c:${m.color}">${esc(initials(m.name))}</span><span class="or-person-t"><strong>${esc(m.name)}</strong><small>${m.kind === "staff" ? "сотрудник" : "партнёр"} · ${esc(m.post)}</small></span></div>
    <dl class="or-dl"><div data-testid="or-ex-pay"><dt>Оплата исполнителю<small class="muted">${esc(payBasis(o, x.pay))}</small></dt><dd>${x.sum ? rub(x.sum) : "—"}</dd></div>
      ${m.kind === "partner" ? `<div><dt>Оплату услуг принимает</dt><dd>${x.payer === "inst" ? "исполнитель на месте" : orgW(s, "n")}</dd></div>` : ""}</dl>
    ${acts}<p class="or-hint">${ic("lock")} Оплату исполнителя видите только вы. Клиент и другие исполнители её не видят.</p></section>`;
}
function leadMoney(s, o) {
  const paid = paidOf(o), due = dueOf(o), m = exOf(s, o), svc = svcOf(o), goods = o.measure?.goods || 0, give = o.ex && o.ex.state !== "no" ? o.ex.sum || 0 : 0;
  return `<section class="panel or-card" data-testid="or-money-card"><div class="or-card-head"><h3>Деньги</h3>${btn(`${ic("plus")} Оплата`, "pay", "", 'data-testid="or-pay"')}</div>
    <dl class="or-dl"><div><dt>Сумма заказа</dt><dd>${o.sum ? rub(o.sum) : "появится после расчёта"}</dd></div>
      ${goods ? `<div class="or-sub"><dt>Товары</dt><dd>${rub(goods)}</dd></div><div class="or-sub"><dt>Услуги</dt><dd>${rub(svc)}</dd></div>` : ""}
      ${o.paid.map((p) => `<div class="or-sub"><dt>${cap(p.t || "оплата")} · ${dayLabel(p.d)}</dt><dd>${rub(p.a)}</dd></div>`).join("")}
      <div><dt>Получено</dt><dd>${rub(paid)}</dd></div><div class="${due ? "or-due" : ""}"><dt>Осталось получить${o.ex?.payer === "inst" && o.ex.state !== "no" ? '<small class="muted">услуги клиент оплатит исполнителю на месте</small>' : ""}</dt><dd>${rub(due)}</dd></div>
      ${give ? `<div data-testid="or-exec-pay"><dt>Исполнителю<small class="muted">${esc(m?.name || "")} · ${esc(payBasis(o, o.ex.pay))}</small></dt><dd>− ${rub(give)}</dd></div>` : ""}
      ${svc ? `<div class="or-net"><dt>Остаётся из услуг</dt><dd>${rub(svc - give - (o.exp || 0))}</dd></div>` : ""}</dl>
    ${wlRow(s, o) || `<p class="or-hint" data-testid="or-wl-hint">${!m || !give ? "Расчёты с исполнителем после завершения заказа попадут в кошелёк." : m.kind !== "partner" ? `Оплата сотруднику идёт внутри ${orgW(s, "g")} и в кошелёк не попадает.` : o.ex.payer === "inst" ? `Услуги клиент оплатит исполнителю на месте. После завершения заказа в кошельке появится запись: исполнитель должен вам ${rub(Math.max(0, svc - give))}.` : `После завершения заказа в кошельке появится запись: вы должны исполнителю ${rub(give)}.`}</p>`}</section>`;
}
function assignDialog(s, o) {
  const cur = o.ex && o.ex.state !== "no" ? o.ex : null, pick = cur?.id || s.team.slice().sort((a, b) => busyOf(s, a.id, o.day) - busyOf(s, b.id, o.day))[0]?.id;
  const m0 = memberOf(s, pick), p0 = cur?.pay || m0?.pay || null;
  const who = s.team.map((m) => { const n = o.day == null ? 0 : busyOf(s, m.id, o.day, o.id); return `<label class="or-opt or-opt-s"><input type="radio" name="who" value="${m.id}" ${m.id === pick ? "checked" : ""}><span><strong>${esc(m.name)}</strong><small>${m.kind === "staff" ? "сотрудник" : "партнёр"} · ${o.day == null ? "дата не назначена" : n ? `в этот день заказов: ${n}` : "в этот день свободен"} · ${payText(m.pay)}</small></span></label>`; }).join("");
  return `<form class="stack" data-or-form="assign" data-testid="or-assign-form">
    <p class="small">${esc(o.work)} · ${esc(cap(whenLabel(o)))} · услуги ${rub(svcOf(o))}</p>
    <fieldset class="or-fs"><legend>Кто выполняет</legend>${who}<button type="button" class="linkbtn or-add-link" data-or-action="tab:team">${ic("plus")} Добавить исполнителя</button></fieldset>
    <fieldset class="or-fs"><legend>Оплата исполнителю</legend><div class="or-payrow"><label class="or-f"><span class="or-sr">Значение</span><input name="pay" inputmode="numeric" value="${p0?.v || ""}" placeholder="не указана" data-testid="or-assign-pay-v"></label>
      <div class="or-seg" role="group" aria-label="Единица"><label class="or-seg-r"><input type="radio" name="u" value="pct" ${(p0?.u || "pct") === "pct" ? "checked" : ""}><span>% от услуг</span></label><label class="or-seg-r"><input type="radio" name="u" value="door" ${p0?.u === "door" ? "checked" : ""}><span>₽ за проём</span></label></div></div>
      <p class="or-hint" data-or-assign-sum data-testid="or-assign-sum"></p></fieldset>
    <fieldset class="or-fs" data-or-payer ${m0?.kind === "partner" ? "" : "hidden"}><legend>Кто принимает оплату услуг от клиента</legend>
      <label class="or-opt or-opt-s"><input type="radio" name="payer" value="shop" ${(cur?.payer || m0?.payer || "shop") === "shop" ? "checked" : ""}><span><strong>${cap(orgW(s, "n"))}</strong><small>Вы платите исполнителю после завершения заказа.</small></span></label>
      <label class="or-opt or-opt-s"><input type="radio" name="payer" value="inst" ${(cur?.payer || m0?.payer) === "inst" ? "checked" : ""}><span><strong>Исполнитель на месте</strong><small>В поручении он увидит сумму, которую нужно получить с клиента.</small></span></label>
      <p class="or-hint">По умолчанию как в условиях сотрудничества с партнёром. В этом заказе можно изменить.</p></fieldset>
    <label class="or-f"><span>Комментарий исполнителю</span><textarea name="note" rows="2" placeholder="Например: двери на объекте, ключи у консьержа">${esc(cur?.note || "")}</textarea></label>
    <p class="or-hint">${ic("lock")} Исполнитель увидит адрес, дату, замер и свою оплату. Цены товара и сумму заказа он не видит.</p>
    <div class="row"><button type="submit" class="btn primary" data-testid="or-assign-send">Поручить</button></div></form>`;
}
function syncAssign(form, s, changed) {
  const o = orderOf(s), f = new FormData(form), m = memberOf(s, f.get("who")), els = form.elements;
  if (changed?.name === "who" && m) {
    els.pay.value = m.pay?.v || "";
    form.querySelectorAll('input[name="u"]').forEach((r) => { r.checked = r.value === (m.pay?.u || "pct"); });
    form.querySelectorAll('input[name="payer"]').forEach((r) => { r.checked = r.value === (m.payer || "shop"); });
  }
  const payer = form.querySelector("[data-or-payer]"); if (payer) payer.hidden = m?.kind !== "partner";
  const v = Math.max(0, +String(els.pay.value || "").replace(/[^\d]/g, "") || 0), u = form.querySelector('input[name="u"]:checked')?.value || "pct";
  const sum = payCalc(o, { v, u }), box = form.querySelector("[data-or-assign-sum]");
  if (box) box.textContent = sum ? `Исполнителю ${rub(sum)} · остаётся из услуг ${rub(svcOf(o) - sum)}` : m?.kind === "staff" ? "Оплата не указана: сотрудник на окладе, блока денег в его заказе не будет." : "Укажите оплату исполнителю.";
}

/* ——— 204. Служба сервиса: исполнители и загрузка ——— */
function teamPayFields(p, withPayer, payer, s) {
  return `<fieldset class="or-fs"><legend>Оплата по умолчанию</legend><div class="or-payrow"><label class="or-f"><span class="or-sr">Значение</span><input name="pay" inputmode="numeric" value="${p?.v || ""}" placeholder="не указана" data-testid="or-team-pay-v"></label>
      <div class="or-seg" role="group" aria-label="Единица"><label class="or-seg-r"><input type="radio" name="u" value="pct" ${(p?.u || "pct") === "pct" ? "checked" : ""}><span>% от услуг</span></label><label class="or-seg-r"><input type="radio" name="u" value="door" ${p?.u === "door" ? "checked" : ""}><span>₽ за проём</span></label></div></div>
      <p class="or-hint">Подставляется в каждое поручение, в заказе можно изменить. Пустое поле: сотрудник на окладе, блока денег у него не будет.</p></fieldset>
    <fieldset class="or-fs" data-or-payer ${withPayer ? "" : "hidden"}><legend>Кто принимает оплату услуг от клиента</legend><div class="or-chips"><label class="or-chip"><input type="radio" name="payer" value="shop" ${payer !== "inst" ? "checked" : ""}><span>${cap(orgW(s, "n"))}</span></label><label class="or-chip"><input type="radio" name="payer" value="inst" ${payer === "inst" ? "checked" : ""}><span>Исполнитель на месте</span></label></div>
      <p class="or-hint">Для партнёра это часть условий сотрудничества.</p></fieldset>`;
}
function renderTeam(s) {
  const d0 = dayAt(s.teamDay || 0), shift = (d0.getDay() + 6) % 7, start = (s.teamDay || 0) - shift, a = dayAt(start), b = dayAt(start + 6);
  const range = a.getMonth() === b.getMonth() ? `${a.getDate()}–${dm(b)}` : `${dm(a)} – ${dm(b)}`;
  const card = (m) => {
    const mine = s.orders.filter((o) => o.ex?.id === m.id && o.ex.state !== "no"), active = mine.filter((o) => o.status !== "done").length, wait = mine.filter((o) => ["wait", "date"].includes(o.ex.state)).length;
    const cells = Array.from({ length: 7 }, (_, i) => start + i).map((off) => { const d = dayAt(off), n = busyOf(s, m.id, off);
      return `<button type="button" class="or-load-c ${n ? "is-busy" : ""} ${off === 0 ? "is-today" : ""}" data-or-action="team-day:${m.id}:${off}" aria-label="${dm(d)}, заказов: ${n}"><small>${WD[d.getDay()]}</small><strong>${d.getDate()}</strong><span>${n || ""}</span></button>`; }).join("");
    return `<section class="panel or-card or-team-card" data-testid="or-team-card">
      <div class="or-person"><span class="or-ava" style="--c:${m.color}">${esc(initials(m.name))}</span><span class="or-person-t"><strong>${esc(m.name)}</strong><small>${m.kind === "staff" ? "сотрудник" : "партнёр"} · ${esc(m.post)}</small></span>${wait ? `<span class="pill warn">ждём ответа: ${wait}</span>` : ""}</div>
      <div class="or-load" role="group" aria-label="Загрузка по дням">${cells}</div>
      <dl class="or-dl"><div><dt>Заказов в работе</dt><dd>${active}</dd></div><div><dt>${m.kind === "partner" ? "Оплата по условиям сотрудничества" : "Оплата по умолчанию"}</dt><dd data-testid="or-team-pay">${payText(m.pay)}</dd></div>${m.kind === "partner" ? `<div><dt>Оплату услуг принимает</dt><dd>${m.payer === "inst" ? "исполнитель на месте" : orgW(s, "n")}</dd></div>` : ""}</dl>
      ${m.kind === "partner" && m.pend ? `<div class="or-terms or-terms-pend or-terms-pend-s" data-testid="or-team-pend"><strong>Изменение условий ждёт ответа партнёра</strong><p>${esc(tPayLabel(m.pend.t))}: ${esc(tPayText(m.pend.t.pay))}. Оплату услуг принимает ${m.pend.t.payer === "exec" ? "исполнитель на месте" : orgW(s, "n")}.</p><p class="or-terms-note">До ответа действуют прежние условия.</p>${tSentActs(`team:${m.id}`)}</div>` : ""}
      <div class="row or-team-acts">${btn("Заказы", `team-orders:${m.id}`, "", 'data-testid="or-team-orders"')}${btn("Изменить", `team-pay:${m.id}`, "", 'data-testid="or-team-edit"')}<a class="btn" href="${telHref(m.phone)}">${ic("phone")} Позвонить</a></div></section>`;
  };
  return `<div class="or-page or-team" data-testid="or-team">
    <section class="panel or-card or-hub-new"><div><h3>Служба сервиса</h3><p class="muted">Кто выполняет ваши заказы на установку: свои сотрудники и партнёры-монтажники. Число в клетке: заказов в этот день.</p></div>
      <div class="or-hub-actions">${btn(`${ic("plus")} Добавить исполнителя`, "team-add", "primary", 'data-testid="or-team-add"')}</div></section>
    <div class="or-month-head or-team-week" data-testid="or-team-week"><button type="button" class="or-nav" data-or-action="team-week:${(s.teamDay || 0) - 7}" aria-label="Предыдущая неделя">${ic("chevron-left")}</button><strong>${range}</strong><button type="button" class="or-nav" data-or-action="team-week:${(s.teamDay || 0) + 7}" aria-label="Следующая неделя">${ic("chevron-right")}</button></div>
    ${s.team.length ? `<div class="or-team-grid">${s.team.map(card).join("")}</div>` : '<p class="muted">Исполнителей пока нет. Добавьте сотрудника или партнёра-монтажника.</p>'}
    <p class="or-hint">Сотрудник видит свои поручения в кабинете сотрудника, партнёр — у себя в заказах. Оба видят только свою оплату.</p></div>`;
}

/* ——— 203. Расценки на услуги: тот же набор «Установка дверей», что у монтажника (стр. 182) ——— */
function renderLeadRates(s, config) {
  return `<div class="or-page" data-testid="or-rates"><p class="or-exnote or-rates-note">${ic("lock")}<span>Это ваши цены для клиента. Исполнитель их не видит: в поручении только его оплата.</span></p>${config.doorRates ? config.doorRates() : ""}</div>`;
}

/* ——— 206. Вопрос «Что вы делаете?» ——— */
function renderDoes(s) {
  const d = s.doesDraft || s.does;
  const rows = d === "goods" ? [["Раздел «Установка»", "скрыт"], ["Калькулятор дверей", "считает только двери"], ["Установка для клиента", "рекомендуете партнёра сертификатом, как сейчас"], ["Вознаграждение за заказ", "по условиям с партнёром, запись в кошельке"]]
    : d === "svc" ? [["Раздел «Установка»", "заказы, исполнители, расценки"], ["Калькулятор дверей", "считает только установку"], ["Товар для заказа", "заявка продавцам RemCard"]]
    : [["Раздел «Установка»", "заказы, исполнители, расценки"], ["Калькулятор дверей", "двери и установка в одном расчёте"], ["Клиент получает", "одно КП: товар и установка"]];
  return `<div class="or-page or-mode" data-testid="or-does">
    <p class="notice or-proto-note">Вопрос задаётся один раз при регистрации ${orgW(s, "g")}. Позже ответ меняется в профиле.</p>
    <form class="panel stack or-form" data-or-form="does">
      <p class="muted">От ответа зависит, появится ли в кабинете раздел «Установка» и что по умолчанию считает калькулятор дверей.</p>
      ${DOES.map(([id, t, sub]) => `<label class="or-opt"><input type="radio" name="does" value="${id}" ${d === id ? "checked" : ""} data-or-input="does" data-testid="or-does-${id}"><span><strong>${t}</strong><small>${sub}</small></span></label>`).join("")}
      <div class="or-preview" data-testid="or-does-preview"><p class="or-label">Что будет в кабинете</p><dl class="or-dl">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl></div>
      <div class="row or-form-actions"><button type="submit" class="btn primary" data-testid="or-does-save">Сохранить</button>${btn("Отмена", "does-cancel")}</div>
    </form></div>`;
}

/* ——— 207. Кабинет сотрудника: что сделать и своя оплата ——— */
function empTask(s, o) {
  return `<section class="panel or-card" data-testid="or-emp-task"><div class="or-card-head"><h3>Что сделать</h3></div>
    <p>Проёмов: ${o.measure?.n || 1}. Замер, комплектация и работы — в листе установщика.</p>
    <div class="or-links"><a class="linkbtn" href="../door-calc/sheet.html" data-doc-view="Лист установщика" data-testid="or-sheet">${ic("file-text")} Лист установщика</a></div></section>`;
}
function empPay(s, o) {
  if (!o.sum) return "";
  return `<section class="panel or-card" data-testid="or-emp-pay"><div class="or-pay"><small>Вам за заказ</small><strong>${rub(o.sum)}</strong><span class="muted">${esc(o.basis || "")}</span><span class="muted">${o.status === "done" ? "Начислено. Входит в итог за месяц." : "Начислится после завершения заказа."}</span></div>
    <p class="or-hint">${ic("lock")} Сумму заказа и цены товара ${orgW(s, "n")} вам не показывает.</p></section>`;
}
function empMonth(s) {
  const done = s.orders.filter((o) => o.status === "done" && o.sum), sum = done.reduce((a, o) => a + o.sum, 0), plan = s.orders.filter((o) => o.status !== "done" && o.sum).reduce((a, o) => a + o.sum, 0);
  if (!sum && !plan) return "";
  return `<div class="or-money or-emp-month" data-testid="or-emp-month"><span>${cap(monthName(base()))}: начислено <b>${rub(sum)}</b></span><span>в работе ещё ${rub(plan)}</span></div>`;
}

/* Раздел «Установка» у магазина и компании, «Мои заказы» у сотрудника */
function renderInstall(s, config) {
  const lead = s.kind === "lead", v = s.view;
  if (lead && !["home", "team", "rates", "does", "order", "new"].includes(v)) s.view = "home";
  if (!lead && !["home", "order", "assign"].includes(v)) s.view = "home";
  if (lead && s.does === "goods") s.view = "does";
  /* Кабинет по специализации: главная — календарь заказов без вкладок, раздел «Заказы» — список по стадиям. */
  const cab = lead && s.cab ? config.cab || {} : null, atHome = !!(cab && config.cabHome), empty = !!(cab && config.empty);
  if (atHome && ["team", "rates", "does"].includes(s.view)) s.view = "home";
  backHome = cab && !atHome ? "К заказам" : "К календарю";
  const tabs = lead && !atHome && ["home", "team", "rates"].includes(s.view) ? leadTabs(s) : "";
  const body = s.view === "team" ? renderTeam(s) : s.view === "rates" ? renderLeadRates(s, config) : s.view === "does" ? renderDoes(s) : s.view === "new" ? renderNew(s) : s.view === "order" ? renderOrder(s) : s.view === "assign" ? renderAssign(s) : cab && !atHome ? leadPipe(s, empty) : renderHome(s, empty, config);
  const page = s.view === "home" || s.view === "new" ? "orders" : s.view;
  return `<div class="or-section or-install" data-testid="orders-section" data-or-kind="${s.kind}"${cab ? ` data-cab-code="${cab.code || ""}" data-cab-page="${cab.page || ""}" data-cab-at="${atHome ? "home" : "list"}"` : ""} data-or-page="in-${page}">${tabs}${body}${lead ? '<button type="button" hidden data-action="new-link:employee" data-or-proxy="invite"></button><button type="button" hidden data-action="nav:partners" data-or-proxy="partners"></button>' : ""}</div>`;
}
export function installOn(key) { const s = st(key); return s.kind === "lead" ? s.does !== "goods" : s.kind === "emp" ? !!s.empOn || st(`${s.role}:self`).does !== "goods" : false; }
export function installView(key) { return st(key).view; }
export function installProfileCard(config) {
  ic = config.icon || ic;
  const s = st(config.key);
  if (s.kind !== "lead" || s.cab) return "";
  return `<section class="panel or-does-card" data-testid="or-does-card"><div><p class="or-label">Что вы делаете</p><strong>${doesRu(s.does)}</strong><small class="muted">${s.does === "goods" ? "Если вы ещё и устанавливаете, включите раздел «Установка»." : "В кабинете есть раздел «Установка»: заказы, исполнители, расценки."}</small></div><button type="button" class="btn" data-or-action="does" data-testid="or-does-open">Изменить</button></section>`;
}
export function installHomeTeaser(config) {
  ic = config.icon || ic;
  const s = st(config.key);
  if (s.kind !== "lead" || s.does === "goods") return "";
  const att = attentionLead(s).length, today = s.orders.filter((o) => o.day === 0 && o.status !== "done").length;
  return `<button type="button" class="or-wallet or-teaser" data-action="nav:install" data-testid="or-teaser">${ic("wrench")}<span><strong>Установка${att ? `: требуют внимания ${att}` : ""}</strong><small>Заказов сегодня: ${today} · исполнителей: ${s.team.length}</small></span>${ic("chevron-right")}</button>`;
}
export function primeInstall(key, view, extra = {}) {
  const s = st(key);
  s.flash = ""; s.edit = null; s.doesDraft = null; s.q = ""; s.cal = "auto"; s.day = 0; s.filter = "all"; s.teamDay = 0;
  if (s.kind === "lead") {
    if (!view) { if (!s.cab) s.does = "goods"; s.view = "home"; return; }
    if (view !== "does" && s.does === "goods") s.does = "both";
    s.view = ["home", "team", "rates", "does", "order", "new"].includes(view) ? view : "home";
    if (view === "new") s.edit = { day: 0, src: s.sources[0].id };
    if (view === "order") {
      const has = s.orders.some((o) => o.id === extra.id);
      s.orderId = has ? extra.id : "l3";
      let calc = null;
      try { calc = extra.calc ? JSON.parse(extra.calc) : null; } catch (_) { calc = null; }
      if (calc && Number(calc.n) > 0) applyCalc(s, has ? extra.id : "", calc);
    }
  } else if (s.kind === "emp") {
    if (!view) { s.empOn = false; s.view = "home"; return; }
    s.empOn = true;
    s.view = ["home", "order", "assign"].includes(view) ? view : "home";
    if (view === "assign") { if (!s.assign) s.assign = empAssign(s.org); s.attOpen = true; }
    if (view === "order") s.orderId = s.orders.some((o) => o.id === extra.id) ? extra.id : "m1";
  }
}

/* ——— Условия сотрудничества по услугам установки (стр. 143, блок 4) ———
   Три параметра: чей прайс услуг видит клиент, оплата исполнителю или вознаграждение за заказ, кому клиент платит.
   Согласуются как проценты по категориям: одна сторона предлагает, вторая принимает, до согласия действуют прежние.
   Один компонент для карточки партнёра (стр. 143) и для партнёра-исполнителя в службе сервиса (стр. 204). */
const T_AGREED = { exec: "partner", price: "seller", pay: { v: 2000, u: "door" }, payer: "seller" };
const T_OFFER = { exec: "partner", price: "exec", pay: { v: 10, u: "pct" }, payer: "exec" };
/* Демо-состояния для действующих партнёров; считаются при первом обращении, кошелёк по умолчанию не меняют. */
function tDemo(s, ref) {
  if (s.kind === "lead" && ref === "interior") return s.does !== "goods" ? { cur: { ...T_AGREED }, pend: null } : { cur: null, pend: { by: "partner", t: { ...T_OFFER } } };
  if (s.kind === "lead" && ref === "materials" && s.does !== "goods") return { cur: null, pend: { by: "partner", t: { exec: "me", price: "exec", pay: { v: 10, u: "pct" }, payer: "exec" } } };
  if (s.kind === "self" && ref === "materials") return { cur: { exec: "me", price: "exec", pay: { v: 10, u: "pct" }, payer: "exec" }, pend: null };
  return { cur: null, pend: null };
}
const tStore = (s) => s.terms || (s.terms = {});
const tTeam = (ref) => (String(ref).startsWith("team:") ? String(ref).slice(5) : "");
function tGet(s, ref) {
  const mid = tTeam(ref);
  if (mid) { const m = memberOf(s, mid); return m ? { name: m.name, cur: m.pay ? { exec: "partner", price: m.price || "seller", pay: m.pay, payer: m.payer === "inst" ? "exec" : "seller" } : null, pend: m.pend || null } : null; }
  const st0 = tStore(s); return st0[ref] || (st0[ref] = tDemo(s, ref));
}
function tSet(s, ref, patch) {
  const mid = tTeam(ref);
  if (mid) { const m = memberOf(s, mid); if (!m) return;
    if ("pend" in patch) m.pend = patch.pend;
    if (patch.cur) { m.pay = patch.cur.pay; m.payer = patch.cur.payer === "exec" ? "inst" : "shop"; m.price = patch.cur.price; }
    return; }
  Object.assign(tGet(s, ref), patch);
}
const tSame = (a, b) => !!a && !!b && a.exec === b.exec && a.price === b.price && a.payer === b.payer && a.pay?.v === b.pay?.v && a.pay?.u === b.pay?.u;
const tW = (s) => (s.kind === "lead" ? { n: "мы", our: "наш", to: "нам" } : { n: "я", our: "мой", to: "мне" });
const tPayLabel = (t) => (t.price === "seller" ? "Оплата исполнителю" : "Вознаграждение за заказ");
const tPayText = (p) => (p && p.v ? (p.u === "pct" ? `${p.v}\u00a0% от суммы услуг` : `${rub(p.v)} за проём`) : "не указано");
/* Кто принимает оплату услуг от клиента и кто кому должен после заказа. */
function tSettle(t) {
  const collector = t.payer === "seller" ? "seller" : "exec", gets = t.price === "seller" ? "exec" : "seller";
  return { collector, debtor: collector, creditor: collector === "seller" ? "exec" : "seller", direct: gets !== collector };
}
function tRows(s, t) {
  const w = tW(s), meExec = t.exec === "me", mine = (side) => (side === "exec") === meExec;
  return [["Устанавливает", meExec ? w.n : "партнёр"], ["Прайс услуг для клиента", mine(t.price) ? w.our : "партнёра"], [tPayLabel(t), tPayText(t.pay)], ["Клиент платит за услуги", mine(t.payer) ? w.to : "партнёру"]];
}
function tSummary(s, t) {
  const meExec = t.exec === "me", mine = (side) => (side === "exec") === meExec, x = tSettle(t), amount = x.direct ? tPayText(t.pay) : `сумму услуг за вычетом ${t.price === "seller" ? "оплаты исполнителю" : "вознаграждения"}: ${tPayText(t.pay)}`;
  return `Клиент платит за услуги ${mine(x.collector) ? "вам" : "партнёру"}. После завершения заказа ${mine(x.debtor) ? "вы должны партнёру" : "партнёр должен вам"} ${amount}. Запись появится в кошельке: «${x.creditor === "exec" ? WL_KIND.work : WL_KIND.fee}».`;
}
const tDl = (s, t, cur) => { const before = cur ? tRows(s, cur) : null; return `<dl class="or-dl or-terms-dl">${tRows(s, t).map(([k, v], i) => `<div class="${before && (before[i][1] !== v || before[i][0] !== k) ? "is-new" : ""}"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`; };
/** Показывать ли направление «Услуги установки» в карточке партнёра. */
function termsOn(s, partner) {
  if (!partner || partner.type === "agent") return false;
  if (s.kind === "lead") return ["specialist", "company", "store"].includes(partner.type);
  return s.kind === "self" && s.mode.kinds.length > 0 && ["store", "company"].includes(partner.type);
}
const termsExecFree = (s, partner) => s.kind === "lead" && s.does !== "goods" && partner && ["store", "company"].includes(partner.type);
const tAct = (ref, label, a, cls = "", test = "") => `<button type="button" class="btn ${cls}" data-or-action="${a}:${esc(ref)}" ${test ? `data-testid="${test}"` : ""}>${label}</button>`;
const tSentActs = (ref) => `<div class="row">${tAct(ref, "Отозвать", "terms-withdraw", "", "or-terms-withdraw")}</div><div class="or-terms-demo" role="group" aria-label="Демонстрация ответа второй стороны"><span class="or-eyebrow">Ответ партнёра · демо</span><div class="row">${tAct(ref, "Принял", "terms-demo-ok", "", "or-terms-demo-ok")}${tAct(ref, "Отклонил", "terms-demo-no", "", "or-terms-demo-no")}</div></div>`;
function termsBlock(s, ref, opts = {}) {
  const r = tGet(s, ref); if (!r) return "";
  const { cur, pend } = r, mineP = pend?.by === "me";
  const state = pend ? (mineP ? "Ждём ответа" : "Ждёт решения") : cur ? "Согласовано" : "Не подключено";
  const act = (label, a, cls = "", test = "") => tAct(ref, label, a, cls, test);
  const body = cur ? `${tDl(s, cur)}<p class="or-terms-sum" data-testid="or-terms-sum">${esc(tSummary(s, cur))}</p><p class="or-terms-note">В заказе способ оплаты можно изменить.</p>` : pend ? "" : `<p class="or-terms-empty">Договоритесь, кто устанавливает товар клиенту и как делите оплату услуг. Расчёты после каждого заказа попадут в кошелёк.</p>`;
  const pendBox = pend ? `<div class="or-terms-pend" data-testid="or-terms-pend"><strong>${mineP ? (cur ? "Вы предложили изменить условия" : "Вы предложили условия") : cur ? "Партнёр предлагает изменить условия" : "Партнёр предлагает условия"}</strong>${tDl(s, pend.t, cur)}<p class="or-terms-sum">${esc(tSummary(s, pend.t))}</p>
      <p class="or-terms-note">${cur ? `До ${mineP ? "ответа партнёра" : "вашего решения"} действуют прежние условия.` : `Условия начнут действовать после ${mineP ? "согласия партнёра" : "вашего согласия"}.`}</p>
      ${mineP ? tSentActs(ref)
        : `<div class="row">${act("Принять", "terms-accept", "primary", "or-terms-accept")}${act("Отклонить", "terms-reject", "", "or-terms-reject")}${act("Предложить своё", "terms-edit", "", "or-terms-counter")}</div>`}</div>` : "";
  const main = pend ? "" : `<div class="row">${act(cur ? "Изменить" : "Предложить условия", "terms-edit", "", "or-terms-edit")}</div>`;
  return `<section class="${opts.cls || "site-coop-section"} or-terms" data-testid="or-terms" data-terms-state="${pend ? (mineP ? "sent" : "got") : cur ? "ok" : "none"}"><div class="or-terms-head"><h3>${ic("wrench")} Услуги установки</h3><span class="small">${state}</span></div>${body}${pendBox}${main}</section>`;
}
/** Блок «Услуги установки» для карточки партнёра (стр. 143). */
export function installTermsHtml(key, partner) {
  if (kindOf(key) === "emp") return "";
  const s = st(key); if (!termsOn(s, partner)) return "";
  const r = tGet(s, partner.id); r.name = partner.name; r.type = partner.type;
  return termsBlock(s, partner.id);
}
function termsForm(s, ref) {
  const r = tGet(s, ref), w = tW(s), free = !tTeam(ref) && termsExecFree(s, { type: r.type });
  const base = r.pend?.by === "partner" ? r.pend.t : r.cur || r.pend?.t || { exec: s.kind === "self" ? "me" : "partner", price: "seller", pay: { v: 0, u: "door" }, payer: "seller" };
  const meExec = base.exec === "me", side = (mine) => (mine === meExec ? "exec" : "seller");
  const chip = (name, value, label, on, test) => `<label class="or-chip"><input type="radio" name="${name}" value="${value}" ${on ? "checked" : ""} ${test ? `data-testid="${test}"` : ""}><span>${label}</span></label>`;
  return `<form class="stack or-terms-form" data-or-form="terms" data-ref="${esc(ref)}" data-testid="or-terms-form"><p class="small">${esc(r.name || "Партнёр")} · условия для заказов на установку</p>
    ${free ? `<fieldset class="or-fs"><legend>Кто устанавливает</legend><div class="or-chips">${chip("exec", "partner", "Партнёр", !meExec)}${chip("exec", "me", cap(w.n), meExec, "or-terms-exec-me")}</div></fieldset>` : `<input type="hidden" name="exec" value="${base.exec}">`}
    <fieldset class="or-fs"><legend>Чей прайс услуг видит клиент</legend><div class="or-chips">${chip("price", "mine", cap(w.our), base.price === side(true), "or-terms-price-mine")}${chip("price", "partner", "Партнёра", base.price === side(false), "or-terms-price-partner")}</div></fieldset>
    <fieldset class="or-fs"><legend data-terms-paylabel>${tPayLabel(base)}</legend><div class="or-payrow"><label class="or-f"><span class="or-sr">Значение</span><input name="pay" inputmode="numeric" value="${base.pay?.v || ""}" placeholder="например, 2000" data-testid="or-terms-pay"></label>
      <div class="or-seg" role="group" aria-label="Единица"><label class="or-seg-r"><input type="radio" name="u" value="pct" ${base.pay?.u === "pct" ? "checked" : ""} data-testid="or-terms-u-pct"><span>% от услуг</span></label><label class="or-seg-r"><input type="radio" name="u" value="door" ${base.pay?.u !== "pct" ? "checked" : ""}><span>₽ за проём</span></label></div></div></fieldset>
    <fieldset class="or-fs"><legend>Кому клиент платит за услуги</legend><div class="or-chips">${chip("payer", "mine", cap(w.to), base.payer === side(true), "or-terms-payer-mine")}${chip("payer", "partner", "Партнёру", base.payer === side(false), "or-terms-payer-partner")}</div><p class="or-hint">Это способ по умолчанию. В конкретном заказе его можно изменить.</p></fieldset>
    <p class="or-terms-sum" data-terms-sum data-testid="or-terms-form-sum">${base.pay?.v ? esc(tSummary(s, base)) : "Укажите сумму или процент, и мы покажем, кто кому должен после заказа."}</p>
    <p class="or-hint">${ic("info")} <span>Условия начнут действовать после согласия партнёра. Оплата идёт напрямую между вами, RemCard деньги не принимает.</span></p>
    <div class="row"><button type="submit" class="btn primary" data-testid="or-terms-send">Предложить партнёру</button>${btn("Отмена", `terms-cancel:${esc(ref)}`)}</div></form>`;
}
function termsRead(s, form) {
  const f = new FormData(form), meExec = f.get("exec") === "me", side = (v) => ((v === "mine") === meExec ? "exec" : "seller");
  const v = Math.max(0, +String(f.get("pay") || "").replace(/[^\d]/g, "") || 0), u = f.get("u") === "pct" ? "pct" : "door";
  return { exec: meExec ? "me" : "partner", price: side(f.get("price")), pay: { v: u === "pct" ? Math.min(v, 100) : v, u }, payer: side(f.get("payer")) };
}
function syncTerms(form, s, changed) {
  const inp = form.querySelector('input[name="pay"]');
  if (changed?.name === "u" && inp) { const v = +String(inp.value).replace(/[^\d]/g, "") || 0; if (changed.value === "pct" ? v > 100 : v && v <= 100) inp.value = ""; inp.placeholder = changed.value === "pct" ? "например, 10" : "например, 2000"; }
  const t = termsRead(s, form), lab = form.querySelector("[data-terms-paylabel]"), sum = form.querySelector("[data-terms-sum]");
  if (lab) lab.textContent = tPayLabel(t);
  if (sum) sum.textContent = t.pay.v ? tSummary(s, t) : "Укажите сумму или процент, и мы покажем, кто кому должен после заказа.";
}

/* ——— Кошелёк: записи по услугам установки (блок 4) ———
   Три вида операций. Запись появляется, когда заказ переведён в «Завершён», подтверждает платящая сторона.
   Формат строки совпадает с остальными строками кошелька (wallet-accruals), поэтому работают те же статусы и окна. */
const WL_KIND = { work: "Оплата работ исполнителю", fee: "Вознаграждение за заказ", buy: "Вознаграждение за покупку клиента" };
const doorsRu = (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "проём" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "проёма" : "проёмов"}`;
const wlLine = (r) => {
  const state = r.state || "wait", at = iso(dayAt(r.day ?? 0));
  return { id: r.id, direction: r.dir, purchaseId: String(r.no), category: WL_KIND[r.kind], partner: r.partner, gross: r.sum,
    waitingConfirmation: state === "wait" ? r.sum : 0, confirmedUnpaid: state === "ok" ? r.sum : 0, suspended: state === "hold" ? r.sum : 0, paid: state === "paid" ? r.sum : 0,
    confirmDays: null, confirmDate: null, handoverPending: false, suspendedReason: state === "hold" ? r.reason || "Заказ отменён" : null,
    paidHistory: state === "paid" ? [{ amount: r.sum, at: iso(dayAt(r.paidDay ?? r.day ?? 0)) }] : [],
    install: { kind: r.kind, state, orderId: r.orderId || "", orderNo: r.no, work: r.work, basis: r.basis, calc: r.calc, doneAt: at, confirmBy: r.dir === "out" ? "me" : "partner", mine: r.mine !== false, whose: r.whose || "" } };
};
function wlRecords(s) {
  const out = [], ov = s.wl || (s.wl = {});
  const push = (r) => out.push({ ...r, state: ov[r.id] || r.state || "wait" });
  if (s.kind === "lead") {
    const svcOn = s.does !== "goods";
    s.orders.filter((o) => o.status === "done" && o.ex && o.ex.state !== "no" && o.ex.sum > 0).forEach((o) => {
      const m = exOf(s, o); if (!m || m.kind !== "partner") return;
      const svc = svcOf(o);
      if (o.ex.payer === "inst") { const fee = Math.max(0, svc - o.ex.sum); if (fee) push({ id: `inst-${o.id}`, dir: "in", kind: "fee", partner: m.name, no: o.no, orderId: o.id, work: o.work, sum: fee, day: o.day, basis: `Услуги ${rub(svc)} клиент оплатил исполнителю на месте`, calc: `${rub(svc)} − ${rub(o.ex.sum)} исполнителю (${payBasis(o, o.ex.pay)}) = ${rub(fee)}` }); }
      else push({ id: `inst-${o.id}`, dir: "out", kind: "work", partner: m.name, no: o.no, orderId: o.id, work: o.work, sum: o.ex.sum, day: o.day, basis: `Услуги ${rub(svc)} клиент оплатил ${orgW(s, "d")}`, calc: `${payBasis(o, o.ex.pay)} = ${rub(o.ex.sum)}` });
    });
    if (svcOn) {
      push({ id: "inst-a38", dir: "out", kind: "work", partner: "Игорь Волков", no: 38, work: "Установка 3 дверей", sum: 6000, day: -1, basis: `Услуги 16 500 ₽ клиент оплатил ${orgW(s, "d")}`, calc: "2 000 ₽ за проём × 3 = 6 000 ₽" });
      push({ id: "inst-a37", dir: "in", kind: "fee", partner: "Павел Жуков", no: 37, work: "Установка 4 дверей", sum: 6000, day: -2, basis: "Услуги 14 000 ₽ клиент оплатил исполнителю на месте", calc: "14 000 ₽ − 8 000 ₽ исполнителю (2 000 ₽ за проём × 4) = 6 000 ₽" });
      push({ id: "inst-a34", dir: "out", kind: "work", partner: "Игорь Волков", no: 34, work: "Установка 2 дверей", sum: 4000, day: -6, state: "hold", reason: "Клиент вернул двери, заказ отменён", basis: `Услуги 11 000 ₽ клиент оплатил ${orgW(s, "d")}`, calc: "2 000 ₽ за проём × 2 = 4 000 ₽" });
      push({ id: "inst-a35", dir: "out", kind: "work", partner: "Игорь Волков", no: 35, work: "Установка 5 дверей", sum: 10000, day: -9, paidDay: -5, state: "paid", basis: `Услуги 27 500 ₽ клиент оплатил ${orgW(s, "d")}`, calc: "2 000 ₽ за проём × 5 = 10 000 ₽" });
      push({ id: "inst-b36", dir: "out", kind: "buy", partner: "Игорь Волков", no: 36, whose: "исполнителя", work: "Покупка дверей клиентом исполнителя", sum: 4320, day: -4, state: "ok", basis: "Клиент исполнителя купил у вас двери на 54 000 ₽", calc: "8 % по категории «Двери» × 54 000 ₽ = 4 320 ₽" });
    } else {
      /* Магазин «только товары»: установку отдаёт партнёру. Записи появляются, когда условия с исполнителем согласованы. */
      Object.entries(tStore(s)).filter(([, r]) => r.cur && r.cur.exec === "partner").forEach(([id, r]) => {
        const t = r.cur, x = tSettle(t), svc = 24000, n = 4, part = t.pay.u === "pct" ? Math.round((svc * t.pay.v) / 100) : t.pay.v * n, sum = x.direct ? part : Math.max(0, svc - part);
        const partCalc = t.pay.u === "pct" ? `${t.pay.v} % × ${rub(svc)}` : `${rub(t.pay.v)} за проём × ${n}`;
        push({ id: `inst-g-${id}`, dir: x.creditor === "exec" ? "out" : "in", kind: x.creditor === "exec" ? "work" : "fee", partner: r.name || "Партнёр", no: 12, whose: "исполнителя", work: "Установка 4 дверей вашему покупателю", sum, day: -1,
          basis: `Услуги ${rub(svc)} клиент оплатил ${x.collector === "seller" ? orgW(s, "d") : "исполнителю на месте"}`, calc: x.direct ? `${partCalc} = ${rub(sum)}` : `${rub(svc)} − ${rub(part)} (${partCalc}) = ${rub(sum)}` });
      });
    }
  } else if (s.kind === "self") {
    s.orders.filter((o) => o.status === "done").forEach((o) => {
      const rw = rewardOf(s, o), src = srcOf(s, o.src);
      if (rw) push({ id: `inst-${o.id}`, dir: "out", kind: "fee", partner: src.name, no: o.no, orderId: o.id, work: o.work, sum: rw, day: o.day, state: o.rewardOk ? "ok" : "wait", basis: `Заказ на ${rub(o.sum)}, клиент оплатил вам`, calc: `${src.terms || `${src.rate} %`}: ${src.rate} % × ${rub(o.sum)} = ${rub(rw)}` });
      else if (o.assigned && o.sum) push({ id: `inst-${o.id}`, dir: "in", kind: "work", partner: src.name, no: o.no, orderId: o.id, work: o.work, sum: o.sum, day: o.day, basis: "Клиент оплатил услуги партнёру", calc: `${o.basis || "по условиям сотрудничества"} = ${rub(o.sum)}` });
      else if (o.project?.pay === "foreman" && o.sum) push({ id: `inst-${o.id}`, dir: "in", kind: "work", partner: o.project.to, no: o.no, orderId: o.id, work: o.work, sum: o.sum, day: o.day, basis: `Этап проекта${o.project.name ? ` «${o.project.name}»` : ""}, клиент платит прорабу`, calc: `Сумма заказа ${rub(o.sum)}` });
    });
    push({ id: "inst-a11", dir: "in", kind: "work", partner: "Салон «Двери Юга»", no: 11, mine: false, whose: "салона", work: "Установка 3 дверей", sum: 6000, day: -1, basis: "Услуги 16 500 ₽ клиент оплатил салону", calc: "2 000 ₽ за проём × 3 = 6 000 ₽" });
    push({ id: "inst-b10", dir: "in", kind: "buy", partner: "Салон «Двери Юга»", no: 10, work: "Покупка дверей вашим клиентом", sum: 4320, day: -4, state: "ok", basis: "Ваш клиент купил в салоне двери на 54 000 ₽", calc: "8 % по категории «Двери» × 54 000 ₽ = 4 320 ₽" });
    push({ id: "inst-a09", dir: "in", kind: "work", partner: "Салон «Двери Юга»", no: 9, mine: false, whose: "салона", work: "Установка 5 дверей", sum: 10000, day: -9, paidDay: -5, state: "paid", basis: "Услуги 27 500 ₽ клиент оплатил салону", calc: "2 000 ₽ за проём × 5 = 10 000 ₽" });
  }
  return out;
}
/** Строки кошелька по установке для роли. Пусто, если партнёр не работает с установкой. */
export function installWalletLines(key) {
  if (kindOf(key) === "emp") return [];
  const s = st(key);
  if (s.kind === "self" && !s.mode.kinds.length) return [];
  return wlRecords(s).map(wlLine);
}
/** Подтверждение записи платящей стороной (демо). */
export function installWalletConfirm(key, id) {
  const s = st(key), r = wlRecords(s).find((x) => x.id === id);
  if (!r || r.dir !== "out" || r.state !== "wait") return false;
  (s.wl || (s.wl = {}))[id] = "ok";
  const o = s.orders.find((x) => `inst-${x.id}` === id); if (o) o.rewardOk = true;
  return true;
}
/** Адрес карточки заказа, из которого появилась запись. */
export function installWalletOrderHref(key, id) {
  const s = st(key), r = wlRecords(s).find((x) => x.id === id);
  if (!r?.orderId) return "";
  return s.kind === "lead" ? { page: "install", view: "order", id: r.orderId } : { page: "home", view: "order", id: r.orderId };
}
export function installOpenOrder(key, id) { const s = st(key); if (!s.orders.some((o) => o.id === id)) return false; s.orderId = id; s.view = "order"; s.flash = ""; s.edit = null; return true; }
const wlOf = (s, o) => wlRecords(s).find((r) => r.orderId === o.id) || null;
const WL_STATE = { wait: "ожидает подтверждения", ok: "подтверждено", hold: "приостановлено", paid: "оплачено" };
const wlRow = (s, o) => { const r = wlOf(s, o); return r ? `<button type="button" class="or-wl" data-or-action="wallet:${r.id}" data-testid="or-wl">${ic("wallet")}<span><strong>${WL_KIND[r.kind]} · ${rub(r.sum)}</strong><small>${r.dir === "out" ? "Вы должны" : "Вам должен"}: ${esc(r.partner)} · ${WL_STATE[r.state]}</small></span>${ic("chevron-right")}</button>` : ""; };

/* ——— Точки входа для roles.js ——— */
export function ordersOn(key) { return st(key).mode.kinds.length > 0; }
/* Формат работы специалиста. В профиле хранится только выбор: «Ремонт под ключ» и отдельные виды работ. */
export function setOrdersMode(key, ids = []) {
  const s = st(key); if (s.kind !== "self") return;
  s.mode = WM.toMode(ids); if (!s.mode.turnkey && !s.mode.kinds.length) s.mode.turnkey = true;
  saveMode(key, s.mode); s.modeDraft = null; if (s.view === "mode") s.view = "home";
}
export function ordersModeIds(key) { const s = st(key); return s.kind === "self" ? modeIds(s.mode) : null; }
/* Открыт сам календарь заказов, а не карточка заказа или форма. */
export function ordersAtHome(key) { return st(key).view === "home"; }
export function ordersAsking(key) { const s = st(key); return s.kind === "self" && s.view === "mode"; }
export function ordersProfileCard(config) {
  ic = config.icon || ic; dict = config.dictionary || dict;
  const s = st(config.key);
  if (s.kind !== "self") return "";
  /* Единственный вид работ отклонён администратором: ничего не подставляем, просим выбрать. */
  if (!s.mode.turnkey && !s.mode.kinds.length) return `<section class="panel or-does-card" data-testid="or-mode-card"><div><p class="or-label">Как вы работаете</p><strong>Вид работ не выбран</strong><small class="muted">Ваш вариант не добавлен. Выберите вид работ из списка — так вас найдут клиенты и партнёры.</small></div><button type="button" class="btn primary" data-or-action="mode" data-testid="or-mode-open">Выбрать вид работ</button></section>`;
  const d = workModeSummary(modeIds(s.mode), dict, 4);
  const own = ownPendingSelected(dict, s.mode.kinds);
  const ownLine = own.length ? `<span class="own-line" data-testid="or-own-line">${own.map((x) => `«${esc(x.label)}»`).join(", ")} — ${OWN_PENDING}</span>` : "";
  return `<section class="panel or-does-card" data-testid="or-mode-card"><div><p class="or-label">Как вы работаете</p><strong>${esc(d.short)}</strong>${d.extra ? `<span class="or-mode-extra">${esc(d.extra)}</span>` : ""}${ownLine}<small class="muted">Так вас видят в каталоге клиенты и партнёры. ${s.mode.kinds.length ? "Главная — календарь заказов." : "Главная — проекты и дела на сегодня."}</small></div><button type="button" class="btn" data-or-action="mode" data-testid="or-mode-open">Изменить</button>${ownReviewDemo(dict, s.mode.kinds, esc)}</section>`;
}
/* В «Проектах» мастера открыта карточка, форма или поручение, а не сам список. */
const pipeDetail = (s) => s.kind === "self" && s.host === "routes" && ["new", "order", "totals", "assign"].includes(s.view);
export function ordersTitle(config) {
  const s = st(config.key);
  if (config.page === "install") {
    if (s.view === "order") return `Заказ №${orderOf(s).no}`;
    if (s.kind === "emp") return s.view === "assign" ? "Поручение" : "Мои заказы";
    return s.view === "new" ? (s.edit?.id ? "Изменить заказ" : "Новый заказ") : s.view === "does" || s.does === "goods" ? "Что вы делаете?" : s.cab ? (config.cabHome ? `Сегодня, ${dm(base())}` : "Заказы") : "Установка";
  }
  if (config.page === "routes" && !pipeDetail(s)) return "Проекты";
  if (s.view === "new") return s.edit?.id ? "Изменить заказ" : "Новый заказ";
  if (s.view === "order") return `Заказ №${orderOf(s).no}`;
  if (s.view === "totals") return "Итоги";
  if (s.view === "mode") return "Как вы работаете?";
  if (s.view === "assign") return "Поручение";
  return `Сегодня, ${dm(base())}`;
}
export function ordersMuted(config) {
  const s = st(config.key);
  if (config.page === "install") {
    if (s.view === "order") return `${cap(whenLabel(orderOf(s)))} · ${statusRu(orderOf(s).status).toLowerCase()}`;
    if (s.kind === "emp") { if (s.view === "assign") return "Принять, предложить другую дату или отказаться."; const k = onDay(s, 0).length; return k ? `Заказов сегодня: ${k}` : "На сегодня заказов нет."; }
    if (s.view === "new") return "Клиент, адрес и дата. Остальное можно дописать позже.";
    if (s.view === "does" || s.does === "goods") return "Настроим кабинет под вашу работу.";
    if (s.view === "team") return "Кто выполняет заказы и как загружен.";
    if (s.view === "rates") return "Ваши цены на установку для клиента.";
    if (s.cab && !config.cabHome) return LEAD_CAB[s.cab].muted;
    const att = attentionLead(s).length, k = s.orders.filter((o) => o.day != null && o.status !== "done" && 0 >= o.day && 0 < o.day + (o.span || 1)).length;
    return `Заказов сегодня: ${k}${att ? ` · требуют внимания: ${att}` : ""}`;
  }
  if (config.page === "routes" && !pipeDetail(s)) return s.pipeTab === "rates" ? "Ваши цены на установку. Подставляются в каждый расчёт." : s.pipeTab === "quotes" ? "Расчёты, по которым клиент ещё думает." : "Заказы от замера до оплаты.";
  if (s.view === "new") return "Клиент, адрес и дата. Остальное можно дописать позже.";
  if (s.view === "order") return `${cap(whenLabel(orderOf(s)))} · ${statusRu(orderOf(s).status).toLowerCase()}`;
  if (s.view === "totals") return "Сколько получил, отдал и осталось себе.";
  if (s.view === "mode") return "Настроим кабинет под вашу работу.";
  if (s.view === "assign") return "Принять, предложить другую дату или отклонить.";
  const n = config.empty ? 0 : onDay(s, 0).length;
  return n ? `Заказов сегодня: ${n}` : "На сегодня заказов нет.";
}
export function renderOrders(config) {
  ic = config.icon || ic; dict = config.dictionary || dict;
  const s = st(config.key);
  if (config.page === "install") {
    if (config.org) { s.org = config.org; if (s.kind === "emp") { s.sources[0].name = config.org; if (s.assign?.emp) s.assign.from = config.org; } }
    return renderInstall(s, config);
  }
  const pipe = config.page === "routes" && !pipeDetail(s);
  calcTail = s.kind === "self" ? config.calcTail || "" : "";
  if (!pipe && config.page !== "routes" && s.host === "routes") { s.host = "home"; if (s.view !== "mode") s.view = "home"; }
  backHome = s.kind === "self" && s.host === "routes" ? "К проектам" : "К календарю";
  const view = pipe ? "pipe" : s.view;
  const body = pipe ? renderPipe(s, config) : view === "new" ? renderNew(s) : view === "order" ? renderOrder(s) : view === "totals" ? renderTotals(s) : view === "mode" ? renderMode(s) : view === "assign" ? renderAssign(s) : renderHome(s, !!config.empty, config);
  return `<div class="or-section" data-testid="orders-section" data-or-page="${view}">${body}<button type="button" hidden data-action="action:recommend" data-or-proxy="cert"></button></div>`;
}
export function primeOrdersView(key, view, extra = {}) {
  const s = st(key);
  if (!view) { s.mode = { turnkey: true, kinds: [] }; saveMode(key, s.mode); s.view = "home"; return; }
  if (!s.mode.kinds.length) { s.mode = { turnkey: false, kinds: ["doors"] }; saveMode(key, s.mode); }
  s.view = ["home", "new", "order", "totals", "mode", "assign"].includes(view) ? view : "home";
  s.edit = null; s.modeDraft = null; s.cal = "auto"; s.day = 0; s.q = ""; s.host = "home"; s.pipeTab = "orders"; s.pipeStage = "all";
  if (view === "new") s.edit = { day: 0, src: "own" };
  if (view === "order") {
    s.orderId = s.orders.some((o) => o.id === extra.id) ? extra.id : "o1";
    let calc = null;
    try { calc = extra.calc ? JSON.parse(extra.calc) : null; } catch (_) { calc = null; }
    if (calc && Number(calc.n) > 0) applyCalc(s, s.orders.some((o) => o.id === extra.id) ? extra.id : "", calc);
  }
  if (view === "assign") { if (!s.assign) s.assign = demoAssign(); s.attOpen = true; }
  if (view === "home") s.attOpen = false;
  if (extra.host === "routes" && ["order", "new", "assign"].includes(s.view)) s.host = "routes";
}
export function resetOrdersHome(key) { const s = st(key); s.flash = ""; s.view = "home"; s.edit = null; s.modeDraft = null; s.host = "home"; }
/* «Проекты» мастера по дверям: открыть список заказов или вкладку «Мои расценки». */
/* Просчёт из калькулятора сохраняется сам: клиент, телефон, адрес, объём и сумма. Источник «Свой клиент» меняется в карточке. */
export function saveQuoteFromCalc(key, raw) {
  const s = st(key); if (s.kind !== "self") return;
  let c = null; try { c = JSON.parse(raw); } catch (_) { c = null; }
  const num = (v) => Math.max(0, Math.round(Number(v) || 0)), sum = num(c?.total);
  if (!c || !sum) return;
  const no = (s.qSeq = (s.qSeq || 7) + 1);
  s.quotes.unshift({ id: `q${no}`, dir: DIRS[c.dir] ? c.dir : "doors", client: String(c.client || "").slice(0, 60) || "Новый клиент", phone: String(c.phone || "").slice(0, 20), addr: String(c.addr || "").slice(0, 120), work: String(c.work || "Расчёт").slice(0, 80), n: num(c.n), sum, src: "own", d: 0, status: "draft" });
  s.pipeTab = "quotes"; s.qStage = "all"; s.qSrc = "all"; s.qPer = "all"; s.qQ = ""; if (s.dir && s.dir !== "all" && DIRS[c.dir]) s.dir = c.dir;
  s.flash = `Просчёт сохранён: ${String(c.client || "Новый клиент").slice(0, 60)}, ${rub(sum)}.`;
}
export function primeOrdersPipe(key, tab = "orders") { const s = st(key); if (s.kind !== "self") return; resetOrdersHome(key); s.pipeTab = ["rates", "quotes", "reqs"].includes(tab) ? tab : "orders"; s.pipeStage = "all"; }

let bound = false;
export function hydrateOrders(config) {
  if (bound) return;
  bound = true;
  const cur = () => st(config.key());
  const say = (m) => config.notify(m);
  const rerender = (top) => { config.refresh(); if (top) window.scrollTo(0, 0); };
  /* Вариант кабинета магазина и компании: карточка и форма открываются там, откуда их вызвали — на главной или в «Заказах». */
  const goHome = () => { const s = cur(); if (s.cab) { const p = config.page(); if (p === "home" || p === "install") s.host = p; return config.go(s.host === "home" ? "home" : "install"); } config.go(s.kind === "self" ? (s.host === "routes" ? "routes" : "home") : "install"); };
  const dlg = (title, html) => config.openDialog(title, `<div class="stack or-dialog">${html}</div>`);

  /* «Главная» в меню всегда возвращает к календарю. */
  document.addEventListener("click", (ev) => { if (ev.target.closest?.('[data-action="nav:home"],[data-action="nav:install"]')) resetOrdersHome(config.key()); }, true);
  /* «Проекты» в меню мастера возвращают к списку заказов. */
  document.addEventListener("click", (ev) => { if (ev.target.closest?.('[data-action="nav:routes"]') && cur().kind === "self") primeOrdersPipe(config.key()); }, true);

  /* Прототип: решение администратора по своему варианту (см. direction-options.js). */
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest?.("[data-own-decide]");
    if (!el) return;
    const s = cur(), row = el.closest("[data-own-demo]");
    if (s.kind !== "self" || !row) return;
    const res = reviewOwn(dict, row.dataset.ownDemo, el.dataset.ownDecide, { label: row.querySelector("[data-own-demo-name]")?.value });
    if (res.error) return say(res.error);
    s.mode.kinds = res.select(s.mode.kinds);
    config.ownReviewed?.(res);
    say(res.removed && !res.replacedBy ? `«${res.was}» отклонён: убран из профиля и новых приглашений, уже выданные действуют. Партнёр получил уведомление.` : res.replacedBy ? `«${res.was}» заменён на «${res.name}» из общего списка. Партнёр получил уведомление.` : res.renamed ? `Название исправлено: «${res.name}». У партнёра оно обновилось везде. Уведомление отправлено.` : `«${res.name}» подтверждён и добавлен в общий список. Партнёр получил уведомление.`);
    rerender(false);
  });
  document.addEventListener("click", (ev) => {
    if (!ev.target.closest?.('[data-own-action="mode"]')) return;
    const s = cur(); if (s.kind !== "self") return;
    document.querySelector('dialog[open] [data-action="close-dialog"]')?.click();
    s.modeDraft = null; s.view = "mode"; goHome(); rerender(true);
  });

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest?.("[data-or-action]");
    if (!el) return;
    const s = cur(), [act, ...restArg] = el.dataset.orAction.split(":"), arg = restArg.join(":");
    const o = orderOf(s);
    const inDialog = !!el.closest("dialog");
    s.flash = "";
    /* Карточка и форма открываются там, откуда их вызвали: из «Проектов» мастера или с главной. */
    if (s.kind === "self" && ["open", "new", "open-assign", "totals", "mode"].includes(act)) s.host = act !== "mode" && config.page?.() === "routes" ? "routes" : "home";
    if (act === "pipe-tab") { s.pipeTab = ["rates", "quotes", "reqs"].includes(arg) ? arg : "orders"; return rerender(true); }
    if (act === "r-stage") { s.rStage = arg; return rerender(); }
    if (act === "r-new") return newReqDialog(s, config);
    if (act === "r-find") return say("Откроется каталог remcard.ru: товары и магазины партнёров для установки дверей.");
    if (act === "r-pick") { ev.preventDefault(); s.rPick = !s.rPick; const x1 = s.reqs.find((y) => y.id === s.rCur); return x1 && (rerender(), reqScreen(s, x1, config, "form")); }
    if (act.startsWith("r-")) {
      const [rid, a1, a2] = (act === "r-open" ? [arg] : arg.split(":")), x = s.reqs.find((y) => y.id === rid) || s.reqs.find((y) => y.id === s.rCur); if (!x) return;
      s.rCur = x.id;
      const again = () => { rerender(); return reqDialog(s, x, config); }, screen = (v = "form") => { rerender(); return reqScreen(s, x, config, v); };
      if (act === "r-open") return reqDialog(s, x, config);
      if (act === "r-chk") { const i = x.items[+a1]; if (i) i.done = !i.done; if (x.status === "bought" && reqOpen(x).length) x.status = "chosen"; return again(); }
      if (act === "r-qty") { const i = x.items[+a1]; if (i) i.q = Math.max(1, i.q + +a2); return again(); }
      if (act === "r-del") { x.items.splice(+a1, 1); return again(); }
      if (act === "r-memo") { const m = dirMemo(dirOf(x)).find((y) => y[0] === a1); if (m && !x.items.some((i) => i.nav === a1)) x.items.push({ ...rItem(m[1], 1, "", "own"), nav: a1 }); s.rMemo = true; return again(); }
      if (act === "r-rm") { s.reqs = s.reqs.filter((y) => y !== x); config.closeDialog(); say("Список удалён."); return rerender(); }
      if (act === "r-req") return screen(a1 === "replies" ? "replies" : "form");
      if (act === "r-off") { x.off[a1] = !x.off[a1]; return screen(); }
      if (act === "r-sel") { x.sellers = x.sellers.includes(a1) ? x.sellers.filter((y) => y !== a1) : [...x.sellers, a1]; return screen(); }
      if (act === "r-send") { const ids = x.sellers.filter((id) => !x.sent[id]); if (!ids.length) return say("Выберите продавцов."); ids.forEach((id) => { x.sent[id] = 1; x.log.unshift(`Отправлено: ${REQ_SELLERS.find((y) => y.id === id).name.replace(" · демо", "")}, сегодня`); }); x.status = x.replies.length ? "replied" : "sent"; say(`Заявка отправлена: ${ids.length}. Ответы придут сюда.`); return screen(); }
      if (act === "r-demo") { x.replies = demoReplies(x); x.status = "replied"; x.log.unshift("Получены ответы продавцов"); return screen("replies"); }
      if (act === "r-choose") { x.pick = a1; x.status = "chosen"; const p = x.replies.find((y) => y.id === a1); x.log.unshift(`Выбран продавец: ${p?.name}`); say("Продавец выбран. Когда купите, нажмите «Куплено»."); return screen("replies"); }
      if (act === "r-unpick") { x.pick = ""; x.status = "replied"; return screen("replies"); }
      if (act === "r-bought") { const p = x.replies.find((y) => y.id === x.pick); x.items.forEach((i) => { i.done = true; }); x.status = "bought"; const o = s.orders.find((y) => y.id === x.ref); if (o && p) o.exp = (o.exp || 0) + p.sum; x.log.unshift(`Куплено у продавца: ${p?.name || ""}`); say(o && p ? `Куплено. ${rub(p.sum)} добавлено в расходы заказа.` : "Куплено."); config.closeDialog(); return rerender(); }
      return;
    }
    if (act === "q-stage") { s.qStage = arg; return rerender(); }
    if (act === "q-srcs") return sourcesDialog(s, config);
    if (act === "q-src-del") { const x = s.sources.find((y) => y.id === arg), n = srcUse(s, arg); if (!x) return; return config.openDialog(`Удалить «${x.name}»?`, `<div class="stack or-dialog"><p>${n ? `Просчётов и заказов с этим источником: ${n}. Они перейдут в «${esc(s.sources.find((y) => y.id === "own").name)}».` : "Источник никем не используется."}</p><div class="row"><button type="button" class="btn primary" data-or-action="q-src-del-ok:${arg}" data-testid="or-sdel-ok">Удалить</button><button type="button" class="btn" data-or-action="q-srcs" data-testid="or-sdel-no">Отмена</button></div></div>`); }
    if (act === "q-src-del-ok") { s.quotes.forEach((q) => { if (q.src === arg) q.src = "own"; }); s.orders.forEach((o) => { if (o.src === arg) o.src = "own"; }); s.sources = s.sources.filter((y) => y.id !== arg); if (s.qSrc === arg) s.qSrc = "all"; say("Источник удалён."); rerender(); return sourcesDialog(s, config); }
    if (act === "q-doc") { const [k, qid] = arg.split(":"), x = s.quotes.find((y) => y.id === qid); if (x) { s.qDoc = k; quoteDialog(s, x, config); } return; }
    if (act === "q-edit") { const x = s.quotes.find((y) => y.id === arg); return x && quoteEditDialog(s, x, config); }
    if (act === "q-open") { const x = s.quotes.find((y) => y.id === arg); return x && quoteDialog(s, x, config); }
    if (act === "q-lost" || act === "q-back") { const x = s.quotes.find((y) => y.id === arg); if (x) { x.status = act === "q-lost" ? "lost" : "think"; config.closeDialog(); say(act === "q-lost" ? "Просчёт перенесён в «Отказ». Его можно вернуть в работу." : "Просчёт снова в работе: клиент думает."); rerender(); } return; }
    if (act === "q-order") { const x = s.quotes.find((y) => y.id === arg); if (x) { const no = s.seq++, id = `o${no}`; s.orders.push({ id, no, work: x.work, client: x.client, phone: x.phone, addr: x.addr || "Адрес не указан", extra: "", day: null, time: "", span: 1, src: x.src, status: "accepted", sum: x.sum, paid: [], exp: 0, measure: { n: x.n, total: x.sum }, kp: "ok", link: false, photos: 0, ex: null, note: `Создан из просчёта.${x.note ? " " + x.note : ""} Назначьте дату.` }); x.status = "order"; x.orderId = id; config.closeDialog(); say(`Заказ №${no} создан из просчёта. Он в «Заказах», осталось назначить дату.`); rerender(); } return; }
    if (act === "dir") { s.dir = s.dirs && (arg === "all" || s.dirs.includes(arg)) ? arg : "all"; s.pipeStage = "all"; s.rOrd = "all"; return rerender(); }
    if (act === "rate-del") { const l = s.rates && s.rates[s.dir]; if (l) l.splice(+arg, 1); return rerender(); }
    if (act === "calc-pick") {
      const rows = s.dirs.map((d) => { const D = DIRS[d], href = d === "doors" ? `../door-calc/wizard.html?ctx=lk&as=inst${calcTail}&quote=1` : `${D.calc}${calcTail}`, inner = `<span><strong>${D.n}</strong><small class="muted">${href ? "Калькулятор" : "Свой расчёт"}</small></span>${ic("chevron-right")}`;
        return href ? `<a class="or-pick" href="${href}" data-testid="or-pick-${d}">${inner}</a>` : `<button type="button" class="or-pick" data-or-action="own-calc::${d}" data-testid="or-pick-${d}">${inner}</button>`; }).join("");
      return config.openDialog("По какому направлению расчёт?", `<div class="stack or-dialog or-picks" data-testid="or-picks">${rows}</div>`);
    }
    if (act === "own-calc") { const [oid, d] = arg.split(":"), od = oid ? s.orders.find((y) => y.id === oid) : null; return ownCalcDialog(s, config, oid, od ? dirOf(od) : d); }
    if (act === "new-dir") { const f = document.querySelector(".or-form"); if (f && s.edit) { const g = (n) => f.elements[n]?.value || ""; Object.assign(s.edit, { client: g("client"), phone: g("phone"), addr: g("addr"), extra: g("extra"), work: g("work"), note: g("note") }); } if (s.edit && DIRS[arg]) s.edit.dir = arg;
      if (f && DIRS[arg]) { /* без перерисовки страницы: меняем только выбранную кнопку и список работ */
        f.querySelectorAll('[data-or-action^="new-dir:"]').forEach((b) => { const on = b.dataset.orAction === `new-dir:${arg}`; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
        const w = f.querySelector("[data-or-works]"); if (w) w.innerHTML = DIRS[arg].works.map((x) => `<button type="button" class="or-chip-b" data-or-action="work:${esc(x)}">${esc(x)}</button>`).join("");
        const wi = f.elements.work; if (wi) wi.placeholder = DIRS[arg].sample || "Например, установка 3 дверей";
        return; }
      return rerender(true); }
    if (act === "pipe-stage") { s.pipeStage = arg; return rerender(); }
    if (act === "home") { s.view = "home"; s.edit = null; if (inDialog) config.closeDialog(); goHome(); return rerender(true); }
    if (act === "att") { s.attOpen = !s.attOpen; return rerender(); }
    if (act === "cal") { s.cal = arg; return rerender(); }
    if (act === "day") { s.day = +arg; return rerender(); }
    if (act === "open") { if (inDialog) config.closeDialog(); s.orderId = arg; s.view = "order"; s.edit = null; goHome(); return rerender(true); }
    if (act === "open-assign") { s.view = "assign"; return rerender(true); }
    if (act === "totals") { s.view = "totals"; return rerender(true); }
    if (act === "period") { s.period = arg; return rerender(); }
    if (act === "mode") { s.modeDraft = null; s.view = "mode"; goHome(); return rerender(true); }
    if (act === "mode-cancel") { s.modeDraft = null; s.view = "home"; return rerender(true); }
    if (act === "new") { if (inDialog) config.closeDialog(); s.edit = { day: arg === "" ? s.day : +arg, src: s.kind === "self" ? "own" : s.sources[0].id, dir: s.dirs && s.dirs.length > 1 ? (s.dir !== "all" ? s.dir : s.dirs[0]) : "doors" }; s.view = "new"; goHome(); return rerender(true); }
    if (act === "edit") { s.edit = { ...o }; s.view = "new"; return rerender(true); }
    if (act === "time") { const form = el.closest("form"), inp = form?.querySelector('input[name="time"]'); if (inp) { inp.value = inp.value === arg ? "" : arg; syncTimes(form); } return; }
    if (act === "work") { const inp = document.querySelector('.or-form input[name="work"]'); if (inp) { inp.value = arg; inp.focus(); } return; }
    if (act === "rates") { config.openRates?.(); return; }
    if (act === "wallet") { if (inDialog) config.closeDialog(); config.openWallet?.(arg); return; }
    if (act.startsWith("terms-")) {
      const r = tGet(s, arg); if (!r) return;
      const back = () => { if (tTeam(arg)) { config.closeDialog(); rerender(); } else config.openPartner?.(arg); };
      if (act === "terms-edit") return dlg("Услуги установки", termsForm(s, arg) + (tTeam(arg) ? `<div class="row">${btn("Убрать из службы сервиса", `team-del:${tTeam(arg)}`)}</div>` : ""));
      if (act === "terms-cancel") return back();
      if (act === "terms-withdraw") { tSet(s, arg, { pend: null }); back(); return say("Предложение отозвано."); }
      if (act === "terms-reject") { tSet(s, arg, { pend: null }); back(); return say("Предложение отклонено. Партнёр получит уведомление."); }
      if (act === "terms-demo-no") { tSet(s, arg, { pend: null }); back(); return say(r.cur ? "Партнёр отклонил предложение. Действуют прежние условия." : "Партнёр отклонил предложение."); }
      if (act === "terms-accept" || act === "terms-demo-ok") { const t = r.pend?.t; if (!t) return; tSet(s, arg, { cur: { ...t }, pend: null }); back(); return say(act === "terms-accept" ? "Условия приняты. Они действуют для новых заказов." : "Партнёр принял условия. Они действуют для новых заказов."); }
      return;
    }
    if (act === "photo-stub") return say("В продукте откроется камера или галерея телефона.");
    if (act === "create" && s.kind === "lead") {
      return dlg("Создать", `<div class="or-create" data-testid="or-create-list">
        <button type="button" class="or-create-item is-main" data-or-action="new:" data-testid="or-create-order"><span class="or-ico">${ic("plus")}</span><span><strong>Заказ на установку</strong><small>Клиент, адрес, дата. Расчёт и исполнитель потом</small></span></button>
        <a class="or-create-item" href="${calcLead(s)}" data-testid="or-create-calc"><span class="or-ico">${ic("ruler")}</span><span><strong>Замер и расчёт дверей</strong><small>${s.does === "svc" ? "Проёмы, услуги, КП. Заказ создастся из расчёта" : "Двери и установка в одном КП. Заказ создастся из расчёта"}</small></span></a></div>`);
    }
    if (act === "tab") { if (inDialog) config.closeDialog(); s.view = ["home", "team", "rates"].includes(arg) ? arg : "home"; s.edit = null; if (s.cab) { s.host = "install"; config.go("install"); } else goHome(); return rerender(true); }
    if (act === "kp-ok" && s.cab) { o.kp = "ok"; say(LEAD_CAB[s.cab].sup && supOf(o) !== "done" ? `КП согласовано. Дальше: ${LEAD_CAB[s.cab].sup.need[1].toLowerCase()}.` : "КП согласовано. Назначьте дату и поручите заказ исполнителю."); return rerender(); }
    if (act === "sup" && s.cab && LEAD_CAB[s.cab].said?.[arg]) { o.sup = arg; say(LEAD_CAB[s.cab].said[arg]); return rerender(); }
    if (act === "filter") { s.filter = arg; return rerender(); }
    if (act === "does") { s.doesDraft = null; s.doesFrom = el.closest('[data-testid="or-does-card"]') ? "profile" : "install"; s.view = "does"; config.go("install"); return rerender(true); }
    if (act === "does-cancel") { s.doesDraft = null; s.view = "home"; config.go(s.doesFrom === "profile" || s.does === "goods" ? "profile" : "install"); return rerender(true); }
    if (act === "assign") {
      if (o.day == null) return say("Сначала назначьте дату: исполнитель должен видеть, когда выезжать.");
      dlg("Поручить исполнителю", assignDialog(s, o));
      const form = document.querySelector('[data-or-form="assign"]'); if (form) syncAssign(form, s);
      return;
    }
    if (act === "ex-date-ok" && o.ex?.propose) { o.day = o.ex.propose.day; o.time = o.ex.propose.time; o.ex.state = "ok"; o.ex.propose = null; say(`Дата изменена: ${whenLabel(o)}. Исполнитель и клиент получили уведомление.`); return rerender(); }
    if (act === "ex-date-no" && o.ex) { o.ex.state = "wait"; o.ex.propose = null; say("Исполнителю отправлена прежняя дата. Ждём ответа."); return rerender(); }
    if (act === "ex-remind") return say("Напоминание отправлено исполнителю.");
    if (act === "ex-cancel") { o.ex = null; say("Поручение отозвано. Исполнитель получил уведомление."); return rerender(); }
    if (act === "team-week") { s.teamDay = +arg; return rerender(); }
    if (act === "team-orders") { s.filter = arg; s.view = "home"; s.cal = "list"; return rerender(true); }
    if (act === "team-day") { const [id, off] = arg.split(":"); s.filter = id; s.day = +off; s.view = "home"; s.cal = "week"; return rerender(true); }
    if (act === "team-add") {
      const have = new Set(s.team.map((m) => m.name));
      const item = (kind) => (raw, i) => { const [name, post] = raw.split(", "); return have.has(name) ? "" : `<button type="button" class="or-create-item" data-or-action="team-pick:${kind}:${i}" data-testid="or-team-pick"><span class="or-ico">${ic(kind === "staff" ? "user" : "handshake")}</span><span><strong>${esc(name)}</strong><small>${kind === "staff" ? "сотрудник" : "партнёр"} · ${esc(post)}</small></span></button>`; };
      return dlg("Добавить исполнителя", `<div class="or-create" data-testid="or-team-add-list"><p class="or-label">Из вашей команды и партнёров</p>${TEAM_POOL.staff.map(item("staff")).join("")}${TEAM_POOL.partner.map(item("partner")).join("")}
        <p class="or-label">Нет в списке</p><button type="button" class="or-create-item" data-or-action="team-invite:invite"><span class="or-ico">${ic("user-plus")}</span><span><strong>Пригласить сотрудника</strong><small>Ссылка-приглашение в команду</small></span></button>
        <button type="button" class="or-create-item" data-or-action="team-invite:partners"><span class="or-ico">${ic("search")}</span><span><strong>Найти монтажника</strong><small>Среди партнёров RemCard</small></span></button></div>`);
    }
    if (act === "team-invite") { config.closeDialog(); setTimeout(() => document.querySelector(`[data-or-proxy="${arg}"]`)?.click(), 30); return; }
    if (act === "team-pick") {
      const [kind, i] = arg.split(":"), raw = TEAM_POOL[kind]?.[+i]; if (!raw) return;
      const [name, post] = raw.split(", ");
      s.team.push({ id: `t${s.team.length + 1}`, name, kind, post, phone: "+7 918 000 00 00", pay: kind === "staff" ? { v: 60, u: "pct" } : { v: 2000, u: "door" }, payer: "shop", color: SRC_COLORS[(s.team.length + 1) % SRC_COLORS.length] });
      config.closeDialog(); say(`${name} добавлен в службу сервиса. Проверьте оплату по умолчанию.`); return rerender();
    }
    if (act === "team-pay") {
      const m = memberOf(s, arg); if (!m) return;
      /* Оплата партнёра-исполнителя — часть условий сотрудничества: тот же компонент, что в карточке партнёра. */
      if (m.kind === "partner") return dlg("Услуги установки", termsForm(s, `team:${m.id}`) + `<div class="row">${btn("Убрать из службы сервиса", `team-del:${m.id}`)}</div>`);
      return dlg(m.name, `<form class="stack" data-or-form="team-pay" data-id="${m.id}" data-testid="or-team-form"><p class="small">${m.kind === "staff" ? "Сотрудник" : "Партнёр"} · ${esc(m.post)}</p>${teamPayFields(m.pay, m.kind === "partner", m.payer, s)}
        <div class="row"><button type="submit" class="btn primary" data-testid="or-team-pay-save">Сохранить</button><button type="button" class="btn" data-or-action="team-del:${m.id}">Убрать из службы сервиса</button></div></form>`);
    }
    if (act === "team-del") {
      if (s.orders.some((x) => x.ex?.id === arg && x.status !== "done" && x.ex.state !== "no")) return say("Сначала передайте его заказы другому исполнителю.");
      s.team = s.team.filter((m) => m.id !== arg); if (s.filter === arg) s.filter = "all";
      config.closeDialog(); say("Исполнитель убран из службы сервиса. Завершённые заказы сохранены."); return rerender();
    }
    if (act === "create") {
      return dlg("Создать", `<div class="or-create" data-testid="or-create-list">
        <button type="button" class="or-create-item is-main" data-or-action="new:" data-testid="or-create-order"><span class="or-ico">${ic("plus")}</span><span><strong>Заказ</strong><small>Клиент, адрес, дата. Остальное потом</small></span></button>
        <a class="or-create-item" href="../door-calc/wizard.html?ctx=lk&as=inst${calcTail}" data-testid="or-create-calc"><span class="or-ico">${ic("ruler")}</span><span><strong>Замер и расчёт дверей</strong><small>Проёмы, двери, услуги, КП</small></span></a>
        <button type="button" class="or-create-item" data-or-action="proxy:cert" data-testid="or-create-cert"><span class="or-ico">${ic("ticket-plus")}</span><span><strong>Сертификат клиенту</strong><small>Рекомендовать партнёра</small></span></button>
        <button type="button" class="or-create-item" data-or-action="proxy:clients" data-testid="or-create-client"><span class="or-ico">${ic("user-plus")}</span><span><strong>Клиент</strong><small>Имя и телефон</small></span></button></div>`);
    }
    if (act === "proxy") { config.closeDialog(); setTimeout(() => (arg === "cert" ? document.querySelector('[data-or-proxy="cert"]') : document.querySelector('[data-action="nav:clients"]'))?.click(), 30); return; }
    if (act === "status") {
      const prev = o.status; o.status = arg;
      if (arg === "done" && prev !== "done" && s.kind !== "self") { if (!o.warranty) o.warranty = 12; say(s.kind === "emp" ? `Заказ завершён. ${cap(orgW(s, "n"))} получил уведомление${o.sum ? `, вам начислено ${rub(o.sum)}` : ""}.` : `Заказ завершён. Клиент видит гарантию и кнопку «Оставить отзыв»${o.ex?.sum ? `, расчёт с исполнителем на ${rub(o.ex.sum)} появился в кошельке` : ""}.`); }
      else if (arg === "done" && prev !== "done") { if (!o.warranty) o.warranty = 12; const rw = rewardOf(s, o);
        say(rw ? `Заказ завершён. В кошельке появилась запись: вознаграждение ${rub(rw)} · ${srcOf(s, o.src).name} · ожидает подтверждения.` : o.project?.pay === "foreman" ? "Заказ завершён. В кошельке появилась запись: прораб должен вам оплату работ." : "Заказ завершён. Клиент видит гарантию и кнопку «Оставить отзыв»."); }
      return rerender();
    }
    if (act === "send") { o.link = true; if (o.kp === "none") o.kp = "sent"; say("Ссылка для клиента готова: скопируйте её или поделитесь в карточке «Страница клиента»."); return rerender(); }
    if (act === "write") {
      const digits = o.phone.replace(/\D/g, "");
      return dlg(`Написать: ${o.client}`, `<div class="or-create"><a class="or-create-item" href="https://wa.me/${digits}" target="_blank" rel="noopener"><span class="or-ico">${ic("message-circle")}</span><span><strong>WhatsApp</strong><small>${esc(o.phone)}</small></span></a><a class="or-create-item" href="https://t.me/+${digits}" target="_blank" rel="noopener"><span class="or-ico">${ic("send")}</span><span><strong>Telegram</strong><small>${esc(o.phone)}</small></span></a><a class="or-create-item" href="sms:+${digits}"><span class="or-ico">${ic("message-square")}</span><span><strong>СМС</strong><small>${esc(o.phone)}</small></span></a></div>`);
    }
    if (act === "move") {
      return dlg(o.day == null ? "Назначить дату" : "Перенести заказ", `<form class="stack" data-or-form="move">${whenFields(o.day != null ? iso(dayAt(o.day)) : iso(dayAt(1)), o.time || "10:00", { required: true })}<p class="or-hint" data-or-busy>Выберите день — покажем, свободен ли он.</p><p class="or-hint">Если ссылка клиенту уже отправлена, новая дата появится на его странице сама.</p><div class="row"><button type="submit" class="btn primary" data-testid="or-move-save">Сохранить</button></div></form>`);
    }
    if (act === "pay") {
      return dlg("Записать оплату", `<form class="stack" data-or-form="pay"><label class="or-f"><span>Сумма, ₽</span><input name="a" inputmode="numeric" value="${dueOf(o) || ""}" required data-testid="or-pay-sum"></label><div class="or-chips"><label class="or-chip"><input type="radio" name="t" value="аванс"><span>Аванс</span></label><label class="or-chip"><input type="radio" name="t" value="оплата" checked><span>Оплата</span></label></div><p class="or-hint">Дата получения: сегодня. По ней деньги попадут в итоги.</p><div class="row"><button type="submit" class="btn primary" data-testid="or-pay-save">Записать</button></div></form>`);
    }
    if (act === "transfer") {
      return dlg("Передать в проект", `<form class="stack" data-or-form="transfer"><p class="small">Прораб встроит ваш заказ в свой проект в этап ${STG[dirOf(o)][0]} «${STG[dirOf(o)][1]}». Нумерация общая: ваши работы встанут под номерами ${STG[dirOf(o)][0]}.1, ${STG[dirOf(o)][0]}.2, а свои позиции с пометкой «своя». Дальше ваши изменения суммы и состава прораб принимает одним нажатием. Он увидит замер, расчёт, дату, статус и фото. Вы продолжите работать в своём календаре.</p>
        <fieldset class="or-fs"><legend>Кому</legend><p class="small muted" data-testid="or-transfer-hint">В списке — ваши партнёры, которые ведут ремонт под ключ.</p><div class="or-chips"><label class="or-chip"><input type="radio" name="to" value="Андрей Ковалёв" checked><span>Андрей Ковалёв · ремонт под ключ</span></label><label class="or-chip"><input type="radio" name="to" value="Анна Смирнова"><span>Анна Смирнова · ремонт под ключ</span></label><label class="or-chip"><input type="radio" name="to" value="__link"><span>${ic("link")} Прораба нет в RemCard: отправлю ссылку сам</span></label></div></fieldset>
        <fieldset class="or-fs"><legend>Кто получает оплату от клиента</legend><label class="or-opt"><input type="radio" name="pay" value="direct" checked><span><strong>Клиент платит мне напрямую</strong><small>В проекте этап будет помечен «оплачивается отдельно».</small></span></label><label class="or-opt"><input type="radio" name="pay" value="foreman"><span><strong>Оплата через прораба</strong><small>После завершения в кошельке появится запись «прораб должен вам».</small></span></label></fieldset>
        <fieldset class="or-fs"><legend>Ссылка для передачи</legend><p class="small muted">Её можно отправить самому: в мессенджер, на почту, в любую переписку.</p>${shareLink(o, "foreman")}</fieldset>
        <div class="row"><button type="submit" class="btn primary" data-testid="or-transfer-save">Передать</button></div></form>`);
    }
    if (act === "transfer-cancel") { o.project = null; say("Передача отозвана."); return rerender(); }
    if (act === "transfer-demo-ok" && o.project) { o.project = { ...o.project, state: "ok", name: o.project.name || "Квартира 64 м² · ЖК «Аврора»" }; say("Прораб принял заказ в проект. Вы продолжаете вести его здесь."); return rerender(); }
    if (act === "transfer-demo-no" && o.project) { o.project = null; say("Прораб отклонил передачу. Заказ остался у вас."); return rerender(); }
    if (act === "assign-ok") {
      const a = s.assign; if (!a) return;
      const id = `o${s.seq++}`;
      s.orders.push({ id, no: s.seq, work: a.work, client: a.client, phone: "+7 861 200 00 00", addr: a.addr, extra: a.extra, day: a.day, time: a.time, span: 1, src: a.fromSrc, status: "accepted", sum: a.pay, basis: a.basis, paid: [], exp: 0, measure: { n: a.openings, total: a.pay }, kp: "ok", link: !a.emp, photos: 0, note: a.note, assigned: true });
      s.assign = null; s.orderId = id; s.view = "order"; say(a.emp ? `Поручение принято. Заказ в вашем календаре, ${orgW(s, "n")} получил уведомление.` : "Поручение принято. Заказ добавлен в календарь, салон получил уведомление."); return rerender(true);
    }
    if (act === "assign-date") {
      return dlg("Предложить другую дату", `<form class="stack" data-or-form="assign-date">${whenFields(iso(dayAt(s.assign ? s.assign.day + 1 : 1)), "10:00", { required: true })}<p class="or-hint" data-or-busy>Выберите день — покажем, свободен ли он.</p><div class="row"><button type="submit" class="btn primary">Отправить</button></div></form>`);
    }
    if (act === "assign-no") { const emp = !!s.assign?.emp; s.assign = null; s.view = "home"; say(emp ? `${cap(orgW(s, "n"))} получил уведомление и поручит заказ другому.` : "Поручение отклонено. Салон получил уведомление."); return rerender(true); }
  });

  document.addEventListener("rc-share", (ev) => {
    const rm = /^or-share-req-(r\d+)$/.exec(ev.target.closest?.("[data-rc-share]")?.dataset.testid || ""), rx = rm && cur().reqs?.find((y) => y.id === rm[1]);
    if (rx && rx.status === "draft") { rx.status = "sent"; rx.log.unshift("Ссылка на заявку отправлена"); const pill = document.querySelector("dialog[open] .or-rsend .or-qpill"); if (pill) { pill.className = "or-qpill is-think"; pill.textContent = REQ_ST.sent[0]; } say("Заявка отправлена. Ответы придут в «Ответы»."); rerender(); return; }
    const m = /^or-share-quote-(q\d+)$/.exec(ev.target.closest?.("[data-rc-share]")?.dataset.testid || ""), s = cur(), x = m && s.quotes?.find((y) => y.id === m[1]);
    if (!x || x.status !== "draft") return;
    x.status = "think"; const pill = document.querySelector("dialog[open] .or-qfacts .or-qpill"); if (pill) { pill.className = "or-qpill is-think"; pill.textContent = Q_ST.think; }
    say("КП отправлено: просчёт теперь в состоянии «Клиент думает»."); rerender();
  });
  document.addEventListener("toggle", (ev) => { if (ev.target.matches?.("details.or-qsrc")) cur().qBy = ev.target.open; }, true);
  document.addEventListener("input", (ev) => {
    const af = ev.target.closest?.('[data-or-form="assign"]');
    if (af && ev.target.name === "pay") return syncAssign(af, cur());
    const tf = ev.target.closest?.('[data-or-form="terms"]');
    if (tf) return syncTerms(tf, cur());
    const el = ev.target.closest?.("[data-or-input]");
    if (!el) return;
    const s = cur(), k = el.dataset.orInput;
    if (k === "time") return syncTimes(el.closest("form"));
    if (k === "qq") { s.qQ = el.value; const pos = el.selectionStart; rerender(); const again = document.querySelector('[data-or-input="qq"]'); if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch {} } return; }
    if (k === "q") { s.q = el.value; const pos = el.selectionStart; rerender(); const again = document.querySelector('[data-or-input="q"]'); if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch {} } return; }
    if (k === "date") { const off = offOf(el.value), box = el.closest("form")?.querySelector("[data-or-busy]"); if (box) { const n = off == null ? 0 : onDay(s, off).filter((x) => x.id !== s.edit?.id).length; box.textContent = off == null ? "Выберите день — покажем, свободен ли он." : n ? `В этот день уже есть заказы: ${n}.` : "День свободен."; } return; }
  });

  document.addEventListener("change", (ev) => {
    const t = ev.target;
    if (t.matches?.('.or-form input[name="src"]')) { const box = t.closest("form").querySelector(".or-src-new"); if (box) box.hidden = t.value !== "__new" || !t.checked; return; }
    const af = t.closest?.('[data-or-form="assign"]');
    if (af) return syncAssign(af, cur(), t);
    const tf = t.closest?.('[data-or-form="terms"]');
    if (tf) return syncTerms(tf, cur(), t);
    const el = t.closest?.("[data-or-input]");
    if (!el) return;
    const s = cur(), k = el.dataset.orInput, m = s.modeDraft;
    if (k === "does") { s.doesDraft = el.value; return rerender(); }
    if (k.startsWith("q")) s.qMore = true;
    if (k === "rord") { s.rOrd = el.value; return rerender(); }
    if (/^r(need|get|note):/.test(k)) { const x = s.reqs.find((y) => y.id === k.split(":")[1]); if (x) x[k.slice(1, k.indexOf(":"))] = el.value; return; }
    if (k === "qsrc") { s.qSrc = el.value; return rerender(); }
    if (k === "qper") { s.qPer = el.value; return rerender(); }
    if (k === "qsort") { s.qSort = el.value; return rerender(); }
  });

  /* Экран «Как вы работаете»: общий блок выбора (work-mode.js). */
  const wmEvent = (ev) => {
    const el = ev.target.closest?.('[data-or-form="mode"] [data-wm]');
    const s = cur(), m = s.modeDraft;
    if (!el || !m) return;
    const k = el.dataset.wm;
    if (ev.type === "click" && k !== "own-add") return;
    if (ev.type === "change" && ["search", "own", "own-add"].includes(k)) return;
    if (ev.type === "input" && !["search", "own"].includes(k)) return;
    if (!workModeChange(m, el, dict)) return;
    const form = el.closest('[data-or-form="mode"]');
    workModeSync(form, { mode: m, dictionary: dict, esc, showError: true });
    const save = form.querySelector('[data-testid="or-mode-save"]'); if (save) save.disabled = !workModeValid(m);
  };
  ["click", "change", "input"].forEach((t) => document.addEventListener(t, wmEvent));

  document.addEventListener("submit", (ev) => {
    const form = ev.target.closest?.("[data-or-form]");
    if (!form) return;
    ev.preventDefault();
    const s = cur(), kind = form.dataset.orForm, f = new FormData(form), o = orderOf(s);
    const num = (v) => Math.max(0, +String(v || "").replace(/[^\d]/g, "") || 0);
    if (kind === "radd") {
      const x = s.reqs.find((y) => y.id === form.dataset.r), name = String(f.get("name") || "").trim().slice(0, 60); if (!x) return;
      if (name) x.items.push(rItem(name, Math.max(1, num(f.get("q"))), "", "own"));
      rerender(); return reqDialog(s, x, config);
    }
    if (kind === "rateadd") { const nm = String(f.get("name") || "").trim().slice(0, 60), pr = num(f.get("p")); if (!nm || !pr) return; ((s.rates = s.rates || {})[s.dir] = s.rates[s.dir] || []).push({ n: nm, u: DIRS[s.dir].unit, p: pr }); return rerender(); }
    if (kind === "owncalc") {
      const dir = form.dataset.dir, oid = form.dataset.id, D = DIRS[dir], list = (s.rates && s.rates[dir]) || D.rates.map(([n, u, p]) => ({ n, u, p }));
      let total = 0, n = 0; list.slice(0, 5).forEach((r, k) => { const q = num(f.get(`q${k}`)); if (q) { total += q * r.p; n = n || q; } });
      const xq = num(f.get("xq")), xp = num(f.get("xp")); if (xq && xp) { total += xq * xp; n = n || xq; }
      if (!total) return;
      if (oid) { const od = s.orders.find((y) => y.id === oid); if (!od) return; od.measure = { n, total }; od.sum = total; od.kp = "none"; od.needMeasure = false; config.closeDialog(); say(`Расчёт ${rub(total)} сохранён в заказе.`); return rerender(true); }
      const no = (s.qSeq = (s.qSeq || 11) + 1), nm = String(f.get("client") || "").trim() || "Клиент";
      s.quotes.unshift({ id: `q${no}`, dir, client: nm, phone: "", work: `${D.n}: свой расчёт`, n, sum: total, src: "own", d: 0, status: "draft" }); s.qStage = "open"; config.closeDialog(); say(`Просчёт ${rub(total)} сохранён. Источник: «Свой клиент».`); return rerender();
    }
    if (kind === "rnew") {
      const ref = String(f.get("ref") || ""), src = s.quotes.find((y) => y.id === ref) || s.orders.find((y) => y.id === ref); if (!src) return;
      const n = Math.max(1, +(src.n || src.measure?.n || 1)), no = s.rSeq = (s.rSeq || 23) + 1, dr = dirOf(src);
      const x = mkReq(`r${no}`, `ЗМ-0${no}`, src.client, dr === "doors" ? `${n} ${n === 1 ? "дверь" : n < 5 ? "двери" : "дверей"}` : `${n} ${DIRS[dr].unit === "точка" ? "точек" : DIRS[dr].unit}`, ref, 0, "draft", dirKit(dr, n, src.work || "Расчёт", !!f.get("goods")), { dir: dr });
      s.reqs.unshift(x); s.rStage = "buy"; s.rOrd = "all"; config.closeDialog(); say("Список создан: состав подставлен, его можно править."); rerender(); return reqDialog(s, x, config);
    }
    if (kind === "qedit") {
      const x = s.quotes.find((y) => y.id === form.dataset.q); if (!x) return;
      const client = String(f.get("client") || "").trim(), sum = num(f.get("sum")), phone = String(f.get("phone") || "").trim();
      if (client) x.client = client; x.phone = window.rcPhone ? window.rcPhone.format(phone) : phone; x.addr = String(f.get("addr") || "").trim(); x.work = String(f.get("work") || "").trim() || x.work; x.sum = sum || x.sum; x.src = String(f.get("src") || x.src); x.note = String(f.get("note") || "").trim();
      say("Данные просчёта сохранены."); rerender(); return quoteDialog(s, x, config);
    }
    if (kind === "srcs") {
      const taken = (name, id) => s.sources.some((x) => x.id !== id && x.name.trim().toLowerCase() === name.toLowerCase());
      for (const [k, v] of f.entries()) { if (!k.startsWith("n:")) continue; const x = s.sources.find((y) => y.id === k.slice(2)), name = String(v).trim(); if (x && !x.partner && name && name !== x.name && !taken(name, x.id)) x.name = name; }
      const add = String(f.get("new") || "").trim();
      if (add && !taken(add, "")) s.sources.push({ id: `s${s.seq++}`, name: add, color: SRC_COLORS[s.sources.length % SRC_COLORS.length] });
      config.closeDialog(); say("Источники сохранены."); rerender(); return;
    }
    if (kind === "order") {
      const err = form.querySelector("[data-or-err]"), client = String(f.get("client") || "").trim(), phone = String(f.get("phone") || "").trim(), addr = String(f.get("addr") || "").trim(), nodate = f.get("nodate") === "on", off = offOf(f.get("date"));
      const miss = [!client && !phone ? "имя или телефон клиента" : "", !addr ? "адрес" : "", !nodate && off == null ? "дату или отметку «Без даты»" : ""].filter(Boolean);
      if (miss.length) { err.hidden = false; err.textContent = `Укажите: ${miss.join(", ")}.`; err.scrollIntoView({ block: "center" }); return; }
      let src = String(f.get("src") || "own");
      if (src === "__new") { const name = String(f.get("srcName") || "").trim() || "Другой источник"; src = `s${s.seq++}`; s.sources.push({ id: src, name, color: SRC_COLORS[s.sources.length % SRC_COLORS.length] }); }
      const data = { client: client || phone, phone: phone || "", addr, extra: String(f.get("extra") || "").trim(), day: nodate ? null : off, time: nodate ? "" : String(f.get("time") || ""), src, work: String(f.get("work") || "").trim() || (DIRS[s.edit?.dir || "doors"].works[1] || "Установка дверей"), dir: s.edit?.dir || "doors", sum: num(f.get("sum")), note: String(f.get("note") || "").trim() };
      if (s.edit?.id) { Object.assign(o, data); s.view = "order"; s.edit = null; say("Заказ сохранён."); return rerender(true); }
      const id = `${s.kind === "lead" ? "l" : "o"}${s.seq++}`, adv = num(f.get("adv"));
      s.orders.push({ id, no: s.seq - 1, span: 1, status: "accepted", paid: adv ? [{ d: 0, a: adv, t: "аванс" }] : [], exp: 0, measure: null, needMeasure: true, kp: "none", link: false, photos: 0, ex: null, ...data });
      s.orderId = id; s.view = "order"; s.edit = null; if (data.day != null) s.day = data.day;
      if (s.kind === "lead") s.filter = "all";
      say(s.kind === "lead" ? "Заказ создан. Дальше: сделайте расчёт и поручите исполнителю." : "Заказ создан. Дальше: сделайте замер."); return rerender(true);
    }
    if (kind === "move") { const off = offOf(f.get("date")); if (off == null) return; o.day = off; o.time = String(f.get("time") || ""); config.closeDialog(); say(`Дата заказа: ${whenLabel(o)}.`); return rerender(); }
    if (kind === "pay") { const a = num(f.get("a")); if (!a) return; o.paid.push({ d: 0, a, t: String(f.get("t") || "оплата") }); config.closeDialog(); say(`Оплата ${rub(a)} записана.`); return rerender(); }
    if (kind === "transfer") { const to = String(f.get("to")); o.project = { to: to === "__link" ? "прораб по ссылке" : to, pay: String(f.get("pay")), state: "wait" }; config.closeDialog(); say(to === "__link" ? "Ссылка для прораба готова. Когда он откроет её и примет заказ, этап появится в его проекте." : `Приглашение отправлено: ${to}. Он увидит его в «Требует внимания».`); return rerender(); }
    if (kind === "assign-date") { config.closeDialog(); say(`Предложение новой даты отправлено ${s.assign?.emp ? orgW(s, "d") : "салону"}. Поручение останется в «Требует внимания» до ответа.`); return; }
    if (kind === "assign") {
      const m = memberOf(s, f.get("who")); if (!m) return;
      const v = num(f.get("pay")), u = f.get("u") === "door" ? "door" : "pct";
      if (m.kind === "partner" && !v) { const box = form.querySelector("[data-or-assign-sum]"); if (box) box.textContent = "Укажите оплату исполнителю."; form.elements.pay.focus(); return; }
      const pay = v ? { v: u === "pct" ? Math.min(v, 100) : v, u } : null;
      o.ex = { id: m.id, state: "wait", pay, sum: payCalc(o, pay), payer: m.kind === "partner" && f.get("payer") === "inst" ? "inst" : "shop", note: String(f.get("note") || "").trim() };
      config.closeDialog(); say(`Поручение отправлено: ${m.name}. ${m.kind === "staff" ? "Он увидит его в кабинете сотрудника." : "Он увидит его у себя в заказах."}`); return rerender();
    }
    if (kind === "terms") {
      const ref = form.dataset.ref, r = tGet(s, ref); if (!r) return;
      const t = termsRead(s, form);
      if (!t.pay.v) { form.querySelector('input[name="pay"]')?.focus(); return say("Укажите сумму или процент."); }
      const back = () => { if (tTeam(ref)) { config.closeDialog(); rerender(); } else config.openPartner?.(ref); };
      if (tSame(t, r.cur)) { tSet(s, ref, { pend: null }); back(); return say("Условия не изменились."); }
      tSet(s, ref, { pend: { by: "me", t } }); back();
      return say(r.cur ? "Предложение отправлено партнёру. До ответа действуют прежние условия." : "Предложение отправлено партнёру.");
    }
    if (kind === "team-pay") {
      const m = memberOf(s, form.dataset.id); if (!m) return;
      const v = num(f.get("pay")), u = f.get("u") === "door" ? "door" : "pct";
      m.pay = v ? { v: u === "pct" ? Math.min(v, 100) : v, u } : null;
      if (m.kind === "partner") m.payer = f.get("payer") === "inst" ? "inst" : "shop";
      config.closeDialog(); say("Сохранено. Условия подставятся в новые поручения."); return rerender();
    }
    if (kind === "does") {
      const d = s.doesDraft || s.does, was = s.does;
      s.does = d; s.doesDraft = null; s.view = "home";
      if (d === "goods") { config.go("profile"); say("Раздел «Установка» скрыт. Заказы, исполнители и расценки сохранены."); }
      else { config.go("install"); say(was === "goods" ? "Готово. В меню появился раздел «Установка»." : "Сохранено."); }
      return rerender(true);
    }
    if (kind === "mode") {
      const m = s.modeDraft; if (!m) return;
      if (!workModeValid(m)) return;
      s.mode = WM.toMode(workModeIds(m));
      saveMode(s.key, s.mode); s.modeDraft = null; s.view = "home";
      say(s.mode.kinds.length ? "Готово. Главная теперь — календарь заказов." : "Готово. Главная — проекты и дела на сегодня. Заказы лежат в «Ещё»."); goHome(); return rerender(true);
    }
  });
}
