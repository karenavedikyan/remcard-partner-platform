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
const bl = (k, n, qty, est, unit = "шт") => ({ k, n, qty, unit, est });
/* Ответ продавца: цены и наличие по позициям, срок и счёт. */
const ansOf = (lines, term, invoice, av = {}) => ({ prices: Object.fromEntries(lines.map((l) => [l.k, l.est])), av: Object.fromEntries(lines.map((l) => [l.k, av[l.k] || "in"])), term, invoice });
const ansTotal = (b) => Math.round((b.lines || []).reduce((a, l) => a + (b.ans.av[l.k] === "no" ? 0 : l.qty * (b.ans.prices[l.k] || 0)), 0));
const seedBuy = (o, lines, ans) => { const b = { ...o, lines, n: lines.length, ans: ans || null }; b.total = ans ? ansTotal(b) : Math.round(lines.reduce((a, l) => a + l.qty * l.est, 0)); return b; };
const doorLines = (a, b2, n) => [bl("d1", "Полотно Шторм-2, Белый · 2000×800", a, 10741), bl("d2", "Полотно Шторм-2, Белый · 2000×600", b2, 10741), bl("d3", "Коробка, Белый · телескопический погонаж", n, 1403), bl("d4", "Добор 100 мм, Белый", n, 1017), bl("d5", "Наличник, Белый", n * 2, 564), bl("d6", "Петля врезная TD100-4S", n * 2, 116), bl("d7", "Ручка FLAT TDAL 301-01", n, 890), bl("d8", "Защёлка магнитная", n, 420)];
const B_OPEN = ["sent", "invoiced", "paid", "shipped"];
const SEED_BUYS = () => { const ceil = [bl("c1", "Полотно ПВХ матовое", 42, 310, "м²"), bl("c2", "Профиль стеновой", 58, 95, "м"), bl("c3", "Вставка-заглушка", 58, 28, "м"), bl("c4", "Платформа под светильник", 14, 85), bl("c5", "Гарпун", 58, 22, "м"), bl("c6", "Обвод трубы", 4, 60)];
  const d4 = doorLines(3, 1, 4), d5 = doorLines(3, 2, 5);
  return [
    seedBuy({ id: "b4", calcId: "doors", jid: "jq2", seller: "Двери Юг", title: "Двери и проёмы", status: "sent", date: "вчера" }, doorLines(2, 1, 3)),
    seedBuy({ id: "b3", calcId: "ceiling", jid: "jo2", seller: "СтройДвор", title: "Натяжные потолки", status: "invoiced", date: "21.12" }, ceil, ansOf(ceil, "2 дня", "Счёт № 318 от 21.12", { c6: "order" })),
    seedBuy({ id: "b2", calcId: "doors", jid: "j2", seller: "Тандор", title: "Двери и проёмы", status: "paid", date: "19.12" }, d4, ansOf(d4, "3–5 дней", "Счёт № Т-2041 от 19.12")),
    seedBuy({ id: "b1", calcId: "doors", jid: "jo1", seller: "Двери Юг", title: "Двери и проёмы", status: "received", date: "15.12" }, d5, ansOf(d5, "3 дня", "Счёт № 1127 от 15.12", { d8: "no" })),
  ]; };
const SEED_BUY_IDS = new Set(["b1", "b2", "b3", "b4"]);
const leadKey = (key) => /^(store|company):|^employee:(store|company)$/.test(String(key));
const SEED_DEALS = () => [
  { id: "jq2", calcId: "doors", title: "Двери и проёмы", meta: "3 проёма", total: 88525, status: "quote", who: "Дмитрий Орлов", date: "вчера", doc: "" },
  { id: "jo2", calcId: "ceiling", title: "Натяжные потолки", meta: "42 м² · 3 комнаты", total: 61400, status: "order", no: 47, who: "Марина Ковалёва", date: "20.12", doc: "" },
  { id: "jo1", calcId: "doors", title: "Двери и проёмы", meta: "5 проёмов", total: 142300, status: "done", no: 46, who: "Сергей Ильин", date: "14.12", doc: "" },
];
const VIEWS = [["client", "Клиенту", "user-round"], ["buy", "Закупка", "shopping-cart"], ["crew", "Монтажникам", "hard-hat"], ["profit", "Прибыль", "trending-up"]];

const mem = new Map();
function S() {
  const key = cfg.key();
  if (!mem.has(key)) {
    mem.set(key, { tab: "calc", cur: "", view: "client", pinned: [], recent: [], states: {}, sums: {}, names: {}, costs: {}, drafts: {}, reqs: {}, tasks: {}, ctx: null, filter: "all", seq: 4, qFilter: "open", ordSeq: 47,
      buys: leadKey(key) ? SEED_BUYS() : [], buySeq: 4, bFilter: "all", bSeller: "",
      journal: [
        /* Незаконченный расчёт: в «Просчёты» не попадает, там на него ведёт строка «Незаконченные расчёты». */
        ...(leadKey(key) ? [{ id: "jd1", calcId: "doors", title: "Двери и проёмы", meta: "2 проёма", total: 41300, status: "draft", who: "", date: "сегодня, 09:15", doc: "" }] : []),
        ...(leadKey(key) ? SEED_DEALS().slice(0, 1) : []),
        { id: "j3", calcId: "ceiling", title: "Натяжные потолки", meta: "15,1 м² · 1 комната", total: 21028, status: "client", who: "Анна Смирнова", date: "сегодня, 10:40", doc: "ссылка" },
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
    : c.kind === "order" ? `Расчёт для заказа${c.client ? ` · ${esc(c.client)}` : ""}. Итог вернётся в заказ.` : "Новый просчёт. Итог попадёт в «Просчёты».";
  return `<div class="ch-ctx" data-testid="ch-ctx">${ic(c.kind === "copy" ? "copy" : "corner-down-left")}<span>${text}</span><button type="button" class="ch-link" data-ch-action="ctx-off">${c.kind === "copy" ? "Закрыть" : "Отменить"}</button></div>`;
}
function stripHtml(s) {
  const chip = (id) => `<button type="button" class="ch-chip ${s.cur === id ? "is-on" : ""}" data-ch-action="open:${id}" data-testid="ch-chip-${id}" aria-pressed="${s.cur === id}">${s.pinned.includes(id) ? ic("pin") : ""}<span>${esc(short(s, id))}</span></button>`;
  const on = s.pinned.includes(s.cur);
  /* «Закрепить» стоит в ленте калькуляторов: шапка над расчётом появляется только вместе с итогом. */
  const pin = s.cur === "index" ? "" : `<button type="button" class="ch-pin ${on ? "is-on" : ""}" data-ch-action="pin" data-testid="ch-pin" aria-pressed="${on}" aria-label="${on ? "Открепить расчёт" : "Закрепить расчёт"}" title="${on ? "Открепить" : "Закрепить: раздел будет открываться с этого расчёта"}">${ic(on ? "pin-off" : "pin")}</button>`;
  return `${mine(s).map(chip).join("")}${pin}<button type="button" class="ch-chip ch-chip--all ${s.cur === "index" ? "is-on" : ""}" data-ch-action="open:index" data-testid="ch-chip-index" aria-pressed="${s.cur === "index"}">${ic("layout-grid")}<span>Все</span></button>`;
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
  const third = t ? `<button type="button" class="btn ${back ? "primary" : ""}" data-ch-action="place" data-testid="ch-place" ${off}>${ic(t === "order" || c?.kind === "order" || c?.kind === "quote" ? "clipboard-check" : "folder-plus")}<span>${back ? (c.kind === "order" ? "Вернуть в заказ" : c.kind === "quote" ? "В просчёты" : "Вернуть в проект") : t === "order" ? "В заказ" : "В проект"}</span></button>` : "";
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
  const rows = list.filter(match);
  return `<div class="ch-filters">${kinds.map(([id, label]) => `<button type="button" class="ch-chip ${s.filter === id ? "is-on" : ""}" data-ch-action="filter:${id}" aria-pressed="${s.filter === id}">${label}</button>`).join("")}</div>
    ${rows.length ? `<section class="panel ch-list" data-testid="ch-journal">${rows.map((j) => { const [label, tone] = STATUS[j.status]; return `<button type="button" class="ch-row" data-ch-action="jopen:${j.id}" data-testid="ch-j-${j.id}"><span class="ch-row-main"><strong>${esc(j.title)}</strong><small>${[j.meta, j.who, j.date].filter(Boolean).map(esc).join(" · ")}</small></span><span class="ch-row-side"><b>${rub(j.total)}</b><span class="pill ${tone}">${label}</span></span></button>`; }).join("")}</section>` : `<section class="panel ch-empty"><p class="muted">Здесь появятся расчёты: черновики и всё, что вы отправили клиенту, коллеге или в работу.</p></section>`}`;
}
/* Расчёт открыт из «Заказов» или «Просчётов» раздела «Клиенты»: над вкладками кнопка возврата к этому списку. */
function backHtml(s) {
  return s.from && s.tab === "calc" ? `<button type="button" class="ch-back" data-ch-action="back-list" data-testid="ch-back">${ic("chevron-left")}<span>${s.from === "orders" ? "Все заказы" : s.from === "buys" ? "Все закупки" : "Все просчёты"}</span></button>` : "";
}
function tabsHtml(s) {
  return `<button type="button" class="or-tab ${s.tab === "calc" ? "is-on" : ""}" data-ch-action="tab:calc" data-testid="ch-tab-calc">Калькулятор</button><button type="button" class="or-tab ${s.tab === "journal" ? "is-on" : ""}" data-ch-action="tab:journal" data-testid="ch-tab-journal">Мои расчёты · ${hubJournal(s).length}</button>`;
}

/* ---------- отрисовка частями: рамка с калькулятором не перезагружается ---------- */
const frame = { el: null, app: "", ready: false, fit: 0 };
function set(name, html) { const el = part(name); if (el) el.innerHTML = html; }
function paintAll() {
  const s = S(), r = root(); if (!r) return;
  r.setAttribute("data-ch-tab", s.tab);
  set("back", backHtml(s)); set("tabs", tabsHtml(s)); set("ctx", ctxHtml(s));
  r.querySelector('[data-ch-pane="calc"]').hidden = s.tab !== "calc";
  const jp = r.querySelector('[data-ch-pane="journal"]'); jp.hidden = s.tab !== "journal"; jp.innerHTML = s.tab === "journal" ? journalHtml(s) : "";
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
function draft(s, id) {
  const sum = s.sums[id]; if (!sum) return;
  let j = s.journal.find((x) => x.id === s.drafts[id]);
  if (j && j.status !== "draft" && j.sig === sig(sum)) { j.state = s.states[id]; return; }
  if (!j || j.status !== "draft") { j = { id: `j${++s.seq}`, calcId: id, status: "draft", who: s.ctx?.client || "", doc: "" }; s.journal.unshift(j); s.drafts[id] = j.id; }
  Object.assign(j, { title: sum.title || full(s, id), meta: sum.meta || "", total: sum.total, date: "сейчас", state: s.states[id], sig: sig(sum) });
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
const buyWho = (s, b) => { const j = s.journal.find((x) => x.id === b.jid); return j ? (j.no ? `заказ № ${j.no}${j.who ? ` · ${j.who}` : ""}` : j.who || "") : ""; };
const buyMiss = (b) => (b.ans ? (b.lines || []).filter((l) => b.ans.av[l.k] === "no").length : 0);
/* Таблица позиций. Без ответа — название и количество; с ответом — цена продавца, наличие и сумма. */
function buyTable(b) {
  const a = b.ans, lines = b.lines || [];
  return `<section class="ch-bt ${a ? "" : "ch-bt--q"}" data-testid="ch-bt"><div class="ch-bt-r ch-bt-h"><span>Позиция</span><span>Кол-во</span>${a ? "<span>Цена</span><span>Наличие</span><span>Сумма</span>" : ""}</div>
    ${lines.map((l) => { const no = a && a.av[l.k] === "no"; return `<div class="ch-bt-r ${no ? "is-no" : ""}"><strong>${esc(l.n)}</strong><span>${qty(l.qty)} ${esc(l.unit)}</span>${a ? `<span>${no ? "—" : rub(a.prices[l.k] || 0)}</span><span>${B_AV[a.av[l.k]] || ""}</span><b>${no ? "—" : rub(l.qty * (a.prices[l.k] || 0))}</b>` : ""}</div>`; }).join("")}
    ${a ? `<div class="ch-bt-f"><span>Итого</span><strong data-testid="ch-bt-total">${rub(ansTotal(b))}</strong></div>` : ""}</section>`;
}
/* Карточка заявки у покупателя: что ответил продавец и одно следующее действие. */
function buyCard(s, b) {
  const [label, tone] = B_ST[b.status], a = b.ans, miss = buyMiss(b);
  const main = b.status === "draft" ? dealBtn("b-send", b.id, `${ic("send")}<span>Отправить</span>`, "primary") : b.status === "invoiced" ? dealBtn("b-next", b.id, `${ic("check")}<span>Оплачена</span>`, "primary") : b.status === "shipped" ? dealBtn("b-next", b.id, `${ic("check")}<span>Получена</span>`, "primary") : "";
  const wait = { sent: "Ждём ответ продавца по ссылке: цены, наличие и счёт.", paid: "Оплата отмечена. Ждём отгрузку от продавца.", invoiced: "Оплатите по счёту продавца и отметьте оплату.", shipped: "Продавец отгрузил товар. Отметьте получение." }[b.status];
  return `<div class="stack ch-dialog ch-bc" data-ch-embed data-testid="ch-dialog-buy" data-buy-status="${b.status}"><p class="ch-dsum"><span class="pill ${tone}">${label}</span> <strong>${esc(b.title)}</strong>${[buyWho(s, b), b.date].filter(Boolean).map((x) => ` · ${esc(x)}`).join("")}</p>
    ${buyTable(b)}
    ${a ? `<div class="ch-bmeta"><span>Срок поставки: <b>${esc(a.term || "не указан")}</b></span>${miss ? `<span class="ch-bwarn">Нет в наличии: ${miss}</span>` : ""}<button type="button" class="ch-link" data-ch-action="b-inv:${b.id}" data-testid="ch-b-inv">${ic("file-text")} ${esc(a.invoice)}</button></div>` : ""}
    ${wait ? `<p class="ch-hint">${ic("info")}<span>${wait}</span></p>` : ""}
    <div class="ch-dfoot">${b.status === "draft" || b.status === "off" ? "" : `<button type="button" class="ch-link" data-ch-action="sv-open:${b.id}" data-testid="ch-sv-open">Как видит продавец (демо)</button>`}${["sent", "invoiced", "paid"].includes(b.status) ? `<button type="button" class="btn" data-ch-action="b-link:${b.id}" data-testid="ch-b-link">${ic("copy")}<span>Скопировать ссылку</span></button>` : ""}<button type="button" class="btn" data-ch-action="b-open:${b.id}" data-testid="ch-b-calc">${ic("calculator")}<span>Открыть расчёт</span></button>${main}</div></div>`;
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
    <p class="ch-hint">${ic("info")}<span>Сохранится в «Клиенты» → «Просчёты».</span></p>
    <div class="ch-dfoot"><button type="button" class="btn primary" data-ch-action="quote-ok" data-testid="ch-quote-ok">${ic("clipboard-list")}<span>Сохранить</span></button></div></div>`;
}
function saveQuote(s, who) {
  mark(s, "quote", who, "");
  cfg.closeDialog?.();
  const j = s.journal.find((x) => x.id === s.drafts[s.cur]);
  if (j && O_ALL.includes(j.status)) return cfg.toQuotes?.("orders", `Этот расчёт уже в заказе № ${j.no}`);
  cfg.toQuotes?.("quotes", "Расчёт сохранён в «Просчёты»");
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
  if (!back && t === "project") return cfg.openDialog("В проект", projectDialog(s)), paint(), stageReady();
  const how = back || { kind: "quote" };
  mark(s, how.kind === "route" || how.kind === "stage" ? "project" : "order", how.name || how.client || sum.client || "", "");
  s.ctx = null;
  cfg.place(how, sum);
}

/* ---------- журнал вне раздела ---------- */
/* Раздел «Клиенты» → «Заказы» в общем кабинете магазина (lead-desk.js): та же лента «Мои расчёты» с теми же действиями.
   Расчёт открывается в калькуляторе, оттуда уходит клиенту (КП) или коллеге. Примеры журнала в пустом кабинете не показываются. */
const SEED_JOURNAL = new Set(["j1", "j2", "j3", "jq2", "jo2", "jo1", "jd1"]);
const stateOf = (key) => { const was = cfg; cfg = { ...(cfg || {}), key: () => key }; const s = S(); cfg = was; return s; };
const journalOf = (key, empty) => stateOf(key).journal.filter((j) => !(empty && SEED_JOURNAL.has(j.id)));
export const calcJournalCount = (key, empty) => journalOf(key, empty).length;
/* Кнопка «Калькулятор» в других разделах (lead-desk.js): та же лента «Мои», что в разделе — закреплённые, недавние и расчёты по профилю партнёра. */
export function calcHubPicks(key, defaults = []) {
  const was = cfg; cfg = { ...(cfg || {}), key: () => key, defaults: () => defaults };
  const s = S(), list = mine(s).map((id) => ({ id, title: full(s, id) }));
  cfg = was;
  return list;
}
/* Одна строка для просчёта и заказа: слева клиент и что считали (открывает расчёт), справа сумма, состояние и действие. */
const dealRow = (j, acts) => { const [label, tone] = Q_ST[j.status] || STATUS[j.status];
  return `<div class="ch-deal" data-testid="ch-deal-${j.id}" data-deal-status="${j.status}"><button type="button" class="ch-row ch-deal-main" data-ch-action="jopen:${j.id}" data-testid="ch-deal-open-${j.id}"><span class="ch-row-main"><strong>${j.no ? `№ ${j.no} · ` : ""}${esc(j.who || "Клиент не указан")}</strong><small>${[j.title, j.meta, j.date].filter(Boolean).map(esc).join(" · ")}</small></span><span class="ch-row-side"><b>${rub(j.total)}</b><span class="pill ${tone}">${label}</span></span></button><div class="ch-deal-acts">${acts}</div></div>`; };
const dealBtn = (act, id, label, cls = "") => `<button type="button" class="btn ${cls}" data-ch-action="${act}:${id}" data-testid="ch-${act}-${id}">${label}</button>`;
const dealsOf = (key, empty, set) => journalOf(key, empty).filter((j) => set.includes(j.status));
export const calcDealsCount = (key, empty) => ({ quotes: dealsOf(key, empty, Q_OPEN).length, orders: dealsOf(key, empty, ["order"]).length });
/* newBtn — кнопка «Новый расчёт» (calcPickerHtml из lead-desk.js): стоит над списком и на пустом экране, открывает калькулятор с начала. */
export function renderCalcQuotes(key, { empty = false, manage = true, newBtn = "" } = {}) {
  const s = stateOf(key), all = dealsOf(key, empty, Q_ALL), f = s.qFilter === "lost" || s.qFilter === "all" ? s.qFilter : "open";
  /* Черновики в «Просчёты» не попадают: над списком строка с их числом, она открывает «Мои расчёты» → «Черновики». */
  const drafts = journalOf(key, empty).filter((j) => j.status === "draft").length;
  const draftsRow = drafts ? `<button type="button" class="ch-drafts" data-ch-action="q-drafts" data-testid="ch-q-drafts">${ic("file-pen-line")}<span>Незаконченные расчёты: ${drafts}</span>${ic("chevron-right")}</button>` : "";
  if (!all.length) return `<div class="ch ch--embed" data-ch-embed data-testid="calc-quotes-embed">${draftsRow}<section class="panel ch-empty" data-testid="ch-q-empty"><p class="muted">Здесь будут расчёты для клиентов, которые ещё думают. Посчитайте в калькуляторе и нажмите «В просчёты». Когда клиент согласится, просчёт станет заказом одной кнопкой.</p>${newBtn}</section></div>`;
  const inF = (j, id) => (id === "open" ? Q_OPEN.includes(j.status) : id === "lost" ? j.status === "lost" : true), rows = all.filter((j) => inF(j, f));
  const chip = (id, label) => `<button type="button" class="ch-chip ${f === id ? "is-on" : ""}" data-ch-action="qfilter:${id}" data-testid="ch-q-filter-${id}" aria-pressed="${f === id}">${label} · ${all.filter((j) => inF(j, id)).length}</button>`;
  return `<div class="ch ch--embed" data-ch-embed data-testid="calc-quotes-embed"><div class="ch-qhead"><div class="ch-filters">${chip("open", "Открытые")}${chip("lost", "Отказ")}${chip("all", "Все")}</div>${newBtn}</div>${draftsRow}
    ${rows.length ? `<section class="panel ch-list ch-deals" data-testid="ch-quotes">${rows.map((j) => dealRow(j, j.status === "lost" ? dealBtn("q-back", j.id, "Вернуть") : `${manage ? dealBtn("q-order", j.id, "В заказ", "primary") : ""}${dealBtn("q-lost", j.id, "Отказ")}`)).join("")}</section>` : `<section class="panel ch-empty"><p class="muted">Здесь пусто.</p></section>`}</div>`;
}
export function renderCalcOrders(key, { empty = false, manage = true } = {}) {
  const all = dealsOf(key, empty, O_ALL).sort((a, b) => (a.status === b.status ? (b.no || 0) - (a.no || 0) : a.status === "order" ? -1 : 1));
  return `<div class="ch ch--embed" data-ch-embed data-testid="calc-orders-embed">${all.length ? `<section class="panel ch-list ch-deals" data-testid="ch-orders">${all.map((j) => dealRow(j, !manage ? "" : j.status === "order" ? dealBtn("o-done", j.id, "Выполнен") : dealBtn("o-back", j.id, "Вернуть в работу"))).join("")}</section>`
    : `<section class="panel ch-empty" data-testid="ch-o-empty"><p class="muted">Заказ появляется из просчёта: когда клиент согласился, нажмите «В заказ» во вкладке «Просчёты».</p></section>`}</div>`;
}
/* Вкладка «Закупки»: все заявки продавцам, отбор по продавцу и по состоянию. Строка открывает карточку заявки (buyCard), из неё — расчёт в виде «Закупка». */
const buysOf = (key, empty) => stateOf(key).buys.filter((b) => !(empty && SEED_BUY_IDS.has(b.id)));
export const calcBuysCount = (key, empty) => buysOf(key, empty).filter((b) => B_OPEN.includes(b.status)).length;
export function renderCalcBuys(key, { empty = false } = {}) {
  const s = stateOf(key), all = buysOf(key, empty);
  if (!all.length) return `<div class="ch ch--embed" data-ch-embed data-testid="calc-buys-embed"><section class="panel ch-empty" data-testid="ch-b-empty"><p class="muted">Здесь будут заявки продавцам. В калькуляторе откройте вид «Закупка» и нажмите «Заявка продавцу».</p></section></div>`;
  const name = (b) => b.seller || "Продавец не указан", sellers = [...new Set(all.map(name))];
  const seller = sellers.includes(s.bSeller) ? s.bSeller : "", bySeller = all.filter((b) => !seller || name(b) === seller);
  const st = bySeller.some((b) => b.status === s.bFilter) ? s.bFilter : "all", rows = bySeller.filter((b) => st === "all" || b.status === st);
  const chip = (act, id, label, on, tid) => `<button type="button" class="ch-chip ${on ? "is-on" : ""}" data-ch-action="${act}:${esc(id)}" data-testid="${tid}" aria-pressed="${on}">${esc(label)}</button>`;
  const acts = (b) => (b.status === "draft" ? dealBtn("b-send", b.id, "Отправить", "primary") : b.status === "sent" ? dealBtn("sv-open", b.id, "Ответ (демо)") : b.status === "invoiced" ? dealBtn("b-next", b.id, "Оплачена", "primary") : b.status === "paid" ? dealBtn("sv-open", b.id, "Отгрузка (демо)") : b.status === "shipped" ? dealBtn("b-next", b.id, "Получена", "primary") : b.status === "off" ? dealBtn("b-back", b.id, "Вернуть") : "")
    + (["draft", "sent", "invoiced"].includes(b.status) ? dealBtn("b-off", b.id, "Отменить") : "");
  const row = (b) => { const [label, tone] = B_ST[b.status];
    return `<div class="ch-deal" data-testid="ch-buy-${b.id}" data-buy-status="${b.status}"><button type="button" class="ch-row ch-deal-main" data-ch-action="b-card:${b.id}" data-testid="ch-buy-open-${b.id}"><span class="ch-row-main"><strong>${esc(name(b))}</strong><small>${[b.title, posWord(b.n), buyWho(s, b), buyMiss(b) ? `нет в наличии: ${buyMiss(b)}` : "", b.date].filter(Boolean).map(esc).join(" · ")}</small></span><span class="ch-row-side"><b>${rub(b.total)}</b><span class="pill ${tone}">${label}</span></span></button><div class="ch-deal-acts">${acts(b)}</div></div>`; };
  return `<div class="ch ch--embed" data-ch-embed data-testid="calc-buys-embed">
    <div class="ch-filters ch-filters--line" data-testid="ch-b-sellers">${chip("bseller", "*", `Все продавцы · ${all.length}`, !seller, "ch-b-seller-all")}${sellers.map((n, k) => chip("bseller", n, `${n} · ${all.filter((b) => name(b) === n).length}`, seller === n, `ch-b-seller-${k}`)).join("")}</div>
    <div class="ch-filters ch-filters--line" data-testid="ch-b-statuses">${chip("bfilter", "all", `Все · ${bySeller.length}`, st === "all", "ch-b-filter-all")}${Object.keys(B_ST).filter((id) => bySeller.some((b) => b.status === id)).map((id) => chip("bfilter", id, `${B_ST[id][0]} · ${bySeller.filter((b) => b.status === id).length}`, st === id, `ch-b-filter-${id}`)).join("")}</div>
    <section class="panel ch-list ch-deals" data-testid="ch-buys">${rows.map(row).join("")}</section></div>`;
}
export function renderCalcJournal(key, { empty = false } = {}) {
  return `<div class="ch ch--embed" data-ch-embed data-testid="calc-journal-embed">${journalHtml(stateOf(key), journalOf(key, empty))}</div>`;
}

/* ---------- запуск ---------- */
export function renderCalcHub() {
  return `<div class="ch" data-ch-root data-testid="calc-hub"></div>`;
}
/* Открыть раздел из другого места кабинета: calc — какой калькулятор, ctx — куда вернуть итог. */
export function primeCalcHub(key, { calc = "", ctx = null, tab = "calc", view = "", door = "", demo = 0, ask = false, fresh = false } = {}) {
  const was = cfg; cfg = { ...(cfg || {}), key: () => key }; const s = S(); cfg = was;
  s.tab = tab === "journal" ? "journal" : "calc"; s.ctx = ctx; s.from = "";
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
      if (embed && act === "filter") { s.filter = arg; return cfg.refresh?.(); }
      if (embed && act === "qfilter") { s.qFilter = arg; return cfg.refresh?.(); }
      if (embed && act === "bfilter") { s.bFilter = arg; return cfg.refresh?.(); }
      if (embed && act === "bseller") { s.bSeller = arg === "*" ? "" : arg; return cfg.refresh?.(); }
      if (embed && ["b-next", "b-send", "b-off", "b-back"].includes(act)) { const b = s.buys.find((x) => x.id === arg); if (!b) return null;
        if (act === "b-send") { if (b.status !== "draft") return null; b.status = "sent"; b.hide = reqHide(); b.date = "сейчас"; copyText(`remcard.ru/r/${b.id}k7z`); cfg.notify("Ссылка на заявку скопирована. Отправьте её продавцу"); }
        else if (act === "b-off") { b.was = b.status; b.status = "off"; cfg.notify("Заявка отменена"); }
        else if (act === "b-back") { b.status = b.was || "draft"; cfg.notify("Заявка возвращена в работу"); }
        else { const next = B_NEXT[b.status]; if (!next) return null; b.status = next; cfg.notify(next === "paid" ? "Оплата отмечена. Продавец увидит её по своей ссылке" : "Товар получен"); }
        cfg.closeDialog?.(); return cfg.refresh?.(); }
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
        cfg.closeDialog?.(); cfg.notify(`Демо: продавец ответил, счёт на ${rub(b.total)}${same ? ". Цены закупки в расчёте обновлены" : ""}`); return cfg.refresh?.(); }
      if (embed && act === "sv-ship") { const b = s.buys.find((x) => x.id === arg); if (!b || b.status !== "paid") return null; b.status = "shipped"; cfg.closeDialog?.(); cfg.notify("Демо: продавец отметил отгрузку"); return cfg.refresh?.(); }
      if (embed && act === "b-open") { const b = s.buys.find((x) => x.id === arg); if (!b) return null; const j = s.journal.find((x) => x.id === b.jid);
        if (j?.state) { s.states[j.calcId] = j.state; s.drafts[j.calcId] = j.id; }
        cfg.closeDialog?.(); s.ctx = null; s.from = "buys"; s.cur = b.calcId; s.tab = "calc"; s.view = s.sums[b.calcId] ? "buy" : "client"; if (!s.recent.includes(b.calcId)) s.recent.push(b.calcId); return cfg.go(); }
      if (embed && ["q-order", "q-lost", "q-back", "o-done", "o-back"].includes(act)) { const j = s.journal.find((x) => x.id === arg); if (!j) return null;
        if (act === "q-order") { j.status = "order"; j.no = ++s.ordSeq; j.date = "сейчас"; return cfg.toQuotes?.("orders", `Заказ № ${j.no} создан${j.who ? `: ${j.who}` : ""}`); }
        j.status = act === "q-lost" ? "lost" : act === "q-back" ? (j.doc ? "client" : "quote") : act === "o-done" ? "done" : "order";
        cfg.notify(act === "q-lost" ? "Просчёт отмечен как отказ" : act === "q-back" ? "Просчёт возвращён в работу" : act === "o-done" ? `Заказ № ${j.no} выполнен` : `Заказ № ${j.no} снова в работе`);
        return cfg.refresh?.(); }
      if (embed && act === "q-drafts") { s.ctx = null; s.from = ""; s.tab = "journal"; s.filter = "draft"; return cfg.go(); }
      if (embed && act === "jopen") { const j = s.journal.find((x) => x.id === arg); if (!j) return null; if (j.state) { s.states[j.calcId] = j.state; s.drafts[j.calcId] = j.id; } s.ctx = j.status === "incoming" ? { kind: "copy", from: j.who, prices: true } : null; s.from = el.closest('[data-testid="calc-orders-embed"]') ? "orders" : el.closest('[data-testid="calc-quotes-embed"]') ? "quotes" : ""; s.cur = j.calcId; s.tab = "calc"; s.view = "client"; if (!s.recent.includes(j.calcId)) s.recent.push(j.calcId); return cfg.go(); }
      switch (act) {
        case "tab": s.tab = arg; paintAll(); if (arg === "calc") viewport(); return toTop();
        case "reload-frame": framePages.delete(frame.app === "doors" ? "../door-calc/wizard.html" : "../client/index.html"); frame.el = null; frame.ready = false; return loadFrame();
        case "open": return setCur(arg);
        case "view": if (!sum && arg !== "client") return null; s.view = arg; paintLive(); if (arg === "client") viewport(); return null;
        case "pin": s.pinned = s.pinned.includes(s.cur) ? s.pinned.filter((x) => x !== s.cur) : [s.cur, ...s.pinned].slice(0, 4); set("strip", stripHtml(s)); paint(); return cfg.notify(s.pinned.includes(s.cur) ? "Закреплено: раздел будет открываться с этого расчёта" : "Откреплено");
        case "filter": s.filter = arg; return paintAll();
        case "ctx-off": s.ctx = null; return paintAll();
        case "back-list": { const to = s.from; s.from = ""; return cfg.toQuotes?.(to); }
        case "jopen": { const j = s.journal.find((x) => x.id === arg); if (!j) return null; if (j.state) { s.states[j.calcId] = j.state; s.drafts[j.calcId] = j.id; } s.ctx = j.status === "incoming" ? { kind: "copy", from: j.who, prices: true } : null; return setCur(j.calcId); }
        case "copy": { const m = money(s, sum), buy = arg === "buy", list = buy ? sum.lines : sum.works; copyText([sum.title, ...list.map((l) => `${l.n}: ${qty(l.qty)} ${l.unit || ""} × ${num(costOf(s, arg, l))} ₽`), `Итого: ${rub(buy ? m.buy : m.crew)}`].join("\n")); return cfg.notify(buy ? "Список закупки скопирован" : "Задание монтажникам скопировано"); }
        case "client": cfg.openDialog("Отправить клиенту", clientDialog(s)); return paint();
        case "seller": cfg.openDialog("Заявка продавцу", clientDialog(s, true)); return paint();
        case "crew": cfg.openDialog("Задание монтажникам", clientDialog(s, "crew")); return paint();
        case "crew-doc": { const who = field("who")?.value.trim() || ""; s.tasks = s.tasks || {}; s.tasks[s.cur] = who; cfg.closeDialog(); paintAll(); openOffer(s, who, "task"); return null; }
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
  paintAll(); loadFrame();
}
