/* Раздел «Калькулятор» в кабинете партнёра (прототип, данные демонстрационные).
   Один раздел для специалиста, магазина, компании и сотрудника. У агента раздела на этом этапе нет (решение 15.12.2026).
   Правила:
   — калькулятор тот же, что на сайте для клиента: кабинет открывает его в режиме мастера и получает от него итог — «Расчёт»;
   — раздел открывается сразу в рабочем калькуляторе партнёра; лента «Мои» — закреплённые и недавние, «Все» — полный список сайта;
   — клиент видит только смету; партнёр дополнительно видит «Закупка», «Монтажникам», «Прибыль» — это один общий блок для всех калькуляторов;
   — у каждого расчёта три одинаковые кнопки: «Клиенту», «Коллеге», «В проект» (у монтажника — «В заказ»);
   — закупка и прибыль никому не передаются; в виде «Закупка» внизу одно действие — «Заявка продавцу» (позиции и количество без цен); коллега получает копию расчёта и меняет её отдельно;
   — если калькулятор открыт из проекта или заказа, итог возвращается туда же;
   — все расчёты сохраняются в журнале «Мои расчёты». */

import "../doc-view.js?v=7m";

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (t) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[t]);
const num = (n) => Math.round(Number(n) || 0).toLocaleString("ru-RU");
const rub = (n) => `${num(n)} ₽`;
const qty = (n) => (Math.round((Number(n) || 0) * 100) / 100).toLocaleString("ru-RU");
let ic = (n) => `<i data-lucide="${n}" aria-hidden="true"></i>`;
let cfg = null;

/* Короткие названия для ленты. Полный список и поиск — в «Все» (тот же список, что на сайте). */
const NAMES = {
  all: ["Весь ремонт", "Весь ремонт"], ceiling: ["Натяжные потолки", "Потолки"], doors: ["Двери и проёмы", "Двери"], tile: ["Плитка и керамогранит", "Плитка"],
  laminate: ["Ламинат и кварцвинил", "Ламинат"], wallpaper: ["Обои", "Обои"], paint: ["Краска", "Краска"], plaster: ["Штукатурка стен", "Штукатурка"], screed: ["Стяжка пола", "Стяжка"],
  drywall: ["Гипсокартон", "Гипсокартон"], baseboard: ["Плинтус", "Плинтус"], lighting: ["Освещение", "Освещение"], electrical: ["Электрика", "Электрика"], warmfloor: ["Тёплый пол", "Тёплый пол"],
  debris: ["Вывоз мусора", "Мусор"], brick: ["Кирпич и газоблок", "Кладка"], roofing: ["Кровля", "Кровля"], paving: ["Тротуарная плитка", "Мощение"], fence: ["Забор", "Забор"], lawn: ["Газон", "Газон"],
  insulation: ["Утепление", "Утепление"], concrete: ["Бетон и фундамент", "Бетон"], index: ["Все калькуляторы", "Все"],
};
const STATUS = { draft: ["Черновик", ""], quote: ["Просчёт", ""], client: ["Отправлен клиенту", "accent"], peer: ["Отправлен коллеге", "accent"], lost: ["Отказ", ""], project: ["В проекте", "good"], order: ["В заказе", "good"], done: ["Заказ выполнен", ""], incoming: ["От коллеги", ""] };
/* Просчёты и заказы общего кабинета магазина и компании («Клиенты» → «Просчёты», «Заказы»): те же расчёты из журнала.
   Просчёт — расчёт для клиента, который ещё думает: сохранён («В просчёты») или отправлен («Клиенту»). Заказ — просчёт, по которому клиент согласился. */
const Q_OPEN = ["quote", "client"], Q_ALL = ["quote", "client", "lost"], O_ALL = ["order", "done"];
const Q_ST = { quote: ["Не отправлен", ""], client: ["Клиент думает", "accent"], lost: ["Отказ", ""], order: ["В работе", "good"], done: ["Выполнен", ""] };
/* Закупки: заявки продавцам из вида «Закупка». Шаги те же, что у заказа поставщику в каталоге (catalog-suppliers.js):
   отправлена → счёт выставлен → оплачена → отгружена → получена. Счёт и отгрузку ставит продавец, оплату и получение — покупатель. */
const B_ST = { draft: ["Не отправлена", ""], sent: ["Ждёт счёта", "accent"], invoiced: ["Счёт выставлен", "accent"], paid: ["Оплачена", ""], shipped: ["Отгружена", ""], received: ["Получена", "good"], off: ["Отменена", ""] };
/* Шаги покупателя: оплата и получение. Счёт и отгрузку ставит продавец на своей странице по ссылке (sellerView). */
const B_NEXT = { invoiced: "paid", shipped: "received" };
const B_AV = { in: "В наличии", order: "Под заказ", no: "Нет" };
const posWord = (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "позиция" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "позиции" : "позиций"}`;
/* Позиция заявки: est — закупочная цена из расчёта покупателя, продавцу не показывается (в демо подставляется как пример его цены). */
const bl = (k, n, qty, est, unit = "шт", sel = "") => ({ k, n, qty, unit, est, sel });
/* Ответ продавца: цены и наличие по позициям, срок и счёт. */
const ansOf = (lines, term, invoice, av = {}) => ({ prices: Object.fromEntries(lines.map((l) => [l.k, l.est])), av: Object.fromEntries(lines.map((l) => [l.k, av[l.k] || "in"])), term, invoice });
const ansTotal = (b) => Math.round((b.lines || []).reduce((a, l) => a + (b.ans.av[l.k] === "no" ? 0 : l.qty * (b.ans.prices[l.k] || 0)), 0));
const seedBuy = (o, lines, ans) => { const b = { ...o, lines, n: lines.length, ans: ans || null }; b.total = ans ? ansTotal(b) : Math.round(lines.reduce((a, l) => a + l.qty * l.est, 0)); return b; };
/* sel — у кого позицию покупают (в демо: полотна и погонаж — «Тандор», фурнитура — «Двери Юг»). По нему сборная заявка делится на продавцов. */
const doorLines = (a, b2, n) => [bl("d1", "Полотно Шторм-2, Белый · 2000×800", a, 10741, "шт", "Тандор"), bl("d2", "Полотно Шторм-2, Белый · 2000×600", b2, 10741, "шт", "Тандор"), bl("d3", "Коробка, Белый · телескопический погонаж", n, 1403, "шт", "Тандор"), bl("d4", "Добор 100 мм, Белый", n, 1017, "шт", "Тандор"), bl("d5", "Наличник, Белый", n * 2, 564, "шт", "Тандор"), bl("d6", "Петля врезная TD100-4S", n * 2, 116, "шт", "Двери Юг"), bl("d7", "Ручка FLAT TDAL 301-01", n, 890, "шт", "Двери Юг"), bl("d8", "Защёлка магнитная", n, 420, "шт", "Двери Юг")].filter((l) => l.qty > 0);
const ceilLines = (m2, p, n) => [bl("c1", "Полотно ПВХ матовое", m2, 310, "м²", "СтройДвор"), bl("c2", "Профиль стеновой", p, 95, "м", "СтройДвор"), bl("c3", "Вставка-заглушка", p, 28, "м", "СтройДвор"), bl("c4", "Платформа под светильник", n, 85, "шт", "СтройДвор"), bl("c5", "Гарпун", p, 22, "м", "СтройДвор"), bl("c6", "Обвод трубы", 4, 60, "шт", "СтройДвор")];
const B_OPEN = ["sent", "invoiced", "paid", "shipped"];
const SEED_BUYS = () => { const ceil = ceilLines(42, 58, 14);
  const d4 = doorLines(3, 1, 4), d5 = doorLines(3, 2, 5);
  return [
    seedBuy({ id: "b4", calcId: "doors", jid: "jq2", seller: "Двери Юг", title: "Двери и проёмы", status: "sent", date: "вчера", age: 1, by: "Мария Орлова" }, doorLines(2, 1, 3)),
    seedBuy({ id: "b3", calcId: "ceiling", jid: "jo2", seller: "СтройДвор", title: "Натяжные потолки", status: "invoiced", date: "21.12", age: 8, by: "Мария Орлова" }, ceil, ansOf(ceil, "2 дня", "Счёт № 318 от 21.12", { c6: "order" })),
    seedBuy({ id: "b2", calcId: "doors", jid: "j2", seller: "Тандор", title: "Двери и проёмы", status: "paid", date: "19.12", age: 10 }, d4, ansOf(d4, "3–5 дней", "Счёт № Т-2041 от 19.12")),
    seedBuy({ id: "b1", calcId: "doors", jid: "jo1", seller: "Двери Юг", title: "Двери и проёмы", status: "received", date: "15.12", age: 14, by: "Сергей Петров" }, d5, ansOf(d5, "3 дня", "Счёт № 1127 от 15.12", { d8: "no" })),
    /* В архиве и в корзине — по одной заявке, чтобы оба списка были видны сразу. */
    seedBuy({ id: "b0", calcId: "", jid: "", seller: "СтройДвор", title: "Плинтус и клей", status: "received", date: "02.12", age: 27, arch: true, manual: true }, [bl("m1", "Плинтус МДФ 80 мм, белый", 46, 210, "м"), bl("m2", "Клей монтажный", 6, 340)], null),
    seedBuy({ id: "bx", calcId: "", jid: "", seller: "Двери Юг", title: "Ручки на пробу", status: "draft", date: "24.12", age: 5, del: 5, manual: true }, [bl("m1", "Ручка FLAT TDAL 301-01", 2, 890)], null),
  ]; };
const SEED_BUY_IDS = new Set(["b0", "b1", "b2", "b3", "b4", "bx"]);
const leadKey = (key) => /^(store|company):|^employee:(store|company)$/.test(String(key));
/* by — ответственный сотрудник (пусто — владелец), age — сколько дней назад создан (для отбора по периоду), src — откуда пришёл клиент,
   arch — в архиве, del — в корзине (сколько дней назад удалён; через 30 дней удаляется совсем). */
const SEED_DEALS = () => [
  { id: "jq2", calcId: "doors", title: "Двери и проёмы", meta: "3 проёма", total: 88525, status: "quote", who: "Игорь Савченко", date: "вчера", doc: "", age: 1, by: "Мария Орлова", src: "site" },
  { id: "jo4", calcId: "doors", title: "Двери и проёмы", meta: "2 проёма", total: 54900, status: "order", no: 49, who: "Тимур Асланов", date: "сегодня, 11:05", doc: "КП, PDF", age: 0, by: "Сергей Петров", src: "manual" },
  { id: "jo3", calcId: "doors", title: "Двери и проёмы", meta: "4 проёма", total: 118600, status: "order", no: 48, who: "Ольга Белова", date: "вчера", doc: "КП, PDF", age: 1, by: "Мария Орлова", src: "master" },
  { id: "jo2", calcId: "ceiling", title: "Натяжные потолки", meta: "42 м² · 3 комнаты", total: 61400, status: "order", no: 47, who: "Марина Ковалёва", date: "20.12", doc: "ссылка", age: 9, by: "Мария Орлова", src: "site" },
  { id: "jo1", calcId: "doors", title: "Двери и проёмы", meta: "5 проёмов", total: 142300, status: "done", no: 46, who: "Сергей Ильин", date: "14.12", doc: "КП, PDF", age: 15, by: "Сергей Петров", src: "cert" },
  { id: "jq1", calcId: "tile", title: "Плитка и керамогранит", meta: "24 м²", total: 73800, status: "lost", who: "Наталья Юрченко", date: "12.12", doc: "ссылка", age: 17, src: "manual" },
  { id: "jq0", calcId: "doors", title: "Двери и проёмы", meta: "1 проём", total: 27400, status: "client", who: "Павел Ершов", date: "28.11", doc: "ссылка", age: 31, by: "Сергей Петров", src: "cert", arch: true },
  { id: "jqx", calcId: "ceiling", title: "Натяжные потолки", meta: "9 м² · 1 комната", total: 12600, status: "quote", who: "Проба расчёта", date: "22.12", doc: "", age: 7, del: 7 },
];
/* Позиции закупки примеров: по ним собирается сборная заявка продавцу. У своих расчётов позиции запоминаются вместе с расчётом (draft). */
const SEED_LINES = { jq2: () => doorLines(2, 1, 3), jo4: () => doorLines(2, 0, 2), jo3: () => doorLines(3, 1, 4), jo2: () => ceilLines(42, 58, 14), jo1: () => doorLines(3, 2, 5), j3: () => ceilLines(15.1, 16, 4), j2: () => doorLines(3, 1, 4), jq0: () => doorLines(1, 0, 1) };
/* Задания монтажникам: по заказу (из вида «Монтажникам») или с нуля. status: new — не назначено, work — в работе, done — выполнено. */
const tw = (n, qty, unit, price) => ({ n, qty, unit, price });
const taskTotal = (t) => Math.round((t.works || []).reduce((a, w) => a + w.qty * w.price, 0));
const SEED_TASKS = () => [
  { id: "t4", jid: "jo3", crew: "", title: "Установка дверей", status: "new", date: "сегодня, 10:30", age: 0, by: "Мария Орлова", works: [tw("Установка двери с коробкой", 4, "шт", 2500), tw("Установка доборов", 4, "проём", 600), tw("Врезка ручки и защёлки", 4, "шт", 400)] },
  { id: "t3", jid: "", crew: "Руслан Гаджиев", title: "Замер проёмов", who: "Краснодар, ул. Красная, 176", status: "work", date: "вчера", age: 1, manual: true, works: [tw("Замер проёма", 6, "шт", 300)] },
  { id: "t2", jid: "jo2", crew: "Монтаж-Юг", title: "Монтаж натяжных потолков", status: "work", date: "21.12", age: 8, by: "Мария Орлова", works: [tw("Монтаж полотна", 42, "м²", 250), tw("Установка платформ под светильники", 14, "шт", 150), tw("Обвод трубы", 4, "шт", 200)] },
  { id: "t1", jid: "jo1", crew: "Бригада Ильина", title: "Установка дверей", status: "done", date: "16.12", age: 13, by: "Сергей Петров", works: [tw("Установка двери с коробкой", 5, "шт", 2500), tw("Установка доборов", 5, "проём", 600), tw("Врезка ручки и защёлки", 5, "шт", 400)] },
  { id: "t0", jid: "", crew: "Руслан Гаджиев", title: "Демонтаж старых дверей", who: "ул. Северная, 310", status: "done", date: "30.11", age: 29, arch: true, manual: true, works: [tw("Демонтаж двери с коробкой", 3, "шт", 700)] },
].map((t) => ({ ...t, total: taskTotal(t) }));
const SEED_TASK_IDS = new Set(["t0", "t1", "t2", "t3", "t4"]);
const VIEWS = [["client", "Клиенту", "user-round"], ["buy", "Закупка", "shopping-cart"], ["crew", "Монтажникам", "hard-hat"], ["profit", "Прибыль", "trending-up"]];

const mem = new Map();
function S() {
  const key = cfg.key();
  if (!mem.has(key)) {
    mem.set(key, { tab: "calc", cur: "", view: "client", pinned: [], recent: [], states: {}, sums: {}, names: {}, costs: {}, drafts: {}, reqs: {}, tasks: {}, ctx: null, filter: "all", seq: 4, qFilter: "open", ordSeq: 49,
      buys: leadKey(key) ? SEED_BUYS() : [], buySeq: 4, bFilter: "all", bSeller: "",
      /* Списки раздела: отбор и выбранные строки — отдельно для каждой вкладки. */
      tasksList: leadKey(key) ? SEED_TASKS() : [], taskSeq: 4, oFilter: "all", tFilter: "all", stPer: "all", dSel: {}, dBucket: {}, dQ: {}, dBy: {}, dPer: {}, dDoc: {},
      journal: [
        /* Незаконченный расчёт: в «Просчёты» не попадает, там на него ведёт строка «Незаконченные расчёты». */
        ...(leadKey(key) ? [{ id: "jd1", calcId: "doors", title: "Двери и проёмы", meta: "2 проёма", total: 41300, status: "draft", who: "", date: "сегодня, 09:15", doc: "" }] : []),
        ...(leadKey(key) ? SEED_DEALS().slice(0, 1) : []),
        { id: "j3", calcId: "ceiling", title: "Натяжные потолки", meta: "15,1 м² · 1 комната", total: 21028, status: "client", who: "Анна Смирнова", date: "сегодня, 10:40", doc: "ссылка", age: 0, src: "cert" },
        { id: "j2", calcId: "doors", title: "Двери и проёмы", meta: "4 проёма", total: 96400, status: "project", who: "Квартира 64 м² · ЖК «Аврора»", date: "вчера", doc: "" },
        { id: "j1", calcId: "tile", title: "Плитка и керамогранит", meta: "38 м²", total: 118300, status: "incoming", who: "Павел Жуков", date: "12.12", doc: "" },
        ...(leadKey(key) ? SEED_DEALS().slice(1) : []),
      ] });
  }
  return mem.get(key);
}
const full = (s, id) => s.names[id] || NAMES[id]?.[0] || "Расчёт";
const short = (s, id) => NAMES[id]?.[1] || s.names[id] || "Расчёт";
const sumOf = (s) => (s.cur && s.cur !== "index" ? s.sums[s.cur] || null : null);
/* Лента «Мои»: закреплённые, затем недавние и калькуляторы по профилю партнёра — не больше четырёх. */
function mine(s) {
  const list = [...new Set([...s.pinned, ...s.recent, ...cfg.defaults()])].filter((x) => x && x !== "index").slice(0, 4);
  if (s.cur && s.cur !== "index" && !list.includes(s.cur)) list.splice(Math.min(list.length, 3), 1, s.cur);
  return list;
}

/* ---------- цены мастера: закупка и оплата монтажникам ---------- */
const costOf = (s, kind, l) => { const v = s.costs[s.cur]?.[kind]?.[l.k]; return v != null ? v : l.cost != null ? Math.round(l.cost) : Math.round((l.price || 0) * (kind === "buy" ? 0.65 : 0.6)); };
function money(s, sum) {
  const buy = Math.round((sum.lines || []).reduce((a, l) => a + l.qty * costOf(s, "buy", l), 0)), crew = Math.round((sum.works || []).reduce((a, l) => a + l.qty * costOf(s, "crew", l), 0));
  const profit = sum.total - buy - crew;
  return { buy, crew, profit, pct: sum.total ? Math.round((profit / sum.total) * 100) : 0 };
}

/* ---------- разметка ---------- */
const root = () => document.querySelector("[data-ch-root]");
const hubAll = () => S().cur === "all" && !!cfg.wizardOn?.();
const part = (n) => root()?.querySelector(`[data-ch-part="${n}"]`);
const paint = () => cfg.icons?.();

function ctxHtml(s) {
  const c = s.ctx; if (!c) return "";
  const text = c.kind === "copy" ? `Копия расчёта от ${esc(c.from)}. Меняйте её — расчёт коллеги не изменится.${c.prices ? "" : " Цены для клиента не переданы — стоят ваши."}`
    : c.kind === "route" || c.kind === "stage" ? `Расчёт для проекта${c.name ? ` «${esc(c.name)}»` : ""}. Итог вернётся в проект.`
    : c.kind === "order" ? `Расчёт для заказа${c.no ? ` № ${c.no}` : ""}${c.client ? ` · ${esc(c.client)}` : ""}. Итог вернётся в заказ.` : `Новый просчёт${c.client ? ` · ${esc(c.client)}` : ""}. Итог попадёт в «Просчёты».`;
  return `<div class="ch-ctx" data-testid="ch-ctx">${ic(c.kind === "copy" ? "copy" : "corner-down-left")}<span>${text}</span><button type="button" class="ch-link" data-ch-action="ctx-off">${c.kind === "copy" ? "Закрыть" : "Отменить"}</button></div>`;
}
function stripHtml(s) {
  const chip = (id) => `<button type="button" class="ch-chip ${s.cur === id ? "is-on" : ""}" data-ch-action="open:${id}" data-testid="ch-chip-${id}" aria-pressed="${s.cur === id}">${s.pinned.includes(id) ? ic("pin") : ""}<span>${esc(short(s, id))}</span></button>`;
  const on = s.pinned.includes(s.cur);
  /* «Закрепить» стоит в ленте калькуляторов: шапка над расчётом появляется только вместе с итогом. */
  const pin = s.cur === "index" ? "" : `<button type="button" class="ch-pin ${on ? "is-on" : ""}" data-ch-action="pin" data-testid="ch-pin" aria-pressed="${on}" aria-label="${on ? "Открепить расчёт" : "Закрепить расчёт"}" title="${on ? "Открепить" : "Закрепить: раздел будет открываться с этого расчёта"}">${ic(on ? "pin-off" : "pin")}</button>`;
  /* Свои расчёты листаются в отдельной ленте, «Закрепить» и «Все» стоят рядом с ней и чипы не закрывают. */
  return `<div class="ch-strip-list" data-ch-strip-list>${mine(s).map(chip).join("")}</div>${pin}<button type="button" class="ch-chip ch-chip--all ${s.cur === "index" ? "is-on" : ""}" data-ch-action="open:index" data-testid="ch-chip-index" aria-pressed="${s.cur === "index"}">${ic("layout-grid")}<span>Все</span></button>`;
}
function headHtml(s) {
  if (s.cur === "index") return `<div class="ch-title"><h2>Все калькуляторы</h2><small>Выберите расчёт — он появится в ленте «Мои»</small></div>`;
  if (hubAll()) return `<div class="ch-title"><h2>${esc(full(s, s.cur))}</h2><small>Полный расчёт для проекта: этапы, условия, срок. Готовый расчёт сохраняется проектом.</small></div>`;
  /* Пока расчёт не готов, над калькулятором ничего нет: виды «Закупка», «Монтажникам», «Прибыль» появляются вместе с итогом. */
  const sum = sumOf(s); if (!sum) return "";
  const views = `<div class="ch-seg" role="group" aria-label="Вид расчёта">${VIEWS.map(([id, label, icon]) => `<button type="button" class="${s.view === id ? "is-on" : ""}" data-ch-action="view:${id}" data-testid="ch-view-${id}" aria-pressed="${s.view === id}">${ic(icon)}<span>${label}</span></button>`).join("")}</div>`;
  return `<div class="ch-title"><h2>${esc(full(s, s.cur))}</h2><small>${esc(sum.meta || "")}</small></div>${views}`;
}
function rowsHtml(s, kind, list, head, total, empty) {
  if (!list.length) return `<section class="panel ch-empty"><p class="muted">${empty}</p></section>`;
  return `<section class="panel ch-tbl" data-testid="ch-tbl-${kind}"><div class="ch-tr ch-tr--h"><span>${head[0]}</span><span>${head[1]}</span><span>${head[2]}</span><span>Сумма</span></div>
    ${list.map((l) => { const c = costOf(s, kind, l); return `<div class="ch-tr"><strong>${esc(l.n)}</strong><span>${qty(l.qty)} ${esc(l.unit || "")}</span><label><input type="number" inputmode="decimal" min="0" step="10" value="${c}" data-ch-cost="${kind}:${esc(l.k)}" aria-label="${head[2]}: ${esc(l.n)}"><i>₽</i></label><b data-ch-rowsum="${kind}:${esc(l.k)}">${rub(l.qty * c)}</b></div>`; }).join("")}
    <div class="ch-tr ch-tr--f"><span>${total}</span><strong data-ch-total="${kind}">${rub(list.reduce((a, l) => a + l.qty * costOf(s, kind, l), 0))}</strong></div></section>`;
}
function profitHtml(s, sum) {
  const m = money(s, sum), row = (label, v, cls = "") => `<div class="ch-pr ${cls}"><span>${label}</span><strong>${v}</strong></div>`;
  return `<section class="panel ch-profit" data-testid="ch-profit">${row("Клиент платит", rub(sum.total))}${row("Закупка материалов", `− ${rub(m.buy)}`)}${row("Оплата монтажникам", `− ${rub(m.crew)}`)}${row("Ваша прибыль", `${rub(m.profit)} <em>${m.pct} %</em>`, `is-main ${m.profit < 0 ? "is-neg" : ""}`)}</section>
    <p class="ch-hint">${ic("lock")}<span>Закупку, оплату монтажникам и прибыль видите только вы. Клиенту и коллеге они не передаются.</span></p>`;
}
function masterHtml(s) {
  const sum = sumOf(s); if (!sum) return "";
  if (s.view === "buy") return `${rowsHtml(s, "buy", sum.lines || [], ["Материал", "Кол-во", "Закупка за ед."], "Закупка итого", "В этом расчёте нет материалов.")}<div class="ch-tools"><button type="button" class="btn" data-ch-action="copy:buy">${ic("copy")}<span>Скопировать список закупки</span></button></div>`;
  if (s.view === "crew") return `${sum.drawings?.length ? `<section class="panel ch-notes"><strong>Помещения</strong>${sum.drawings.map((d) => `<p>${esc(d)}</p>`).join("")}${sum.noteCrew ? `<p class="muted">${esc(sum.noteCrew)}</p>` : ""}</section>` : ""}${rowsHtml(s, "crew", sum.works || [], ["Работа", "Объём", "Оплата за ед."], "Монтажникам итого", "В этом расчёте нет работ.")}<div class="ch-tools"><button type="button" class="btn" data-ch-action="copy:crew">${ic("copy")}<span>Скопировать задание</span></button></div>`;
  return profitHtml(s, sum);
}
function barHtml(s) {
  const sum = sumOf(s); if (s.cur === "index" || !sum) return "";
  /* Вид «Закупка»: внизу сумма закупки и одно действие — заявка продавцу (магазину или компании). КП клиенту остаётся в виде «Клиенту». */
  if (s.view === "buy") { const m = money(s, sum), n = (sum.lines || []).length, to = s.reqs[s.cur];
    return `<div class="ch-bar-sum"><small>Закупка итого</small><strong data-ch-total="buy" data-testid="ch-total-buy">${rub(m.buy)}</strong><span data-testid="ch-req-state">${n} ${n % 10 === 1 && n % 100 !== 11 ? "позиция" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "позиции" : "позиций"}${to != null ? ` · заявка отправлена${to ? `: ${esc(to)}` : ""}` : ""}</span></div>
    <div class="ch-bar-acts"><button type="button" class="btn primary" data-ch-action="seller" data-testid="ch-seller" ${n ? "" : "disabled"}>${ic("truck")}<span>Заявка продавцу</span></button></div>`; }
  /* Вид «Монтажникам»: внизу сумма оплаты и одно действие — задание монтажникам, документ того же вида, что КП и заявка продавцу. */
  if (s.view === "crew") { const m = money(s, sum), n = (sum.works || []).length, to = s.tasks?.[s.cur];
    return `<div class="ch-bar-sum"><small>Монтажникам итого</small><strong data-testid="ch-total-crew">${rub(m.crew)}</strong><span data-testid="ch-task-state">работ: ${n}${to ? ` · задание: ${esc(to)}` : ""}</span></div>
    <div class="ch-bar-acts"><button type="button" class="btn primary" data-ch-action="crew" data-testid="ch-crew" ${n ? "" : "disabled"}>${ic("hard-hat")}<span>Задание монтажникам</span></button></div>`; }
  const off = "", t = cfg.target(), c = s.ctx, back = c && c.kind !== "copy";
  const third = t || (back && c.jid) ? `<button type="button" class="btn ${back ? "primary" : ""}" data-ch-action="place" data-testid="ch-place" ${off}>${ic(t === "order" || c?.kind === "order" || c?.kind === "quote" ? "clipboard-check" : "folder-plus")}<span>${back ? (c.jid ? `В заказ № ${c.no}` : c.kind === "order" ? "Вернуть в заказ" : c.kind === "quote" ? "В просчёты" : "Вернуть в проект") : t === "order" ? "В заказ" : "В проект"}</span></button>` : "";
  /* «В просчёты» — в общем кабинете магазина и компании: расчёт сохраняется для клиента, который ещё думает, и позже становится заказом. */
  const quote = cfg.quotes?.() && !back ? `<button type="button" class="btn" data-ch-action="quote" data-testid="ch-quote">${ic("clipboard-list")}<span>В просчёты</span></button>` : "";
  return `<div class="ch-bar-sum"><small>Итого для клиента</small><strong data-testid="ch-total">${rub(sum.total)}</strong><span>${[sum.mat ? `материалы ${num(sum.mat)}` : "", sum.work ? `работы ${num(sum.work)}` : "", sum.days || ""].filter(Boolean).join(" · ")}</span></div>
    <div class="ch-bar-acts${quote && third ? " ch-bar-acts--4" : ""}"><button type="button" class="btn ${back ? "" : "primary"}" data-ch-action="client" data-testid="ch-client" ${off}>${ic("send")}<span>Клиенту</span></button><button type="button" class="btn" data-ch-action="peer" data-testid="ch-peer" ${off}>${ic("users")}<span>Коллеге</span></button>${quote}${third}</div>`;
}
/* Набор данных «Новый партнёр · пусто»: демонстрационных расчётов нет и в самом разделе, остаются только свои. */
const hubJournal = (s) => (cfg.empty?.() ? s.journal.filter((j) => !SEED_JOURNAL.has(j.id)) : s.journal);
function journalHtml(s, list = hubJournal(s)) {
  const kinds = [["all", "Все"], ["draft", "Черновики"], cfg.quotes?.() ? ["quote", "Просчёты"] : null, ["client", "Клиенту"], ["peer", "Коллеге"], ["project", "В работе"], ["incoming", "От коллег"]].filter(Boolean);
  const match = (j) => s.filter === "all" || j.status === s.filter || (s.filter === "project" && O_ALL.includes(j.status)) || (s.filter === "quote" && j.status === "lost");
  const rows = list.filter((j) => j.calcId && match(j) && lifeOf(j) !== "trash");
  return `<div class="ch-filters">${kinds.map(([id, label]) => `<button type="button" class="ch-chip ${s.filter === id ? "is-on" : ""}" data-ch-action="filter:${id}" aria-pressed="${s.filter === id}">${label}</button>`).join("")}</div>
    ${rows.length ? `<section class="panel ch-list" data-testid="ch-journal">${rows.map((j) => { const [label, tone] = STATUS[j.status]; return `<button type="button" class="ch-row" data-ch-action="jopen:${j.id}" data-testid="ch-j-${j.id}"><span class="ch-row-main"><strong>${esc(j.title)}</strong><small>${[j.meta, j.who, j.date].filter(Boolean).map(esc).join(" · ")}</small></span><span class="ch-row-side"><b>${rub(j.total)}</b><span class="pill ${tone}">${label}</span></span></button>`; }).join("")}</section>` : `<section class="panel ch-empty"><p class="muted">Здесь появятся расчёты: черновики и всё, что вы отправили клиенту, коллеге или в работу.</p></section>`}`;
}
/* Расчёт открыт из «Заказов» или «Просчётов» раздела «Клиенты»: над вкладками кнопка возврата к этому списку. */
function backHtml(s) {
  return s.from && s.tab === "calc" ? `<button type="button" class="ch-back" data-ch-action="back-list" data-testid="ch-back">${ic("chevron-left")}<span>${s.from === "orders" ? "Все заказы" : s.from === "buys" ? "Все закупки" : s.from === "tasks" ? "Все задания" : "Все просчёты"}</span></button>` : "";
}
function tabsHtml(s) {
  /* Магазин и компания: в разделе — сам расчёт и всё, что из него получается (просчёты, заказы, закупки, задания) и сводка. */
  if (deskOn()) { const n = deskCounts(s), names = { quotes: "Просчёты", orders: "Заказы", buys: "Закупки", tasks: "Задания", stats: "Сводка" }, cur = s.tab === "journal" ? "quotes" : s.tab;
    const b = (id, label, cnt) => `<button type="button" class="or-tab ${cur === id ? "is-on" : ""}" data-ch-action="tab:${id}" data-testid="ch-tab-${id}">${label}${cnt ? `<em class="cd-n">${cnt}</em>` : ""}</button>`;
    return b("calc", "Расчёт") + deskTabs().map((id) => b(id, names[id], n[id])).join(""); }
  return `<button type="button" class="or-tab ${s.tab === "calc" ? "is-on" : ""}" data-ch-action="tab:calc" data-testid="ch-tab-calc">Калькулятор</button><button type="button" class="or-tab ${s.tab === "journal" ? "is-on" : ""}" data-ch-action="tab:journal" data-testid="ch-tab-journal">Мои расчёты · ${hubJournal(s).length}</button>`;
}

/* ---------- отрисовка частями: рамка с калькулятором не перезагружается ---------- */
const frame = { el: null, app: "", ready: false, fit: 0 };
function set(name, html) { const el = part(name); if (!el) return; el.innerHTML = html; if (name === "tabs") tabsFit(el); if (name === "strip") stripFit(); }
/* Ряд вкладок на телефоне листается вбок: выбранная вкладка всегда видна целиком, край с продолжением затухает. */
function tabsEdge(el) { const rest = el.scrollWidth - el.clientWidth - el.scrollLeft; el.dataset.more = rest > 4 ? "1" : "0"; el.dataset.less = el.scrollLeft > 4 ? "1" : "0"; }
function tabsFit(el) {
  if (!el.dataset.edge) { el.dataset.edge = "1"; el.addEventListener("scroll", () => tabsEdge(el), { passive: true }); window.addEventListener("resize", () => tabsEdge(el)); }
  const on = el.querySelector(".or-tab.is-on, .ch-chip.is-on");
  if (on && el.scrollWidth > el.clientWidth) { const a = on.getBoundingClientRect(), b = el.getBoundingClientRect(), gap = 36;
    if (a.left < b.left + gap) el.scrollLeft += a.left - b.left - gap; else if (a.right > b.right - gap) el.scrollLeft += a.right - b.right + gap; }
  tabsEdge(el);
}
/* Лента расчётов стоит в одной строке с вкладками, только если помещается целиком; иначе уходит на свою строку. */
function stripFit() {
  const r = root(), strip = part("strip"), tabs = part("tabs"); if (!r || !strip || !tabs) return;
  const list = strip.querySelector("[data-ch-strip-list]"); if (!list) return;
  if (!r.dataset.stripWatch) { r.dataset.stripWatch = "1";
    if (typeof ResizeObserver === "function") new ResizeObserver(() => stripFit()).observe(r); else window.addEventListener("resize", stripFit); }
  const span = (el) => { const k = [...el.children].filter((c) => c.offsetWidth); if (!k.length) return 0;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0; return k.reduce((w, c) => w + c.getBoundingClientRect().width, 0) + gap * (k.length - 1); };
  const rest = [...strip.children].filter((c) => c !== list && c.offsetWidth);
  const gap = parseFloat(getComputedStyle(strip).columnGap) || 0;
  const need = span(tabs) + (parseFloat(getComputedStyle(r).columnGap) || 0) + span(list) + rest.reduce((w, c) => w + c.getBoundingClientRect().width + gap, 0) + 2;
  const own = need > r.clientWidth ? "1" : "0";
  if (r.dataset.stripOwn !== own) r.dataset.stripOwn = own;
  tabsFit(list);
}
function paintAll() {
  const s = S(), r = root(); if (!r) return;
  const desk = deskOn();
  if (DESK_TABS.includes(s.tab) && !deskTabs().includes(s.tab)) s.tab = "calc";
  r.setAttribute("data-ch-tab", s.tab); r.classList.toggle("ch--desk", desk);
  set("back", backHtml(s)); set("tabs", tabsHtml(s)); set("ctx", s.tab === "calc" ? ctxHtml(s) : "");
  r.querySelector('[data-ch-pane="calc"]').hidden = s.tab !== "calc";
  const jp = r.querySelector('[data-ch-pane="journal"]'); jp.hidden = s.tab === "calc";
  jp.innerHTML = s.tab === "journal" ? `${desk ? `<button type="button" class="ch-back" data-ch-action="tab:quotes" data-testid="ch-back-quotes">${ic("chevron-left")}<span>Все просчёты</span></button>` : ""}${journalHtml(s)}` : s.tab !== "calc" ? deskPane(s) : "";
  set("strip", stripHtml(s)); set("head", headHtml(s)); paintBody(); barPaint(s);
  paint(); fit();
}
/* Панель итога появляется вместе с итогом: до расчёта на экране только сам калькулятор. */
function barPaint(s) { const h = hubAll() ? "" : barHtml(s); set("bar", h); part("bar").hidden = !h; }
function paintBody() {
  const s = S(), sum = sumOf(s);
  if (!sum && s.view !== "client") s.view = "client";
  const master = s.view !== "client";
  const wz = part("wiz"), all = s.cur === "all" && !!cfg.wizardOn?.();
  if (wz) { wz.hidden = !all; wz.innerHTML = all ? cfg.wizard() : ""; if (all) cfg.icons?.(); }
  part("frame").hidden = master || all; const m = part("master"); m.hidden = !master || all; m.innerHTML = master && !all ? masterHtml(s) : "";
}
function paintLive() { const s = S(); set("head", headHtml(s)); paintBody(); barPaint(s); set("tabs", tabsHtml(s)); paint(); fit(); }

const theme = () => (document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
/* Калькулятор встраивается не по адресу, а готовым документом (srcdoc), как предпросмотр каталога:
   хостинг прототипа запрещает открывать свои страницы во вложенной рамке, и рамка оставалась пустой.
   Страница загружается запросом, в неё добавляются базовый адрес и параметры раздела. Если запрос невозможен, рамка открывается по адресу. */
function hubBoot(cfg) {
  window.__RC_HUB_BOOT__ = cfg;
  if (cfg.embed) window.__protoCabinetEmbedSearch = cfg.search.replace(/^\?/, "");
  try { if (cfg.hash && !window.location.hash) window.location.hash = cfg.hash; } catch (e) { /* адрес документа менять нельзя */ }
  /* Переходы внутри калькулятора — только сменой «решётки»: у встроенного документа нет своего адреса. */
  window.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a || e.defaultPrevented || a.target === "_blank" || a.hasAttribute("download")) return;
    var href = a.getAttribute("href") || "";
    e.preventDefault();
    if (href.charAt(0) === "#" && window.location.hash !== href) window.location.hash = href;
  });
}
const framePages = new Map();
function fetchPage(file, tries) {
  return fetch(new URL(file, window.location.href).href, { credentials: "same-origin", cache: tries > 1 ? "default" : "reload" })
    .then((r) => { if (!r.ok) throw new Error(`calc ${r.status}`); return r.text(); })
    .then((t) => { if (!/<html|<body|<script/i.test(t)) throw new Error("calc empty"); return t; })
    .catch((error) => (tries > 0 ? new Promise((ok) => setTimeout(ok, 600)).then(() => fetchPage(file, tries - 1)) : Promise.reject(error)));
}
function framePage(file) {
  if (!framePages.has(file)) framePages.set(file, fetchPage(file, 2).catch((error) => { framePages.delete(file); throw error; }));
  return framePages.get(file);
}
function frameDoc(html, file, cfg) {
  const base = new URL(file.replace(/[^/]+$/, ""), window.location.href).href;
  const boot = `<base href="${esc(base)}"><script>(${hubBoot.toString()})(${JSON.stringify(cfg).replace(/</g, "\\u003c")});</` + `script>`;
  html = html.replace(/<script[^>]*prototype-numbering[^>]*><\/script>/g, ""); /* номер страницы показывает кабинет, а не вложенный калькулятор */
  return /<head[^>]*>/i.test(html) ? html.replace(/<head([^>]*)>/i, (tag) => tag + boot) : boot + html;
}
function loadFrame() {
  if (hubAll()) return;
  const s = S(), app = s.cur === "doors" ? "doors" : "client", box = part("frame"); if (!box) return;
  if (frame.el && frame.el.isConnected && frame.app === app) { if (frame.ready) sendOpen(); return; }
  const file = app === "doors" ? "../door-calc/wizard.html" : "../client/index.html";
  const cfg = app === "doors"
    ? { search: `?ctx=lk&as=inst&mode=both&calc_hub=1&hub_theme=${theme()}${s.demo ? `&demo=1&step=${s.demo}` : ""}`, hash: "", embed: false }
    : { search: `?cabinet_embed=1&calc_hub=1&hub_theme=${theme()}&rc_demo_release=2`, hash: "#/calc/materials", embed: true };
  s.demo = 0; /* пример с готовыми проёмами открывается один раз, дальше расчёт живёт в памяти раздела */
  box.innerHTML = `<iframe class="ch-iframe" scrolling="no" title="Калькулятор" data-testid="ch-frame"></iframe>`;
  const el = box.firstElementChild;
  frame.el = el; frame.app = app; frame.ready = false;
  const fail = () => {
    if (!el.isConnected || frame.el !== el || frame.ready) return;
    box.innerHTML = `<div class="ch-empty panel" data-testid="ch-frame-fail"><p>Калькулятор не открылся.</p><button type="button" class="btn primary" data-ch-action="reload-frame">Повторить</button></div>`;
    frame.el = null; frame.ready = false;
  };
  const start = (retry) => framePage(file)
    .then((html) => {
      if (!el.isConnected || frame.el !== el) return;
      el.srcdoc = frameDoc(html, file, cfg);
      /* Если документ не отозвался за 8 секунд — один повтор со свежей загрузкой, затем кнопка «Повторить». */
      setTimeout(() => {
        if (!el.isConnected || frame.el !== el || frame.ready) return;
        if (retry) { framePages.delete(file); start(false); } else fail();
      }, 8000);
    })
    .catch(fail);
  start(true);
}
const send = (m) => { try { frame.el?.contentWindow?.postMessage(m, "*"); } catch (_) { /* рамка ещё не готова */ } };
/* Дверь, выбранная в каталоге кабинета, уходит в калькулятор дверей один раз — вместе с открытием расчёта:
   door — модель из карточки каталога («Рассчитать с этой дверью»), pick — дверь, выбранная в каталоге для проёма.
   catalog — есть ли у партнёра раздел «Каталог»: тогда дверь для проёма выбирают в нём, а не во встроенном списке. */
function sendOpen() {
  const s = S(), doors = s.cur === "doors", door = doors ? s.preDoor || "" : "", pick = doors ? s.pickRes || null : null, ask = doors && !!s.ask; s.preDoor = ""; s.pickRes = null; s.ask = false;
  send({ rcHubCmd: "open", calcId: s.cur, state: s.states[s.cur] || null, door, pick, ask, catalog: doors && !!cfg.catalog?.() }); viewport();
}
function viewport() {
  if (!frame.el || !frame.el.isConnected) return;
  const r = frame.el.getBoundingClientRect(), top = Math.max(0, -r.top);
  /* Окна калькулятора встают в видимую часть рамки и не уходят под панель итога. */
  const bar = root()?.querySelector(".ch-bar"), sticky = bar && bar.getClientRects().length && getComputedStyle(bar).position === "sticky";
  const low = window.innerHeight - (window.innerWidth <= 680 ? 76 : 0);
  const floor = sticky ? Math.min(low, bar.getBoundingClientRect().top - 8) : low;
  const h = Math.min(floor, r.bottom) - Math.max(0, r.top);
  send({ rcHubCmd: "viewport", top, h });
}
/* Калькулятор дверей на широком экране занимает ровно одно окно: раздел считает свободную высоту под своей лентой
   и сообщает её мастеру, а страница встаёт так, чтобы расчёт был виден целиком. На узком экране мастер идёт обычной лентой вниз. */
const FIT_MIN = 420, FIT_MAX = 760, FIT_GAP = 12, FIT_W = 840; /* FIT_W — ширина окна расчёта, с которой мастер встаёт в три колонки */
function fitH() {
  const s = S(), r = root();
  if (!r || !frame.el || !frame.el.isConnected || frame.app !== "doors" || s.cur !== "doors" || s.tab !== "calc" || s.view !== "client" || frame.el.clientWidth < FIT_W) return 0;
  const top = frame.el.getBoundingClientRect().top - r.getBoundingClientRect().top;
  const bar = part("bar"), bh = bar && !bar.hidden ? bar.getBoundingClientRect().height + FIT_GAP : 0;
  const h = Math.floor(window.innerHeight - top - bh - 2 * FIT_GAP);
  return h >= FIT_MIN ? Math.min(h, FIT_MAX) : 0; /* выше FIT_MAX мастеру места не нужно: на высоком экране он не растягивается пустотами */
}
function fit(force) {
  const r = root(); if (!r || (r.classList.contains("is-modal") && !force)) return; /* пока открыто окно калькулятора, высота не меняется */
  const h = fitH(), was = frame.fit;
  if (h === was && !force) return;
  frame.fit = h; r.classList.toggle("is-fit", !!h);
  if (frame.el && frame.el.isConnected && frame.app === "doors") { send({ rcHubCmd: "fit", h }); if (h) frame.el.style.height = `${h}px`; }
  if (h && !was) toTop();
}
function toTop() { const r = root(); if (!r) return; const t = r.getBoundingClientRect().top; if (frame.fit ? Math.abs(t - FIT_GAP) > 1 : t < 0) r.scrollIntoView({ block: "start" }); }
function setCur(id, keepView) {
  const s = S(); s.cur = id; s.tab = "calc"; s.from = ""; if (!keepView) s.view = "client";
  if (id !== "index" && !s.recent.includes(id)) s.recent.push(id);
  paintAll(); loadFrame(); toTop();
}

/* ---------- журнал ---------- */
const sig = (sum) => `${Math.round(sum.total)}:${(sum.lines || []).length}:${(sum.works || []).length}`;
const buyLines = (s, id, sum) => (sum.lines || []).map((l) => { const c = s.costs[id]?.buy?.[l.k]; return { k: String(l.k), n: l.n, qty: l.qty, unit: l.unit || "шт", sel: "", est: c != null ? c : l.cost != null ? Math.round(l.cost) : Math.round((l.price || 0) * 0.65) }; });
function draft(s, id) {
  const sum = s.sums[id]; if (!sum) return;
  let j = s.journal.find((x) => x.id === s.drafts[id]);
  if (j && j.status !== "draft" && j.sig === sig(sum)) { j.state = s.states[id]; return; }
  if (!j || j.status !== "draft") { j = { id: `j${++s.seq}`, calcId: id, status: "draft", who: s.ctx?.client || "", doc: "", src: s.ctx?.src || "" }; s.journal.unshift(j); s.drafts[id] = j.id; }
  Object.assign(j, { title: sum.title || full(s, id), meta: sum.meta || "", total: sum.total, date: "сейчас", age: 0, state: s.states[id], sig: sig(sum) });
  if (j.by == null) j.by = mineBy();
  /* Позиции закупки запоминаются вместе с расчётом: по ним собирается сборная заявка продавцу. */
  j.lines = buyLines(s, id, sum);
}
function mark(s, status, who, doc) {
  const id = s.cur, sum = s.sums[id]; draft(s, id);
  const j = s.journal.find((x) => x.id === s.drafts[id]); if (!j) return;
  /* Заказ остаётся заказом: отправка КП или сохранение его не возвращают в просчёты. */
  if (O_ALL.includes(j.status)) return void Object.assign(j, { who: who || j.who, doc: doc || j.doc || "", sig: sig(sum) });
  Object.assign(j, { status, who: who || j.who, doc: doc || "", date: "сейчас", sig: sig(sum) });
}

/* ---------- коммерческое предложение из расчёта ---------- */
/* В поле «Клиент» вводят имя или телефон: в документ значение попадает в свою строку. */
const whoObj = (w) => (/^[+\d][\d\s()-]{5,}$/.test(w) ? { client: "", phone: w, address: "" } : { client: w, phone: "", address: "" });
const b64 = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
function offerPayload(s, who, doc) {
  const sum = sumOf(s), q = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const qs = (n) => String(q(n)).replace(".", ","), rows = (sum.lines || []).map((l) => [l.n, q(l.qty), Math.round(l.price || 0), l.unit || "шт"]);
  const works = (sum.works || []).filter((w) => w.sum != null);
  const svc = works.length ? { rows: works.map((w) => [w.n, `${qs(w.qty)}${w.unit ? " " + w.unit : ""}`, Math.round(w.price || 0), Math.round(w.sum || 0)]), total: works.reduce((t, w) => t + (w.sum || 0), 0), exec: {}, none: 0 } : null;
  /* Задание монтажникам: работы, объём и оплата монтажникам из вида «Монтажникам». Цен для клиента и товаров в нём нет. */
  if (doc === "task") return { doc: "task", by: "inst", generic: 1, goods: false, title: sum.title, meta: sum.meta || "", obj: whoObj(s.ctx?.client || sum.client || ""), to: who || "", toLogo: crewLogo(who), rows: [], svc: crewSvc(s, sum), rooms: sum.drawings || [], crewNote: sum.noteCrew || "", disc: 0, order: "" };
  /* Заявка продавцу: только позиции и количество, цен и работ в ней нет. */
  if (doc === "req") return { doc: "req", by: "inst", generic: 1, goods: rows.length > 0, title: sum.title, meta: sum.meta || "", obj: {}, to: who || "", toLogo: sellerLogo(who), rows: rows.map((r) => [r[0], r[1], null, r[3]]), svc: null, disc: 0, order: "" };
  return { doc: "kp", by: "inst", generic: 1, goods: rows.length > 0, title: sum.title, meta: [sum.meta, sum.days].filter(Boolean).join(" · "), obj: whoObj(who || s.ctx?.client || sum.client || ""), rows, svc, disc: 0, order: "" };
}
/* Работы для задания: объём и оплата монтажникам за единицу — те же числа, что в таблице вида «Монтажникам». */
function crewSvc(s, sum, labels = {}) {
  const q = (n) => String(Math.round((Number(n) || 0) * 100) / 100).replace(".", ","), works = sum.works || [];
  return { rows: works.map((w) => { const c = costOf(s, "crew", w); return [w.n, labels[w.n] || `${q(w.qty)}${w.unit ? " " + w.unit : ""}`, Math.round(c), Math.round(w.qty * c)]; }), total: money(s, sum).crew, exec: { pay: money(s, sum).crew }, none: 0 };
}
/* Двери собирают КП сами (проёмы, товары, услуги): кабинет просит у калькулятора готовую ссылку на документ. */
function doorsOfferHref(doc) {
  return new Promise((ok) => {
    const done = (v) => { window.removeEventListener("message", on); clearTimeout(t); ok(v); };
    const on = (e) => { const m = e.data; if (m && m.rcHub === 1 && m.type === "offer" && frame.el && e.source === frame.el.contentWindow) done(m.href); };
    const t = setTimeout(() => done(null), 2500);
    window.addEventListener("message", on); send({ rcHubCmd: "offer", doc: doc || "kp" });
  });
}
async function openOffer(s, who, doc = "kp") {
  if (!sumOf(s)) return false;
  const req = doc === "req", task = doc === "task";
  let href;
  if (s.cur === "doors") { const h = await doorsOfferHref(task ? "sheet" : doc); if (h) href = new URL(h, new URL("../door-calc/wizard.html", window.location.href)).href; }
  if (!href) href = new URL(`../door-calc/offer.html#${b64(offerPayload(s, who, doc))}`, window.location.href).href;
  href = href.replace(/(offer|sheet)\.html(\?[^#]*)?#/, "offer.html?edit=1#");
  if (task && s.cur === "doors") { /* двери дают проёмы, комплектацию и подписи объёма; оплата монтажникам — из вида «Монтажникам» */
    const [head, hash] = href.split("#"), d = JSON.parse(decodeURIComponent(escape(atob(hash)))), sum = sumOf(s);
    const labels = Object.fromEntries((d.svc?.rows || []).map((r) => [r[0], r[1]]));
    Object.assign(d, { doc: "task", goods: false, rows: [], to: who || "", toLogo: crewLogo(who), svc: crewSvc(s, sum, labels) });
    const o = d.obj || {}; if (!o.client && !o.phone) d.obj = { ...o, ...whoObj(s.ctx?.client || sum.client || ""), address: o.address || "" };
    href = `${head}#${b64(d)}`;
  }
  if (who && s.cur === "doors" && !task) { /* двери собирают документ сами: клиента из окна «Клиенту» дописываем, если мастер его не указал */
    const [head, hash] = href.split("#"), d = JSON.parse(decodeURIComponent(escape(atob(hash)))), o = d.obj || {};
    if (req) { d.to = who; d.toLogo = sellerLogo(who); href = `${head}#${b64(d)}`; }
    else if (!o.client && !o.phone) { d.obj = { ...o, ...whoObj(who), address: o.address || "" }; href = `${head}#${b64(d)}`; }
  }
  { /* QR-код в документе ведёт на его страницу по ссылке: та же ссылка, что копирует кнопка «Скопировать ссылку» */
    const [head, hash] = href.split("#"), d = JSON.parse(decodeURIComponent(escape(atob(hash))));
    d.link = docLink(s, doc); href = `${head}#${b64(d)}`;
  }
  if (!window.rcDocView) return false;
  window.rcDocView.open(href, task ? "Задание монтажникам" : req ? "Заявка продавцу" : "Коммерческое предложение");
  return true;
}

/* ---------- диалоги трёх кнопок ---------- */
/* Продавцы, которые работают в RemCard (демо): имя подставляется в поле одним нажатием, логотип уходит в бланк заявки.
   Знаки условные, не настоящие логотипы. Продавец без логотипа и вписанный от руки получает плитку с инициалами. */
const svgLogo = (bg, body) => `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="${bg}"/>${body}</svg>`)}`;
const RC_SELLERS = [
  { name: "Двери Юг", logo: svgLogo("#2f5d50", '<rect x="16" y="10" width="16" height="28" rx="1.5" fill="none" stroke="#fff" stroke-width="3"/><circle cx="27.5" cy="25" r="1.8" fill="#fff"/>') },
  { name: "СтройДвор", logo: svgLogo("#24406b", '<path d="M10 26l14-12 14 12" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 25v12h18V25" fill="none" stroke="#fff" stroke-width="3.2" stroke-linejoin="round"/>') },
  { name: "Тандор", logo: "" },
];
/* Монтажники, которые работают в RemCard (демо): бригада со своим знаком и мастера без логотипа. */
const RC_CREWS = [
  { name: "Монтаж-Юг", logo: svgLogo("#8a5a12", '<path d="M14 34l12-12" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path d="M24 14h10v6H24z" fill="#fff"/><path d="M29 20v4" stroke="#fff" stroke-width="3.4"/>') },
  { name: "Руслан Гаджиев", logo: "" },
  { name: "Бригада Ильина", logo: "" },
];
const crewLogo = (who) => RC_CREWS.find((x) => x.name.toLowerCase() === String(who || "").trim().toLowerCase())?.logo || "";
const sellerLogo = (who) => RC_SELLERS.find((x) => x.name.toLowerCase() === String(who || "").trim().toLowerCase())?.logo || "";
const initials2 = (n) => { const w = String(n || "?").trim().split(/\s+/); return ((w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)) || "?").toUpperCase(); };
const linkOf = (s) => `remcard.ru/r/${(s.cur + "x").slice(0, 3)}${s.seq}k7`;
/* Ссылка на документ: КП — как есть, заявка продавцу — с «z», задание монтажникам — с «m». */
const docLink = (s, doc) => linkOf(s) + (doc === "req" ? "z" : doc === "task" ? "m" : "");
/* Одно окно отправки для трёх получателей: клиенту уходит КП, продавцу — заявка (позиции и количество, без цен),
   монтажникам — задание (работы, объём и их оплата, без цен для клиента). */
function clientDialog(s, mode) {
  const seller = mode === true || mode === "seller", crew = mode === "crew", to = seller || crew;
  const sum = sumOf(s), n = (sum.lines || []).length, list = seller ? RC_SELLERS : RC_CREWS;
  return `<div class="stack ch-dialog" data-testid="${seller ? "ch-dialog-seller" : crew ? "ch-dialog-crew" : "ch-dialog-client"}"><p class="ch-dsum"><strong>${esc(sum.title)}</strong> · ${seller ? `позиций: ${n}` : crew ? `работ: ${(sum.works || []).length}` : rub(sum.total)}</p>
    <label class="or-f"><span>${seller ? "Продавец" : crew ? "Исполнитель" : "Клиент"}</span><input data-ch-field="who" value="${esc(seller ? s.reqs[s.cur] || "" : crew ? s.tasks?.[s.cur] || "" : s.ctx?.client || sum.client || "")}" placeholder="${seller ? "Магазин или компания" : crew ? "Мастер или бригада" : "Имя или телефон"}"></label>
    ${to ? `<div class="ch-rcs" data-testid="${seller ? "ch-rc-sellers" : "ch-rc-crews"}"><small>${seller ? "Продавцы в RemCard" : "Монтажники в RemCard"}</small><div class="ch-rcs__row">${list.map((x, k) => `<button type="button" class="ch-chip ch-rcs__chip" data-ch-action="who-pick:${esc(x.name)}" data-testid="${seller ? "ch-rc-seller" : "ch-rc-crew"}-${k}">${x.logo ? `<img src="${x.logo}" alt="">` : `<i>${esc(initials2(x.name))}</i>`}<span>${esc(x.name)}</span></button>`).join("")}</div></div>` : ""}
    ${!to && sum.drawings?.length ? `<label class="ch-check"><input type="checkbox" data-ch-field="draw" checked><span>Приложить чертежи помещений · ${sum.drawings.length}</span></label>` : ""}
    <p class="ch-hint">${ic("lock")}<span>${seller ? "Продавец увидит позиции и количество. Цены и прибыль остаются у вас." : crew ? "Монтажник увидит работы, объём и свою оплату. Цены для клиента и прибыль остаются у вас." : "Клиент увидит только смету. Закупка и прибыль остаются у вас."}</span></p>
    <div class="ch-dfoot">${crew ? `<button type="button" class="btn primary" data-ch-action="crew-doc" data-testid="ch-task-view">${ic("file-text")}<span>Открыть задание</span></button>` : `<button type="button" class="btn" data-ch-action="${seller ? "seller-doc" : "client-kp"}" data-testid="${seller ? "ch-req-view" : "ch-offer-view"}">${ic("file-text")}<span>${seller ? "Открыть заявку" : "Открыть КП"}</span></button><button type="button" class="btn primary" data-ch-action="${seller ? "seller-link" : "client-link"}" data-testid="${seller ? "ch-seller-ok" : "ch-client-ok"}">${ic("copy")}<span>Скопировать ссылку</span></button>`}</div></div>`;
}
/* Что скрыто в заявке: выбор делают кнопками «Скрыть» в просмотре документа (door-calc/offer.js), страница продавца по ссылке показывает то же. */
const reqHide = () => ({ ...(window.__rcReqHide || {}) });
/* Заявка продавцу попадает в «Закупки»: одна заявка на расчёт и продавца, повторная отправка её обновляет. */
function saveBuy(s, who, sent) {
  const id = s.cur, sum = s.sums[id]; if (!sum) return;
  draft(s, id);
  const jid = s.drafts[id], j = s.journal.find((x) => x.id === jid);
  if (j && !j.who && sum.client) j.who = sum.client;
  let b = s.buys.find((x) => x.jid === jid && x.seller === who && !["received", "off"].includes(x.status));
  if (!b) { b = { id: `b${++s.buySeq}`, calcId: id, jid, seller: who, status: "draft" }; s.buys.unshift(b); }
  if (!b.ans) Object.assign(b, { title: sum.title || full(s, id), n: (sum.lines || []).length, total: money(s, sum).buy, date: "сейчас",
    lines: (sum.lines || []).map((l) => ({ k: String(l.k), n: l.n, qty: l.qty, unit: l.unit || "шт", est: costOf(s, "buy", l) })) });
  if (sent && b.status === "draft") { b.status = "sent"; b.hide = reqHide(); }
}
/* ---------- заявка продавцу: карточка у покупателя и страница продавца по ссылке ---------- */
const buyWho = (s, b) => { if ((b.jids || []).length > 1) { const js = b.jids.map((id) => s.journal.find((x) => x.id === id)).filter(Boolean); return js.every((j) => j.no) ? `заказы ${js.map((j) => `№ ${j.no}`).join(", ")}` : `расчётов: ${js.length}`; }
  const j = s.journal.find((x) => x.id === (b.jid || (b.jids || [])[0])); return j ? (j.no ? `заказ № ${j.no}${j.who ? ` · ${j.who}` : ""}` : j.who || "") : ""; };
const buyMiss = (b) => (b.ans ? (b.lines || []).filter((l) => b.ans.av[l.k] === "no").length : 0);
/* Таблица позиций. Без ответа — название и количество; с ответом — цена продавца, наличие и сумма. */
function buyTable(b, s) {
  const a = b.ans, lines = b.lines || [], split = s && (b.jids || []).length > 1; /* s передаёт только покупатель: продавец разбивку по заказам не видит */
  return `<section class="ch-bt ${a ? "" : "ch-bt--q"}" data-testid="ch-bt"><div class="ch-bt-r ch-bt-h"><span>Позиция</span><span>Кол-во</span>${a ? "<span>Цена</span><span>Наличие</span><span>Сумма</span>" : ""}</div>
    ${lines.map((l) => { const no = a && a.av[l.k] === "no"; return `<div class="ch-bt-r ${no ? "is-no" : ""}"><strong>${esc(l.n)}${split && l.parts?.length ? `<small class="cd-parts">${esc(partsText(s, l))}</small>` : ""}</strong><span>${qty(l.qty)} ${esc(l.unit)}</span>${a ? `<span>${no ? "—" : rub(a.prices[l.k] || 0)}</span><span>${B_AV[a.av[l.k]] || ""}</span><b>${no ? "—" : rub(l.qty * (a.prices[l.k] || 0))}</b>` : ""}</div>`; }).join("")}
    ${a ? `<div class="ch-bt-f"><span>Итого</span><strong data-testid="ch-bt-total">${rub(ansTotal(b))}</strong></div>` : ""}</section>`;
}
/* Карточка заявки у покупателя: что ответил продавец и одно следующее действие. */
function buyCard(s, b) {
  const [label, tone] = B_ST[b.status], a = b.ans, miss = buyMiss(b);
  const main = b.status === "draft" ? dealBtn("b-send", b.id, `${ic("send")}<span>Отправить</span>`, "primary") : b.status === "invoiced" ? dealBtn("b-next", b.id, `${ic("check")}<span>Оплачена</span>`, "primary") : b.status === "shipped" ? dealBtn("b-next", b.id, `${ic("check")}<span>Получена</span>`, "primary") : "";
  const wait = { sent: "Ждём ответ продавца по ссылке: цены, наличие и счёт.", paid: "Оплата отмечена. Ждём отгрузку от продавца.", invoiced: "Оплатите по счёту продавца и отметьте оплату.", shipped: "Продавец отгрузил товар. Отметьте получение." }[b.status];
  return `<div class="stack ch-dialog ch-bc" data-ch-embed data-testid="ch-dialog-buy" data-buy-status="${b.status}"><p class="ch-dsum"><span class="pill ${tone}">${label}</span> <strong>${esc(b.title)}</strong>${[buyWho(s, b), b.date].filter(Boolean).map((x) => ` · ${esc(x)}`).join("")}</p>
    ${buyTable(b, s)}
    ${a ? `<div class="ch-bmeta"><span>Срок поставки: <b>${esc(a.term || "не указан")}</b></span>${miss ? `<span class="ch-bwarn">Нет в наличии: ${miss}</span>` : ""}<button type="button" class="ch-link" data-ch-action="b-inv:${b.id}" data-testid="ch-b-inv">${ic("file-text")} ${esc(a.invoice)}</button></div>` : ""}
    ${wait ? `<p class="ch-hint">${ic("info")}<span>${wait}</span></p>` : ""}
    <div class="ch-dfoot">${b.status === "draft" || b.status === "off" ? "" : `<button type="button" class="ch-link" data-ch-action="sv-open:${b.id}" data-testid="ch-sv-open">Как видит продавец (демо)</button>`}${["sent", "invoiced", "paid"].includes(b.status) ? `<button type="button" class="btn" data-ch-action="b-link:${b.id}" data-testid="ch-b-link">${ic("copy")}<span>Скопировать ссылку</span></button>` : ""}${b.calcId ? `<button type="button" class="btn" data-ch-action="b-open:${b.id}" data-testid="ch-b-calc">${ic("calculator")}<span>Открыть расчёт</span></button>` : `<button type="button" class="btn" data-ch-action="b-doc:${b.id}" data-testid="ch-b-doc">${ic("file-text")}<span>Открыть заявку</span></button>`}${main}</div></div>`;
}
/* Страница продавца по ссылке из заявки (в прототипе — окно поверх кабинета). Продавцу не нужен вход: он ставит цену и наличие
   по каждой позиции, срок, прикладывает счёт и отправляет ответ. После оплаты на той же странице отмечает отгрузку. */
function sellerView(s, b) {
  const lines = b.lines || [], head = `<p class="ch-hint" data-testid="ch-sv-note">${ic("eye")}<span>Так заявку видит продавец по ссылке, вход не нужен.${b.status === "sent" ? " Демо: цены подставлены для примера." : ""}</span></p>
    <p class="ch-dsum"><strong>${esc(b.title)}</strong> · ${posWord(lines.length)}${b.seller ? ` · для: ${esc(b.seller)}` : ""}</p>`;
  if (b.status !== "sent") { const st = { invoiced: "Ответ отправлен. Ждём оплату от покупателя.", paid: "Покупатель отметил оплату. Отгрузите товар и отметьте отгрузку.", shipped: "Отгрузка отмечена. Ждём, когда покупатель получит товар.", received: "Покупатель получил товар.", off: "Покупатель отменил заявку." }[b.status];
    return `<div class="stack ch-dialog ch-sv" data-ch-embed data-testid="ch-dialog-sv" data-buy-status="${b.status}">${head}${buyTable(b)}
      ${b.ans ? `<div class="ch-bmeta"><span>Срок поставки: <b>${esc(b.ans.term || "не указан")}</b></span><span>${ic("file-text")} ${esc(b.ans.invoice)}</span></div>` : ""}
      <p class="ch-hint">${ic("info")}<span data-testid="ch-sv-state">${st}</span></p>
      ${b.status === "paid" ? `<div class="ch-dfoot"><button type="button" class="btn primary" data-ch-action="sv-ship:${b.id}" data-testid="ch-sv-ship">${ic("truck")}<span>Отгружено</span></button></div>` : ""}</div>`; }
  return `<div class="stack ch-dialog ch-sv" data-ch-embed data-sv="${b.id}" data-testid="ch-dialog-sv" data-buy-status="sent">${head}
    <section class="ch-bt" data-testid="ch-sv-form"><div class="ch-bt-r ch-bt-h"><span>Позиция</span><span>Кол-во</span><span>Цена за ед.</span><span>Наличие</span><span>Сумма</span></div>
    ${lines.map((l) => `<div class="ch-bt-r" data-sv-row="${esc(l.k)}" data-sv-qty="${l.qty}"><strong>${esc(l.n)}</strong><span>${qty(l.qty)} ${esc(l.unit)}</span><label><input type="number" inputmode="decimal" min="0" step="10" value="${Math.round(l.est || 0)}" data-sv-price aria-label="Цена: ${esc(l.n)}"><i>₽</i></label><select data-sv-av aria-label="Наличие: ${esc(l.n)}">${Object.entries(B_AV).map(([id, t]) => `<option value="${id}">${t}</option>`).join("")}</select><b data-sv-sum>${rub(l.qty * Math.round(l.est || 0))}</b></div>`).join("")}
    <div class="ch-bt-f"><span>Итого</span><strong data-sv-total data-testid="ch-sv-total">${rub(lines.reduce((a, l) => a + l.qty * Math.round(l.est || 0), 0))}</strong></div></section>
    <label class="or-f"><span>Срок поставки</span><input data-ch-field="term" value="3–5 дней" placeholder="Например, 3–5 дней"></label>
    <div class="ch-dfoot"><button type="button" class="btn" data-ch-action="sv-attach:${b.id}" data-testid="ch-sv-attach">${ic("paperclip")}<span>Приложить счёт</span></button><button type="button" class="btn primary" data-ch-action="sv-send:${b.id}" data-testid="ch-sv-send" disabled>${ic("send")}<span>Отправить ответ</span></button></div></div>`;
}
/* Окно заявки шире обычного и открывается с начала: общий фокус на первой кнопке не прокручивает таблицу вниз. */
const wide = () => { const d = document.querySelector("#role-dialog"); if (d) { d.classList.add("ch-wide"); d.scrollTop = 0; } };
/* Пересчёт суммы на странице продавца при вводе цены и выборе наличия. */
function svRecalc() {
  const w = document.querySelector("#role-dialog [data-sv]"); if (!w) return;
  let t = 0;
  w.querySelectorAll("[data-sv-row]").forEach((r) => { const no = r.querySelector("[data-sv-av]").value === "no", v = no ? 0 : Number(r.dataset.svQty) * Math.max(0, Number(r.querySelector("[data-sv-price]").value) || 0);
    t += v; r.querySelector("[data-sv-sum]").textContent = no ? "—" : rub(v); r.classList.toggle("is-no", no); r.querySelector("[data-sv-price]").disabled = no; });
  w.querySelector("[data-sv-total]").textContent = rub(t);
}
/* «В просчёты»: клиент известен из расчёта — сохраняется сразу; иначе одно поле «Клиент». */
function quoteDialog(s) {
  const sum = sumOf(s);
  return `<div class="stack ch-dialog" data-testid="ch-dialog-quote"><p class="ch-dsum"><strong>${esc(sum.title)}</strong> · ${rub(sum.total)}</p>
    <label class="or-f"><span>Клиент</span><input data-ch-field="who" value="" placeholder="Имя или телефон"></label>
    <p class="ch-hint">${ic("info")}<span>Сохранится во вкладке «Просчёты» этого раздела.</span></p>
    <div class="ch-dfoot"><button type="button" class="btn primary" data-ch-action="quote-ok" data-testid="ch-quote-ok">${ic("clipboard-list")}<span>Сохранить</span></button></div></div>`;
}
function saveQuote(s, who) {
  mark(s, "quote", who, "");
  cfg.closeDialog?.();
  const j = s.journal.find((x) => x.id === s.drafts[s.cur]);
  if (j && O_ALL.includes(j.status)) return goTab("orders", `Этот расчёт уже в заказе № ${j.no}`);
  goTab("quotes", "Расчёт сохранён в «Просчёты»");
}
function peerDialog(s) {
  const sum = sumOf(s);
  return `<div class="stack ch-dialog" data-testid="ch-dialog-peer"><p class="ch-dsum"><strong>${esc(sum.title)}</strong> · ${rub(sum.total)}</p>
    <p class="small">Коллега откроет копию расчёта в своём кабинете и сможет менять её. Ваш расчёт не изменится.</p>
    <label class="ch-check"><input type="checkbox" data-ch-field="prices" checked><span>Показать цены для клиента</span></label>
    <p class="ch-hint">${ic("lock")}<span>Позиции и количество передаются всегда. Закупка и прибыль — никогда.</span></p>
    <label class="or-f"><span>Ссылка для коллеги</span><input readonly value="${linkOf(s)}" data-ch-field="link"></label>
    <div class="ch-dfoot"><button type="button" class="ch-link" data-ch-action="peer-look" data-testid="ch-peer-look">Посмотреть глазами коллеги</button><button type="button" class="btn primary" data-ch-action="peer-ok" data-testid="ch-peer-ok">${ic("copy")}<span>Скопировать ссылку</span></button></div></div>`;
}
function projectDialog(s) {
  const sum = sumOf(s), list = cfg.projects(), own = cfg.stageFor(s.cur);
  if (!list.length) return `<div class="stack ch-dialog"><p class="small">Проектов пока нет. Создайте проект в разделе «Проекты» — расчёт можно будет добавить в его этап.</p></div>`;
  const p = list[0];
  return `<div class="stack ch-dialog" data-testid="ch-dialog-project"><p class="ch-dsum"><strong>${esc(sum.title)}</strong> · ${rub(sum.total)}</p>
    <label class="or-f"><span>Проект</span><select data-ch-field="route">${list.map((r) => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join("")}</select></label>
    <fieldset class="ch-steps" data-ch-field="stage" data-testid="ch-steps">${stageBlock(p, own, sum)}</fieldset>
    <p class="small">Дальше — как обычно: предложение клиенту, «План и факт», деньги.</p>
    <div class="ch-dfoot"><button type="button" class="btn primary" data-ch-action="project-ok" data-testid="ch-project-ok">${ic("folder-plus")}<span>Добавить в проект</span></button></div></div>`;
}
/* Этап в окне «В проект» — раскрывающееся поле: в закрытом виде видно выбранный этап и метку «Этап расчёта»,
   по нажатию открывается список этапов проекта. own — { id, name, work } или null («Весь ремонт»).
   Если этапа расчёта в проекте нет, ничего не выбрано и список открыт — партнёр выбирает сам. */
const stageMark = (own) => `<span class="ch-step-own" title="Работа «${esc(own.work)}»">Этап расчёта</span>`;
const stageCur = (p, own, id) => { const x = p.stages.find((y) => y.id === id);
  return `${x ? `<span class="ch-step-ico">${ic(x.icon)}</span><span class="ch-step-text"><span class="ch-step-name">${esc(x.name)}</span>${own && x.id === own.id ? stageMark(own) : ""}</span>` : `<span class="ch-step-text"><span class="ch-step-name ch-step-none">Выберите этап</span></span>`}<span class="ch-step-more">${ic("chevron-down")}</span>`; };
/* Строка под полем: появляется, только когда выбранный этап — не этап расчёта. */
const stageNote = (p, own, id) => { const t = !own ? "Расчёт на несколько этапов" : !p.stages.some((x) => x.id === own.id) ? `В проекте нет этапа «${esc(own.name)}»` : id !== own.id ? `Этап расчёта — «${esc(own.name)}»` : "";
  return t ? `${ic("info")}<span>${t}</span>` : ""; };
const stageList = (p, own) => { const has = own && p.stages.some((x) => x.id === own.id), cur = has ? own.id : "";
  return `<legend>Этап</legend><details class="ch-steps-box" ${cur ? "" : "open"}>
    <summary class="ch-step" data-ch-field="stage-cur" data-testid="ch-stage-cur">${stageCur(p, own, cur)}</summary>
    <div class="ch-steps-list">${p.stages.map((x) => `<label class="ch-step${x.id === cur ? " is-own" : ""}" data-testid="ch-step-${esc(x.id)}"><input type="radio" name="ch-stage" value="${esc(x.id)}" ${x.id === cur ? "checked" : ""}><span class="ch-step-ico">${ic(x.icon)}</span><span class="ch-step-text"><span class="ch-step-name">${esc(x.name)}</span>${x.id === cur ? stageMark(own) : ""}</span><span class="ch-step-ok">${ic("check")}</span></label>`).join("")}</div></details>
    <p class="ch-hint" data-ch-field="stage-note" data-testid="ch-stage-hint" ${stageNote(p, own, cur) ? "" : "hidden"}>${stageNote(p, own, cur)}</p>`; };
/* «Весь ремонт»: все этапы расчёта списком с суммой; этапа нет в проекте — метка «Добавится». */
const allRows = (sum) => [...new Set([...(sum.lines || []), ...(sum.works || [])].map((l) => String(l.k || "").replace(/^x?[mw]_/, "")))].map((id) => { const i = cfg.stageInfo?.(id); if (!i) return null;
  const t = [...(sum.lines || []), ...(sum.works || [])].filter((l) => String(l.k || "").endsWith("_" + id)).reduce((a, l) => a + (Number(l.sum) || 0), 0); return { ...i, total: t }; }).filter((x) => x && x.total > 0);
const allList = (p, sum) => { const rows = allRows(sum), miss = rows.filter((x) => !p.stages.some((y) => y.id === x.id)).length;
  return `<legend>Этапы расчёта</legend><div class="ch-steps-list" data-testid="ch-steps-all">${rows.map((x) => { const add = !p.stages.some((y) => y.id === x.id);
    return `<div class="ch-step ch-step--row${add ? " is-add" : ""}" data-testid="ch-step-${esc(x.id)}"><span class="ch-step-ico">${ic(x.icon)}</span><span class="ch-step-text"><span class="ch-step-name">${esc(x.name)}</span>${add ? `<span class="ch-step-own">Добавится</span>` : ""}</span><span class="ch-step-sum">${rub(x.total)}</span></div>`; }).join("")}</div>
    <p class="ch-hint" data-testid="ch-stage-hint">${ic("info")}<span>${miss ? `Этапов не хватает в проекте: ${miss}. Они добавятся сами.` : "Каждый этап получит свою часть расчёта."}</span></p>`; };
const stageBlock = (p, own, sum) => (sum?.calcId === "all" ? allList(p, sum) : stageList(p, own));
const stageValue = () => document.querySelector('#role-dialog input[name="ch-stage"]:checked')?.value || "";
const stageReady = () => { const b = document.querySelector('#role-dialog [data-ch-action="project-ok"]'); if (b) b.disabled = !stageValue() && !document.querySelector('#role-dialog [data-testid="ch-steps-all"]'); };
const field = (n) => document.querySelector(`#role-dialog [data-ch-field="${n}"]`);
const copyText = (t) => { try { navigator.clipboard?.writeText(t)?.catch?.(() => {}); } catch (_) { /* буфер недоступен в макете */ } };

function place(s) {
  const sum = sumOf(s), c = s.ctx; if (!sum) return;
  const back = c && c.kind !== "copy" ? c : null, t = cfg.target();
  if (back?.jid) return orderAttach(s, back);
  if (!back && t === "project") return cfg.openDialog("В проект", projectDialog(s)), paint(), stageReady();
  const how = back || { kind: "quote" };
  mark(s, how.kind === "route" || how.kind === "stage" ? "project" : "order", how.name || how.client || sum.client || "", "");
  s.ctx = null;
  cfg.place(how, sum);
}

/* ---------- журнал вне раздела ---------- */
/* Раздел «Клиенты» → «Заказы» в общем кабинете магазина (lead-desk.js): та же лента «Мои расчёты» с теми же действиями.
   Расчёт открывается в калькуляторе, оттуда уходит клиенту (КП) или коллеге. Примеры журнала в пустом кабинете не показываются. */
const SEED_JOURNAL = new Set(["j1", "j2", "j3", "jq2", "jo2", "jo1", "jd1", "jo3", "jo4", "jq1", "jq0", "jqx"]);
const stateOf = (key) => { const was = cfg; cfg = { ...(cfg || {}), key: () => key }; const s = S(); cfg = was; return s; };
const journalOf = (key, empty) => stateOf(key).journal.filter((j) => !(empty && SEED_JOURNAL.has(j.id)));
export const calcJournalCount = (key, empty) => journalOf(key, empty).filter((j) => j.calcId).length;
/* Кнопка «Калькулятор» в других разделах (lead-desk.js): та же лента «Мои», что в разделе — закреплённые, недавние и расчёты по профилю партнёра. */
export function calcHubPicks(key, defaults = []) {
  const was = cfg; cfg = { ...(cfg || {}), key: () => key, defaults: () => defaults };
  const s = S(), list = mine(s).map((id) => ({ id, title: full(s, id) }));
  cfg = was;
  return list;
}
const dealBtn = (act, id, label, cls = "") => `<button type="button" class="btn ${cls}" data-ch-action="${act}:${id}" data-testid="ch-${act}-${id}">${label}</button>`;
const dealsOf = (key, empty, set) => live(journalOf(key, empty)).filter((j) => set.includes(j.status));
export const calcDealsCount = (key, empty) => ({ quotes: dealsOf(key, empty, Q_OPEN).length, orders: dealsOf(key, empty, ["order"]).length });
const buysOf = (key, empty) => stateOf(key).buys.filter((b) => !(empty && SEED_BUY_IDS.has(b.id)));
export const calcBuysCount = (key, empty) => live(buysOf(key, empty)).filter((b) => B_OPEN.includes(b.status)).length;
export const calcTasksCount = (key, empty) => live(stateOf(key).tasksList.filter((t) => !(empty && SEED_TASK_IDS.has(t.id)))).filter((t) => t.status !== "done").length;
export function renderCalcJournal(key, { empty = false } = {}) {
  return `<div class="ch ch--embed" data-ch-embed data-testid="calc-journal-embed">${journalHtml(stateOf(key), journalOf(key, empty))}</div>`;
}

/* ---------- списки раздела: просчёты, заказы, закупки, задания, сводка (29.12.2026) ---------- */
/* У магазина и компании всё, что получается из расчёта, живёт в «Калькуляторе»: просчёты, заказы, закупки (заявки продавцам),
   задания монтажникам и сводка. В «Клиентах» остаются обращения и «У партнёров». Общие правила списков:
   — строки выбирают галочками и меняют разом: состояние, ответственный, скачать, в архив, удалить;
   — архив — работа закончена, запись остаётся и считается в сводке; корзина — удалено, хранится 30 дней и восстанавливается;
   — удалить может владелец и сотрудник с правом «Удаление»; без права — только архив;
   — заявку продавцу и задание монтажникам делают из расчёта, из нескольких заказов сразу или с нуля. */
const DESK_TABS = ["quotes", "orders", "buys", "tasks", "stats"];
const TRASH_DAYS = 30;
const T_ST = { new: ["Не назначено", "accent"], work: ["В работе", "good"], done: ["Выполнено", ""] };
const SRC = { site: "Сайт", master: "Мастер", cert: "Сертификат", manual: "Вручную", none: "Без обращения" };
const PERIODS = [["all", "Всё время"], ["0", "Сегодня"], ["7", "7 дней"], ["30", "30 дней"]];
const STAFF = ["Мария Орлова", "Сергей Петров"];
const CATALOG_PICK = ["Полотно Шторм-2, Белый · 2000×800", "Коробка, Белый · телескопический погонаж", "Наличник, Белый", "Ручка FLAT TDAL 301-01", "Петля врезная TD100-4S", "Плинтус МДФ 80 мм, белый"];
const WORK_PICK = ["Установка двери с коробкой", "Установка доборов", "Врезка ручки и защёлки", "Замер проёма", "Монтаж полотна", "Демонтаж двери с коробкой"];
const plural3 = (n, a, b, c) => { const x = Math.abs(n) % 100, y = x % 10; return x > 10 && x < 20 ? c : y === 1 ? a : y >= 2 && y <= 4 ? b : c; };
const meName = () => String(cfg.me?.() || "Владелец").replace(/\s*·\s*демо$/i, "");
/* Кто создал запись: у владельца — пусто, у сотрудника — его имя. */
const mineBy = () => (cfg.employee?.() ? meName() : "");
const ownerLabel = () => (cfg.employee?.() ? "Владелец" : "Вы");
const deskOn = () => !!(cfg?.quotes?.() || cfg?.buys?.());
const deskTabs = () => [...(cfg.quotes?.() ? ["quotes", "orders"] : []), ...(cfg.buys?.() ? ["buys", "tasks", "stats"] : [])];
const canDelete = () => !!cfg.canDelete?.();
const canManage = (tab) => (tab === "quotes" || tab === "orders" ? cfg.manage?.() !== false : true);
const lifeOf = (x) => (x.del != null ? "trash" : x.arch ? "arch" : "active");
const live = (list) => list.filter((x) => lifeOf(x) === "active");
const kept = (list) => list.filter((x) => lifeOf(x) !== "trash");
const inPer = (x, p) => p === "all" || !p || (x.age || 0) <= Number(p);
const refresh = () => (root() ? paintAll() : cfg.refresh?.());
function openCalc() { if (!root()) return cfg.go(); paintAll(); loadFrame(); return toTop(); }
function goTab(tab, msg) {
  const s = S(); s.tab = deskTabs().includes(tab) ? tab : "calc"; s.from = "";
  if (s.tab !== "calc") { s.dBucket[s.tab] = "active"; s.dSel[s.tab] = []; }
  if (root()) { paintAll(); if (s.tab === "calc") loadFrame(); toTop(); } else cfg.go();
  if (msg) cfg.notify(msg);
  return null;
}
const jAll = (s) => hubJournal(s);
const bAll = (s) => (cfg.empty?.() ? s.buys.filter((b) => !SEED_BUY_IDS.has(b.id)) : s.buys);
const tAll = (s) => (cfg.empty?.() ? s.tasksList.filter((t) => !SEED_TASK_IDS.has(t.id)) : s.tasksList);
const deskAll = (s, tab) => (tab === "quotes" ? jAll(s).filter((j) => Q_ALL.includes(j.status))
  : tab === "orders" ? jAll(s).filter((j) => O_ALL.includes(j.status)).sort((a, b) => (a.status === b.status ? (b.no || 0) - (a.no || 0) : a.status === "order" ? -1 : 1))
  : tab === "buys" ? bAll(s) : tAll(s));
function deskCounts(s) {
  return { quotes: live(deskAll(s, "quotes")).filter((j) => Q_OPEN.includes(j.status)).length, orders: live(deskAll(s, "orders")).filter((j) => j.status === "order").length,
    buys: live(bAll(s)).filter((b) => B_OPEN.includes(b.status)).length, tasks: live(tAll(s)).filter((t) => t.status !== "done").length };
}
/* Какие документы уже сделаны из расчёта: КП клиенту, заявка продавцу, задание монтажникам. */
const buyHas = (b, jid) => b.jid === jid || (b.jids || []).includes(jid);
const docsOf = (s, j) => ({ kp: !!j.doc || j.status === "client", buy: kept(bAll(s)).some((b) => b.status !== "off" && buyHas(b, j.id)), task: kept(tAll(s)).some((t) => t.jid === j.id) });
const docMarks = (s, j) => { const d = docsOf(s, j), m = [d.kp ? "КП" : "", d.buy ? "Заявка" : "", d.task ? "Задание" : ""].filter(Boolean); return m.length ? `<span class="cd-docs">${m.map((x) => `<i>${x}</i>`).join("")}</span>` : ""; };
const DOC_F = [["", "Все документы"], ["kp", "Есть КП"], ["!kp", "Нет КП"], ["buy", "Есть заявка продавцу"], ["!buy", "Нет заявки продавцу"], ["task", "Есть задание"], ["!task", "Нет задания"]];
const dealNo = (j) => (j.no ? `№ ${j.no}` : j.who || "просчёт");
const taskWho = (s, t) => { const j = t.jid ? s.journal.find((x) => x.id === t.jid) : null; return j ? (j.no ? `заказ № ${j.no}${j.who ? ` · ${j.who}` : ""}` : j.who || "") : t.who || ""; };
const F_KEY = { quotes: "qFilter", orders: "oFilter", buys: "bFilter", tasks: "tFilter" };
const F_ACT = { quotes: "qfilter", orders: "ofilter", buys: "bfilter", tasks: "tfilter" };
function stateChips(s, tab, list) {
  if (tab === "quotes") return [["open", "Открытые", (j) => Q_OPEN.includes(j.status)], ["lost", "Отказ", (j) => j.status === "lost"], ["all", "Все", () => true]];
  if (tab === "orders") return [["all", "Все", () => true], ["order", "В работе", (j) => j.status === "order"], ["done", "Выполнены", (j) => j.status === "done"]];
  if (tab === "tasks") return [["all", "Все", () => true], ...Object.keys(T_ST).map((id) => [id, T_ST[id][0], (t) => t.status === id])];
  return [["all", "Все", () => true], ...Object.keys(B_ST).filter((id) => list.some((b) => b.status === id)).map((id) => [id, B_ST[id][0], (b) => b.status === id])];
}
const sellerName = (b) => b.seller || "Продавец не указан";
function deskRowsOf(s, tab) {
  const bucket = s.dBucket[tab] || "active";
  let list = deskAll(s, tab).filter((x) => lifeOf(x) === bucket);
  if (bucket === "active") {
    if (tab === "buys" && s.bSeller) { const has = list.some((b) => sellerName(b) === s.bSeller); if (has) list = list.filter((b) => sellerName(b) === s.bSeller); }
    const chips = stateChips(s, tab, list), def = tab === "quotes" ? "open" : "all", f = chips.find((c) => c[0] === s[F_KEY[tab]]) || chips.find((c) => c[0] === def);
    list = list.filter(f[2]);
  }
  const q = String(s.dQ[tab] || "").trim().toLowerCase();
  if (q) list = list.filter((x) => (tab === "buys" ? [sellerName(x), x.title, buyWho(s, x)] : tab === "tasks" ? [x.crew, x.title, taskWho(s, x)] : [x.who, x.phone, x.what, x.title, x.meta, x.no ? `№ ${x.no}` : ""]).join(" ").toLowerCase().includes(q));
  const by = s.dBy[tab]; if (by && by !== "*") list = list.filter((x) => (x.by || "me") === by);
  list = list.filter((x) => inPer(x, s.dPer[tab] || "all"));
  const d = s.dDoc[tab]; if (d && (tab === "quotes" || tab === "orders")) list = list.filter((j) => { const has = docsOf(s, j)[d.replace("!", "")]; return d[0] === "!" ? !has : has; });
  return list;
}
function deskRow(s, tab, bucket, x, o) {
  const on = (s.dSel[tab] || []).includes(x.id), left = bucket === "trash" ? `в корзине ещё ${Math.max(1, TRASH_DAYS - (x.del || 0))} ${plural3(Math.max(1, TRASH_DAYS - (x.del || 0)), "день", "дня", "дней")}` : "";
  return `<div class="ch-deal cd-row${on ? " is-sel" : ""}" data-testid="${o.tid}" ${o.attr || ""}><label class="cd-check"><input type="checkbox" data-cd-sel="${esc(x.id)}" ${on ? "checked" : ""} aria-label="Выбрать: ${esc(o.title)}"></label>
    <button type="button" class="ch-row ch-deal-main" data-ch-action="${bucket === "trash" ? "noop" : o.act}" data-testid="${o.openTid}"><span class="ch-row-main"><strong>${esc(o.title)}</strong><small>${[...o.sub, x.by || "", left].filter(Boolean).map(esc).join(" · ")}${o.marks || ""}</small></span><span class="ch-row-side"><b>${o.sumText || rub(o.sum)}</b><span class="pill ${o.pill[1]}">${o.pill[0]}</span></span></button>
    ${bucket === "active" && o.acts ? `<div class="ch-deal-acts">${o.acts}</div>` : ""}</div>`;
}
function rowOf(s, tab, bucket, x) {
  if (tab === "buys") { const b = x;
    const acts = (b.status === "draft" ? dealBtn("b-send", b.id, "Отправить", "primary") : b.status === "sent" ? dealBtn("sv-open", b.id, "Ответ (демо)") : b.status === "invoiced" ? dealBtn("b-next", b.id, "Оплачена", "primary") : b.status === "paid" ? dealBtn("sv-open", b.id, "Отгрузка (демо)") : b.status === "shipped" ? dealBtn("b-next", b.id, "Получена", "primary") : b.status === "off" ? dealBtn("b-back", b.id, "Вернуть") : "")
      + (["draft", "sent", "invoiced"].includes(b.status) ? dealBtn("b-off", b.id, "Отменить") : "");
    return deskRow(s, tab, bucket, b, { tid: `ch-buy-${b.id}`, attr: `data-buy-status="${b.status}"`, act: `b-card:${b.id}`, openTid: `ch-buy-open-${b.id}`, title: sellerName(b), sub: [b.title, posWord(b.n), buyWho(s, b), buyMiss(b) ? `нет в наличии: ${buyMiss(b)}` : "", b.date], sum: b.total, pill: B_ST[b.status], acts }); }
  if (tab === "tasks") { const t = x;
    const acts = t.status === "new" ? dealBtn("t-assign", t.id, "Назначить", "primary") : t.status === "work" ? dealBtn("t-done", t.id, "Выполнено") : dealBtn("t-back", t.id, "Вернуть в работу");
    return deskRow(s, tab, bucket, t, { tid: `ch-task-${t.id}`, attr: `data-task-status="${t.status}"`, act: `t-card:${t.id}`, openTid: `ch-task-open-${t.id}`, title: t.crew || "Исполнитель не назначен", sub: [t.title, taskWho(s, t), `работ: ${(t.works || []).length}`, t.date], sum: t.total, pill: T_ST[t.status], acts }); }
  const j = x, manage = canManage(tab), [label, tone] = Q_ST[j.status] || STATUS[j.status];
  const acts = tab === "quotes" ? (j.status === "lost" ? dealBtn("q-back", j.id, "Вернуть") : `${manage ? dealBtn("q-order", j.id, "В заказ", "primary") : ""}${dealBtn("q-lost", j.id, "Отказ")}`) : !manage ? "" : j.status === "order" ? dealBtn("o-done", j.id, "Выполнен") : dealBtn("o-back", j.id, "Вернуть в работу");
  return deskRow(s, tab, bucket, j, { tid: `ch-deal-${j.id}`, attr: `data-deal-status="${j.status}"`, act: `jopen:${j.id}`, openTid: `ch-deal-open-${j.id}`, title: `${j.no ? `№ ${j.no} · ` : ""}${j.who || j.phone || "Клиент не указан"}`, sub: [j.what && j.what !== j.title ? j.what : "", j.title, j.meta, j.date], marks: docMarks(s, j), sum: j.total, sumText: noCalc(j) && !j.total ? "без суммы" : "", pill: [label, tone], acts });
}
/* Действия с выбранными строками. Набор зависит от вкладки и от того, где строки: в работе, в архиве или в корзине. */
const BULK_STATE = { quotes: [["order", "В заказ"], ["lost", "Отказ"], ["back", "Вернуть в работу"]], orders: [["done", "Выполнен"], ["order", "Вернуть в работу"]], buys: [["paid", "Оплачена"], ["received", "Получена"], ["off", "Отменить"], ["back", "Вернуть в работу"]], tasks: [["work", "В работе"], ["done", "Выполнено"]] };
function bulkHtml(s, tab, rows) {
  if (!rows.length) return "";
  const bucket = s.dBucket[tab] || "active", ids = new Set(rows.map((x) => x.id)), n = (s.dSel[tab] || []).filter((id) => ids.has(id)).length, manage = canManage(tab);
  const all = `<label class="cd-all"><input type="checkbox" data-cd-all ${n && n === rows.length ? "checked" : ""} data-testid="cd-all"><span data-testid="cd-count">${n ? `Выбрано: ${n}` : "Выбрать все"}</span></label>`;
  if (!n) return `<div class="cd-bulk" data-testid="cd-bulk">${all}</div>`;
  const sel = (kind, first, opts, tid) => `<select data-cd-bulk="${kind}" data-testid="${tid}" aria-label="${first}"><option value="">${first}</option>${opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("")}</select>`;
  const btn = (act, label, icon, cls = "") => `<button type="button" class="btn ${cls}" data-ch-action="${act}" data-testid="cd-${act}">${ic(icon)}<span>${label}</span></button>`;
  const dl = sel("dl", "Скачать", [["xls", "Список в Excel"], ["pdf", tab === "buys" ? "Заявки в PDF" : tab === "tasks" ? "Задания в PDF" : "КП в PDF"]], "cd-bulk-dl");
  const del = canDelete() ? btn("bulk-del", "Удалить", "trash-2") : "";
  const acts = bucket === "trash" ? `${btn("bulk-restore", "Восстановить", "rotate-ccw", "primary")}${canDelete() ? btn("bulk-purge", "Удалить навсегда", "trash-2") : ""}`
    : bucket === "arch" ? `${btn("bulk-unarch", "Вернуть из архива", "rotate-ccw", "primary")}${dl}${del}`
    : `${manage ? sel("state", "Состояние", BULK_STATE[tab], "cd-bulk-state") : ""}${manage ? sel("by", "Ответственный", [["me", ownerLabel()], ...STAFF.map((x) => [x, x])], "cd-bulk-by") : ""}${tab === "tasks" ? sel("crew", "Исполнитель", RC_CREWS.map((x) => [x.name, x.name]), "cd-bulk-crew") : ""}${dl}
      ${(tab === "quotes" || tab === "orders") && cfg.buys?.() ? btn("bulk-buy", "Заявка продавцу", "truck") : ""}${tab === "buys" ? btn("bulk-merge", "Объединить", "combine") : ""}${manage ? btn("bulk-arch", "В архив", "archive") : ""}${del}`;
  return `<div class="cd-bulk is-on" data-testid="cd-bulk"><div class="cd-bulk-head">${all}<button type="button" class="ch-link" data-ch-action="bulk-clear" data-testid="cd-bulk-clear">Сбросить</button></div><div class="cd-bulk-acts">${acts}</div></div>`;
}
function deskBody(s, tab) {
  const bucket = s.dBucket[tab] || "active", rows = deskRowsOf(s, tab);
  s.dSel[tab] = (s.dSel[tab] || []).filter((id) => rows.some((x) => x.id === id));
  const emptyText = bucket === "arch" ? "В архиве пусто. Сюда уходит то, с чем работа закончена." : bucket === "trash" ? "Корзина пуста." : "Здесь пусто.";
  const listTid = { quotes: "ch-quotes", orders: "ch-orders", buys: "ch-buys", tasks: "ch-tasks" }[tab];
  return `${bucket === "trash" ? `<p class="ch-hint" data-testid="cd-trash-note">${ic("info")}<span>Удалённое хранится ${TRASH_DAYS} дней, потом удаляется совсем. Пока запись в корзине, её ссылка не открывается, а суммы не идут в «Сводку».</span></p>` : ""}${bulkHtml(s, tab, rows)}
    ${rows.length ? `<section class="panel ch-list ch-deals" data-testid="${listTid}">${rows.map((x) => rowOf(s, tab, bucket, x)).join("")}</section>` : `<section class="panel ch-empty" data-testid="cd-empty"><p class="muted">${emptyText}</p></section>`}`;
}
function deskList(s, tab) {
  const all = deskAll(s, tab), bucket = s.dBucket[tab] || "active", act = live(all), embedTid = `calc-${tab}-embed`;
  const newBtn = tab === "quotes" ? cfg.newCalcBtn?.() || "" : tab === "buys" ? `<button type="button" class="btn primary cd-new-btn" data-ch-action="b-new" data-testid="cd-b-new">${ic("plus")}<span>Новая заявка</span></button>` : tab === "tasks" ? `<button type="button" class="btn primary cd-new-btn" data-ch-action="t-new" data-testid="cd-t-new">${ic("plus")}<span>Новое задание</span></button>`
    : tab === "orders" && canManage("orders") ? `<button type="button" class="btn primary cd-new-btn" data-ch-action="o-new" data-testid="cd-o-new">${ic("plus")}<span>Новый заказ</span></button>` : "";
  const drafts = tab === "quotes" ? jAll(s).filter((j) => j.status === "draft").length : 0;
  const draftsRow = drafts ? `<button type="button" class="ch-drafts" data-ch-action="q-drafts" data-testid="ch-q-drafts">${ic("file-pen-line")}<span>Незаконченные расчёты: ${drafts}</span>${ic("chevron-right")}</button>` : "";
  if (!all.length) { const text = { quotes: "Здесь будут расчёты для клиентов, которые ещё думают. Посчитайте в калькуляторе и нажмите «В просчёты». Когда клиент согласится, просчёт станет заказом одной кнопкой.",
      orders: "Заказ появляется из просчёта: когда клиент согласился, нажмите «В заказ» во вкладке «Просчёты». Заказ без просчёта создаёт кнопка «Новый заказ».", buys: "Здесь будут заявки продавцам. Соберите заявку из заказов, создайте с нуля или в расчёте откройте вид «Закупка».",
      tasks: "Здесь будут задания монтажникам. В расчёте откройте вид «Монтажникам» и нажмите «Задание монтажникам» или создайте задание с нуля." }[tab];
    return `<div class="ch ch--embed cd" data-ch-embed data-testid="${embedTid}">${draftsRow}<section class="panel ch-empty" data-testid="${{ quotes: "ch-q-empty", orders: "ch-o-empty", buys: "ch-b-empty", tasks: "ch-t-empty" }[tab]}"><p class="muted">${text}</p>${newBtn}</section></div>`; }
  let base = act;
  const sellers = tab === "buys" ? [...new Set(act.map(sellerName))] : [], seller = sellers.includes(s.bSeller) ? s.bSeller : "";
  if (tab === "buys" && seller) base = act.filter((b) => sellerName(b) === seller);
  const chips = stateChips(s, tab, base), def = tab === "quotes" ? "open" : "all", cur = bucket !== "active" ? "" : (chips.find((c) => c[0] === s[F_KEY[tab]]) || chips.find((c) => c[0] === def))[0];
  const pre = { quotes: "ch-q-filter", orders: "ch-o-filter", buys: "ch-b-filter", tasks: "ch-t-filter" }[tab];
  const chip = (action, id, label, on, tid, cls = "") => `<button type="button" class="ch-chip ${cls} ${on ? "is-on" : ""}" data-ch-action="${action}:${esc(id)}" data-testid="${tid}" aria-pressed="${on}">${esc(label)}</button>`;
  const cnt = (b) => all.filter((x) => lifeOf(x) === b).length;
  const stateLine = `<div class="ch-filters cd-chips" data-testid="${tab === "buys" ? "ch-b-statuses" : "cd-states"}">${chips.map(([id, label, f]) => chip(F_ACT[tab], id, `${label} · ${base.filter(f).length}`, cur === id, `${pre}-${id}`)).join("")}
    ${chip("bucket", "arch", `Архив · ${cnt("arch")}`, bucket === "arch", "cd-bucket-arch", "cd-chip-q")}${chip("bucket", "trash", `Корзина · ${cnt("trash")}`, bucket === "trash", "cd-bucket-trash", "cd-chip-q")}</div>`;
  const sellerLine = tab === "buys" && bucket === "active" && sellers.length > 1 ? `<div class="ch-filters ch-filters--line" data-testid="ch-b-sellers">${chip("bseller", "*", `Все продавцы · ${act.length}`, !seller, "ch-b-seller-all")}${sellers.map((n, k) => chip("bseller", n, `${n} · ${act.filter((b) => sellerName(b) === n).length}`, seller === n, `ch-b-seller-${k}`)).join("")}</div>` : "";
  const opt = (list, cur2) => list.map(([v, l]) => `<option value="${esc(v)}" ${String(cur2) === String(v) ? "selected" : ""}>${esc(l)}</option>`).join("");
  const names = [...new Set(all.map((x) => x.by).filter(Boolean))];
  const tools = `<div class="cd-tools" data-testid="cd-tools"><label class="cd-q">${ic("search")}<input type="search" data-cd-q value="${esc(s.dQ[tab] || "")}" placeholder="${tab === "buys" ? "Продавец или заказ" : tab === "tasks" ? "Исполнитель или заказ" : "Клиент или номер"}" aria-label="Поиск" data-testid="cd-q"></label>
    <select data-cd-f="by" aria-label="Сотрудник" data-testid="cd-f-by">${opt([["*", "Все сотрудники"], ["me", ownerLabel()], ...names.map((x) => [x, x])], s.dBy[tab] || "*")}</select>
    <select data-cd-f="per" aria-label="Период" data-testid="cd-f-per">${opt(PERIODS, s.dPer[tab] || "all")}</select>
    ${tab === "quotes" || tab === "orders" ? `<select data-cd-f="doc" aria-label="Документы" data-testid="cd-f-doc">${opt(DOC_F, s.dDoc[tab] || "")}</select>` : ""}</div>`;
  return `<div class="ch ch--embed cd" data-ch-embed data-cd-tab="${tab}" data-testid="${embedTid}"><div class="ch-qhead">${stateLine}${newBtn}</div>${sellerLine}${tools}${bucket === "active" ? draftsRow : ""}<div class="cd-body" data-cd-body>${deskBody(s, tab)}</div></div>`;
}
const deskPane = (s) => (s.tab === "stats" ? statsHtml(s) : deskList(s, s.tab));
function paintDeskBody() { const s = S(), el = root()?.querySelector("[data-cd-body]"); if (!el) return refresh(); el.innerHTML = deskBody(s, s.tab); paint(); return null; }

/* ---------- сводка ---------- */
function statsHtml(s) {
  const per = s.stPer || "all", inP = (x) => inPer(x, per), pct = (a, b) => (b ? `${Math.round((a / b) * 100)} %` : "—"), sum = (list) => list.reduce((a, x) => a + (x.total || 0), 0);
  const deals = kept(jAll(s)).filter((j) => [...Q_ALL, ...O_ALL].includes(j.status) && inP(j)), orders = deals.filter((j) => O_ALL.includes(j.status)), lost = deals.filter((j) => j.status === "lost"), open = deals.filter((j) => Q_OPEN.includes(j.status));
  const appeals = (cfg.appeals?.() || []).filter(inP), fromAppeals = deals.filter((j) => j.src && j.src !== "none").length;
  const buys = kept(bAll(s)).filter((b) => b.status !== "off" && inP(b)), tasks = kept(tAll(s)).filter(inP), kp = deals.filter((j) => docsOf(s, j).kp).length;
  /* Заказ без просчёта («Новый заказ») считается в заказах, но не в просчётах и не в доле «просчёт → заказ». */
  const viaQ = (list) => list.filter((j) => !j.direct), dealsQ = viaQ(deals), ordersQ = viaQ(orders), direct = orders.length - ordersQ.length;
  const card = (tid, label, value, lines, extra = "") => `<article class="cd-st" data-testid="${tid}"><small>${label}</small><strong>${value}</strong>${lines.filter(Boolean).map((l) => `<span>${l}</span>`).join("")}${extra}</article>`;
  const arrow = (text) => `<div class="cd-st-go" aria-hidden="true">${ic("arrow-right")}<small>${text}</small></div>`;
  const funnel = `<section class="cd-funnel" data-testid="cd-funnel">${card("cd-st-appeals", "Обращения", num(appeals.length), [`новых: ${appeals.filter((a) => a.fresh).length}`])}${arrow(appeals.length ? pct(fromAppeals, appeals.length) : "—")}
    ${card("cd-st-quotes", "Просчёты", num(dealsQ.length), [rub(sum(dealsQ)), `клиент думает: ${open.length} · отказ: ${lost.length}`])}${arrow(pct(ordersQ.length, dealsQ.length))}
    ${card("cd-st-orders", "Заказы", num(orders.length), [rub(sum(orders)), `в работе: ${orders.filter((j) => j.status === "order").length} · выполнено: ${orders.filter((j) => j.status === "done").length}`, direct ? `без просчёта: ${direct}` : ""])}</section>`;
  const docs = `<section class="cd-docsrow" data-testid="cd-st-docs">${card("cd-st-kp", "КП клиентам", num(kp), [`из просчётов: ${pct(viaQ(deals.filter((j) => docsOf(s, j).kp)).length, dealsQ.length)}`])}${card("cd-st-buys", "Заявки продавцам", num(buys.length), [rub(sum(buys)), `ждут ответа или оплаты: ${buys.filter((b) => ["sent", "invoiced"].includes(b.status)).length}`])}${card("cd-st-tasks", "Задания монтажникам", num(tasks.length), [rub(sum(tasks)), `не назначено: ${tasks.filter((t) => t.status === "new").length} · в работе: ${tasks.filter((t) => t.status === "work").length}`])}</section>`;
  const table = (tid, title, head, rows) => !rows.length ? "" : `<section class="panel cd-tblbox" data-testid="${tid}"><h3>${title}</h3><div class="cd-tblwrap"><table class="cd-tbl"><thead><tr>${head.map((h, k) => `<th${k ? ' class="is-num"' : ""}>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, k) => `<td${k ? ' class="is-num"' : ""}>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`;
  const srcRows = Object.keys(SRC).map((id) => { const d = deals.filter((j) => (j.src || "none") === id), o = d.filter((j) => O_ALL.includes(j.status)), a = appeals.filter((x) => x.origin === id).length;
    return a || d.length ? [SRC[id], id === "none" ? "—" : num(a), num(viaQ(d).length), num(o.length), rub(sum(o))] : null; }).filter(Boolean);
  const who = ["", ...new Set(deals.map((j) => j.by).filter(Boolean))];
  const byRows = who.map((n) => { const d = deals.filter((j) => (j.by || "") === n), o = d.filter((j) => O_ALL.includes(j.status)); return d.length ? [esc(n || ownerLabel()), num(viaQ(d).length), num(o.length), rub(sum(o)), pct(viaQ(o).length, viaQ(d).length)] : null; }).filter(Boolean);
  return `<div class="ch ch--embed cd cd-stats" data-ch-embed data-testid="calc-stats-embed"><div class="ch-filters" data-testid="cd-st-per">${PERIODS.map(([id, label]) => `<button type="button" class="ch-chip ${per === id ? "is-on" : ""}" data-ch-action="stper:${id}" data-testid="cd-st-per-${id}" aria-pressed="${per === id}">${label}</button>`).join("")}</div>
    ${funnel}<p class="ch-hint">${ic("info")}<span>Стрелки показывают долю: сколько обращений дошло до просчёта и сколько просчётов стало заказом.${direct ? " Заказы без просчёта в долю не входят." : ""} Записи из корзины не считаются.</span></p>${docs}
    ${table("cd-st-src", "По источникам", ["Источник", "Обращения", "Просчёты", "Заказы", "Сумма заказов"], srcRows)}${table("cd-st-by", "По сотрудникам", ["Сотрудник", "Просчёты", "Заказы", "Сумма заказов", "В заказ"], byRows)}</div>`;
}

/* ---------- заявка продавцу: сборная и с нуля ---------- */
const dealLines = (j) => (j.lines || SEED_LINES[j.id]?.() || []).filter((l) => l.qty > 0);
const dealBuys = (s, j) => live(bAll(s)).filter((b) => b.status !== "off" && buyHas(b, j.id));
function buyNewDialog() {
  const o = (act, icon, title, text, tid) => `<button type="button" class="cd-opt" data-ch-action="${act}" data-testid="${tid}">${ic(icon)}<span><strong>${title}</strong><small>${text}</small></span>${ic("chevron-right")}</button>`;
  return `<div class="stack ch-dialog cd-new" data-ch-embed data-testid="cd-buy-new">${o("b-from", "layers", "Из заказов и просчётов", "Одна заявка продавцу на несколько заказов: одинаковые позиции сложатся", "cd-b-from")}${o("b-blank", "pencil-line", "С нуля", "Впишите позиции сами или добавьте из каталога", "cd-b-blank")}</div>`;
}
/* Шаг 1: какие заказы и просчёты собрать. Заказы в работе без заявки отмечены сразу. */
function buyFromDialog(s, pre) {
  const deals = live(jAll(s)), orders = deals.filter((j) => j.status === "order").sort((a, b) => (b.no || 0) - (a.no || 0)), quotes = deals.filter((j) => Q_OPEN.includes(j.status));
  const row = (j) => { const n = dealLines(j).length, has = dealBuys(s, j), on = pre ? pre.includes(j.id) : j.status === "order" && !has.length && n > 0;
    return `<label class="cd-pick ${n ? "" : "is-off"}" data-testid="cd-pick-${j.id}"><input type="checkbox" data-cd-pick="${esc(j.id)}" ${on && n ? "checked" : ""} ${n ? "" : "disabled"}><span><strong>${j.no ? `№ ${j.no} · ` : ""}${esc(j.who || "Клиент не указан")}</strong><small>${[j.title, j.meta, n ? posWord(n) : "позиций закупки нет", has.length ? `заявка уже есть: ${[...new Set(has.map(sellerName))].join(", ")}` : ""].filter(Boolean).map(esc).join(" · ")}</small></span></label>`; };
  const part = (title, list) => (list.length ? `<div class="cd-picks"><small>${title}</small>${list.map(row).join("")}</div>` : "");
  if (!orders.length && !quotes.length) return `<div class="stack ch-dialog" data-ch-embed data-testid="cd-buy-from"><p class="small">Заказов и просчётов пока нет. Заявку можно создать с нуля.</p><div class="ch-dfoot"><button type="button" class="btn primary" data-ch-action="b-blank">${ic("pencil-line")}<span>С нуля</span></button></div></div>`;
  return `<div class="stack ch-dialog cd-from" data-ch-embed data-testid="cd-buy-from">${part("Заказы в работе", orders)}${part("Просчёты", quotes)}
    <p class="ch-hint">${ic("info")}<span>Позиции разложатся по продавцам. Одинаковые позиции из разных заказов сложатся в одну строку.</span></p>
    <div class="ch-dfoot"><button type="button" class="btn primary" data-ch-action="b-from-next" data-testid="cd-b-from-next">${ic("layers")}<span>Собрать заявку</span></button></div></div>`;
}
/* Сборка: позиции выбранных заказов — по продавцам; одинаковые (название и единица) складываются, по строке видно, сколько в какой заказ. */
function mergeGroups(s, jids) {
  const groups = new Map();
  jids.forEach((jid) => { const j = s.journal.find((x) => x.id === jid); if (!j) return;
    dealLines(j).forEach((l) => { const sel = l.sel || ""; if (!groups.has(sel)) groups.set(sel, new Map());
      const g = groups.get(sel), key = `${l.n}|${l.unit}`, was = g.get(key);
      if (was) { was.qty += l.qty; was.parts.push({ jid, qty: l.qty }); } else g.set(key, { k: `m${g.size + 1}`, n: l.n, unit: l.unit || "шт", qty: l.qty, est: l.est || 0, parts: [{ jid, qty: l.qty }] }); }); });
  return [...groups].map(([seller, g]) => ({ seller, lines: [...g.values()] })).sort((a, b) => (a.seller ? 0 : 1) - (b.seller ? 0 : 1));
}
const partsText = (s, l) => (l.parts || []).map((p) => { const j = s.journal.find((x) => x.id === p.jid); return `${j ? dealNo(j) : "заказ"}: ${qty(p.qty)}`; }).join(" · ");
function buyMergeDialog(s) {
  const m = s.merge, many = m.jids.length > 1;
  return `<div class="stack ch-dialog cd-merge" data-ch-embed data-testid="cd-buy-merge"><p class="ch-dsum">${many ? `Выбрано заказов и просчётов: ${m.jids.length}` : "Один заказ"} · заявок получится: <strong>${m.groups.length}</strong></p>
    ${m.groups.map((g, k) => `<section class="cd-grp" data-cd-grp="${k}" data-testid="cd-grp-${k}"><label class="or-f"><span>Продавец</span><input data-cd-seller="${k}" value="${esc(g.seller)}" placeholder="Магазин или компания"></label>
      <div class="ch-bt ch-bt--q"><div class="ch-bt-r ch-bt-h"><span>Позиция</span><span>Кол-во</span></div>${g.lines.map((l) => `<div class="ch-bt-r"><strong>${esc(l.n)}${many && new Set(g.lines.flatMap((x) => x.parts.map((p) => p.jid))).size > 1 ? `<small class="cd-parts">${esc(partsText(s, l))}</small>` : ""}</strong><span>${qty(l.qty)} ${esc(l.unit)}</span></div>`).join("")}</div></section>`).join("")}
    <p class="ch-hint">${ic("lock")}<span>Продавец увидит позиции и общее количество. Клиенты, номера заказов и ваши цены остаются у вас.</span></p>
    <div class="ch-dfoot"><button type="button" class="ch-link" data-ch-action="b-from" data-testid="cd-b-merge-back">Назад</button><button type="button" class="btn primary" data-ch-action="b-from-ok" data-testid="cd-b-from-ok">${ic("check")}<span>Создать ${m.groups.length} ${plural3(m.groups.length, "заявку", "заявки", "заявок")}</span></button></div></div>`;
}
const mergeTitle = (s, jids) => { const js = jids.map((id) => s.journal.find((x) => x.id === id)).filter(Boolean); return js.length === 1 ? js[0].title : `Сборная заявка · ${js.length} ${plural3(js.length, "заказ", "заказа", "заказов")}`; };
function addBuy(s, o, lines) {
  const b = { id: `b${++s.buySeq}`, calcId: "", jid: "", status: "draft", date: "сейчас", age: 0, by: mineBy(), ans: null, ...o, lines, n: lines.length };
  b.total = Math.round(lines.reduce((a, l) => a + l.qty * (l.est || 0), 0));
  s.buys.unshift(b);
  return b;
}
/* Строки формы «с нуля»: название, количество, единица (у задания — ещё оплата за единицу). */
const lineRow = (kind, n = "", q = 1, unit = "шт", price = "") => `<div class="cd-line${kind === "task" ? " cd-line--task" : ""}" data-cd-line><input data-cd-n value="${esc(n)}" placeholder="${kind === "task" ? "Работа" : "Название"}" aria-label="${kind === "task" ? "Работа" : "Название"}"><input data-cd-qty type="number" inputmode="decimal" min="0" step="1" value="${q}" aria-label="Количество"><input data-cd-unit value="${esc(unit)}" aria-label="Единица">${kind === "task" ? `<input data-cd-price type="number" inputmode="decimal" min="0" step="50" value="${price}" placeholder="₽ за ед." aria-label="Оплата за единицу">` : ""}<button type="button" class="cd-x" data-ch-action="l-del" aria-label="Убрать строку">${ic("x")}</button></div>`;
const orderSelect = (s) => { const list = live(jAll(s)).filter((j) => j.status === "order").sort((a, b) => (b.no || 0) - (a.no || 0));
  return `<label class="or-f"><span>К заказу</span><select data-ch-field="order" data-testid="cd-order"><option value="">Без заказа</option>${list.map((j) => `<option value="${esc(j.id)}">№ ${j.no} · ${esc(j.who || "клиент не указан")}</option>`).join("")}</select></label>`; };
const rcChips = (list, tid) => `<div class="ch-rcs"><div class="ch-rcs__row">${list.map((x, k) => `<button type="button" class="ch-chip ch-rcs__chip" data-ch-action="who-pick:${esc(x.name)}" data-testid="${tid}-${k}">${x.logo ? `<img src="${x.logo}" alt="">` : `<i>${esc(initials2(x.name))}</i>`}<span>${esc(x.name)}</span></button>`).join("")}</div></div>`;
function blankDialog(s, kind) {
  const task = kind === "task";
  return `<div class="stack ch-dialog cd-form" data-ch-embed data-cd-form="${kind}" data-testid="${task ? "cd-task-blank" : "cd-buy-blank"}">
    ${task ? `<label class="or-f"><span>Что сделать</span><input data-ch-field="title" placeholder="Например, установка дверей" data-testid="cd-title"></label>` : ""}
    <label class="or-f"><span>${task ? "Исполнитель" : "Продавец"}</span><input data-ch-field="who" placeholder="${task ? "Мастер или бригада. Можно назначить позже" : "Магазин или компания"}" data-testid="cd-who"></label>${rcChips(task ? RC_CREWS : RC_SELLERS, task ? "cd-crew" : "cd-seller")}
    <div class="cd-lines" data-cd-lines><div class="cd-line cd-line--h${task ? " cd-line--task" : ""}"><span>${task ? "Работа" : "Название"}</span><span>${task ? "Объём" : "Кол-во"}</span><span>Ед.</span>${task ? "<span>Оплата</span>" : ""}<span></span></div>${lineRow(kind)}</div>
    <div class="cd-addrow"><button type="button" class="btn" data-ch-action="l-add:${kind}" data-testid="cd-l-add">${ic("plus")}<span>Добавить строку</span></button><select data-cd-cat="${kind}" aria-label="${task ? "Добавить работу из списка" : "Добавить из каталога"}" data-testid="cd-cat"><option value="">${task ? "Из списка работ" : "Из каталога"}</option>${(task ? WORK_PICK : CATALOG_PICK).map((x) => `<option>${esc(x)}</option>`).join("")}</select></div>
    ${orderSelect(s)}${task ? `<label class="or-f"><span>Клиент или адрес</span><input data-ch-field="place" placeholder="Если задание не по заказу"></label>` : ""}
    <p class="ch-hint">${ic("lock")}<span>${task ? "Монтажник увидит работы, объём и свою оплату. Цены для клиента остаются у вас." : "Продавец увидит позиции и количество. Клиент и ваши цены остаются у вас."}</span></p>
    <div class="ch-dfoot"><button type="button" class="btn primary" data-ch-action="${task ? "t-blank-ok" : "b-blank-ok"}" data-testid="${task ? "cd-t-blank-ok" : "cd-b-blank-ok"}">${ic("check")}<span>${task ? "Сохранить задание" : "Сохранить заявку"}</span></button></div></div>`;
}
const formLines = (task) => [...document.querySelectorAll("#role-dialog [data-cd-line]")].map((r, k) => ({ k: `m${k + 1}`, n: r.querySelector("[data-cd-n]").value.trim(), qty: Math.max(0, Number(r.querySelector("[data-cd-qty]").value) || 0), unit: r.querySelector("[data-cd-unit]").value.trim() || "шт", ...(task ? { price: Math.max(0, Number(r.querySelector("[data-cd-price]").value) || 0) } : { est: 0, sel: "" }) })).filter((l) => l.n && l.qty > 0);
/* Документ из готовой записи (сборная и ручная заявка, задание): тот же бланк, что у документа из расчёта. */
function openDoc(payload, title) {
  if (!window.rcDocView) return false;
  window.rcDocView.open(new URL(`../door-calc/offer.html?edit=1#${b64(payload)}`, window.location.href).href, title);
  return true;
}
const buyDoc = (b) => openDoc({ doc: "req", by: "inst", generic: 1, goods: true, title: b.jids?.length > 1 ? "Заявка" : b.title, meta: "", obj: {}, to: b.seller || "", toLogo: sellerLogo(b.seller), rows: (b.lines || []).map((l) => [l.n, Math.round(l.qty * 100) / 100, null, l.unit || "шт"]), svc: null, disc: 0, order: "", link: `remcard.ru/r/${b.id}k7z` }, "Заявка продавцу");
const taskDoc = (s, t) => { const q = (n) => String(Math.round((Number(n) || 0) * 100) / 100).replace(".", ","), j = t.jid ? s.journal.find((x) => x.id === t.jid) : null;
  return openDoc({ doc: "task", by: "inst", generic: 1, goods: false, title: t.title, meta: j?.meta || "", obj: whoObj(j?.who || t.who || ""), to: t.crew || "", toLogo: crewLogo(t.crew), rows: [], svc: { rows: (t.works || []).map((w) => [w.n, `${q(w.qty)}${w.unit ? " " + w.unit : ""}`, Math.round(w.price), Math.round(w.qty * w.price)]), total: t.total, exec: { pay: t.total }, none: 0 }, rooms: [], crewNote: "", disc: 0, order: "", link: `remcard.ru/r/${t.id}k7m` }, "Задание монтажникам"); };

/* ---------- заказ без просчёта ---------- */
/* Клиент согласился сразу или работа без калькулятора: заказ создают короткой формой («Новый заказ»). Расчёт к нему добавляют позже из карточки заказа. */
const noCalc = (j) => !j.calcId;
const clientNames = (s) => [...new Set(jAll(s).map((j) => j.who).filter((w) => w && !/^[+\d]/.test(w)))];
function orderNewDialog(s, j) {
  return `<div class="stack ch-dialog cd-form" data-ch-embed data-testid="cd-order-new">
    <label class="or-f"><span>Клиент</span><input data-ch-field="who" value="${esc(j?.who || "")}" placeholder="Имя" list="cd-clients" autocomplete="off" data-testid="cd-o-who"></label><datalist id="cd-clients">${clientNames(s).map((n) => `<option value="${esc(n)}"></option>`).join("")}</datalist>
    <label class="or-f"><span>Телефон</span><input data-ch-field="phone" type="tel" inputmode="tel" value="${esc(j?.phone || "")}" placeholder="+7" data-testid="cd-o-phone"></label>
    <label class="or-f"><span>Что делаем</span><input data-ch-field="what" value="${esc(j?.what || "")}" placeholder="Например, двери с установкой" data-testid="cd-o-what"></label>
    <label class="or-f"><span>Сумма, ₽</span><input data-ch-field="total" type="number" inputmode="decimal" min="0" step="100" value="${j?.total || ""}" placeholder="Можно указать позже" data-testid="cd-o-total"></label>
    ${j ? "" : `<p class="ch-hint">${ic("info")}<span>Расчёт можно добавить позже — в карточке заказа.</span></p>`}
    <div class="ch-dfoot"><button type="button" class="btn primary" data-ch-action="o-new-ok:${esc(j?.id || "")}" data-testid="cd-o-new-ok">${ic("check")}<span>${j ? "Сохранить" : "Создать заказ"}</span></button></div></div>`;
}
/* Карточка заказа без расчёта: что известно о заказе и одно главное действие — добавить расчёт. */
function orderCard(s, j) {
  const [label, tone] = Q_ST[j.status], on = lifeOf(j) === "active" && canManage("orders");
  return `<div class="stack ch-dialog ch-bc" data-ch-embed data-testid="cd-order-card" data-deal-status="${j.status}"><p class="ch-dsum"><span class="pill ${tone}">${label}</span> <strong>${esc(j.what || j.title)}</strong> · ${j.total ? rub(j.total) : "сумма не указана"}</p>
    <div class="ch-bmeta"><span>Клиент: <b>${esc(j.who || "не указан")}</b></span>${j.phone ? `<span>Телефон: <b>${esc(j.phone)}</b></span>` : ""}<span>${esc(j.date)}</span></div>
    <p class="ch-hint">${ic("info")}<span>Расчёта в заказе пока нет. ${cfg.buys?.() ? "Из расчёта делают КП, заявку продавцу и задание монтажникам" : "Из расчёта делают КП для клиента"}; сумма заказа станет суммой расчёта.</span></p>
    ${on ? `<div class="ch-dfoot"><button type="button" class="ch-link" data-ch-action="o-edit:${esc(j.id)}" data-testid="cd-o-edit">Изменить</button>${j.status === "order" ? dealBtn("o-done", j.id, `${ic("check")}<span>Выполнен</span>`) : dealBtn("o-back", j.id, "Вернуть в работу")}<button type="button" class="btn primary" data-ch-action="o-card-calc:${esc(j.id)}" data-testid="cd-o-calc">${ic("calculator")}<span>Добавить расчёт</span></button></div>` : ""}</div>`;
}
/* Какой калькулятор открыть для заказа: те же расчёты, что в ленте раздела, и «Все калькуляторы». */
function orderCalcDialog(s, j) {
  const o = (id, icon, title) => `<button type="button" class="cd-opt" data-ch-action="o-calc:${esc(j.id)}~${esc(id)}" data-testid="cd-o-calc-${esc(id)}">${ic(icon)}<span><strong>${esc(title)}</strong></span>${ic("chevron-right")}</button>`;
  return `<div class="stack ch-dialog cd-new" data-ch-embed data-testid="cd-order-calc">${mine(s).map((id) => o(id, "calculator", full(s, id))).join("")}${o("index", "layout-grid", "Все калькуляторы")}</div>`;
}
function orderCalc(s, j, calc) {
  cfg.closeDialog?.();
  if (calc !== "index") { delete s.states[calc]; delete s.sums[calc]; delete s.drafts[calc]; }
  s.ctx = { kind: "order", jid: j.id, no: j.no, client: j.who || j.phone || "", src: j.src || "" };
  s.from = "orders"; s.cur = calc; s.tab = "calc"; s.view = "client";
  if (calc !== "index" && !s.recent.includes(calc)) s.recent.push(calc);
  return openCalc();
}
/* «В заказ № N» в расчёте: расчёт становится расчётом этого заказа. Всё, что успели сделать из расчёта (КП, заявка, задание), остаётся при заказе. */
function orderAttach(s, c) {
  const id = s.cur, sum = s.sums[id], j = s.journal.find((x) => x.id === c.jid); if (!sum || !j) return null;
  const d = s.journal.find((x) => x.id === s.drafts[id]);
  if (d && d !== j && !O_ALL.includes(d.status)) { j.doc = d.doc || j.doc || "";
    s.buys.forEach((b) => { if (b.jid === d.id) b.jid = j.id; }); s.tasksList.forEach((t) => { if (t.jid === d.id) t.jid = j.id; });
    s.journal.splice(s.journal.indexOf(d), 1); }
  s.drafts[id] = j.id;
  Object.assign(j, { calcId: id, title: sum.title || full(s, id), meta: sum.meta || "", total: sum.total, state: s.states[id], sig: sig(sum), lines: buyLines(s, id, sum) });
  s.ctx = null;
  return goTab("orders", `Расчёт добавлен в заказ № ${j.no}. Сумма заказа — по расчёту`);
}

/* ---------- задания монтажникам ---------- */
/* Задание из расчёта: работы и оплата из вида «Монтажникам». Одно задание на расчёт, повторное открытие его обновляет. */
function saveTask(s, who) {
  if (!cfg.buys?.()) return;
  const id = s.cur, sum = s.sums[id]; if (!sum || !(sum.works || []).length) return;
  draft(s, id);
  const jid = s.drafts[id];
  let t = s.tasksList.find((x) => x.jid === jid && x.status !== "done" && lifeOf(x) === "active");
  if (!t) { t = { id: `t${++s.taskSeq}`, jid, status: "new", by: mineBy() }; s.tasksList.unshift(t); }
  Object.assign(t, { crew: who, title: sum.title || full(s, id), date: "сейчас", age: 0, works: (sum.works || []).map((w) => ({ n: w.n, qty: w.qty, unit: w.unit || "", price: Math.round(costOf(s, "crew", w)) })) });
  t.total = taskTotal(t); if (who && t.status === "new") t.status = "work";
}
function taskCard(s, t) {
  const [label, tone] = T_ST[t.status], who = taskWho(s, t);
  const main = lifeOf(t) !== "active" ? "" : t.status === "new" ? dealBtn("t-assign", t.id, `${ic("user-check")}<span>Назначить</span>`, "primary") : t.status === "work" ? dealBtn("t-done", t.id, `${ic("check")}<span>Выполнено</span>`, "primary") : "";
  return `<div class="stack ch-dialog ch-bc" data-ch-embed data-testid="cd-task-card" data-task-status="${t.status}"><p class="ch-dsum"><span class="pill ${tone}">${label}</span> <strong>${esc(t.title)}</strong>${[who, t.date].filter(Boolean).map((x) => ` · ${esc(x)}`).join("")}</p>
    <div class="ch-bmeta"><span>Исполнитель: <b>${esc(t.crew || "не назначен")}</b></span></div>
    <section class="ch-bt cd-works" data-testid="cd-works"><div class="ch-bt-r ch-bt-h"><span>Работа</span><span>Объём</span><span>Оплата за ед.</span><span>Сумма</span></div>${(t.works || []).map((w) => `<div class="ch-bt-r"><strong>${esc(w.n)}</strong><span>${qty(w.qty)} ${esc(w.unit)}</span><span>${rub(w.price)}</span><b>${rub(w.qty * w.price)}</b></div>`).join("")}
      <div class="ch-bt-f"><span>Монтажникам итого</span><strong data-testid="cd-task-total">${rub(t.total)}</strong></div></section>
    <div class="ch-dfoot">${t.jid ? `<button type="button" class="ch-link" data-ch-action="jopen:${esc(t.jid)}" data-testid="cd-task-calc">Открыть расчёт</button>` : ""}<button type="button" class="btn" data-ch-action="t-link:${t.id}" data-testid="cd-task-link">${ic("copy")}<span>Скопировать ссылку</span></button><button type="button" class="btn" data-ch-action="t-doc:${t.id}" data-testid="cd-task-doc">${ic("file-text")}<span>Открыть задание</span></button>${main}</div></div>`;
}
function assignDialog(t) {
  return `<div class="stack ch-dialog" data-ch-embed data-testid="cd-assign"><p class="ch-dsum"><strong>${esc(t.title)}</strong> · ${rub(t.total)}</p>
    <label class="or-f"><span>Исполнитель</span><input data-ch-field="who" value="${esc(t.crew || "")}" placeholder="Мастер или бригада"></label>${rcChips(RC_CREWS, "cd-crew")}
    <div class="ch-dfoot"><button type="button" class="btn primary" data-ch-action="t-assign-ok:${t.id}" data-testid="cd-assign-ok">${ic("user-check")}<span>Назначить</span></button></div></div>`;
}

/* ---------- действия списков ---------- */
function confirmDialog(text, act, label, tid) {
  return `<div class="stack ch-dialog" data-ch-embed data-testid="cd-confirm"><p class="small">${text}</p><div class="ch-dfoot"><button type="button" class="ch-link" data-ch-action="dlg-close">Отмена</button><button type="button" class="btn primary" data-ch-action="${act}" data-testid="${tid}">${label}</button></div></div>`;
}
const selItems = (s, tab) => { const ids = new Set(s.dSel[tab] || []); return deskRowsOf(s, tab).filter((x) => ids.has(x.id)); };
const KIND = { quotes: ["просчёт", "просчёта", "просчётов"], orders: ["заказ", "заказа", "заказов"], buys: ["заявка", "заявки", "заявок"], tasks: ["задание", "задания", "заданий"] };
const cntText = (tab, n) => `${n} ${plural3(n, ...KIND[tab])}`;
function bulkDone(s, tab, msg) { s.dSel[tab] = []; cfg.closeDialog?.(); if (msg) cfg.notify(msg); return refresh(); }
function bulkState(s, tab, v) {
  const list = selItems(s, tab); let n = 0;
  list.forEach((x) => {
    if (tab === "quotes") { if (v === "order" && Q_OPEN.includes(x.status)) { x.status = "order"; x.no = ++s.ordSeq; n++; } else if (v === "lost" && Q_OPEN.includes(x.status)) { x.status = "lost"; n++; } else if (v === "back" && x.status === "lost") { x.status = x.doc ? "client" : "quote"; n++; } }
    else if (tab === "orders") { if (v === "done" && x.status === "order") { x.status = "done"; n++; } else if (v === "order" && x.status === "done") { x.status = "order"; n++; } }
    else if (tab === "buys") { if (v === "paid" && x.status === "invoiced") { x.status = "paid"; n++; } else if (v === "received" && x.status === "shipped") { x.status = "received"; n++; } else if (v === "off" && ["draft", "sent", "invoiced"].includes(x.status)) { x.was = x.status; x.status = "off"; n++; } else if (v === "back" && x.status === "off") { x.status = x.was || "draft"; n++; } }
    else if (x.status !== v) { x.status = v; n++; }
  });
  return bulkDone(s, tab, n === list.length ? `Состояние изменено: ${n}` : `Состояние изменено: ${n} из ${list.length}. Остальным оно не подходит`);
}
/* Объединить можно неотправленные заявки одному продавцу: позиции складываются, заказы остаются видны по строкам. */
function bulkMerge(s) {
  const list = selItems(s, "buys");
  if (list.length < 2) return cfg.notify("Выберите две заявки или больше");
  if (list.some((b) => b.status !== "draft")) return cfg.notify("Объединить можно только неотправленные заявки");
  if (new Set(list.map(sellerName)).size > 1) return cfg.notify("Объединить можно заявки одному продавцу");
  const g = new Map(), jids = [];
  list.forEach((b) => { [b.jid, ...(b.jids || [])].filter(Boolean).forEach((id) => { if (!jids.includes(id)) jids.push(id); });
    (b.lines || []).forEach((l) => { const key = `${l.n}|${l.unit}`, parts = l.parts || (b.jid ? [{ jid: b.jid, qty: l.qty }] : []), was = g.get(key);
      if (was) { was.qty += l.qty; was.parts.push(...parts); } else g.set(key, { k: `m${g.size + 1}`, n: l.n, unit: l.unit, qty: l.qty, est: l.est || 0, parts: [...parts] }); }); });
  s.buys = s.buys.filter((b) => !list.includes(b));
  addBuy(s, { seller: list[0].seller, jids, title: jids.length > 1 ? mergeTitle(s, jids) : `Сборная заявка · ${list.length} ${plural3(list.length, "заявка", "заявки", "заявок")}` }, [...g.values()]);
  return bulkDone(s, "buys", `Заявки объединены в одну: ${list.length}`);
}
/* undefined — действие не из списков, обработчик идёт дальше. */
function deskAct(s, act, arg, el) {
  const tab = DESK_TABS.includes(s.tab) ? s.tab : "";
  switch (act) {
    case "noop": return null;
    case "dlg-close": cfg.closeDialog?.(); return null;
    case "ofilter": s.oFilter = arg; s.dBucket.orders = "active"; return refresh();
    case "tfilter": s.tFilter = arg; s.dBucket.tasks = "active"; return refresh();
    case "bucket": if (!tab) return null; s.dBucket[tab] = s.dBucket[tab] === arg ? "active" : arg; s.dSel[tab] = []; return refresh();
    case "stper": s.stPer = arg; return refresh();
    case "bulk-clear": s.dSel[tab] = []; return paintDeskBody();
    case "bulk-arch": { const list = selItems(s, tab); list.forEach((x) => { x.arch = true; }); return bulkDone(s, tab, `В архиве: ${cntText(tab, list.length)}`); }
    case "bulk-unarch": { const list = selItems(s, tab); list.forEach((x) => { delete x.arch; }); return bulkDone(s, tab, `Возвращено из архива: ${list.length}`); }
    case "bulk-restore": { const list = selItems(s, tab); list.forEach((x) => { delete x.del; }); return bulkDone(s, tab, `Восстановлено: ${list.length}`); }
    case "bulk-del": { const list = selItems(s, tab), linked = tab === "quotes" || tab === "orders" ? list.filter((j) => { const d = docsOf(s, j); return d.buy || d.task; }).length : 0;
      cfg.openDialog("Удалить", confirmDialog(`Удалить ${cntText(tab, list.length)}? Они попадут в корзину на ${TRASH_DAYS} дней, оттуда их можно восстановить.${linked ? ` Заявки продавцам и задания по ним останутся в своих списках.` : ""}`, "bulk-del-ok", "Удалить", "cd-del-ok")); return paint(); }
    case "bulk-del-ok": { if (!canDelete()) return null; const list = selItems(s, tab); list.forEach((x) => { x.del = 0; }); return bulkDone(s, tab, `В корзине: ${cntText(tab, list.length)}. Хранятся ${TRASH_DAYS} дней`); }
    case "bulk-purge": { const list = selItems(s, tab); cfg.openDialog("Удалить навсегда", confirmDialog(`Удалить навсегда: ${cntText(tab, list.length)}? Восстановить будет нельзя.`, "bulk-purge-ok", "Удалить навсегда", "cd-purge-ok")); return paint(); }
    case "bulk-purge-ok": { if (!canDelete()) return null; const list = selItems(s, tab);
      if (tab === "buys") s.buys = s.buys.filter((x) => !list.includes(x)); else if (tab === "tasks") s.tasksList = s.tasksList.filter((x) => !list.includes(x)); else s.journal = s.journal.filter((x) => !list.includes(x));
      return bulkDone(s, tab, `Удалено навсегда: ${list.length}`); }
    case "bulk-buy": { const ids = selItems(s, tab).map((j) => j.id); cfg.openDialog("Заявка продавцу", buyFromDialog(s, ids)); wide(); return paint(); }
    case "bulk-merge": return bulkMerge(s) || null;
    /* заявка продавцу */
    case "b-new": s.merge = null; cfg.openDialog("Новая заявка продавцу", buyNewDialog()); return paint();
    case "b-from": cfg.openDialog("Заявка из заказов", buyFromDialog(s, s.merge?.jids || null)); wide(); return paint();
    case "b-from-next": { const jids = [...document.querySelectorAll("#role-dialog [data-cd-pick]:checked")].map((x) => x.dataset.cdPick); if (!jids.length) return cfg.notify("Отметьте хотя бы один заказ или просчёт") || null;
      s.merge = { jids, groups: mergeGroups(s, jids) }; if (!s.merge.groups.length) return cfg.notify("В выбранных расчётах нет позиций закупки") || null;
      cfg.openDialog("Сборная заявка", buyMergeDialog(s)); wide(); return paint(); }
    case "b-from-ok": { const m = s.merge; if (!m) return null;
      const byName = new Map();
      /* Группы с одним и тем же продавцом сливаются: одинаковые позиции складываются. В заявке — только заказы, из которых в неё что-то попало. */
      m.groups.forEach((g, k) => { const name = document.querySelector(`#role-dialog [data-cd-seller="${k}"]`)?.value.trim() || ""; if (!byName.has(name)) byName.set(name, new Map()); const box = byName.get(name);
        g.lines.forEach((l) => { const key = `${l.n}|${l.unit}`, was = box.get(key); if (was) { was.qty += l.qty; was.parts.push(...l.parts); } else box.set(key, { ...l, parts: [...l.parts] }); }); });
      byName.forEach((box, seller) => { const lines = [...box.values()], jids = m.jids.filter((id) => lines.some((l) => l.parts.some((p) => p.jid === id)));
        addBuy(s, { seller, jids, jid: jids.length === 1 ? jids[0] : "", title: mergeTitle(s, jids) }, lines.map((l, k) => ({ ...l, k: `m${k + 1}` }))); });
      const n = byName.size; s.merge = null; s.dSel.quotes = []; s.dSel.orders = []; cfg.closeDialog?.(); s.bFilter = "draft"; s.bSeller = "";
      return goTab("buys", `${n === 1 ? "Создана заявка" : `Созданы заявки: ${n}`}. Проверьте и отправьте продавцам`); }
    case "b-blank": cfg.openDialog("Заявка с нуля", blankDialog(s, "buy")); wide(); return paint();
    case "b-blank-ok": { const lines = formLines(false); if (!lines.length) return cfg.notify("Добавьте хотя бы одну позицию с количеством") || null;
      const jid = field("order")?.value || "";
      addBuy(s, { seller: field("who")?.value.trim() || "", jid, manual: true, title: lines.length === 1 ? lines[0].n : `${lines[0].n} и ещё ${lines.length - 1}` }, lines);
      cfg.closeDialog?.(); s.bFilter = "draft"; s.bSeller = ""; return goTab("buys", "Заявка сохранена. Проверьте и отправьте продавцу"); }
    case "b-doc": { const b = s.buys.find((x) => x.id === arg); if (!b) return null; cfg.closeDialog?.(); buyDoc(b); return null; }
    case "l-add": { const box = document.querySelector("#role-dialog [data-cd-lines]"); if (!box) return null; box.insertAdjacentHTML("beforeend", lineRow(arg)); paint(); box.lastElementChild.querySelector("[data-cd-n]").focus(); return null; }
    case "l-del": { const box = el.closest("[data-cd-lines]"); if (box && box.querySelectorAll("[data-cd-line]").length > 1) el.closest("[data-cd-line]").remove(); return null; }
    /* задания */
    case "o-new": cfg.openDialog("Новый заказ", orderNewDialog(s)); return paint();
    case "o-edit": { const j = s.journal.find((x) => x.id === arg); if (!j) return null; cfg.openDialog(`Заказ № ${j.no}`, orderNewDialog(s, j)); return paint(); }
    case "o-new-ok": { const who = field("who")?.value.trim() || "", raw = field("phone")?.value.trim() || "", phone = raw.replace(/\D/g, "").length > 1 ? (window.rcPhone ? window.rcPhone.format(raw) : raw) : "";
      const what = field("what")?.value.trim() || "", total = Math.max(0, Math.round(Number(field("total")?.value) || 0));
      if (!who && !phone) return cfg.notify("Укажите клиента или телефон");
      if (!what) return cfg.notify("Напишите, что делаем");
      const was = arg ? s.journal.find((x) => x.id === arg) : null;
      if (was) { Object.assign(was, { who, phone, what, title: what, total }); cfg.closeDialog?.(); cfg.notify(`Заказ № ${was.no} изменён`); return refresh(); }
      const j = { id: `j${++s.seq}`, calcId: "", title: what, what, meta: "без расчёта", total, status: "order", no: ++s.ordSeq, who, phone, date: "сейчас", doc: "", age: 0, by: mineBy(), src: "none", direct: true };
      s.journal.unshift(j); cfg.closeDialog?.(); s.oFilter = "all"; return goTab("orders", `Заказ № ${j.no} создан${who ? `: ${who}` : ""}`); }
    case "o-card-calc": { const j = s.journal.find((x) => x.id === arg); if (!j) return null; const list = mine(s); if (list.length === 1) return orderCalc(s, j, list[0]);
      cfg.openDialog(`Расчёт для заказа № ${j.no}`, orderCalcDialog(s, j)); return paint(); }
    case "o-calc": { const [jid, calc] = String(arg).split("~"), j = s.journal.find((x) => x.id === jid); if (!j || !calc) return null; return orderCalc(s, j, calc); }
    case "t-new": cfg.openDialog("Новое задание монтажникам", blankDialog(s, "task")); wide(); return paint();
    case "t-blank-ok": { const works = formLines(true).map((l) => ({ n: l.n, qty: l.qty, unit: l.unit, price: l.price })); if (!works.length) return cfg.notify("Добавьте хотя бы одну работу с объёмом") || null;
      const crew = field("who")?.value.trim() || "", t = { id: `t${++s.taskSeq}`, jid: field("order")?.value || "", crew, title: field("title")?.value.trim() || works[0].n, who: field("place")?.value.trim() || "", status: crew ? "work" : "new", date: "сейчас", age: 0, by: mineBy(), manual: true, works };
      t.total = taskTotal(t); s.tasksList.unshift(t); cfg.closeDialog?.(); s.tFilter = "all"; return goTab("tasks", crew ? `Задание сохранено: ${crew}` : "Задание сохранено. Назначьте исполнителя"); }
    case "t-card": { const t = s.tasksList.find((x) => x.id === arg); if (!t) return null; cfg.openDialog(`Задание · ${t.crew || "исполнитель не назначен"}`, taskCard(s, t)); wide(); return paint(); }
    case "t-assign": { const t = s.tasksList.find((x) => x.id === arg); if (!t) return null; cfg.openDialog("Назначить исполнителя", assignDialog(t)); return paint(); }
    case "t-assign-ok": { const t = s.tasksList.find((x) => x.id === arg), who = field("who")?.value.trim() || ""; if (!t) return null; if (!who) return cfg.notify("Укажите исполнителя") || null;
      t.crew = who; if (t.status === "new") t.status = "work"; cfg.closeDialog?.(); cfg.notify(`Задание назначено: ${who}`); return refresh(); }
    case "t-done": case "t-back": { const t = s.tasksList.find((x) => x.id === arg); if (!t) return null; t.status = act === "t-done" ? "done" : "work"; cfg.closeDialog?.(); cfg.notify(act === "t-done" ? "Задание выполнено" : "Задание снова в работе"); return refresh(); }
    case "t-doc": { const t = s.tasksList.find((x) => x.id === arg); if (!t) return null; cfg.closeDialog?.(); taskDoc(s, t); return null; }
    case "t-link": copyText(`remcard.ru/r/${arg}k7m`); cfg.notify("Ссылка на задание скопирована"); return null;
    default: return undefined;
  }
}
/* Галочки, отборы и действия-списки: меняется только список под отбором, поле поиска не теряет курсор. */
function deskBind() {
  document.addEventListener("change", (e) => {
    const t = e.target; if (!t.closest?.("[data-ch-embed]")) return;
    const s = S(), tab = s.tab;
    if (t.matches("[data-cd-sel]")) { const set = new Set(s.dSel[tab] || []); t.checked ? set.add(t.dataset.cdSel) : set.delete(t.dataset.cdSel); s.dSel[tab] = [...set]; return void paintDeskBody(); }
    if (t.matches("[data-cd-all]")) { s.dSel[tab] = t.checked ? deskRowsOf(s, tab).map((x) => x.id) : []; return void paintDeskBody(); }
    if (t.matches("[data-cd-f]")) { const k = t.dataset.cdF; (k === "by" ? s.dBy : k === "per" ? s.dPer : s.dDoc)[tab] = t.value; s.dSel[tab] = []; return void paintDeskBody(); }
    if (t.matches("[data-cd-bulk]")) { const k = t.dataset.cdBulk, v = t.value; if (!v) return;
      if (k === "state") return void bulkState(s, tab, v);
      const list = selItems(s, tab);
      if (k === "by") { list.forEach((x) => { x.by = v === "me" ? "" : v; }); return void bulkDone(s, tab, `Ответственный изменён: ${list.length}`); }
      if (k === "crew") { list.forEach((x) => { x.crew = v; if (x.status === "new") x.status = "work"; }); return void bulkDone(s, tab, `Исполнитель назначен: ${v} · ${list.length}`); }
      t.value = ""; return void cfg.notify(v === "xls" ? `Демо: скачается таблица Excel, строк: ${list.length}` : `Демо: скачается PDF с документами: ${list.length}`); }
    if (t.matches("[data-cd-cat]") && t.value) { const box = document.querySelector("#role-dialog [data-cd-lines]"), kind = t.dataset.cdCat; if (!box) return;
      const first = box.querySelector("[data-cd-line] [data-cd-n]"); if (first && !first.value.trim() && box.querySelectorAll("[data-cd-line]").length === 1) first.value = t.value; else box.insertAdjacentHTML("beforeend", lineRow(kind, t.value));
      t.value = ""; paint(); }
  });
  document.addEventListener("input", (e) => { const t = e.target; if (!t.matches?.("[data-cd-q]") || !root()) return; const s = S(); s.dQ[s.tab] = t.value; s.dSel[s.tab] = []; paintDeskBody(); });
}
/* Расчёты клиента в карточке обращения («Клиенты»): что уже посчитано и кнопка «Посчитать» (picker — список калькуляторов партнёра). */
export function calcClientBlock(key, name, { empty = false, picker = "" } = {}) {
  const list = journalOf(key, empty).filter((j) => j.who && j.who === name && lifeOf(j) !== "trash" && j.status !== "incoming" && j.status !== "peer");
  const row = (j) => { const [label, tone] = Q_ST[j.status] || STATUS[j.status]; return `<button type="button" class="ch-row" data-ch-action="jopen:${j.id}" data-testid="cd-client-calc-${j.id}"><span class="ch-row-main"><strong>${j.no ? `Заказ № ${j.no} · ` : ""}${esc(j.title)}</strong><small>${[j.meta, j.date].filter(Boolean).map(esc).join(" · ")}</small></span><span class="ch-row-side"><b>${rub(j.total)}</b><span class="pill ${tone}">${label}</span></span></button>`; };
  return `<section class="panel stack ca-side-card cd-client" data-ch-embed data-testid="cd-client-calcs"><h3>Расчёты</h3>${list.length ? `<div class="cd-client-list">${list.map(row).join("")}</div>` : `<p class="muted">Расчётов для этого клиента пока нет.</p>`}${picker}</section>`;
}

/* ---------- запуск ---------- */
export function renderCalcHub() {
  return `<div class="ch" data-ch-root data-testid="calc-hub"></div>`;
}
/* Открыть раздел из другого места кабинета: calc — какой калькулятор, ctx — куда вернуть итог. */
export function primeCalcHub(key, { calc = "", ctx = null, tab = "calc", view = "", door = "", demo = 0, ask = false, fresh = false } = {}) {
  const was = cfg; cfg = { ...(cfg || {}), key: () => key }; const s = S(); cfg = was;
  s.tab = tab === "journal" || DESK_TABS.includes(tab) ? tab : "calc"; s.ctx = ctx; s.from = "";
  if (DESK_TABS.includes(tab)) s.dBucket[tab] = "active";
  if (calc) { s.cur = calc; if (calc !== "index" && !s.recent.includes(calc)) s.recent.push(calc); }
  s.view = view && VIEWS.some((v) => v[0] === view) ? view : "client";
  /* fresh — расчёт с начала: незаконченный остаётся черновиком в «Моих расчётах». */
  if ((fresh || (ctx && ctx.fresh)) && calc && calc !== "index") { delete s.states[calc]; delete s.sums[calc]; delete s.drafts[calc]; }
  s.preDoor = calc === "doors" ? door : "";
  /* Пример для страницы прототипа: калькулятор дверей открывается с готовыми проёмами на нужном шаге. */
  s.demo = calc === "doors" && demo ? Math.min(Math.max(Math.round(demo), 1), 4) : 0;
  if (s.demo) { delete s.states.doors; delete s.sums.doors; delete s.drafts.doors; }
  s.pickRes = null; s.ask = !!s.demo && !!ask; /* ask — сразу открыть каталог для выбора двери в первый проём */
}
/* Возврат из каталога в расчёт дверей: res — выбранная дверь ({ op, pid, color, size } или { op, manual: true }), null — выбор отменён.
   Расчёт, вид и место, куда уходит итог, остаются как были. */
export function calcHubDoorPick(key, res) {
  const was = cfg; cfg = { ...(cfg || {}), key: () => key }; const s = S(); cfg = was;
  s.pickRes = res || null; s.cur = "doors"; s.tab = "calc"; s.view = "client";
  if (!s.recent.includes("doors")) s.recent.push("doors");
}
/* Старые входы «Расчёт» в заказах и проектах ведут сюда же: тот же калькулятор, итог возвращается туда, откуда открыли. */
const DIR_CALC = { tiles: "tile", wallpaper: "wallpaper" };
function legacyLink(a) {
  const href = a.getAttribute("href") || "", m = href.match(/^\.\.\/door-calc\/(wizard|dir-calc)\.html\?(.*)$/); if (!m) return null;
  const q = new URLSearchParams(m[2]); if (q.get("ctx") !== "lk" || q.get("as") !== "inst") return null;
  const calc = m[1] === "wizard" ? "doors" : DIR_CALC[q.get("dir")]; if (!calc) return null;
  const client = q.get("client") || "", host = q.get("from") === "routes" ? "routes" : "";
  const ctx = q.get("prj") ? { kind: "stage", stage: q.get("prj"), name: "", client } : q.get("order") ? { kind: "order", id: q.get("order"), client, host } : q.get("quote") === "1" ? { kind: "quote", client } : client ? { kind: "order", id: "", client, host } : null;
  return { calc, ctx, door: m[1] === "wizard" ? q.get("door") || "" : "" };
}

let bound = false;
export function hydrateCalcHub(config) {
  cfg = config; ic = config.icon || ic;
  if (!bound) {
    bound = true;
    window.addEventListener("message", (e) => {
      const m = e.data; if (!m || m.rcHub !== 1 || !frame.el || e.source !== frame.el.contentWindow) return;
      const s = S();
      /* Открыто окно внутри калькулятора — панель итога уступает ему место. */
      let modal = false;
      try { modal = !!frame.el.contentDocument?.querySelector(".modal.is-open, .docs, #rcDocView"); } catch (_) { modal = false; }
      if (root()?.classList.toggle("is-modal", modal) !== frame.modal) { frame.modal = modal; viewport(); }
      if (m.type === "ready") { frame.ready = true; fit(true); return sendOpen(); }
      if (m.type === "size") { if (m.h > 40) { frame.el.style.height = `${frame.fit || m.h}px`; viewport(); } window.dispatchEvent(new Event("proto-embed-change")); return; }
      if (m.type === "pick") return setCur(m.calcId);
      /* Калькулятор дверей просит выбрать дверь для проёма в каталоге кабинета: расчёт запоминается, открывается «Каталог» в режиме выбора. */
      if (m.type === "door-pick") { if (!cfg.pickDoor || !m.req) return; s.states.doors = m.state; return cfg.pickDoor(m.req); }
      if (m.type !== "render" || !m.calcId) return;
      const id = m.calcId, moved = id !== s.cur;
      if (id !== "index") { s.states[id] = m.state; s.sums[id] = m.summary || null; const t = m.title || m.summary?.title; if (t && !NAMES[id]) s.names[id] = t; draft(s, id); }
      if (moved) { s.cur = id; s.view = "client"; if (id !== "index" && !s.recent.includes(id)) s.recent.push(id); paintAll(); }
      else if (s.view === "client") paintLive();
      if (m.nav || moved) toTop();
    });
    deskBind();
    const vp = () => viewport();
    window.addEventListener("scroll", vp, { passive: true }); window.addEventListener("resize", () => { fit(); vp(); });
    document.addEventListener("input", (e) => {
      const el = e.target.closest?.("[data-ch-cost]"); if (!el || !root()) return;
      const s = S(), [kind, k] = el.dataset.chCost.split(/:(.*)/), sum = sumOf(s); if (!sum) return;
      ((s.costs[s.cur] ||= {})[kind] ||= {})[k] = Math.max(0, Number(el.value) || 0);
      const list = kind === "buy" ? sum.lines : sum.works, l = list.find((x) => String(x.k) === k);
      const cell = root().querySelector(`[data-ch-rowsum="${CSS.escape(el.dataset.chCost)}"]`); if (cell && l) cell.textContent = rub(l.qty * costOf(s, kind, l));
      const tot = rub(list.reduce((a, x) => a + x.qty * costOf(s, kind, x), 0)); root().querySelectorAll(`[data-ch-total="${kind}"]`).forEach((x) => { x.textContent = tot; });
    });
    for (const ev of ["input", "change"]) document.addEventListener(ev, (e) => { if (e.target.closest?.("#role-dialog [data-sv]")) svRecalc(); });
    document.addEventListener("change", (e) => {
      const el = e.target.closest?.('#role-dialog [data-ch-field="route"]'); if (!el) return;
      const p = cfg.projects().find((r) => r.id === el.value), st = field("stage"); if (!p || !st) return;
      st.innerHTML = stageBlock(p, cfg.stageFor(S().cur), sumOf(S())); paint(); stageReady();
    });
    document.addEventListener("change", (e) => { if (!e.target.matches?.('#role-dialog input[name="ch-stage"]')) return;
      const p = cfg.projects().find((r) => r.id === field("route")?.value), cur = field("stage-cur"), note = field("stage-note"), own = cfg.stageFor(S().cur);
      if (p && cur && note) { cur.innerHTML = stageCur(p, own, e.target.value); note.innerHTML = stageNote(p, own, e.target.value); note.hidden = !note.innerHTML; }
      paint(); stageReady(); });
    /* Список закрывается после выбора мышью или пальцем, а также по Enter; стрелки на клавиатуре список не закрывают. */
    const stageShut = (e) => { const row = e.target.closest?.("#role-dialog .ch-steps-list .ch-step"); if (row) row.closest("details").open = false; };
    document.addEventListener("click", (e) => { if (e.detail > 0) stageShut(e); });
    document.addEventListener("keydown", (e) => { if (e.key === "Enter") stageShut(e); });
    document.addEventListener("click", (e) => {
      const nav = e.target.closest?.('[data-action="nav:calc"]');
      if (nav) { const s = S(); s.tab = "calc"; s.ctx = null; s.view = "client"; if (s.pinned[0]) s.cur = s.pinned[0]; return; }
      const a = e.target.closest?.("a[href]"), old = a && !a.closest("[data-ch-root]") ? legacyLink(a) : null;
      if (old) { e.preventDefault(); e.stopPropagation(); cfg.closeDialog?.(); primeCalcHub(cfg.key(), { calc: old.calc, ctx: old.ctx ? { ...old.ctx, fresh: !old.ctx.id && old.ctx.kind !== "stage" } : null, door: old.door }); return cfg.go(); }
      const el = e.target.closest?.("[data-ch-action]"); if (!el || el.disabled) return;
      const s = S(), [act, arg] = el.dataset.chAction.split(/:(.*)/), sum = sumOf(s), embed = !!el.closest("[data-ch-embed]");
      /* Лента расчётов вне раздела: отбор перерисовывает страницу, расчёт открывается в разделе «Калькулятор». */
      if (embed) { const done = deskAct(s, act, arg, el); if (done !== undefined) return done; }
      if (embed && act === "filter") { s.filter = arg; return refresh(); }
      if (embed && act === "qfilter") { s.qFilter = arg; s.dBucket.quotes = "active"; return refresh(); }
      if (embed && act === "bfilter") { s.bFilter = arg; s.dBucket.buys = "active"; return refresh(); }
      if (embed && act === "bseller") { s.bSeller = arg === "*" ? "" : arg; return refresh(); }
      if (embed && ["b-next", "b-send", "b-off", "b-back"].includes(act)) { const b = s.buys.find((x) => x.id === arg); if (!b) return null;
        if (act === "b-send") { if (b.status !== "draft") return null; b.status = "sent"; b.hide = reqHide(); b.date = "сейчас"; copyText(`remcard.ru/r/${b.id}k7z`); cfg.notify("Ссылка на заявку скопирована. Отправьте её продавцу"); }
        else if (act === "b-off") { b.was = b.status; b.status = "off"; cfg.notify("Заявка отменена"); }
        else if (act === "b-back") { b.status = b.was || "draft"; cfg.notify("Заявка возвращена в работу"); }
        else { const next = B_NEXT[b.status]; if (!next) return null; b.status = next; cfg.notify(next === "paid" ? "Оплата отмечена. Продавец увидит её по своей ссылке" : "Товар получен"); }
        cfg.closeDialog?.(); return refresh(); }
      if (embed && act === "b-link") { copyText(`remcard.ru/r/${arg}k7z`); cfg.notify("Ссылка на заявку скопирована"); return null; }
      if (embed && act === "b-card") { const b = s.buys.find((x) => x.id === arg); if (!b) return null; cfg.openDialog(`Заявка · ${b.seller || "продавец не указан"}`, buyCard(s, b)); wide(); return paint(); }
      if (embed && act === "b-inv") return cfg.notify("Демо: счёт продавца откроется в PDF. Оплата — по реквизитам продавца, вне RemCard");
      if (embed && act === "sv-open") { const b = s.buys.find((x) => x.id === arg); if (!b) return null; cfg.openDialog(b.hide?.me ? "Заявка" : `Заявка от: ${String(cfg.me() || "покупатель").replace(/\s*·\s*демо$/i, "")}`, sellerView(s, b)); wide(); return paint(); }
      if (embed && act === "sv-attach") { const no = `Счёт № ${300 + s.buySeq} от ${new Date().toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" })}`, w = el.closest("[data-sv]"); if (!w) return null;
        w.dataset.svInvoice = no; el.outerHTML = `<span class="ch-sv-file" data-testid="ch-sv-file">${ic("file-check")}<span>${no} · PDF</span></span>`; w.querySelector('[data-testid="ch-sv-send"]').disabled = false; return paint(); }
      if (embed && act === "sv-send") { const b = s.buys.find((x) => x.id === arg), w = el.closest("[data-sv]"); if (!b || !w) return null;
        const prices = {}, av = {}; w.querySelectorAll("[data-sv-row]").forEach((r) => { prices[r.dataset.svRow] = Math.max(0, Number(r.querySelector("[data-sv-price]").value) || 0); av[r.dataset.svRow] = r.querySelector("[data-sv-av]").value; });
        b.ans = { prices, av, term: w.querySelector('[data-ch-field="term"]')?.value.trim() || "", invoice: w.dataset.svInvoice || "Счёт" }; b.total = ansTotal(b); b.status = "invoiced";
        /* Цены продавца становятся закупочными в расчёте, если в калькуляторе сейчас этот же расчёт. */
        const same = s.drafts[b.calcId] === b.jid && s.sums[b.calcId];
        if (same) { const c = ((s.costs[b.calcId] ||= {}).buy ||= {}); (b.lines || []).forEach((l) => { if (av[l.k] !== "no") c[l.k] = prices[l.k]; }); }
        cfg.closeDialog?.(); cfg.notify(`Демо: продавец ответил, счёт на ${rub(b.total)}${same ? ". Цены закупки в расчёте обновлены" : ""}`); return refresh(); }
      if (embed && act === "sv-ship") { const b = s.buys.find((x) => x.id === arg); if (!b || b.status !== "paid") return null; b.status = "shipped"; cfg.closeDialog?.(); cfg.notify("Демо: продавец отметил отгрузку"); return refresh(); }
      if (embed && act === "b-open") { const b = s.buys.find((x) => x.id === arg); if (!b) return null; const j = s.journal.find((x) => x.id === b.jid);
        if (j?.state) { s.states[j.calcId] = j.state; s.drafts[j.calcId] = j.id; }
        cfg.closeDialog?.(); s.ctx = null; s.from = "buys"; s.cur = b.calcId; s.tab = "calc"; s.view = s.sums[b.calcId] ? "buy" : "client"; if (!s.recent.includes(b.calcId)) s.recent.push(b.calcId); return openCalc(); }
      if (embed && ["q-order", "q-lost", "q-back", "o-done", "o-back"].includes(act)) { const j = s.journal.find((x) => x.id === arg); if (!j) return null;
        if (act === "q-order") { j.status = "order"; j.no = ++s.ordSeq; j.date = "сейчас"; return goTab("orders", `Заказ № ${j.no} создан${j.who ? `: ${j.who}` : ""}`); }
        j.status = act === "q-lost" ? "lost" : act === "q-back" ? (j.doc ? "client" : "quote") : act === "o-done" ? "done" : "order";
        cfg.notify(act === "q-lost" ? "Просчёт отмечен как отказ" : act === "q-back" ? "Просчёт возвращён в работу" : act === "o-done" ? `Заказ № ${j.no} выполнен` : `Заказ № ${j.no} снова в работе`);
        if (el.closest("#role-dialog")) cfg.closeDialog?.();
        return refresh(); }
      if (embed && act === "q-drafts") { s.ctx = null; s.from = ""; s.tab = "journal"; s.filter = "draft"; return root() ? paintAll() : cfg.go(); }
      if (embed && act === "jopen") { const j = s.journal.find((x) => x.id === arg); if (!j) return null; if (noCalc(j)) { cfg.openDialog(`Заказ № ${j.no}`, orderCard(s, j)); return paint(); } if (j.state) { s.states[j.calcId] = j.state; s.drafts[j.calcId] = j.id; } s.ctx = j.status === "incoming" ? { kind: "copy", from: j.who, prices: true } : null; s.from = el.closest('[data-testid="calc-orders-embed"]') ? "orders" : el.closest('[data-testid="calc-quotes-embed"]') ? "quotes" : el.closest('[data-testid="calc-tasks-embed"]') ? "tasks" : ""; cfg.closeDialog?.(); s.cur = j.calcId; s.tab = "calc"; s.view = "client"; if (!s.recent.includes(j.calcId)) s.recent.push(j.calcId); return openCalc(); }
      switch (act) {
        case "tab": s.tab = arg; if (arg !== "calc") s.from = ""; paintAll(); if (arg === "calc") { loadFrame(); viewport(); } return toTop();
        case "reload-frame": framePages.delete(frame.app === "doors" ? "../door-calc/wizard.html" : "../client/index.html"); frame.el = null; frame.ready = false; return loadFrame();
        case "open": return setCur(arg);
        case "view": if (!sum && arg !== "client") return null; s.view = arg; paintLive(); if (arg === "client") viewport(); return null;
        case "pin": s.pinned = s.pinned.includes(s.cur) ? s.pinned.filter((x) => x !== s.cur) : [s.cur, ...s.pinned].slice(0, 4); set("strip", stripHtml(s)); paint(); return cfg.notify(s.pinned.includes(s.cur) ? "Закреплено: раздел будет открываться с этого расчёта" : "Откреплено");
        case "filter": s.filter = arg; return paintAll();
        case "ctx-off": s.ctx = null; return paintAll();
        case "back-list": return goTab(s.from || "quotes");
        case "jopen": { const j = s.journal.find((x) => x.id === arg); if (!j) return null; if (noCalc(j)) { cfg.openDialog(`Заказ № ${j.no}`, orderCard(s, j)); return paint(); } if (j.state) { s.states[j.calcId] = j.state; s.drafts[j.calcId] = j.id; } s.ctx = j.status === "incoming" ? { kind: "copy", from: j.who, prices: true } : null; return setCur(j.calcId); }
        case "copy": { const m = money(s, sum), buy = arg === "buy", list = buy ? sum.lines : sum.works; copyText([sum.title, ...list.map((l) => `${l.n}: ${qty(l.qty)} ${l.unit || ""} × ${num(costOf(s, arg, l))} ₽`), `Итого: ${rub(buy ? m.buy : m.crew)}`].join("\n")); return cfg.notify(buy ? "Список закупки скопирован" : "Задание монтажникам скопировано"); }
        case "client": cfg.openDialog("Отправить клиенту", clientDialog(s)); return paint();
        case "seller": cfg.openDialog("Заявка продавцу", clientDialog(s, true)); return paint();
        case "crew": cfg.openDialog("Задание монтажникам", clientDialog(s, "crew")); return paint();
        case "crew-doc": { const who = field("who")?.value.trim() || ""; s.tasks = s.tasks || {}; s.tasks[s.cur] = who; saveTask(s, who); cfg.closeDialog(); paintAll(); openOffer(s, who, "task"); return null; }
        case "who-pick": { const f = field("who"); if (f) { f.value = arg; f.focus(); } return null; }
        case "seller-link": { const who = field("who")?.value.trim() || ""; s.reqs[s.cur] = who; saveBuy(s, who, true); copyText(docLink(s, "req")); cfg.closeDialog(); paintAll(); return cfg.notify(cfg.buys?.() ? "Ссылка на заявку скопирована. Заявка сохранена в «Закупки»" : "Ссылка на заявку скопирована. Продавец ответит по ней ценой и наличием"); }
        case "seller-doc": { const who = field("who")?.value.trim() || ""; s.reqs[s.cur] = who; saveBuy(s, who, false); cfg.closeDialog(); paintAll(); openOffer(s, who, "req"); return null; }
        case "all-new": cfg.wizardNew(); return paintAll();
        case "all-open": cfg.wizardOpen(); return cfg.routes();
        case "peer": cfg.openDialog("Передать коллеге", peerDialog(s)); return paint();
        case "quote": { const who = s.ctx?.client || sum?.client || ""; if (!sum) return null; if (who) return saveQuote(s, who); cfg.openDialog("В просчёты", quoteDialog(s)); return paint(); }
        case "quote-ok": return saveQuote(s, field("who")?.value.trim() || "");
        case "place": return place(s);
        case "client-link": { const who = field("who")?.value.trim() || ""; mark(s, "client", who, "ссылка"); copyText(linkOf(s)); cfg.closeDialog(); paintAll(); return cfg.notify(cfg.quotes?.() ? "Ссылка скопирована. Расчёт сохранён в «Просчёты»" : "Ссылка скопирована. Расчёт сохранён в «Мои расчёты»"); }
        case "client-kp": { const who = field("who")?.value.trim() || ""; mark(s, "client", who, "КП, PDF"); cfg.closeDialog(); paintAll(); openOffer(s, who); return null; }
        case "peer-ok": copyText(linkOf(s)); mark(s, "peer", "", field("prices")?.checked ? "с ценами" : "без цен"); cfg.closeDialog(); paintAll(); return cfg.notify("Ссылка для коллеги скопирована");
        case "peer-look": { const prices = !!field("prices")?.checked; mark(s, "peer", "", prices ? "с ценами" : "без цен"); cfg.closeDialog(); s.ctx = { kind: "copy", from: cfg.me(), prices }; s.view = "client"; paintAll(); return toTop(); }
        case "project-ok": { const route = field("route")?.value, stage = stageValue(), p = cfg.projects().find((r) => r.id === route); cfg.closeDialog(); mark(s, "project", p?.name || "", ""); return cfg.place({ kind: "route", routeId: route, stage }, sum); }
        default: return null;
      }
    }, true);
  }
  const r = root(); if (!r || r.dataset.on) return;
  r.dataset.on = "1";
  const s = S(); if (!s.cur) s.cur = s.pinned[0] || cfg.defaults()[0] || "index";
  r.innerHTML = `<div data-ch-part="back"></div><div class="or-tabs ch-tabs" data-ch-part="tabs"></div><div data-ch-part="ctx"></div>
    <div data-ch-pane="calc"><div class="ch-strip" data-ch-part="strip" aria-label="Мои калькуляторы"></div><div class="ch-head" data-ch-part="head"></div>
      <div class="ch-stage"><div class="ch-frame" data-ch-part="frame"></div><div class="ch-master" data-ch-part="master" hidden></div><div class="ch-wiz" data-ch-part="wiz" hidden></div></div><div class="ch-bar" data-ch-part="bar"></div></div>
    <div class="ch-journal" data-ch-pane="journal" hidden></div>`;
  frame.el = null; frame.ready = false;
  paintAll(); if (S().tab === "calc") loadFrame();
}
