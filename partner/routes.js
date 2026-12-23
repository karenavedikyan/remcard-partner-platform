/* Проекты в кабинете специалиста и ремонтной компании (прототип, данные демонстрационные).
   Проект — весь ремонт объекта от старта до финиша. Мои этапы — часть проекта, за которую отвечает специалист
   (до уровня работы внутри этапа: электрик и сантехник оба в «Инженерии»). Этап — шаг проекта со своим пулом задач.
   Правила:
   — у проекта одна сторона заказчика: человек, группа людей или организация; доступ у всех участников стороны;
   — каждый специалист видит только свою часть; при смене ответственного этап видит новый, снятый не видит;
   — заказчик видит только то, что отмечено «Показать заказчику»;
   — фонд оплаты мастерам ведёт старший: суммы вручную по каждому типу работ и каждому ответственному;
   — RemCard деньги не проводит, только учитывает;
   — сертификаты и бонусы по ним к проектам не привязываются: это отдельная программа;
   — в каждом калькуляторе есть «Свой расчёт»; где калькулятора нет — смета вручную. */

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (t) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[t]);
const num = (n) => Math.round(n).toLocaleString("ru-RU");
const rub = (n) => `${num(n)} ₽`;
const plural = (n, one, few, many) => { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many; };
let ic = (n) => `<i data-lucide="${n}" aria-hidden="true"></i>`;
const ME = "Я";

/* Этапы навигатора (те же 12, что на сайте для клиента) и работы внутри этапа. calc — калькуляторы сайта. */
export const RT_STAGES = [
  { id: "L1-0", name: "Диагностика", icon: "search", works: [["survey", "Обмеры и осмотр"], ["inspect", "Обследование"]] },
  { id: "L1-1", name: "Планирование", icon: "ruler", works: [["design", "Дизайн-проект"], ["plan", "Планировка и чертежи"], ["estimate", "Смета и график"]] },
  { id: "L1-2", name: "Согласования", icon: "file-text", works: [["replan", "Перепланировка"], ["docs", "Документы и разрешения"]] },
  { id: "L1-3", name: "Нулевой цикл", icon: "layers", house: true, works: [["foundation", "Фундамент", ["concrete"]], ["earth", "Земляные работы и вводы"]] },
  { id: "L1-4", name: "Демонтаж", icon: "hammer", works: [["demo", "Демонтаж"], ["debris", "Вывоз мусора", ["debris"]]] },
  { id: "L1-5", name: "Конструктив", icon: "brick-wall", works: [["masonry", "Стены и перегородки", ["masonry"]], ["drywall", "Гипсокартон", ["drywall"]], ["windows", "Окна"]] },
  { id: "L1-6", name: "Оболочка дома", icon: "house", house: true, works: [["roof", "Кровля", ["roof"]], ["insulation", "Утепление и фасад", ["insulation"]], ["yard", "Участок", ["paving", "fence", "lawn"]]] },
  { id: "L1-7", name: "Инженерия", icon: "zap", works: [["electric", "Электрика", ["electrical"]], ["plumbing", "Сантехника"], ["heat", "Тёплый пол и отопление", ["warmfloor"]], ["vent", "Вентиляция и кондиционеры"]] },
  { id: "L1-8", name: "Черновая отделка", icon: "paint-roller", works: [["plaster", "Штукатурка", ["plaster"]], ["screed", "Стяжка пола", ["screed"]], ["waterproof", "Гидроизоляция"]] },
  { id: "L1-9", name: "Чистовая отделка", icon: "paintbrush", works: [["tile", "Плитка", ["tile"]], ["floor", "Полы и плинтус", ["laminate", "baseboard"]], ["walls", "Стены: обои и покраска", ["wallpaper", "paint"]], ["ceiling", "Потолки"]] },
  { id: "L1-10", name: "Оборудование", icon: "wrench", works: [["doors", "Двери", ["doors"]], ["light", "Освещение", ["lighting"]], ["fixtures", "Сантехприборы"], ["furniture", "Мебель и техника"]] },
  { id: "L1-11", name: "Приёмка", icon: "circle-check", works: [["accept", "Приёмка работ"], ["clean", "Уборка"], ["handover", "Сдача объекта"]] },
].map((s) => ({ ...s, works: s.works.map(([id, name, calc]) => ({ id, name, calc: calc || [] })) }));
const stageById = (id) => RT_STAGES.find((s) => s.id === id);
const workById = (id) => { for (const s of RT_STAGES) { const w = s.works.find((x) => x.id === id); if (w) return { ...w, stage: s.id }; } return null; };

/* 20 калькуляторов сайта. Нет калькулятора: сантехника, вентиляция, потолки, окна, мебель — там смета вручную. */
const CALCS = {
  tile: "Плитка", laminate: "Ламинат / паркет", doors: "Двери и проёмы", wallpaper: "Обои", plaster: "Штукатурка и стяжка", paint: "Краска",
  baseboard: "Плинтус", lighting: "Освещение", debris: "Вывоз мусора", screed: "Стяжка пола", drywall: "Гипсокартон", electrical: "Электрика",
  warmfloor: "Тёплый пол", masonry: "Кирпич и газоблок", roof: "Кровля", paving: "Тротуарная плитка", fence: "Забор", lawn: "Газон",
  insulation: "Утепление", concrete: "Бетон и фундамент",
};
const calcWork = (calcId) => { for (const s of RT_STAGES) for (const w of s.works) if (w.calc.includes(calcId)) return { stage: s.id, work: w.id }; return null; };

/* Шаблоны строк расчёта. qty = per × площадь × (lv ? коэффициент насыщенности : 1) + room × комнаты + fixed. k: m — материал, w — работа. */
const LEVELS = { min: ["Минимум — 1 точка на 2,5 м²", 0.72], std: ["Стандарт — 1 точка на 1,8 м²", 1], max: ["Умный дом — 1 точка на 1,2 м²", 1.5] };
const TEMPLATES = {
  electrical: { fields: ["area", "rooms", "level"], lines: [
    ["m", "Кабель ВВГнг-LS 3×2,5", "м", { per: 2.2, lv: 1 }, 46], ["m", "Кабель ВВГнг-LS 3×1,5", "м", { per: 1.4 }, 31],
    ["m", "Подрозетники", "шт", { per: 0.56, lv: 1 }, 24], ["m", "Розетки и выключатели", "шт", { per: 0.56, lv: 1 }, 320],
    ["m", "Автоматы и УЗО", "шт", { room: 2, fixed: 4 }, 640], ["m", "Щит на 24 модуля", "шт", { fixed: 1 }, 2900], ["m", "Гофра и крепёж", "компл.", { fixed: 1 }, 3800],
    ["w", "Штробление под кабель", "м", { per: 1.6 }, 350], ["w", "Прокладка кабеля", "м", { per: 3.6, lv: 1 }, 90],
    ["w", "Монтаж точек", "шт", { per: 0.56, lv: 1 }, 450], ["w", "Сборка щита", "шт", { fixed: 1 }, 12000],
  ] },
  warmfloor: { fields: ["area"], lines: [
    ["m", "Нагревательный мат", "м²", { per: 0.7 }, 2400], ["m", "Терморегулятор", "шт", { fixed: 1 }, 4200], ["m", "Гофра и датчик", "компл.", { fixed: 1 }, 600],
    ["w", "Монтаж тёплого пола", "м²", { per: 0.7 }, 650],
  ] },
  tile: { fields: ["area"], lines: [
    ["m", "Плитка, с запасом 10%", "м²", { per: 1.1 }, 1450], ["m", "Клей плиточный, 25 кг", "меш.", { per: 0.2 }, 520], ["m", "Затирка", "кг", { per: 0.12 }, 380],
    ["w", "Укладка плитки", "м²", { per: 1 }, 1600], ["w", "Затирка швов", "м²", { per: 1 }, 250],
  ] },
  plaster: { fields: ["area"], lines: [
    ["m", "Штукатурка гипсовая, 30 кг", "меш.", { per: 0.5 }, 430], ["m", "Маяки штукатурные", "шт", { per: 0.4 }, 60], ["m", "Грунтовка", "л", { per: 0.2 }, 110],
    ["w", "Штукатурка стен по маякам", "м²", { per: 1 }, 650],
  ] },
  generic: { fields: ["area"], lines: [
    ["m", "Основной материал", "м²", { per: 1.05 }, 900], ["m", "Расходные материалы", "компл.", { fixed: 1 }, 2500], ["w", "Работы", "м²", { per: 1 }, 700],
  ] },
};
const FIELD_LABELS = { area: ["Площадь", "м²"], rooms: ["Комнат (с кухней)", "шт"], level: ["Насыщенность", ""] };
const lineQty = (c, rule) => Math.max(0, Math.ceil((rule.per || 0) * (+c.inputs.area || 0) * (rule.lv ? LEVELS[c.inputs.level || "std"][1] : 1) + (rule.room || 0) * (+c.inputs.rooms || 0) + (rule.fixed || 0)));
function buildLines(c) {
  if (c.source === "manual") return c.lines;
  const t = TEMPLATES[c.calc] || TEMPLATES.generic;
  return t.lines.map(([k, name, unit, rule, price], n) => {
    const base = lineQty(c, rule), o = c.over?.[n] || {};
    return { k, name, unit, base, basePrice: price, qty: c.source === "own" && o.qty != null ? o.qty : base, price: c.source === "own" && o.price != null ? o.price : price, n };
  }).concat(c.source === "own" ? c.extra || [] : []);
}
const calcSum = (c, kind) => buildLines(c).filter((l) => !kind || l.k === kind).reduce((a, l) => a + l.qty * l.price, 0);

const CALC_STATUS = { draft: ["Черновик", ""], sent: ["У заказчика", "accent"], accepted: ["Согласовано", "good"], changes: ["Нужны правки", "accent"] };
const STAGE_STATUS = { todo: ["Не начат", ""], active: ["В работе", "accent"], review: ["На приёмке у заказчика", "accent"], done: ["Принят", "good"] };
const SOURCE = { calc: "По калькулятору", own: "Свой расчёт", manual: "Смета вручную" };
const OBJECT_TYPES = { flat: "Квартира", house: "Дом", room: "Комната или часть", office: "Коммерческое помещение" };
const KINDS = {
  foreman: { label: "Прораб", whole: true, works: [] },
  designer: { label: "Дизайнер интерьера", whole: true, works: ["design", "plan"] },
  electric: { label: "Электрик", works: ["electric", "light"] },
  plumber: { label: "Сантехник", works: ["plumbing", "heat", "fixtures"] },
  tiler: { label: "Плиточник", works: ["tile"] },
  doors: { label: "Мастер по дверям", works: ["doors"] },
  finish: { label: "Мастер отделки", works: ["tile", "floor", "walls", "ceiling"] },
  other: { label: "Свой вариант", works: [] },
};
/* Список «Из моих клиентов» — те же обращения, что в разделе «Клиенты», с теми же списками «Активные / Архив / Корзина». */
let cliSrc = null;
const CLI_OWN = { "Светлана Крылова": "Квартира на Тургенева" };
const cliAll = () => cliSrc?.list() || { active: [], archive: [], trash: [] };
const cliOf = (cid) => { const x = cliAll(); return [...x.active, ...x.archive, ...x.trash].find((c) => c.id === cid); };
const cliName = (c) => (c && c.name.trim()) || "Без имени";
const cliSub = (c) => [c.request, c.source].filter(Boolean).join(" · ");
const cliOwn = (c) => (c && CLI_OWN[c.name]) || "";
const cliShown = () => cliAll().active;
const cliFix = (w) => { if (!cliShown().some((c) => c.id === w.client)) w.client = cliShown()[0]?.id || ""; };

/* ───────── Демо-данные ───────── */
let uid = 100;
const id = (p) => `${p}${(uid += 1)}`;
const mkCalc = (o) => ({ id: id("c"), version: 1, status: "draft", show: false, source: "calc", inputs: { area: 64, rooms: 3, level: "std" }, over: {}, extra: [], lines: [], history: [], ...o, ...(o.calc ? calcWork(o.calc) : {}), ...(o.work ? { work: o.work, stage: o.stage } : {}) });
const mkStage = (sid, o = {}) => ({ id: sid, status: "todo", works: stageById(sid).works.map((w) => w.id), resp: {}, tasks: [], photos: [], expenses: [], extras: [], fund: [], timers: {}, buy: { done: {}, own: [] }, hints: [], skipped: [], start: "", finish: "", ...o });
const task = (title, who, done, due = "") => ({ id: id("t"), title, who, done: !!done, due });

/* Демо-задачи по шагам навигатора: сколько первых задач шага выполнено, кто отвечает, у каких задач есть дата, сумма и заметка. */
const REL = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
function seedNavTasks(objectType, stageId, works, plan, own = []) {
  const idx = {};
  return [...navTasks(objectType, stageId, works, (n) => plan[n.id]?.who || ME).map((t) => { const p = plan[t.step] || {}, k = (idx[t.step] = (idx[t.step] ?? -1) + 1), m = p.plan?.[k]; return { ...t, done: k < (p.done || 0), ...(m ? { date: m[0], ...(m[1] ? { sum: m[1] } : {}), ...(m[2] ? { note: m[2] } : {}) } : {}) }; }), ...own];
}
function seedRoutes() {
  const r1 = {
    id: "r1", name: "Квартира 64 м² · ЖК «Аврора»", type: "flat", area: 64, address: "Краснодар, ул. Зиповская, 12, кв. 84", start: "10.11.2026", finish: "28.02.2027",
    lead: ME, scope: "whole", role: "Веду весь проект", state: "active", consent: true,
    customer: { kind: "group", title: "Семён и Ольга Роговы", members: [{ name: "Семён Рогов", main: true, access: "В RemCard" }, { name: "Ольга Рогова", access: "Приглашена по ссылке" }] },
    received: 420000,
    stages: [
      mkStage("L1-0", { status: "done", start: "10.11", finish: "12.11", tasks: [task("Обмеры квартиры", ME, 1), task("Фото исходного состояния", ME, 1)] }),
      mkStage("L1-1", { status: "done", start: "12.11", finish: "20.11", works: ["design", "plan", "estimate"], resp: { design: "Мария Орлова", plan: "Мария Орлова" }, tasks: [task("Планировочное решение", "Мария Орлова", 1), task("Смета и график работ", ME, 1)] }),
      mkStage("L1-4", { status: "done", start: "21.11", finish: "24.11", tasks: [task("Демонтаж перегородки и полов", ME, 1), task("Вывоз мусора, 2 контейнера", ME, 1)] }),
      mkStage("L1-5", { status: "done", start: "25.11", finish: "01.12", works: ["masonry", "drywall"], tasks: [task("Перегородка в спальне", ME, 1), task("Короба из ГКЛ в санузле", ME, 1)] }),
      mkStage("L1-7", {
        status: "active", start: "02.12", finish: "18.12", works: ["electric", "plumbing", "heat"], resp: { electric: "Павел Нестеров" },
        hints: [{ id: "h1", step: "L2-7-1", text: "Трассы кабеля сверяем с расстановкой мебели от дизайнера, а не с типовым планом: на кухне розетки подняты до 110 см.", to: "", by: ME }, { id: "h2", step: "L2-7-1", text: "Павел, щит собираем только после моего осмотра штроб — заказчик хочет увидеть скрытые работы сам.", to: "Павел Нестеров", by: ME }, { id: "h3", step: "L2-7-2", text: "Стояки в этом доме перекрывает управляющая компания: заявку подаём за два рабочих дня.", to: "", by: ME, saved: true }],
        tasks: seedNavTasks("apartment-new", "L1-7", ["electric", "plumbing", "heat"], { "L2-7-1": { who: "Павел Нестеров", done: 8, plan: { 8: [REL(-2), 18000], 10: [REL(3), 0, "Протокол замеров приложить к фото"], 11: [REL(5), 0] } }, "L2-7-2": { done: 5, plan: { 5: ["2026-12-09", 4500, "Опрессовка: 6 атм, держать 30 минут"] } }, "L2-7-3": { done: 6 }, "L2-7-4": { plan: { 0: ["2026-12-15", 0] } } },
          [{ ...task("Фото скрытых работ до закрытия стен", ME, 0, "10.12"), step: "L2-7-1" }, { ...task("Завезти радиаторы на объект", ME, 0), date: "2026-12-14", sum: 62000, step: "L2-7-4" }]),
        photos: [["Штробы, кухня", 1, "L2-7-1", "process", "03.12"], ["Кабель, спальня", 1, "L2-7-1", "hidden", "04.12"], ["Щит до сборки", 0, "L2-7-1", "process", "05.12"], ["Розетки, гостиная", 1, "L2-7-1", "hidden", "05.12"], ["Разводка труб", 1, "L2-7-2", "hidden", "04.12"], ["Узел ввода воды", 1, "L2-7-2", "process", "04.12"], ["Коллектор", 0, "L2-7-2", "result", "05.12"], ["Вывод под бойлер", 0, "L2-7-2", "hidden", "05.12"], ["Уклон канализации, санузел", 1, "L2-7-3", "hidden", "03.12"]].map(([t, show, step, cat, date]) => ({ id: id("p"), title: t, show: !!show, step, cat, date })),
        expenses: [
          { id: id("e"), title: "Кабель ВВГнг-LS 3×2,5 — 200 м", sum: 28600, who: "Павел Нестеров", date: "03.12", show: true, bill: true },
          { id: id("e"), title: "Автоматы, УЗО и щит", sum: 19400, who: "Павел Нестеров", date: "05.12", show: true, bill: true },
          { id: id("e"), title: "Трубы PPR и фитинги", sum: 23800, who: ME, date: "04.12", show: true, bill: true },
          { id: id("e"), title: "Расходники: диски, крепёж", sum: 4200, who: ME, date: "04.12", show: false, bill: false },
        ],
        extras: [
          { id: id("x"), title: "Перенос розеток на кухне, 4 точки", sum: 9600, status: "sent" },
          { id: id("x"), title: "Отдельная линия под варочную панель", sum: 6800, status: "accepted" },
        ],
        fund: [
          { id: id("f"), work: "Электромонтаж", who: "Павел Нестеров", sum: 64000, paid: 30000 },
          { id: id("f"), work: "Сантехника, помощь", who: "Олег Дёмин", sum: 18000, paid: 0 },
        ],
      }),
      mkStage("L1-8", { status: "active", start: "04.12", finish: "15.01", resp: { waterproof: "Бригада «Север»", screed: "Бригада «Север»", plaster: "Бригада «Север»" },
        tasks: seedNavTasks("apartment-new", "L1-8", ["waterproof", "screed", "plaster"], { "L2-8-1": { who: "Бригада «Север»", done: 9 }, "L2-8-2": { who: "Бригада «Север»", plan: { 6: ["2026-12-10", 0, "Заливка в один день, смесь завезти накануне"] } }, "L2-8-3": { who: "Бригада «Север»" }, "L2-8-4": { who: "Бригада «Север»" } }),
        timers: { "L3-8-1-10": Date.now() - 25 * 3600e3 },
        photos: [["Обмазка, первый слой", 1, "L2-8-1", "process", "04.12"], ["Лента в углах и манжеты", 1, "L2-8-1", "hidden", "05.12"], ["Второй слой, заход на стены", 0, "L2-8-1", "hidden", "05.12"]].map(([t, show, step, cat, date]) => ({ id: id("p"), title: t, show: !!show, step, cat, date })),
        fund: [{ id: id("f"), work: "Штукатурка и стяжка", who: "Бригада «Север»", sum: 86000, paid: 0 }] }),
      mkStage("L1-9", { start: "16.01", finish: "12.02", tasks: [{ ...task("Плитка в санузле и на кухне", "Бригада «Север»", 0), work: "tile" }, { ...task("Ламинат и плинтус", ME, 0), work: "floor" }, { ...task("Покраска стен", ME, 0), work: "walls" }], fund: [{ id: id("f"), work: "Плитка", who: "Бригада «Север»", sum: 46000, paid: 0 }] }),
      mkStage("L1-10", { start: "13.02", finish: "22.02", works: ["doors", "light", "fixtures"], tasks: [{ ...task("Установка дверей", ME, 0), work: "doors" }, { ...task("Светильники и розетки", "Павел Нестеров", 0), work: "light" }] }),
      mkStage("L1-11", { start: "23.02", finish: "28.02", tasks: [task("Приёмка с заказчиком", ME, 0), task("Финальная уборка", ME, 0)] }),
    ],
    calcs: [
      mkCalc({ title: "Дизайн-проект и планировка", work: "design", stage: "L1-1", source: "manual", status: "accepted", show: true, lines: [{ k: "w", name: "Планировочное решение", unit: "м²", qty: 64, price: 600 }, { k: "w", name: "Рабочие чертежи", unit: "м²", qty: 64, price: 900 }] }),
      mkCalc({ calc: "debris", status: "accepted", show: true, inputs: { area: 64 } }),
      mkCalc({ calc: "drywall", status: "accepted", show: true, inputs: { area: 46 } }),
      mkCalc({ calc: "electrical", source: "own", version: 2, status: "accepted", show: true, over: { 0: { qty: 200 }, 7: { price: 380 } }, history: [{ v: 1, note: "По калькулятору", date: "22.11" }, { v: 2, note: "Свой расчёт: кабеля больше, штробление дороже", date: "25.11" }] }),
      mkCalc({ title: "Сантехника", work: "plumbing", stage: "L1-7", source: "manual", status: "sent", show: true, lines: [
        { k: "m", name: "Трубы PPR 20–25 мм", unit: "м", qty: 46, price: 190 }, { k: "m", name: "Фитинги и краны", unit: "компл.", qty: 1, price: 15200 }, { k: "m", name: "Коллектор со шкафом", unit: "шт", qty: 1, price: 18600 },
        { k: "w", name: "Разводка воды и канализации", unit: "точка", qty: 9, price: 6500 }, { k: "w", name: "Опрессовка", unit: "усл.", qty: 1, price: 4500 },
      ] }),
      mkCalc({ calc: "warmfloor", inputs: { area: 11 } }),
      mkCalc({ calc: "plaster", inputs: { area: 172 } }),
      mkCalc({ calc: "tile", source: "own", status: "changes", show: true, inputs: { area: 38 }, over: { 3: { price: 1800 } }, comment: "Заказчик: «Можно ли дешевле укладку на кухне? Там простой рисунок»." }),
    ],
    team: [
      { name: "Мария Орлова", role: "Дизайнер интерьера", part: "Планирование · Дизайн-проект", access: "В RemCard" },
      { name: "Павел Нестеров", role: "Электрик", part: "Инженерия · Электрика; Оборудование · Освещение", access: "В RemCard" },
      { name: "Олег Дёмин", role: "Мастер", part: "Инженерия · Сантехника (помощь)", access: "По ссылке, без регистрации" },
      { name: "Бригада «Север»", role: "Отделка", part: "Черновая отделка; Чистовая · Плитка", access: "Приглашение отправлено" },
    ],
    files: [
      { name: "Договор подряда.pdf", kind: "Документ", date: "10.11", show: true }, { name: "Планировка, v3.pdf", kind: "Проект", date: "19.11", show: true },
      { name: "Схема электрики.pdf", kind: "Проект", date: "24.11", show: true }, { name: "Чеки за декабрь.zip", kind: "Чеки", date: "05.12", show: false },
    ],
  };
  const r2 = {
    id: "r2", name: "Дом 140 м² · пос. Северный", type: "house", area: 140, address: "Краснодар, пос. Северный, ул. Ягодная, 7", start: "01.12.2026", finish: "30.04.2027",
    lead: "Андрей Ковалёв", leadRole: "прораб", scope: "part", role: "Моя часть: Электрика", state: "active", consent: true, know: "remcard", incoming: { from: "Андрей Ковалёв" },
    customer: { kind: "org", title: "ООО «Светлый интерьер»", members: [{ name: "ООО «Светлый интерьер»", main: true, access: "В RemCard" }] },
    received: 0, myPay: { sum: 58000, paid: 0 }, mySees: { cust: true, sum: true },
    stages: [mkStage("L1-7", { status: "active", start: "08.12", finish: "25.12", works: ["electric"], hints: [{ id: "h4", step: "", text: "Кабель завозим через задние ворота: парадный въезд заказчик закрыл до конца отделки фасада.", to: "", by: "Андрей Ковалёв" }, { id: "h5", step: "", text: "Игорь, схему присылай мне до 11 декабря — согласую с заказчиком до закупки кабеля.", to: ME, by: "Андрей Ковалёв" }], tasks: [task("Сделать расчёт по электрике", ME, 0, "завтра"), task("Согласовать схему с прорабом", ME, 0, "11.12"), task("Завезти кабель", ME, 0, "14.12")] })],
    calcs: [mkCalc({ calc: "electrical", inputs: { area: 140, rooms: 6, level: "std" } })],
    team: [], files: [{ name: "Схема электрики, черновик.pdf", kind: "Проект", date: "06.12", show: false }],
  };
  const r3 = {
    id: "r3", name: "Санузел 6 м² · ул. Красная, 15", type: "room", area: 6, address: "Краснодар, ул. Красная, 15, кв. 31", start: "14.12.2026", finish: "24.12.2026",
    lead: ME, scope: "part", role: "Моя часть: Сантехника и плитка", state: "waiting", consent: true,
    customer: { kind: "person", title: "Анна Смирнова", members: [{ name: "Анна Смирнова", main: true, access: "В RemCard" }], ownRoute: "Ремонт квартиры на Красной" },
    received: 0,
    stages: [
      mkStage("L1-7", { works: ["plumbing"], start: "14.12", finish: "16.12", tasks: [task("Замена стояков и разводка", ME, 0)] }),
      mkStage("L1-9", { works: ["tile"], start: "17.12", finish: "24.12", tasks: [task("Укладка плитки, стены и пол", ME, 0), task("Затирка и силикон", ME, 0)] }),
    ],
    calcs: [
      mkCalc({ calc: "tile", status: "sent", show: true, inputs: { area: 24 } }),
      mkCalc({ title: "Сантехника", work: "plumbing", stage: "L1-7", source: "manual", status: "sent", show: true, lines: [{ k: "m", name: "Трубы и фитинги", unit: "компл.", qty: 1, price: 14800 }, { k: "w", name: "Разводка, 5 точек", unit: "точка", qty: 5, price: 6500 }] }),
    ],
    team: [], files: [],
  };
  const r4 = {
    id: "r4", name: "Студия 32 м² · ЖК «Парус»", type: "flat", area: 32, address: "Краснодар, ул. Кожевенная, 28, кв. 112", start: "02.09.2026", finish: "14.10.2026",
    lead: ME, scope: "whole", role: "Веду весь проект", state: "done", consent: true,
    customer: { kind: "person", title: "Виктор Рябов", members: [{ name: "Виктор Рябов", main: true, access: "В RemCard" }] },
    received: 684000,
    stages: ["L1-4", "L1-7", "L1-8", "L1-9", "L1-10", "L1-11"].map((s) => mkStage(s, { status: "done", tasks: [task("Работы по этапу", ME, 1)] })),
    calcs: [mkCalc({ calc: "tile", status: "accepted", show: true, inputs: { area: 18 } }), mkCalc({ calc: "electrical", status: "accepted", show: true, inputs: { area: 32, rooms: 1, level: "std" } }), mkCalc({ title: "Отделка под ключ", work: "walls", stage: "L1-9", source: "manual", status: "accepted", show: true, lines: [{ k: "m", name: "Материалы отделки", unit: "компл.", qty: 1, price: 212000 }, { k: "w", name: "Работы", unit: "м²", qty: 32, price: 9800 }] })],
    team: [], files: [{ name: "Акт сдачи объекта.pdf", kind: "Документ", date: "14.10", show: true }],
  };
  r1.obj = { ...freshObj(), objectType: "apartment-new", area: 64, rooms: 3, stage: "bare", segment: "comfort", options: ["warmFloor"] };
  r1.estimate = estimate(r1.obj);
  /* Демо списка покупок: часть материалов из расчётов уже куплена, две позиции добавлены вручную. */
  const st7 = r1.stages.find((x) => x.id === "L1-7"), bought = ["Кабель ВВГнг-LS 3×2,5", "Автоматы и УЗО", "Щит на 24 модуля", "Трубы PPR 20–25 мм", "Фитинги и краны"];
  r1.calcs.filter((c) => c.stage === "L1-7").forEach((c) => buildLines(c).forEach((l) => { if (l.k === "m" && bought.includes(l.name)) st7.buy.done[buyKey(c, l)] = true; }));
  st7.buy.own = [{ id: id("b"), name: "Трубы канализационные 50/110 мм", unit: "м", qty: "12 м", nav: "mat-7-8" }, { id: id("b"), name: "Хомуты и крепёж для труб", unit: "", qty: "2 уп." }];
  /* Демо заявки с ответами: по черновой отделке заявка отправлена, продавцы уже ответили — видно в покупках проекта. */
  const st8 = r1.stages.find((x) => x.id === "L1-8"), items8 = st8 ? buyItems(r1, st8).all : [];
  if (items8.length) { const q8 = reqOf(r1, st8); Object.assign(q8, { touched: true, sellers: ["sl1"], sent: { sl1: true }, linkSent: true }); demoReplies(q8, items8, SELLERS);
    q8.log = [{ text: "Пришли ответы продавцов: 2", t: "сегодня, 10:15" }, { text: "Отправлено ссылкой в Telegram или MAX", t: "вчера, 16:30" }, { text: `Отправлено продавцам RemCard: Стройбаза «Южная» · ${items8.length} ${plural(items8.length, "позиция", "позиции", "позиций")}`, t: "вчера, 16:20" }]; }
  /* Демо вложенного подэтапа: внутри «Электромонтажа» — слаботочные сети у другого исполнителя, со своим планом и расходом. */
  const low = subNew(st7, "Слаботочные сети: интернет и ТВ", "L2-7-1"), lowTask = (title, done, o = {}) => ({ ...task(title, "Олег Дёмин", done), step: "L2-7-1", sub: low.id, ...o });
  st7.tasks.push(lowTask("Проложить витую пару к роутеру и ТВ-зонам", 1), lowTask("Вывести кабель под видеодомофон", 0, { date: REL(4) }), lowTask("Собрать слаботочный щиток", 0));
  st7.nodePlan = { [low.id]: { m: 6000, w: 9000 } };
  st7.expenses.forEach((e) => { if (/Кабель|Автоматы/.test(e.title)) e.step = "L2-7-1"; if (/Трубы/.test(e.title)) e.step = "L2-7-2"; });
  st7.expenses.push({ id: id("e"), title: "Витая пара UTP cat.6 — 100 м", sum: 4200, kind: "m", who: "Олег Дёмин", date: "05.12", show: false, bill: true, step: "L2-7-1", sub: low.id });
  return [r1, r2, r3, r4];
}
const seedRates = () => [
  ["Штробление под кабель", "м", 380, "electric"], ["Монтаж точек", "шт", 450, "electric"], ["Сборка щита", "шт", 12000, "electric"],
  ["Разводка воды и канализации", "точка", 6500, "plumbing"], ["Укладка плитки", "м²", 1800, "tile"], ["Штукатурка стен по маякам", "м²", 650, "plaster"],
  ["Укладка ламината", "м²", 450, "floor"], ["Установка двери", "шт", 4500, "doors"],
].map(([name, unit, price, work]) => ({ id: id("q"), name, unit, price, work }));

const stores = new Map();
/* Мастер по отдельным видам работ видит в «Проектах» только свои этапы: свои проекты и чужие, куда его позвали.
   Прораб (ремонт под ключ) видит все этапы. Виды работ приходят из формата работы в профиле. */
const ownKinds = new Map();
let ownNow = null;
export function setRoutesOwnOnly(key, kinds) { if (kinds && kinds.length) ownKinds.set(key, [...kinds]); else ownKinds.delete(key); }
const ownWizardKind = () => (!ownNow ? "foreman" : ownNow.includes("doors") ? "doors" : ownNow.includes("tiles") ? "tiler" : ownNow.includes("electrical") ? "electric" : ownNow.includes("plumbing") ? "plumber" : ownNow.some((x) => ["flooring", "painting", "ceilings", "finishing"].includes(x)) ? "finish" : "other");
/* Сотрудник специалиста или компании: в «Проектах» только то, что ему поручил ведущий. Экран тот же, что у исполнителя с кабинетом;
   своих проектов он не создаёт, расценок не ведёт. Что ему открыто в проекте, решает ведущий («Что видит исполнитель»). */
const isEmp = (key) => String(key).split(":")[0] === "employee";
/* Права сотрудника: create — «Создавать проекты», all — «Все проекты компании». Удаляет и передаёт проект только владелец. */
const staffRights = new Map();
let empNow = false, createNow = false;
export function setRoutesStaffRights(key, rights) { staffRights.set(key, { create: !!rights.create, all: !!rights.all }); }
const companySeed = () => seedRoutes().map((r) => (r.lead !== ME ? { ...r, incoming: null } : { ...r, incoming: null, editTeam: true, stages: r.stages.map((st) => ({ ...st, tasks: st.tasks.map((t) => ({ ...t, who: !t.who || t.who === ME ? "Алексей К." : t.who })), resp: Object.fromEntries(st.works.map((w) => [w, !st.resp[w] || st.resp[w] === ME ? "Алексей К." : st.resp[w]])) })) }));
function ws(key, empty) {
  ownNow = ownKinds.get(key) || null;
  const emp = isEmp(key), may = emp ? staffRights.get(key) || {} : {};
  empNow = emp; createNow = !!may.create;
  const k = `${key}:${empty ? "empty" : "demo"}${ownNow ? ":own" : ""}${may.all ? ":all" : ""}`;
  if (!stores.has(k)) stores.set(k, { emp, top: "routes", view: "list", filter: "all", routeId: null, tab: "overview", stageId: null, stageTab: "tasks", calcId: null, wizard: null, taskFilter: "mine", hintLib: [], hintLikes: {}, hintForm: null, routes: empty ? [] : may.all ? companySeed() : emp ? seedRoutes().filter((r) => r.lead !== ME).map((r) => ({ ...r, incoming: null })) : ownNow ? seedRoutes().filter((r) => r.scope === "part") : seedRoutes(), rates: empty || emp ? [] : seedRates() });
  /* Демо: в списке сразу виден черновик проекта — мастер начат и не завершён (в кабинете то же самое после выхода из «Создать проект»). */
  if (!empty && !emp && !ownNow) { const st = stores.get(k); if (st.draft === undefined) { const w = newWizard(); w.obj = { ...w.obj, objectType: "apartment-new", area: 60, rooms: 2, stage: "bare", segment: "comfort" }; w.step = 2; st.draft = w; } }
  stores.get(k).all = !!may.all;
  return stores.get(k);
}

/* ───────── Вычисления ───────── */
const stageProgress = (st) => st.status === "done" ? 100 : st.tasks.length ? Math.round((st.tasks.filter((t) => t.done).length / st.tasks.length) * 100) : 0;
const routeProgress = (r) => r.stages.length ? Math.round(r.stages.reduce((a, s) => a + stageProgress(s), 0) / r.stages.length) : 0;
const routeTotal = (r) => r.calcs.reduce((a, c) => a + calcSum(c), 0);
const routeSpent = (r) => r.stages.reduce((a, s) => a + s.expenses.reduce((b, e) => b + e.sum, 0), 0);
const routeFund = (r) => r.stages.reduce((a, s) => a + s.fund.reduce((b, f) => b + (+f.sum || 0), 0), 0);
const routeFundPaid = (r) => r.stages.reduce((a, s) => a + s.fund.reduce((b, f) => b + (+f.paid || 0), 0), 0);
const currentStage = (r) => r.stages.find((s) => s.status === "active" || s.status === "review") || r.stages.find((s) => s.status === "todo") || r.stages[r.stages.length - 1];
const calcTitle = (c) => c.title || CALCS[c.calc];
const workNames = (st) => st.works.map((w) => workById(w)?.name).filter(Boolean);
const respOf = (r, st, w) => st.resp[w] || ME;
/* Ответственные этапа — по задачам шагов навигатора; если задач нет, по поручениям работ. */
const stageWho = (r, st) => { const a = [...new Set(st.tasks.map((t) => t.who).filter(Boolean))]; return a.length ? a : [...new Set(st.works.map((w) => respOf(r, st, w)))]; };
/* Подпись исполнителя под этапом на карте проекта: «Вы», «Андрей К.», «Вы и Андрей К.», «3 человека». */
const shortWho = (n) => { const m = /^([А-ЯЁA-Z][а-яёa-z-]+) ([А-ЯЁA-Z])[а-яёa-z-]+$/.exec(n.trim()); return m ? `${m[1]} ${m[2]}.` : n.trim(); };
const givenTo = (r, st) => stageWho(r, st).filter((x) => x !== ME);
/* Кто создал проект и сам добавил исполнителей, по умолчанию видит их работу. Отключается в «Команда» → «Права на проект»:
   тогда в полностью порученном этапе видно только, кто его делает и сколько выполнено. */
/* Чужой этап в моём проекте: я создал проект, а делают другие. Такой этап везде показан отдельно от моих,
   а о каждом моём изменении в нём исполнители получают уведомление. */
const foreign = (r, st) => r.lead === ME && givenTo(r, st).length > 0 && !stageWho(r, st).includes(ME);
/* По умолчанию чужой этап открывается только для просмотра. Менять его создатель проекта может,
   когда сам включит это в настройках проекта («Команда» → «Права на проект»). */
const viewOnly = (r, st) => foreign(r, st) && !r.editTeam;
const whoNames = (r, st) => givenTo(r, st).map(shortWho).join(", ");
const stagesRu = (n) => `${n} ${plural(n, "этап", "этапа", "этапов")}`;
const teamHidden = (r, st) => !!r.hideTeam && r.lead === ME && givenTo(r, st).length > 0 && !stageWho(r, st).includes(ME);
/* Кто делает этап — один знак для карты проекта, списка этапов и страницы этапа.
   «me» — делаю я; «mix» — я и другие; «team» — только другие: такой этап по умолчанию только для просмотра.
   Моя часть знака — основной цвет кабинета, часть других — отдельный синий (--team). */
const own = (r, st) => (!givenTo(r, st).length ? "me" : stageWho(r, st).includes(ME) ? "mix" : "team");
const OWN_RU = { me: "Делаю я", mix: "Я и другие", team: "Делают другие" };
const sharedRoute = (r) => r.stages.some((st) => givenTo(r, st).length);
const ownOthers = (r, st) => { const o = givenTo(r, st); return o.length > 1 ? `${o.length}\u00a0${plural(o.length, "человек", "человека", "человек")}` : shortWho(o[0]); };
const teamMode = (r, st) => ((st ? teamHidden(r, st) : r.lead === ME && !!r.hideTeam) ? "hidden" : r.lead === ME && r.editTeam ? "edit" : "view");
const TEAM_MODE = { hidden: ["lock", "просмотр отключён"], edit: ["pencil", "изменения включены"], view: ["eye", "только просмотр"] };
const teamIcon = (r, st) => TEAM_MODE[teamMode(r, st)][0];
const ownMark = (k, icon = "eye", mine = "", others = "") => `${k === "team" ? "" : `<b>${ic("user-round")}${mine}</b>`}${k === "me" ? "" : `<i>${ic(k === "mix" ? "users-round" : icon)}${others}</i>`}`;
const ownTag = (r, st, tid = "rt-own") => { const k = own(r, st);
  return `<span class="rt-own is-${k}" data-own="${k}" data-testid="${tid}" title="${esc(stageWho(r, st).map((x) => (x === ME ? "Я" : x)).join(", "))}">${ownMark(k, teamIcon(r, st), "Я", k === "me" ? "" : esc(ownOthers(r, st)))}</span>`; };
const ownSwatch = (k, icon) => `<span class="rt-own rt-own--swatch is-${k}" aria-hidden="true">${ownMark(k, icon)}</span>`;
/* Полоса вверху страницы чужого этапа: чей этап и что с ним можно делать. */
const ownBand = (r, st) => { const hid = teamHidden(r, st), vo = viewOnly(r, st), many = givenTo(r, st).length > 1;
  return `<div class="rt-ownband ${hid ? "is-hidden" : vo ? "is-view" : "is-edit"}" data-testid="rt-stage-foreign"><span class="rt-ownband-ico">${ic(teamIcon(r, st))}</span><span class="rt-ownband-main"><b data-testid="rt-stage-who">Этап делает ${esc(whoNames(r, st))}</b><small>${hid ? "Просмотр отключён: видно только, кто делает этап и сколько выполнено." : vo ? "Только просмотр. Менять можно после включения в настройках проекта." : `Изменения включены. ${many ? "Исполнители получат" : "Исполнитель получит"} уведомление о каждом.`}</small></span>${hid ? btn(`${ic("eye")} Включить просмотр`, `team-view:${r.id}`, "rt-btn-sm", 'data-testid="rt-team-view-on"') : btn(`${ic("sliders-horizontal")} Настройки`, `rights:${r.id}`, "rt-btn-sm", 'data-testid="rt-stage-rights"')}</div>`; };
/* Нагрузка человека: одна сводка и одна полоса — в «Команде» по всем проектам и во вкладке «Команда» внутри проекта.
   items — этапы человека: { r, st, tasks }. Каждый этап — один отрезок полосы: принят, в работе, впереди. */
const busy = (st) => st.status === "active" || st.status === "review";
const loadOf = (items) => { const tasks = items.flatMap((i) => i.tasks), n = (f) => items.filter((i) => f(i.st)).length;
  return { routes: new Set(items.map((i) => i.r.id)).size, stages: items.length, active: n(busy), todo: n((st) => st.status === "todo"), done: n((st) => st.status === "done"), tasks: tasks.length, left: tasks.filter((t) => !t.done).length }; };
const loadBar = (q) => (!q.stages ? "" : `<div class="rt-load" data-testid="rt-load"><div class="rt-load-bar" role="img" aria-label="Этапов: в работе ${q.active}, впереди ${q.todo}, принято ${q.done}">${[["done", q.done], ["active", q.active], ["todo", q.todo]].map(([k, n]) => `<i class="is-${k}"></i>`.repeat(n)).join("")}</div>
  <p class="rt-load-nums"><span class="is-active"><b>${q.active}</b> в работе</span><span class="is-todo"><b>${q.todo}</b> впереди</span><span class="is-done"><b>${q.done}</b> принято</span>${q.left ? `<span class="is-left">задач осталось: <b>${q.left}</b></span>` : ""}</p></div>`);
const itemsOf = (routes, name) => routes.flatMap((r) => r.stages.filter((st) => stageWho(r, st).includes(name)).map((st) => ({ r, st, tasks: st.tasks.filter((t) => (t.who || ME) === name) })));
const ME_NAME = "Игорь Волков (вы)";
const whoSet = (tasks) => { const open = tasks.filter((t) => !t.done); return [...new Set((open.length ? open : tasks).map((t) => t.who || ME))]; };
const stepWhoRu = (tasks) => { const a = whoSet(tasks), nm = (x) => (x === ME ? "вы" : esc(x)); return a.length > 2 ? `отвечают ${a.length} ${plural(a.length, "исполнитель", "исполнителя", "исполнителей")}` : a.length === 2 ? `отвечают ${nm(a.find((x) => x !== ME))} и ${nm(a.find((x) => x === ME) || a[1])}` : !a.length || a[0] === ME ? "отвечаете вы" : `отвечает ${esc(a[0])}`; };
/* Задачи работы: шаги навигатора этой работы и задача, созданная вместе с работой без шагов. */
const workTasks = (st, w) => st.tasks.filter((t) => (t.step && stepWork(t.step) === w) || t.work === w);
function routeActions(r) {
  const out = [];
  if (r.state === "done") return out;
  r.calcs.filter((c) => c.status === "changes").forEach((c) => out.push({ text: `Заказчик просит правки в расчёте «${calcTitle(c)}»`, cta: "Открыть расчёт", act: `calc:${c.id}`, tag: "Заказчик ждёт правки" }));
  r.stages.forEach((st) => st.extras.filter((x) => x.status === "sent").forEach((x) => out.push({ text: `Доп. работа ждёт ответа заказчика: ${x.title}`, cta: "Открыть этап", act: `stage:${st.id}:extras`, wait: true })));
  r.stages.filter((st) => st.status === "active").forEach((st) => stageTimers(st).filter((x) => x.over).forEach((x) => out.push({ text: `Пауза выдержана: ${x.tm.title}. Можно продолжать работы`, cta: "Открыть этап", act: `stage:${st.id}:tasks`, tag: "Можно продолжать" })));
  const cur = currentStage(r);
  if (cur && cur.status === "active") {
    const mine = cur.tasks.find((t) => !t.done && t.who === ME);
    if (mine) out.push({ text: `Ваша задача${mine.due ? ` (срок: ${mine.due})` : ""}: ${mine.title}`, cta: "Открыть этап", act: `stage:${cur.id}:tasks`, tag: mine.due ? `Срок: ${mine.due}` : "Ваша задача" });
    r.calcs.filter((c) => c.stage === cur.id && c.status === "draft").forEach((c) => out.push({ text: `Расчёт «${calcTitle(c)}» ещё не ${r.lead === ME ? "отправлен заказчику" : `передан ${leadDat(r)}`}`, cta: "Открыть расчёт", act: `calc:${c.id}`, tag: "Не отправлено" }));
  }
  if (r.state === "waiting") out.push({ text: "Смета у заказчика. После согласования можно начинать этапы", cta: "Открыть смету", act: "tab:calcs", wait: true });
  if (!r.customer && r.lead === ME) out.push({ text: "В проекте пока нет заказчика", cta: "Добавить заказчика", act: `cust-add:${r.id}` });
  if (!r.calcs.length && !routePlan(r)) out.push({ text: "Сделайте первый расчёт по своим этапам", cta: "Добавить расчёт", act: "calc-add" });
  return out;
}
const STATE = { active: ["В работе", "accent"], waiting: ["Смета у заказчика", ""], done: ["Сдан", "good"], draft: ["Подготовка", ""] };
const custKind = (c) => !c ? "" : c.kind === "group" ? `Группа · ${c.members.length} ${plural(c.members.length, "человек", "человека", "человек")}` : c.kind === "org" ? "Организация" : "Один заказчик";

/* ───────── Общие элементы ───────── */
const logEvt = (r, text) => { (r.log = r.log || []).unshift({ who: ME, text, at: new Date().toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) }); };
const btn = (label, act, kind = "", extra = "") => `<button type="button" class="btn ${kind}" data-rt-action="${act}" ${extra}>${label}</button>`;
const pill = (label, tone = "") => `<span class="pill ${tone}">${esc(label)}</span>`;
const bar = (p) => `<div class="rt-bar" role="img" aria-label="Готово ${p}%"><span style="width:${p}%"></span></div>`;
const showToggle = (on, act, label = "Показать заказчику") => `<label class="rt-show"><input type="checkbox" data-rt-toggle="${act}" ${on ? "checked" : ""}><span>${ic(on ? "eye" : "eye-off")}${label}</span></label>`;
const back = (label, act) => `<button type="button" class="rt-back" data-rt-action="${act}">${ic("arrow-left")}<span>${esc(label)}</span></button>`;
const stat = (label, value, note = "") => `<div class="rt-stat"><small>${label}</small><strong>${value}</strong>${note ? `<span>${note}</span>` : ""}</div>`;
const note = (text, icon = "info") => `<p class="notice rt-note">${ic(icon)}<span>${text}</span></p>`;
function topTabs(s) {
  const tasks = allTasks(s).filter((t) => !t.done && t.who === ME).length, buys = buyGroups(s.routes.filter((r) => r.state !== "done" && !r.archived && !r.deleted)).reduce((a, g) => a + g.todo.length, 0);
  return `<div class="tabs proc-tabs rt-top" role="tablist" data-testid="rt-top">${[["routes", "Проекты"], ...(s.routes.some((r) => r.lead === ME && !r.archived && !r.deleted) ? [["people", "Команда"]] : []), ["tasks", `Мои задачи${tasks ? ` · ${tasks}` : ""}`], ["buys", `Покупки${buys ? ` · ${buys}` : ""}`], ...(s.emp ? [] : [["rates", "Мои расценки"]])].map(([k, l]) => `<button type="button" role="tab" aria-selected="${s.top === k}" class="${s.top === k ? "selected" : ""}" data-rt-action="top:${k}" data-testid="rt-top-${k}">${l}</button>`).join("")}</div>`;
}
const allTasks = (s) => s.routes.filter((r) => r.state !== "done" && !r.archived && !r.deleted).flatMap((r) => r.stages.flatMap((st) => st.tasks.filter((t) => !t.nav || st.status !== "todo" || t.date).map((t) => ({ ...t, ref: t, route: r, stage: st }))));

/* ───────── Список проектов ───────── */
/* Проект, где я ничего не делаю сам: всё поручено. В списке такие проекты стоят отдельной группой. */
const allGiven = (r) => r.lead === ME && r.stages.length > 0 && r.stages.every((st) => foreign(r, st));
/* Строка проекта в списке: название и роль → текущий этап → сумма и срок → один индикатор (ваш ход или статус). */
function routeCard(r, sel) {
  const p = routeProgress(r), cur = currentStage(r), mine = routeActions(r).filter((x) => !x.wait).length, total = routeTotal(r), [stLabel, stTone] = STATE[r.state] || STATE.draft, done = r.state === "done";
  const team = r.stages.filter((st) => foreign(r, st)).length, mineN = r.stages.length - team;
  const who = r.lead !== ME ? `${esc(r.role)} · ведёт ${esc(r.lead)}` : `${esc(r.role)}${r.customer ? ` · ${esc(r.customer.title)}` : ""}`;
  const split = team ? `<span class="rt-split" data-testid="rt-card-given">${mineN ? `<i class="is-me">${ic("user-round")}Я · ${stagesRu(mineN)}</i>` : ""}<i class="is-team">${ic("users-round")}${mineN ? "Другие" : "Всё делают другие"} · ${stagesRu(team)}</i></span>` : "";
  return `<article class="rt-card rt-rr${done ? " is-done" : ""}${allGiven(r) ? " is-team" : ""}" data-testid="rt-card-${r.id}">
    ${sel ? `<label class="rt-selbox" data-testid="rt-sel-${r.id}"><input type="checkbox" ${sel.has(r.id) ? "checked" : ""} data-rt-action="sel-toggle:${r.id}" aria-label="Выбрать проект ${esc(r.name)}"></label>` : `<button type="button" class="rt-card-open" data-rt-action="open:${r.id}" aria-label="Открыть проект ${esc(r.name)}"></button>`}
    <div class="rt-rr-main"><h3>${esc(r.name)}</h3><small>${who}</small>${split}</div>
    <div class="rt-card-progress"><div><strong>${done ? "Все этапы приняты" : `${esc(stageById(cur.id).name)}${r.scope === "part" ? "" : ` · этап ${r.stages.indexOf(cur) + 1} из ${r.stages.length}`}`}</strong><span>${p}%</span></div>${bar(p)}</div>
    <div class="rt-rr-sum"><strong>${total ? rub(total) : r.estimate && r.scope === "whole" ? estLabel(r.estimate) : "Без расчёта"}</strong><small>${done ? `сдан ${esc(doneDate(r))}` : `до ${esc(r.finish)}`}</small></div>
    <div class="rt-rr-state">${r.deleted ? pill(`Удалится через ${r.deleted} дн.`, "") : r.archived ? pill("В архиве", "") : mine && !done ? `<span class="pill accent" data-testid="rt-card-act">Ваш ход · ${mine}</span>` : pill(stLabel, stTone === "accent" ? "" : stTone)}</div>
    ${ic("chevron-right")}
  </article>`;
}
function renderOnboarding() {
  return `<section class="es rt-es" data-testid="rt-empty">
    <div class="es-hero"><div class="es-art" aria-hidden="true"><span class="rt-es-ico">${ic("route")}</span></div><div class="es-hero-text">
      <span class="es-kicker">Проекты</span><h2 class="es-title">Ведите ремонт объекта от старта до финиша</h2>
      <p class="es-lead">Ответьте на несколько вопросов об объекте — получите расчёт и проект по этапам. Заказчик видит смету и ход работ, ваша команда получает задачи.</p>
      <div class="es-actions">${btn("Создать проект", "new", "primary", 'data-testid="rt-new"')}</div></div></div>
    <ol class="es-steps">${[["map-pin", "Ответьте на вопросы об объекте", "Как в калькуляторе: расчёт и срок готовы сразу"], ["calculator", "Выберите свои этапы и уточните расчёт", "По калькулятору или свой расчёт"], ["list-checks", "Ведите этапы", "Задачи, фото, расходы и команда"]].map(([i, t, n], k) => `<li class="es-step"><span class="es-num">${k + 1}</span><span class="es-step-ico">${ic(i)}</span><div><strong>${t}</strong><small>${n}</small></div></li>`).join("")}</ol>
    <div class="es-foot"><span>Раздел бесплатный и доступен сразу после регистрации.</span><button type="button" class="linkbtn" data-action="empty:demo" data-testid="es-show-demo">Посмотреть на примере</button></div>
  </section>`;
}
function headActs(r) {
  const item = (icon, label, act, tid) => `<button type="button" data-rt-action="${act}" data-testid="${tid}">${ic(icon)} ${label}</button>`;
  const own = r.lead === ME && !r.deleted;
  const more = own && !empNow ? [
    !r.archived ? item("copy", "Создать копию", `copy-ask:${r.id}`, "rt-copy") : "",
    !r.archived && r.pendingTransfer?.kind === "link" ? item("link", "Ссылка для передачи", `xfer-link:${r.id}`, "rt-xfer-link-open") : "",
    !r.archived ? (r.pendingTransfer ? item("undo-2", "Отменить передачу", `xfer-cancel:${r.id}`, "rt-xfer-cancel") : item("send", "Передать проект", `xfer-ask:${r.id}`, "rt-xfer")) : "",
    r.archived ? item("archive-restore", "Вернуть из архива", `archive-restore:${r.id}`, "rt-restore") : item("archive", "Архивировать", `archive-ask:${r.id}`, "rt-archive"),
    item("trash-2", "Удалить", `del-ask:${r.id}`, "rt-delete"),
  ].filter(Boolean).join("") : "";
  const dl = leads(r) || r.allowDl ? btn(`${ic("download")} Скачать проект`, `export-ask:${r.id}`, "", 'data-testid="rt-export"') : "";
  if (!dl && !more) return "";
  return `<div class="rt-head-acts">${dl}${more ? `<details class="rt-more rt-head-more" data-testid="rt-head-more"><summary class="btn" aria-label="Ещё действия с проектом">${ic("ellipsis")} Ещё</summary><div class="rt-more-menu">${more}</div></details>` : ""}</div>`;
}
function selBar(s, shown) {
  const sel = (s.sel || []).filter((i) => shown.some((r) => r.id === i)), n = sel.length, arch = s.filter === "archive", bin = s.filter === "trash", all = shown.length && n === shown.length, dis = n ? "" : "disabled", del = btn(`${ic("trash-2")} Удалить`, "bulk-delete-ask", "danger", n ? 'data-testid="rt-bulk-delete"' : "disabled");
  return `<div class="rt-selbar" data-testid="rt-selbar"><label class="rt-selall"><input type="checkbox" ${all ? "checked" : ""} data-rt-action="sel-all"><span>Выбрано: <b>${n}</b> из ${shown.length}</span></label><div class="row">${bin ? btn("Восстановить", "bulk-undelete", "", n ? 'data-testid="rt-bulk-undelete"' : "disabled") + btn(`${ic("trash-2")} Удалить сейчас`, "bulk-purge-ask", "danger", n ? 'data-testid="rt-bulk-purge"' : "disabled") : arch ? btn("Вернуть из архива", "bulk-restore", "", dis) + del : btn(`${ic("archive")} Архивировать`, "bulk-archive", "", n ? 'data-testid="rt-bulk-archive"' : "disabled") + del}</div></div>`;
}
const draftLinks = (w) => (w.ext || []).filter((n) => wizHas(w, n)).length;
function draftRow(w) {
  const name = (w.nameTouched && w.name.trim()) || objName(w.obj), o = w.offer, ln = draftLinks(w);
  return `<div class="notice rt-note rt-draft" data-testid="rt-draft-row">${ic("file-pen-line")}<span><b>Черновик: ${esc(name)}</b> · не завершён${o ? ` · КП № ${esc(o.num)}, ${esc(OFFER_STATUS[o.status][0].toLowerCase())}` : ""}${ln ? ` · ссылки мастерам: ${ln}` : ""}. Продолжите с шага «${esc(["Объект", "Расчёт", "Мои этапы", "Заказчик"][Math.max(0, Math.min(3, w.step - 1))])}».</span><span class="row">${btn("Продолжить", "draft-resume", "primary rt-btn-sm", 'data-testid="rt-draft-resume"')}${btn("Удалить черновик", "draft-del", "rt-btn-sm ghost", 'data-testid="rt-draft-del"')}</span></div>`;
}
function renderList(s) {
  if (!s.routes.length) return s.emp ? `<section class="panel stack" data-testid="rt-emp-empty"><h3>Поручений пока нет</h3><p class="muted">Когда ведущий поручит вам этап или работу, проект появится здесь.</p>${createNow ? `<div>${btn(`${ic("plus")} Создать проект`, "new", "primary", 'data-testid="rt-new"')}</div>` : ""}</section>` : `${s.draft ? draftRow(s.draft) : ""}${renderOnboarding()}`;
  const myMove = (r) => r.state !== "done" && routeActions(r).some((x) => !x.wait);
  const live = s.routes.filter((r) => !r.archived && !r.deleted), arch = s.routes.filter((r) => r.archived && !r.deleted), bin = s.routes.filter((r) => r.deleted);
  const counts = { all: live.length, action: live.filter(myMove).length, active: live.filter((r) => r.state !== "done").length, done: live.filter((r) => r.state === "done").length, archive: arch.length, trash: bin.length };
  const shown = s.filter === "trash" ? bin : s.filter === "archive" ? arch : live.filter((r) => s.filter === "all" || (s.filter === "active" && r.state !== "done") || (s.filter === "action" && myMove(r)) || (s.filter === "done" && r.state === "done"));
  return `${s.emp || s.selMode || s.filter === "trash" || s.filter === "archive" ? "" : transferCards(s)}<div class="rt-toolbar rt-listbar"><div class="rt-chips" role="group" aria-label="Фильтр проектов">${[["all", "Все"], ["action", "Ваш ход"], ["active", "В работе"], ["done", "Сданы"], ...(s.emp ? [] : [["archive", "Архив"], ["trash", "Корзина"]])].map(([k, l]) => `<button type="button" class="rt-chip" aria-pressed="${s.filter === k}" data-rt-action="filter:${k}">${l} <b>${counts[k]}</b></button>`).join("")}</div>
    ${s.emp ? (createNow ? `<div class="row">${btn(`${ic("plus")} Создать проект`, "new", "primary", 'data-testid="rt-new"')}</div>` : "") : `<div class="row">${s.filter === "trash" ? "" : btn(s.selMode ? `${ic("check")} Готово` : ic("pencil"), "sel-mode", s.selMode ? "rt-selmode is-on" : "icon", `data-testid="rt-sel-mode" aria-pressed="${!!s.selMode}" title="Выбрать проекты" aria-label="Выбрать проекты"`)}${s.filter === "trash" ? "" : btn(ic("upload"), "import-ask", "icon", 'data-testid="rt-import" title="Загрузить проект из файла" aria-label="Загрузить проект из файла"')}${btn(`${ic("plus")} Создать проект`, "new", "primary", 'data-testid="rt-new"')}</div>`}</div>
  ${s.draft && !s.selMode && s.filter !== "trash" && s.filter !== "archive" ? draftRow(s.draft) : ""}
  ${s.emp || s.selMode || s.filter === "trash" || s.filter === "archive" ? "" : live.filter((r) => r.incoming).map((r) => `<div class="notice rt-note rt-incoming" data-testid="rt-incoming-${r.id}">${ic("send")}<span><b>${esc(r.incoming.from)} передаёт вам проект «${esc(r.name)}».</b> Вы станете ведущим, когда примете его.</span>${btn("Посмотреть", `xfer-in:${r.id}`, "rt-btn-sm", 'data-testid="rt-incoming-open"')}</div>`).join("")}
  ${s.selMode || s.filter === "trash" ? selBar(s, shown) : ""}
  <div class="rt-list rt-list--rows" data-testid="rt-list">${(() => { const card = (r) => routeCard(r, s.selMode || s.filter === "trash" ? new Set(s.sel || []) : null), given = shown.filter(allGiven), mine = shown.filter((r) => !allGiven(r));
    return given.length ? `${mine.length ? `<h3 class="rt-list-h" data-testid="rt-list-mine">Делаю я · ${mine.length}</h3>${mine.map(card).join("")}` : ""}<h3 class="rt-list-h" data-testid="rt-list-team">Делают другие · ${given.length}</h3><p class="rt-list-sub">${s.all ? "Проекты компании: работы делают другие, вы видите и ведёте ход работ." : "Вы создали проект и всё поручили. Здесь вы смотрите за ходом работ."}</p>${given.map(card).join("")}` : shown.map(card).join(""); })() || '<p class="muted">${s.filter === "trash" ? "Корзина пуста. Удалённые проекты лежат здесь 7 дней, затем удаляются безвозвратно." : s.filter === "archive" ? "В архиве пока пусто. Архивные проекты не показываются в списках, задачах и покупках; их можно вернуть." : "В этом фильтре проектов нет."}</p>'}</div>
  <p class="rt-listnote" data-testid="rt-listnote">${s.emp ? (s.all ? "Здесь все проекты компании." : createNow ? "Здесь ваши проекты и те, где вам поручили работу." : "Здесь проекты, в которых вам поручили этап или работу. Что вам открыто в проекте, решает ведущий.") : "В чужом проекте вы видите только свою часть."}</p>`;
}

/* ───────── Расчёт «Весь ремонт» ─────────
   Вопросы, варианты ответов, цены и формула — те же, что в калькуляторе «Весь ремонт» на сайте клиента:
   данные берутся из client/data.js (RC_DATA.est, RC_DATA.locality) и client/nav-data.js (NAV), формула повторяет client/calc.js. */
const EST = () => window.RC_DATA.est, LOC = () => window.RC_DATA.locality, NAVD = () => window.NAV;
const by = (arr, v) => arr.find((x) => x.id === v);
const fmt = (n) => Math.round(n).toLocaleString("ru-RU");
const moneyShort = (n) => (n >= 1e6 ? `${(Math.round(n / 1e5) / 10).toLocaleString("ru-RU")} млн ₽` : n >= 1e3 ? `${fmt(n / 1e3)} тыс. ₽` : `${fmt(n)} ₽`);
const daysRu = (d) => `${fmt(d)} ${plural(Math.round(d), "день", "дня", "дней")}`;
const durationRange = (a, b) => {
  if (duration(a) === duration(b)) return duration(b);
  if (b < 14) return `${a}–${daysRu(b)}`;
  if (b < 60) { const w1 = Math.round(a / 7), w2 = Math.round(b / 7); return `${w1}–${w2} ${plural(w2, "неделя", "недели", "недель")}`; }
  const m1 = Math.round((a / 30) * 2) / 2, m2 = Math.round((b / 30) * 2) / 2;
  return `${m1.toLocaleString("ru-RU")}–${m2.toLocaleString("ru-RU")} ${plural(Math.round(m2), "месяц", "месяца", "месяцев")}`;
};
const duration = (d) => {
  if (d < 14) return daysRu(d);
  if (d < 60) { const w = Math.round(d / 7); return `${w} ${plural(w, "неделя", "недели", "недель")}`; }
  const m = Math.round((d / 30) * 2) / 2; return `${m.toLocaleString("ru-RU")} ${plural(Math.round(m), "месяц", "месяца", "месяцев")}`;
};
const pctRu = (v) => `${v > 1 ? "+" : "−"}${Math.abs(Math.round((v - 1) * 100))} %`;
const ROOM_ICONS = { bathroom: "bath", kitchen: "cooking-pot", bedroom: "bed", living: "sofa", hallway: "door-open", balcony: "sun", children: "baby" };
const durArea = (a) => (a <= 100 ? a : 100 * Math.pow(a / 100, 0.6));
const freshObj = () => ({ objectType: null, city: "krasnodar", scope: "full", roomType: null, area: 60, rooms: 2, stage: null, segment: null, style: null, options: [], custom: [], customDraft: { label: "", sum: "", err: "", mode: "m2" }, furniture: "none", appliance: "none", localityName: "", localityRegion: "" });
/* Свои пункты: то, чего нет в списке опций. Цена за м² (умножается на площадь, как у опций) или общая сумма; прибавляется к расчёту без коэффициентов. */
const customOn = (i) => (i.custom || []).filter((c) => c.on);
const customVal = (c, i) => (c.mode === "m2" ? Math.round(c.perM2 * i.area) : c.sum);
const customSum = (i) => customOn(i).reduce((a, c) => a + customVal(c, i), 0);
const customNum = (v) => Math.max(0, Math.round(+String(v).replace(/[\s₽]/g, "").replace(",", ".") || 0));
const customCalc = (d, i) => (d.mode !== "sum" && customNum(d.sum) > 0 ? `${fmt(customNum(d.sum))} ₽/м² × ${i.area} м² = ${fmt(customNum(d.sum) * i.area)} ₽` : "");
const optAll = (i) => EST().options.every((o) => i.options.includes(o.id)) && (i.custom || []).every((c) => c.on);
const optCount = (i) => i.options.length + customOn(i).length;
const objTypes = () => EST().objectTypes.filter((t) => !t.yard);
const objStageIds = (i) => new Set(NAVD().stagesL1.filter((s) => s.applicableTo.includes(i.objectType) && (i.scope !== "room" || !i.roomType || (window.RC_DATA.roomStages[i.roomType] || []).includes(s.id))).map((s) => s.id));
function estFor(i, segId) {
  const E = EST(), seg = by(E.segments, segId), city = LOC().pricingCity(E.cities, i), type = by(E.objectTypes, i.objectType), st = by(E.stages, i.stage) || { cost: 1, time: 1, label: "" };
  const style = i.style ? by(E.styles, i.style).cost : 1;
  const base = seg.basePerM2 * i.area * city.cost * type.cost * st.cost * style;
  const opts = i.options.reduce((a, o) => a + by(E.options, o).perM2 * i.area, 0);
  const days = seg.daysPerM2 * durArea(i.area) * city.time * type.time * st.time + i.options.reduce((a, o) => a + by(E.options, o).days, 0);
  return { base, opts, total: Math.round(base + opts), perM2: Math.round((base + opts) / i.area), days, seg, city, type, st };
}
function estimate(i) {
  const E = EST(), r = estFor(i, i.segment), { seg, city, type, st } = r;
  const roomFactor = i.scope === "room" && i.roomType ? by(E.rooms, i.roomType).factor || 0.15 : 1;
  const sc = (n) => Math.round(n * roomFactor);
  const level = i.segment === "economy" ? "economy" : i.segment === "premium" ? "premium" : "standard";
  const ids = objStageIds(i);
  let raw = 0;
  const rows = NAVD().stagesL1.filter((s) => ids.has(s.id) && stageById(s.id)).map((s) => { const p = NAVD().stageEstimates.find((x) => x.stageId === s.id); const v = (p.workPricePerM2[level] + p.materialPricePerM2[level]) * i.area; raw += v; return { s, p, v }; });
  const extra = customSum(i), base = sc(r.total), total = base + extra;
  const breakdown = rows.map(({ s, p, v }) => { const sum = Math.round(base * (v / raw)), work = Math.round(sum * seg.workShare); return { id: s.id, title: s.title, total: sum, work, material: sum - work, percent: Math.max(1, Math.round((sum / (total || 1)) * 100)), days: Math.max(1, Math.round(p.durationDays[level] * (durArea(i.area) / 60) * city.time * roomFactor)) }; });
  /* Суммы этапов сходятся с итогом до рубля: остаток округления уходит в самый большой этап. */
  { const rest = base - breakdown.reduce((a, b) => a + b.total, 0), top = breakdown.reduce((a, b) => (b.total > (a?.total ?? -1) ? b : a), null); if (rest && top) { top.total += rest; top.work = Math.round(top.total * seg.workShare); top.material = top.total - top.work; } }
  const dmin = Math.round(r.days * 0.75), dmax = Math.round(r.days * 1.35);
  const furniture = sc(Math.round(by(E.furniture, i.furniture).perM2 * i.area)), appliance = sc(by(E.appliances, i.appliance).fixed), mine = customOn(i);
  /* «Что повлияло» и «Не включено» — те же формулировки, что на странице расчёта на сайте */
  const pct = (f) => `${f > 1 ? "+" : ""}${Math.round((f - 1) * 100)} %`;
  const factors = [`Уровень «${seg.label}» — базовая ставка ${fmt(seg.basePerM2)} ₽/м²`, `Площадь ${fmt(i.area)} м² — основной множитель стоимости`];
  if (i.area > 100) factors.push("Объект больше 100 м² — срок рассчитан с учётом параллельной работы бригад");
  if (LOC().isCustom(i)) factors.push(LOC().CAVEAT);
  else if (city.cost !== 1) factors.push(`${city.label} — ${pct(city.cost)} к стоимости`);
  if (type.cost !== 1) factors.push(`${type.full} — ${pct(type.cost)} к стоимости`);
  if (st.cost !== 1) factors.push(`${st.label} — ${pct(st.cost)} к стоимости`);
  if (i.style && by(E.styles, i.style).cost !== 1) factors.push(`Стиль «${by(E.styles, i.style).label}» — ${pct(by(E.styles, i.style).cost)} к стоимости`);
  if (i.options.length) factors.push(`${i.options.length} доп. ${plural(i.options.length, "опция", "опции", "опций")} — +${moneyShort(sc(r.opts))}`);
  if (mine.length) factors.push(`${mine.length} ${plural(mine.length, "свой пункт", "своих пункта", "своих пунктов")} — +${moneyShort(extra)}, без коэффициентов`);
  if (roomFactor !== 1) factors.push(`Ремонт одной комнаты (${by(E.rooms, i.roomType).label}) — ${Math.round(roomFactor * 100)} % от стоимости всего объекта`);
  const exclusions = E.exclusions.filter((x) => !(x.includes("Мебель") && i.furniture !== "none") && !(x.includes("техника") && i.appliance !== "none"));
  if (i.objectType === "house-new") exclusions.unshift("Коробка дома — считаем, что она уже есть");
  return {
    input: { ...i, options: [...i.options], custom: customOn(i).map((c) => ({ ...c, sum: customVal(c, i) })), customDraft: undefined }, total, extra, min: sc(r.total * seg.min) + extra, max: sc(r.total * seg.max) + extra, works: sc(r.base * seg.workShare), materials: sc(r.base * (1 - seg.workShare)), options: sc(r.opts),
    perM2: r.perM2, furniture, appliance, turnkey: total + furniture + appliance, reserve: Math.round((total * E.reservePercent) / 100), reservePercent: E.reservePercent, workShare: seg.workShare, factors, exclusions,
    comparison: E.segments.map((x) => { const c = estFor(i, x.id); return { id: x.id, label: x.label, total: sc(c.total) + extra, perM2: c.perM2, days: Math.round(c.days), popular: x.popular }; }),
    dmin: roomFactor !== 1 ? Math.max(14, sc(dmin)) : dmin, dmax: roomFactor !== 1 ? Math.max(14, sc(dmax)) : dmax, breakdown, segment: seg.label, show: false, own: null,
  };
}
const objReady = (i) => !!(i.objectType && i.stage && i.segment && i.area >= 10 && LOC().cityStepValid(i, EST().cities) && (i.scope !== "room" || i.roomType));
const objCity = (i) => LOC().displayLabel(i, EST().cities);
const objKind = (i) => (i.scope === "room" && i.roomType ? by(EST().rooms, i.roomType).label : /^house/.test(i.objectType) ? "Дом" : i.objectType === "commercial" ? "Помещение" : "Квартира");
const objName = (i) => (i.scope === "room" ? `${objKind(i)} · ${objCity(i)}` : `${objKind(i)} ${fmt(i.area)} м² · ${objCity(i)}`);
const objSummary = (i) => [
  i.scope === "room" && i.roomType ? `${by(EST().rooms, i.roomType).label} · ${by(EST().objectTypes, i.objectType).full.toLowerCase()}` : by(EST().objectTypes, i.objectType).full,
  `${fmt(i.area)} м²`, i.scope !== "room" ? `${i.rooms} ${plural(i.rooms, "комната", "комнаты", "комнат")}` : "", objCity(i), i.segment ? `уровень «${by(EST().segments, i.segment).label}»` : "",
].filter(Boolean).join(" · ");
/* Площадь для калькулятора работы: при ремонте одной комнаты — её примерная доля от площади объекта, дальше мастер правит сам. */
const workArea = (r) => (r.obj?.scope === "room" && r.obj.roomType ? Math.max(3, Math.round(r.area * (by(EST().rooms, r.obj.roomType).factor || 0.15))) : r.area || 20);
const routeType = (i) => (i.scope === "room" ? "room" : /^house/.test(i.objectType) ? "house" : i.objectType === "commercial" ? "office" : "flat");
/* Свои правки плана по этапам: своя сумма этапа и свои пункты. Одно хранилище и один блок и в мастере (w.plan), и в проекте (r.estimate). */
const planRow = (p, b) => { const items = p?.items?.[b.id] || [], o = p?.own?.[b.id], own = o != null && o !== b.total, base = own ? o : b.total, add = items.reduce((a, x) => a + x.sum, 0); return { own, base, items, add, total: base + add }; };
/* Условия объекта, которые влияют на цену: калькулятор о них не знает, специалист отмечает сам и ставит свои значения.
   Проценты считаются от стоимости работ, скидка — от всей стоимости ремонта. Сумма входит в стоимость и отдельными строками в КП. */
const PRICE_CONDS = [
  { id: "lift", label: "Нет грузового лифта", hint: "подъём материалов и вынос мусора вручную", unit: "rub", value: 25000 },
  { id: "lived", label: "В квартире живут во время ремонта", hint: "работа по комнатам, защита мебели, ежедневная уборка", unit: "pct", value: 10 },
  { id: "hours", label: "Ограничения по времени и шуму", hint: "правила дома или ЖК, пропуска, тихие часы", unit: "pct", value: 5 },
  { id: "urgent", label: "Сжатые сроки", hint: "усиленная бригада, работа в выходные", unit: "pct", value: 15 },
  { id: "height", label: "Потолки выше 3 м", hint: "леса, больший расход времени на отделку", unit: "pct", value: 8 },
  { id: "far", label: "Объект за городом", hint: "дорога, доставка, проживание бригады", unit: "rub", value: 30000 },
  { id: "discount", label: "Скидка заказчику", hint: "от стоимости ремонта: постоянный клиент, объём, рекомендация", unit: "pct", value: 5, off: true },
];
const COND_KIND = { "add-rub": ["Надбавка, ₽", "rub", false], "add-pct": ["Надбавка, % к работам", "pct", false], "off-rub": ["Скидка, ₽", "rub", true], "off-pct": ["Скидка, %", "pct", true] };
const stageDelta = (p, e) => e.breakdown.reduce((a, b) => a + planRow(p, b).total - b.total, 0);
const condRows = (p, e) => { const base = e.total + stageDelta(p, e);
  const calc = (c) => { const v = Math.max(0, +c.value || 0), raw = c.unit === "pct" ? Math.round(((c.off ? base : e.works) * v) / 100) : Math.round(v); return { ...c, value: v, sum: c.on ? (c.off ? -raw : raw) : 0, would: c.off ? -raw : raw }; };
  return [...PRICE_CONDS.map((c) => calc({ ...c, ...(p?.conds?.[c.id] || {}) })), ...(p?.condsOwn || []).map((c) => calc({ ...c, on: true, own: true }))]; };
const condSum = (p, e) => condRows(p, e).reduce((a, c) => a + c.sum, 0);
const condOn = (p, e) => condRows(p, e).filter((c) => c.on && c.sum);
const exclRows = (p, e) => [...e.exclusions.map((t) => ({ t, on: !(p?.exclOff || []).includes(t) })), ...(p?.exclOwn || []).map((t) => ({ t, on: true, own: true }))];
const exclList = (p, e) => exclRows(p, e).filter((x) => x.on).map((x) => x.t);
const planDelta = (p, e) => stageDelta(p, e) + condSum(p, e);
const planChanged = (p, e) => e.breakdown.some((b) => { const v = planRow(p, b); return v.own || v.items.length > 0; });
const planTouched = (p, e) => planChanged(p, e) || condSum(p, e) !== 0;
const condUnit = (c) => (c.unit === "pct" ? (c.off ? "% от стоимости" : "% к работам") : "₽");
/* Один блок для мастера и для расчёта в проекте: условия объекта и «Не входит в стоимость». */
function condBlock(p, e, st, locked) {
  const rows = condRows(p, e), on = rows.filter((c) => c.on), sum = rows.reduce((a, c) => a + c.sum, 0), ex = exclRows(p, e), exOn = ex.filter((x) => x.on).length;
  const d = st?.condDraft || { label: "", value: "", kind: "add-rub", err: "" }, xd = st?.exclDraft || { text: "", err: "" };
  const dis = locked ? "disabled" : "", exOpen = !!(st?.exclOpen || xd.text || xd.err);
  return `<div class="rt-block rt-conds" data-testid="rt-conds"><div class="rt-levels-head"><p class="rt-label">Условия объекта, которые влияют на цену</p><small data-testid="rt-conds-sum">${on.length ? `Учтено ${on.length}: ${signRub(sum)}` : "Отметьте, что есть на этом объекте"}</small></div>
    <div class="rt-cond-list">${rows.map((c) => `<div class="rt-cond${c.on ? " is-on" : ""}${c.off ? " is-off" : ""}" data-testid="rt-cond" data-rt-cond-row="${c.id}">${c.own ? `<span class="rt-reco-check">${ic("check")}</span>` : `<input type="checkbox" id="rt-cond-${c.id}" data-rt-cond="${c.id}" ${c.on ? "checked" : ""} ${dis}>`}<label class="rt-cond-name" ${c.own ? "" : `for="rt-cond-${c.id}"`}><b>${esc(c.label)}</b><small>${c.own ? "ваше условие" : esc(c.hint)}</small></label><span class="rt-cond-val"><input type="text" class="rt-num" inputmode="decimal" maxlength="9" value="${fmt(c.value)}" data-rt-cond-val="${c.id}" aria-label="Значение: ${esc(c.label)}" autocomplete="off" ${dis}><i>${condUnit(c)}</i></span><b class="rt-cond-sum">${c.on ? signRub(c.sum) : `<span>${signRub(c.would)}</span>`}</b>${c.own && !locked ? `<button type="button" class="rt-pick-del" data-rt-action="cond-del:${c.id}" aria-label="Удалить условие «${esc(c.label)}»" title="Удалить">${ic("trash-2")}</button>` : '<span class="rt-cond-pad"></span>'}</div>`).join("")}</div>
    ${locked ? "" : !(st?.condForm || d.label || d.value || d.err) ? `<button type="button" class="rt-addline" data-rt-action="cond-form" data-testid="rt-cond-form">${ic("plus")} Своё условие</button>` : `<div class="rt-reco-add" data-testid="rt-cond-add"><p class="rt-label">Своё условие</p><div class="rt-custom-form rt-cond-form"><label class="field">Что учесть<input type="text" data-rt-cond-draft="label" data-testid="rt-cond-own-label" value="${esc(d.label)}" maxlength="60" placeholder="Например, охрана объекта и пропуска" autocomplete="off"></label><label class="field">Как считать<select data-rt-cond-draft="kind" data-testid="rt-cond-own-kind">${Object.entries(COND_KIND).map(([k, v]) => `<option value="${k}" ${d.kind === k ? "selected" : ""}>${v[0]}</option>`).join("")}</select></label><label class="field">Значение<input type="text" data-rt-cond-draft="value" data-testid="rt-cond-own-value" value="${esc(d.value)}" inputmode="decimal" maxlength="9" placeholder="12 000" autocomplete="off"></label>${btn(`${ic("plus")} Добавить`, "cond-add", "", 'data-testid="rt-cond-own-add"')}</div><p class="field-error" role="alert" ${d.err ? "" : "hidden"}>${esc(d.err)}</p></div>`}
    <div class="rt-excl" data-testid="rt-excl"><button type="button" class="rt-exclbar" data-rt-action="excl-open" aria-expanded="${exOpen}" data-testid="rt-excl-toggle">${ic("ban")}<span><b>Не входит в стоимость · ${exOn}</b><small>Попадёт в коммерческое предложение</small></span>${ic(exOpen ? "chevron-up" : "chevron-down")}</button>
      ${exOpen ? `<div class="rt-excl-list">${ex.map((x, k) => x.own ? `<span class="rt-excl-item is-on is-own" data-testid="rt-excl-item"><span class="rt-reco-check">${ic("check")}</span><span>${esc(x.t)}</span>${locked ? "" : `<button type="button" class="rt-excl-del" data-rt-action="excl-del:${k - e.exclusions.length}" aria-label="Удалить «${esc(x.t)}»" title="Удалить">${ic("x")}</button>`}</span>` : `<label class="rt-excl-item${x.on ? " is-on" : ""}" data-testid="rt-excl-item"><input type="checkbox" data-rt-excl="${k}" ${x.on ? "checked" : ""} ${dis}><span>${esc(x.t)}</span></label>`).join("")}</div>
      ${locked ? "" : `<div class="rt-excl-form"><label class="field">Добавить пункт<input type="text" data-rt-excl-draft="text" data-testid="rt-excl-own" value="${esc(xd.text)}" maxlength="80" placeholder="Например, чистовая сантехника — покупает заказчик" autocomplete="off"></label>${btn(`${ic("plus")} Добавить`, "excl-add", "", 'data-testid="rt-excl-add"')}</div><p class="field-error" role="alert" ${xd.err ? "" : "hidden"}>${esc(xd.err)}</p>`}` : ""}</div></div>`;
}
const planReset = (p, all) => { p.own = {}; p.items = {}; if (all) { p.conds = {}; p.condsOwn = []; } };
const signRub = (n) => `${n < 0 ? "−" : "+"} ${rub(Math.abs(n))}`;
function planBars(e, p, open, draft, locked) {
  const rows = e.breakdown.map((b) => ({ b, v: planRow(p, b) })), total = e.total + planDelta(p, e), maxB = Math.max(...rows.map((x) => x.v.total), 1), mine = e.input.custom || [];
  const d = draft || { label: "", sum: "", err: "" };
  const editor = (b, v, nx) => `<div class="rt-planedit" data-testid="rt-plan-editor">
      <div class="rt-planedit-sum"><label class="field">Сумма этапа, ₽<input type="text" class="rt-num" inputmode="numeric" maxlength="12" value="${v.base}" data-rt-plan-own="${b.id}" autocomplete="off"></label>
        <p>По калькулятору ${rub(b.total)}: работы ${rub(b.work)}, материалы ${rub(b.material)}.${v.own ? ` <button type="button" class="linkbtn" data-rt-action="plan-own-reset:${b.id}" data-testid="rt-plan-own-reset">Вернуть сумму калькулятора</button>` : " Поставьте свою сумму, если считаете иначе."}</p></div>
      <div class="rt-planedit-items"><p class="rt-label">Свои пункты этапа${v.items.length ? ` · ${v.items.length}` : ""}</p>
        ${v.items.map((x) => `<div class="rt-planitem" data-testid="rt-plan-item"><span>${esc(x.label)}</span><b>${rub(x.sum)}</b><button type="button" class="rt-pick-del" data-rt-action="plan-item-del:${b.id}:${x.id}" aria-label="Удалить пункт «${esc(x.label)}»">${ic("x")}</button></div>`).join("")}
        <div class="rt-custom-form"><label class="field">Что не учёл калькулятор<input type="text" data-rt-plan-item="label" value="${esc(d.label)}" maxlength="60" placeholder="Например, перенос стояка" autocomplete="off"></label><label class="field">Сумма, ₽<input type="text" data-rt-plan-item="sum" value="${esc(d.sum)}" inputmode="numeric" maxlength="12" placeholder="25 000" autocomplete="off"></label>${btn(`${ic("plus")} Добавить`, `plan-item-add:${b.id}`, "", 'data-testid="rt-plan-item-add"')}</div>
        <p class="field-error" role="alert" ${d.err ? "" : "hidden"}>${esc(d.err)}</p></div>
      <div class="rt-planedit-total"><span>Итого по этапу${v.add ? `: ${rub(v.base)} + свои пункты ${rub(v.add)}` : ""}</span><b>${rub(v.total)}</b></div>
      <div class="rt-planedit-foot"><small>${ic("check")} Сумма и пункты попадут в план и в коммерческое предложение.</small><div class="row">${nx ? btn(`Сохранить и к этапу «${esc(stageById(nx.id)?.name || nx.title)}»`, `plan-save:${b.id}:${nx.id}`, "", 'data-testid="rt-plan-save-next"') : ""}${btn(`${ic("check")} Сохранить и закрыть`, `plan-save:${b.id}`, "primary", 'data-testid="rt-plan-save"')}</div></div></div>`;
  return `<ol class="rt-planbars ${locked ? "is-locked" : ""}" data-testid="rt-plan-stages">${rows.map(({ b, v }, k) => { const st = stageById(b.id), on = !locked && open === b.id;
    const sub = [daysRu(b.days), v.own ? `своя сумма, по калькулятору ${moneyShort(b.total)}` : "", v.items.length ? `+ ${v.items.length} ${plural(v.items.length, "свой пункт", "своих пункта", "своих пунктов")}` : ""].filter(Boolean).join(" · ");
    return `<li class="rt-planbar ${on ? "is-open" : ""} ${v.own || v.items.length ? "is-changed" : ""}" data-testid="rt-planbar" data-rt-stage="${b.id}"><span class="rt-ico">${ic(st?.icon || "circle")}</span><span class="rt-planbar-name"><strong>${k + 1}. ${esc(st?.name || b.title)}</strong><small>${sub}</small></span><span class="rt-planbar-track" aria-hidden="true"><i style="width:${Math.max(3, (v.total / maxB) * 100)}%"></i></span><span class="rt-planbar-sum"><strong>${moneyShort(v.total)}</strong><small>${Math.max(1, Math.round((v.total / (total || 1)) * 100))} %</small></span>${locked ? "" : `<button type="button" class="btn rt-btn-sm rt-planbar-edit" data-rt-action="${on ? `plan-save:${b.id}` : `plan-open:${b.id}`}" aria-expanded="${on}" aria-label="${on ? "Сохранить и закрыть" : "Изменить"}: ${esc(st?.name || b.title)}" data-testid="rt-plan-edit">${ic(on ? "check" : "pencil")}<span>${on ? "Сохранить" : "Изменить"}</span></button>`}${on ? editor(b, v, rows[k + 1]?.b) : ""}</li>`; }).join("")}${mine.map((c) => `<li class="rt-planbar rt-planbar--custom" data-testid="rt-plan-custom"><span class="rt-ico">${ic("plus")}</span><span class="rt-planbar-name"><strong>${esc(c.label)}</strong><small>${c.mode === "m2" ? `${fmt(c.perM2)} ₽/м² × ${e.input.area} м² · ` : ""}свой пункт ко всему ремонту</small></span><span class="rt-planbar-track" aria-hidden="true"></span><span class="rt-planbar-sum"><strong>${moneyShort(c.sum)}</strong><small>${Math.max(1, Math.round((c.sum / (total || 1)) * 100))} %</small></span></li>`).join("")}</ol>`;
}
const estTotal = (e) => e.total + planDelta(e, e);
const estLabel = (e) => (planTouched(e, e) ? rub(estTotal(e)) : `${moneyShort(e.min)} – ${moneyShort(e.max)}`);
/* План и факт. План этапа — расчёт по работам этого этапа, а если его нет — сумма этапа из расчёта всего ремонта.
   Факт — то, что внесено в этапе по ходу работ: расходы и выплаты мастерам. */
const stageCalcPlan = (r, st) => { const own = r.calcs.filter((c) => c.stage === st.id).reduce((a, c) => a + calcSum(c), 0), b = r.estimate?.breakdown.find((x) => x.id === st.id); return own || (b ? planRow(r.estimate, b).total : 0); };
/* Если этап не посчитан ни калькулятором, ни расчётом по работам, план этапа специалист вносит вручную (st.planOwn). */
const planByHand = (r, st) => !stageCalcPlan(r, st);
const stagePlan = (r, st) => stageCalcPlan(r, st) || +st.planOwn || 0;
const handPlans = (r) => r.stages.reduce((a, st) => a + (planByHand(r, st) ? +st.planOwn || 0 : 0), 0);
const stagePaid = (st) => st.fund.reduce((a, f) => a + (+f.paid || 0), 0);
const stageSpent = (st) => st.expenses.reduce((a, e) => a + e.sum, 0);
const stageFact = (st) => stageSpent(st) + stagePaid(st);
/* План и факт этапа в двух строках: товары (материалы) и услуги (работы). План делится так же, как расчёт; факт — по отметке в расходе, выплаты мастерам — услуги. */
const COST = { m: ["Товары и материалы", "Товары"], w: ["Работы и услуги", "Услуги"] };
const stagePlanSplit = (r, st) => {
  const cs = r.calcs.filter((c) => c.stage === st.id), own = cs.reduce((a, c) => a + calcSum(c), 0);
  if (own) { const m = cs.reduce((a, c) => a + calcSum(c, "m"), 0); return { m, w: own - m }; }
  const b = r.estimate?.breakdown.find((x) => x.id === st.id), t = b ? planRow(r.estimate, b).total : 0;
  if (t) { const m = Math.round(t * (b.total ? (b.material ?? b.total / 2) / b.total : 0.5)); return { m, w: t - m }; }
  const own2 = +st.planOwn || 0, m = Math.min(own2, +st.planMat || 0); return { m, w: own2 - m };
};
const stageFactSplit = (st) => { const m = st.expenses.reduce((a, e) => a + (e.kind === "w" ? 0 : e.sum), 0); return { m, w: stageSpent(st) - m + stagePaid(st) }; };
function stagePlanFact(r, st) {
  const p = stagePlanSplit(r, st), f = stageFactSplit(st), pt = stagePlan(r, st), ft = stageFact(st), closed = st.status === "done" || st.status === "review", hand = planByHand(r, st);
  const diff = (pl, fa) => (!pl || (closed && !fa) ? ["Разница", "—", ""] : fa > pl ? ["Перерасход", rub(fa - pl), "is-over"] : closed ? ["Экономия", rub(pl - fa), fa < pl ? "is-save" : ""] : ["Осталось", rub(pl - fa), ""]);
  const row = (k, name, pl, fa, planHtml, cls = "") => { const [dl, dv, dc] = diff(pl, fa); return `<div class="rt-pfs-row ${cls}" data-testid="rt-pfs-${k}"><strong>${name}</strong><span class="rt-pf-num"><small>План</small>${planHtml || `<b>${pl ? rub(pl) : "—"}</b>`}</span><span class="rt-pf-num"><small>Факт</small><b>${rub(fa)}</b></span><span class="rt-pf-num ${dc}"><small>${dl}</small><b>${dv}</b></span></div>`; };
  return `<div class="rt-pfs" data-testid="rt-stage-planfact">${row("m", COST.m[0], p.m, f.m)}${row("w", COST.w[0], p.w, f.w)}${row("all", `Всего по этапу<small>${hand ? (pt ? "план внесён вручную" : "расчёта нет — внесите план") : "план по расчёту"}</small>`, pt, ft, planCell(r, st, !leads(r) || st.status === "done"), "is-total")}${stagePaid(st) ? `<small class="rt-pfs-note">В услугах учтены выплаты мастерам из фонда оплаты: ${rub(stagePaid(st))}.</small>` : ""}</div>`;
}
const routePlan = (r) => routeTotal(r) || (!r.estimate ? handPlans(r) : r.scope === "whole" ? estTotal(r.estimate) + handPlans(r) : r.stages.reduce((a, st) => a + stagePlan(r, st), 0));
const routeFact = (r) => r.stages.reduce((a, st) => a + stageFact(st), 0);
const planName = (r) => (routeTotal(r) ? "Смета всего" : r.estimate ? "План по расчёту" : handPlans(r) ? "План по этапам" : "Смета всего");
/* Ячейка «План» этапа: сумма из расчёта, а если её нет — кнопка «Внести план» (и правка внесённой суммы). */
const planCell = (r, st, locked) => { const p = stagePlan(r, st); return !planByHand(r, st) || locked ? `<b>${p ? rub(p) : "—"}</b>` : `<button type="button" class="linkbtn rt-pf-set${p ? " is-set" : ""}" data-rt-action="stage-plan:${st.id}" data-testid="rt-pf-set" ${p ? `aria-label="Изменить план этапа: ${rub(p)}" title="Изменить план этапа"` : ""}>${p ? `${rub(p)}${ic("pencil")}` : `${ic("plus")}Внести план`}</button>`; };

/* ───────── Коммерческое предложение: один лист и один экран — и в мастере (шаг «Расчёт»), и в проекте ───────── */
const PARTNERS = {
  specialist: { name: "Игорь Волков", about: "Специалист по ремонту", city: "Краснодар", phone: "+7 918 222 33 44", email: "specialist.demo@example.remcard", page: "remcard.ru/p/igor-volkov", legal: "", inn: "" },
  company: { name: "РемСтрой", about: "Ремонт и отделка под ключ", city: "Краснодар", phone: "+7 918 111 22 33", email: "partner.demo@example.remcard", page: "remcard.ru/p/remstroy", legal: "ООО", inn: "2310000000" },
};
/* Название и логотип исполнителя — из профиля партнёра (у компании — название организации). Отдельного логотипа у КП нет. */
let profSrc = () => ({});
let brandCan = true;
const brandOf = () => { const d = profSrc() || {}; return { name: String(d.organization || d.name || "").replace(/\s*·\s*демо$/i, "").trim(), logo: d.logo || "" }; };
const partnerOf = (key) => { const pt = PARTNERS[String(key).split(":")[0]] || PARTNERS.specialist, b = brandOf(); return b.name ? { ...pt, name: b.name } : pt; };
/* Статус исполнителя в КП — необязателен: специалист может работать как частное лицо, без ИП и самозанятости. */
const EXEC_LEGAL = [["", "Не указывать — частное лицо"], ["самозанятый", "Самозанятый"], ["ИП", "ИП"], ["ООО", "ООО"]];
const execOf = (s, key) => s.exec || (s.exec = { legal: partnerOf(key).legal || "", inn: partnerOf(key).inn || "" });
/* Контакты для заказчика на листе КП. Список хранится в профиле партнёра: добавил один раз — дальше выбирает галочкой.
   Отвечать заказчику может сам партнёр или сотрудник из профиля. */
const CONTACT_KIND = { phone: ["Телефон", "phone", "+7 900 000 00 00"], site: ["Сайт", "globe", "site.ru"], chat: ["Мессенджер", "send", "@имя или ссылка"], mail: ["Почта", "mail", "name@mail.ru"], page: ["Страница в RemCard", "badge-check", ""] };
const STAFF = { specialist: [{ id: "st1", name: "Олег Дёмин", role: "помощник", phone: "+7 918 555 01 02" }, { id: "st2", name: "Руслан Гаджиев", role: "плиточник", phone: "+7 918 555 03 04" }, { id: "st3", name: "Виктор Сомов", role: "электрик", phone: "+7 918 555 05 06" }], company: [{ id: "st1", name: "Андрей Ковалёв", role: "прораб", phone: "+7 918 333 44 55" }, { id: "st2", name: "Ирина Белова", role: "менеджер по работе с клиентами", phone: "+7 918 333 44 66" }] };
const roleKey = (key) => (String(key).split(":")[0] === "company" ? "company" : "specialist");
const contactsOf = (s, key) => s.contacts || (s.contacts = ((pt) => [{ id: "c-phone", kind: "phone", value: pt.phone, base: true }, { id: "c-mail", kind: "mail", value: pt.email, base: true }, { id: "c-page", kind: "page", value: pt.page, base: true }])(partnerOf(key)));
const staffOf = (s, key) => s.staff || (s.staff = STAFF[roleKey(key)].map((x) => ({ ...x })));
const offerContacts = (s, key, o) => { const all = contactsOf(s, key); o.contactIds = o.contactIds || all.filter((x) => x.base).map((x) => x.id); return all.filter((x) => o.contactIds.includes(x.id)); };
const contactCheck = (kind, v) => !v ? "Впишите контакт." : kind === "phone" && v.replace(/\D/g, "").length < 10 ? "В номере должно быть не меньше 10 цифр." : kind === "site" && !/^[^\s@]+\.[^\s@]{2,}$/.test(v.replace(/^https?:\/\//, "")) ? "Адрес сайта — например, site.ru." : kind === "mail" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "Проверьте адрес почты." : "";
/* «Кому поручить» — один список людей для мастера нового проекта и для «Поручить» в проекте. */
const whoRow = (value, name, sub, o = {}) => `<label class="rt-who${o.alt ? " rt-who--alt" : ""}${o.cur ? " is-cur" : ""}" ${o.attrs || ""}><input type="radio" name="who" value="${esc(value)}" ${o.on ? "checked" : ""}${o.testid ? ` data-testid="${o.testid}"` : ""}><span class="rt-ava">${o.icon ? ic(o.icon) : esc(initials(name.replace(/[«»"]/g, "")))}</span><span class="rt-who-main"><strong>${esc(name)}</strong><small>${sub}</small></span></label>`;
/* Что видит исполнитель, решает тот, кто поручает. Один блок для «Поручить» в проекте, «Кто делает» в мастере и «Доступ» в «Команде».
   Свои задачи и адрес объекта исполнитель видит всегда. По умолчанию человеку с кабинетом открыты заказчик и сумма, мастеру по ссылке — нет. */
const SEES = [["cust", "Заказчик и контакты", "заказчика"], ["sum", "Сумма за работу", "сумму"]];
const seesDefault = (link) => ({ cust: !link, sum: !link });
const seesOf = (m) => m.sees || seesDefault(/ссылк/i.test(m.access || "") || !!m.ext);
const seesAttr = (v) => `data-sees="${SEES.filter(([k]) => v[k]).map(([k]) => k).join(" ")}"`;
const seesBlock = (v) => `<fieldset class="rt-assign-block rt-sees" data-testid="rt-sees"><legend>Что видит, кроме своих задач и адреса</legend><div class="rt-works">${SEES.map(([k, t]) => `<label class="rt-work"><input type="checkbox" name="see" value="${k}" ${v[k] ? "checked" : ""}><span>${t}</span></label>`).join("")}</div></fieldset>`;
const seesRead = (f) => { const on = new Set(new FormData(f).getAll("see")); return Object.fromEntries(SEES.map(([k]) => [k, on.has(k)])); };
const mySees = (r) => r.mySees || seesDefault(false);
const seesText = (v) => { const a = SEES.filter(([k]) => v[k]).map((x) => x[2]); return a.length ? `Видит ${a.join(" и ")}` : "Видит только свои задачи и адрес"; };
const whoLink = (on = false, assign = false) => whoRow("__link", assign ? "Мастер по ссылке" : "Внешний мастер", assign ? "Без регистрации в RemCard" : "По ссылке, без регистрации", { alt: true, icon: "link", testid: "rt-who-link", on, attrs: seesAttr(seesDefault(true)) });
const whoFind = (on = false) => whoRow("__find", "Найти партнёра", "Поиск по партнёрам RemCard", { alt: true, icon: "search", testid: "rt-who-find", on, attrs: seesAttr(seesDefault(false)) });
const FIND_PARTNERS = [{ name: "Павел Жуков", sub: "монтажник · Краснодар" }, { name: "Салон «Двери Юга»", sub: "служба сервиса · Краснодар" }, { name: "Андрей Ткачёв", sub: "электрик · Краснодар" }, { name: "Бригада «Мастер-плюс»", sub: "отделка · Сочи" }];
const whoFindBox = () => `<div class="rt-who-find stack" data-testid="rt-who-find-box"><input name="findq" placeholder="Имя или город партнёра" aria-label="Поиск партнёра" autocomplete="off"><div class="rt-who-list" data-rt-find-list>${FIND_PARTNERS.map((p) => `<label class="rt-who" data-find="${esc((p.name + " " + p.sub).toLowerCase())}"><input type="radio" name="partner-pick" value="${esc(p.name)}"><span class="rt-ava">${esc(initials(p.name.replace(/[«»"]/g, "")))}</span><span class="rt-who-main"><strong>${esc(p.name)}</strong><small>${esc(p.sub)}</small></span></label>`).join("")}</div></div>`;
const whoLinkName = () => `<label class="rt-who-link">${ic("link")}<input name="linkname" placeholder="Имя мастера — например, Сергей, плиточник" aria-label="Имя мастера" autocomplete="off"></label>`;
const workerUrl = (r, name) => `https://remcard.ru/w/${r.id.toUpperCase()}-${(name || "M").replace(/[^A-Za-zА-Яа-я0-9]/g, "").toUpperCase().slice(0, 8)}-DEMO`;
/* Команда нового проекта: w.who — работа → имя исполнителя; без записи работу делает сам ведущий. w.ext — внешние мастера (по ссылке). */
const wizWho = (w, wid) => (w.who && w.who[wid]) || ME;
const wizPid = (w) => (w.pid = w.pid || id("r"));
const wizPeople = (s, key, w) => [...staffOf(s, key).map((m) => ({ name: m.name, role: m.role, staff: true })), ...(w.ext || []).map((name) => ({ name, role: "Мастер", ext: true })), ...(w.found || []).map((name) => ({ name, role: "Партнёр", found: true }))];
const wizParts = (w, name) => wizardStages(w).map((st) => { const all = st.works.filter((x) => w.works.has(x.id)), his = all.filter((x) => wizWho(w, x.id) === name); return his.length ? `${st.name}${his.length === all.length ? "" : ` · ${his.map((x) => x.name).join(", ")}`}` : ""; }).filter(Boolean);
const wizHas = (w, name) => wizParts(w, name).length > 0;
const whoSub = (m) => (m.found ? "партнёр RemCard" : m.staff ? `${esc(m.role)} · сотрудник` : "внешний мастер · по ссылке");
const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
const dateFull = (d) => d.toLocaleDateString("ru-RU");
const dateAdd = (ru, n) => { const [d, m, y] = ru.split(".").map(Number), x = new Date(y, m - 1, d + n, 12); return dateFull(x); };
const OFFER_STATUS = { draft: ["Черновик", ""], sent: ["Отправлено на согласование", "accent"], approved: ["Согласовано", "good"], changes: ["Запрошены изменения", "accent"] };
const newOffer = (o = {}) => ({ num: "КП-014", date: dateFull(new Date()), valid: 14, note: "", stages: true, status: "draft", ver: 1, log: [], preview: false, ask: "", sentTotal: null, ...o });
const offerRepair = (c) => c.e.total + planDelta(c.p, c.e);
const offerStale = (c) => c.o.status !== "draft" && c.o.sentTotal != null && c.o.sentTotal !== offerRepair(c);
const wizTo = (w) => (w.custMode === "existing" ? (cliOf(w.client)?.name.trim() || "") : w.custMode === "new" ? (w.custKind === "org" && w.org.trim() ? w.org.trim() : w.members.map((m) => m.name.trim()).filter(Boolean).join(", ")) : "");
function offerCtx(s, key) {
  const w = s.view === "new" ? s.wizard : null, r = w ? null : s.routes.find((x) => x.id === s.routeId), partner = partnerOf(key);
  if (w) {
    if (!objReady(w.obj)) return null;
    w.offer = w.offer || newOffer();
    return { w, o: w.offer, e: estimate(w.obj), p: w.plan || (w.plan = { own: {}, items: {} }), name: (w.nameTouched && w.name.trim()) || objName(w.obj), address: w.address.trim() ? `${objCity(w.obj)}, ${w.address.trim()}` : "", to: wizTo(w), account: w.custMode === "existing", partner, logo: s.brandLogo || brandOf().logo, ownLogo: !!s.brandLogo, contacts: offerContacts(s, key, w.offer), resp: staffOf(s, key).find((x) => x.id === w.offer.resp) || null, exec: execOf(s, key) };
  }
  if (!r?.estimate) return null;
  r.offer = r.offer || newOffer();
  return { r, o: r.offer, e: r.estimate, p: r.estimate, name: r.name, address: /адрес не указан/.test(r.address) ? "" : r.address, to: r.customer?.title || "", account: !!r.customer?.members.some((m) => m.access === "В RemCard"), partner, logo: s.brandLogo || brandOf().logo, ownLogo: !!s.brandLogo, contacts: offerContacts(s, key, r.offer), resp: staffOf(s, key).find((x) => x.id === r.offer.resp) || null, exec: execOf(s, key) };
}
/* Блок «Контакты для заказчика» в настройках КП: кто ответит и какие контакты показать на листе. */
const offerContactsBox = (s, key, c) => {
  const all = contactsOf(s, key), staff = staffOf(s, key), o = c.o, d = s.contactDraft || { kind: "phone", value: "", err: "" }, sd = s.staffDraft, company = roleKey(key) === "company";
  return `<div class="rt-offer-contacts" data-testid="rt-offer-contacts"><strong>Контакты для заказчика</strong>
    <label class="field">Кто ответит на вопросы<select data-rt-offer-resp data-testid="rt-offer-resp"><option value="">${esc(c.partner.name)}${company ? " — общий контакт" : " — я"}</option>${staff.map((x) => `<option value="${x.id}" ${o.resp === x.id ? "selected" : ""}>${esc(x.name)} · ${esc(x.role)}</option>`).join("")}<option value="add" ${sd ? "selected" : ""}>Добавить сотрудника…</option></select></label>
    ${sd ? `<div class="rt-contact-add" data-testid="rt-staff-add"><input data-rt-staff-draft="name" value="${esc(sd.name)}" placeholder="Имя и фамилия" aria-label="Имя и фамилия сотрудника" autocomplete="off" data-testid="rt-staff-name"><input data-rt-staff-draft="role" value="${esc(sd.role)}" placeholder="Кто это: менеджер, прораб" aria-label="Должность" autocomplete="off"><input data-rt-staff-draft="phone" value="${esc(sd.phone)}" placeholder="Телефон" aria-label="Телефон сотрудника" inputmode="tel" autocomplete="off" data-testid="rt-staff-phone"><div class="row">${btn("Сохранить", "staff-add", "rt-btn-sm primary", 'data-testid="rt-staff-save"')}${btn("Отмена", "staff-cancel", "rt-btn-sm ghost")}</div><p class="field-error" role="alert" ${sd.err ? "" : "hidden"}>${esc(sd.err || "")}</p></div>` : `<small>${c.resp ? `На листе: «На вопросы ответит: ${esc(c.resp.name)}, ${esc(c.resp.role)}${c.resp.phone ? ` · ${esc(c.resp.phone)}` : ""}». Исполнителем остаётесь вы.` : "Можно назначить сотрудника — его имя и телефон появятся на листе."}</small>`}
    <div class="rt-contact-list" role="group" aria-label="Что показать на листе">${all.map((x) => `<div class="rt-contact"><label class="rt-check"><input type="checkbox" data-rt-offer-contact="${x.id}" ${o.contactIds.includes(x.id) ? "checked" : ""} data-testid="rt-contact-${x.id}"><span><b>${esc(x.value)}</b><small>${CONTACT_KIND[x.kind][0]}</small></span></label>${x.base ? "" : `<button type="button" class="rt-pick-del" data-rt-action="contact-del:${x.id}" aria-label="Убрать из профиля: ${esc(x.value)}" title="Убрать из профиля">${ic("x")}</button>`}</div>`).join("")}</div>
    <div class="rt-contact-add" data-testid="rt-contact-add"><div class="rt-contact-new"><select data-rt-contact-draft="kind" aria-label="Вид контакта" data-testid="rt-contact-kind">${["phone", "site", "chat", "mail"].map((k) => `<option value="${k}" ${d.kind === k ? "selected" : ""}>${CONTACT_KIND[k][0]}</option>`).join("")}</select><input data-rt-contact-draft="value" value="${esc(d.value)}" placeholder="${CONTACT_KIND[d.kind][2]}" aria-label="Новый контакт" autocomplete="off" ${d.kind === "phone" ? 'inputmode="tel"' : ""} data-testid="rt-contact-value"></div>${btn(`${ic("plus")} Добавить контакт`, "contact-add", "rt-btn-sm", 'data-testid="rt-contact-save"')}<p class="field-error" role="alert" ${d.err ? "" : "hidden"}>${esc(d.err || "")}</p></div>
    <small>Новые контакты и сотрудники сохраняются в профиле — в следующих предложениях выберете их из списка.</small></div>`;
};
/* Знак RemCard со слоганом — один для листа КП и окна условий. */
const rcBrand = (sub = "навигатор ремонта") => `<span class="rt-rc-brand" role="img" aria-label="RemCard — ${sub}"><svg viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" fill="currentColor"/><path d="M10 26V12l8-5 8 5v14h-5v-8h-6v8z" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg><span><b>remcard<i>.</i></b><small>${sub}</small></span></span>`;
/* Код для перехода к листу онлайн. В макете рисунок условный, в продукте — настоящий QR-код ссылки. */
const qrMock = (seed) => { let h = [...String(seed)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7); const n = 21, cells = [];
  const eye = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  const eyeOn = (x, y) => { const ex = x < 7 ? x : x - (n - 7), ey = y < 7 ? y : y - (n - 7); return ex === 0 || ex === 6 || ey === 0 || ey === 6 || (ex > 1 && ex < 5 && ey > 1 && ey < 5); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { h = (h * 1103515245 + 12345) >>> 0; if (eye(x, y) ? eyeOn(x, y) : (h >> 16) % 5 < 2) cells.push(`M${x} ${y}h1v1h-1z`); }
  return `<svg class="rt-kp-qr" viewBox="-1 -1 ${n + 2} ${n + 2}" role="img" aria-label="QR-код ссылки на предложение"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="#fff"/><path d="${cells.join("")}" fill="currentColor"/></svg>`; };
const offerUrl = (o) => `remcard.ru/kp/${o.num.replace(/\D/g, "")}-DEMO`;
/* Юридическая часть КП — текст юриста RemCard (черновик от 06.12.2026, до публикации документа «Условия коммерческого предложения»).
   Короткая оговорка — на листе, полный текст — в окне и на странице специалиста. */
const offerFine = (e) => [`Расчёт ориентировочный: составлен исполнителем по ответам на вопросы, без замера и осмотра. Не является офертой и сметой. Окончательные цена, состав и сроки работ определяются договором или сметой исполнителя после осмотра объекта. Резерв на непредвиденные работы — ${e.reservePercent} %, в стоимость не включён.`,
  "RemCard — сервис для расчёта и обмена предложениями. RemCard не является исполнителем и стороной договора и не отвечает за расчёт."];
const OFFER_TERMS = [
  ["Кто составил предложение", "Коммерческое предложение (КП) составил и направил исполнитель — специалист или компания, указанные в шапке КП. Все цифры, состав работ, сроки и условия определяет исполнитель. ИП Аведикян Карен Самвелович (далее — RemCard) предоставляет исполнителю сервис для расчёта и отправки КП. RemCard не составляет КП, не проверяет и не утверждает его содержание."],
  ["Статус документа", "КП носит информационный характер. Оно не является публичной офертой, офертой (ст. 435 ГК РФ) и сметой (ст. 709 ГК РФ). Направление КП и его просмотр не создают обязательств ни для исполнителя, ни для заказчика."],
  ["Как сделан расчёт", "Расчёт ориентировочный. Он основан на ответах о параметрах объекта, которые дали заказчик и (или) исполнитель, и на средних нормах калькулятора RemCard с правками исполнителя. Замер и осмотр объекта не проводились."],
  ["Что может изменить цену и сроки", "Фактические размеры и состояние объекта после замера и вскрытия; скрытые дефекты, состояние инженерных систем, основания и стен; выбор материалов, их цены и наличие у поставщиков; изменение объёма или состава работ по желанию заказчика; условия доступа к объекту, требования управляющей компании, режим работ; сроки поставки материалов и готовность объекта; другие обстоятельства, которые нельзя было учесть без осмотра. Позиции из раздела «Не входит в стоимость» и резерв на непредвиденные работы в итоговую сумму не включены."],
  ["Срок действия", "КП действует до даты, указанной на листе. После этой даты исполнитель вправе пересчитать предложение."],
  ["Что означает «Согласовать»", "Кнопка «Согласовать» означает только, что заказчика в целом устраивает предложение и он готов обсудить с исполнителем осмотр объекта и договор. Нажатие не является акцептом и не означает заключения договора подряда. Оно не обязывает заказчика заказать работы, а исполнителя — выполнить их по указанной цене. Кнопка «Запросить изменения» означает просьбу пересчитать предложение."],
  ["Договор", "Договор на выполнение работ, смета, порядок оплаты, гарантии и сроки заключаются и согласуются напрямую между заказчиком и исполнителем. Обычно это происходит после осмотра объекта, в письменной форме. Если договор заключает гражданин для личных нужд, на отношения распространяется законодательство о защите прав потребителей. Обязанности исполнителя по этому законодательству несёт исполнитель."],
  ["Оплата", "RemCard не принимает оплату за работы и не участвует в расчётах. Все платежи производятся напрямую исполнителю по договору с ним."],
  ["Роль и ответственность RemCard", "RemCard не является исполнителем, подрядчиком, агентом или представителем сторон. RemCard не даёт гарантий по стоимости, срокам, качеству и результату работ. RemCard не отвечает за точность расчёта и за содержание КП, внесённое исполнителем. Калькулятор и подсказки RemCard — справочный инструмент. Они не заменяют замер, проект, смету и профессиональное решение исполнителя."],
  ["Претензии", "Вопросы по цене, составу и качеству работ направляются исполнителю. Если КП содержит недостоверные сведения или нарушает права заказчика, сообщите об этом в RemCard через «Пожаловаться» или на remcardofficial@gmail.com. RemCard рассмотрит обращение по Правилам модерации и жалоб."],
  ["Данные", "Чтобы направить КП, исполнитель использует контактные данные заказчика как самостоятельный оператор персональных данных. RemCard обрабатывает эти данные по поручению исполнителя для доставки КП. Подробнее — в Политике обработки персональных данных."],
];
const HINT_LEGAL = "Справочные подсказки. Не заменяют проект, нормы (СП, ГОСТ) и решение специалиста.";
/* Лист КП: всегда светлая «бумага», одинаковый на экране, у заказчика и в PDF. */
/* Шапка листа с логотипом исполнителя — общая для КП и заявки на материалы. */
const kpBrand = (pt, logo) => `<div class="rt-kp-brand">${logo ? `<span class="rt-kp-logo is-file"><img src="${esc(logo)}" alt="Логотип: ${esc(pt.name)}" data-testid="rt-kp-logo-img"></span>` : `<span class="rt-kp-logo" aria-hidden="true">${initials(pt.name)}</span>`}<div><strong>${esc(pt.name)}</strong></div></div>`;
function offerSheet(c) {
  const { o, e, p, partner: pt } = c, E = EST(), i = e.input, S = o.stages, mine = i.custom || [];
  const rows = e.breakdown.map((b) => ({ b, v: planRow(p, b) })), repair = offerRepair(c), turnkey = repair + e.furniture + e.appliance, extras = e.furniture || e.appliance;
  const sum = (n) => (n ? rub(n) : "включено"), conds = condOn(p, e), adds = conds.filter((x) => x.sum > 0), offs = conds.filter((x) => x.sum < 0), save = -offs.reduce((a, x) => a + x.sum, 0), maxB = Math.max(...rows.map((x) => x.v.total), 1);
  const tr = ({ b, v }, k) => `<tr><td class="n"><i>${k + 1}</i></td><td><b>${esc(stageById(b.id)?.name || b.title)}</b><small>${daysRu(b.days)}</small>${S ? `<span class="rt-kp-bar" aria-hidden="true"><i style="width:${Math.max(2, Math.round((v.total / maxB) * 100))}%"></i></span>` : ""}${v.items.length ? `<ul class="rt-kp-sub">${v.items.map((x) => `<li><span>${esc(x.label)}</span>${S ? `<span>${rub(x.sum)}</span>` : ""}</li>`).join("")}</ul>` : ""}</td>${S ? `<td class="s">${sum(v.total)}</td>` : ""}</tr>`;
  const foot = (label, value, cls = "") => `<tr class="${cls}"><td colspan="${S ? 2 : 1}"${S ? "" : ' class="l"'}>${label}</td><td class="s">${value}</td></tr>`;
  const includes = [`Работы и материалы по ${rows.length} ${plural(rows.length, "этапу", "этапам", "этапам")}`, `Уровень ремонта «${esc(e.segment)}»${i.style ? `, стиль «${esc(by(E.styles, i.style).label)}»` : ""}`, ...i.options.map((x) => esc(by(E.options, x).label)), "Поэтапная сдача работ и отчёты в RemCard"];
  const chip = (icon, k, v) => `<span class="rt-kp-chip">${ic(icon)}<span><small>${k}</small><b>${v}</b></span></span>`;
  return `<article class="rt-kp" data-testid="rt-kp-sheet">
    <header class="rt-kp-head">${kpBrand(pt, c.logo)}
      <div class="rt-kp-meta"><b>Коммерческое предложение</b><span>№ ${esc(o.num)}${o.ver > 1 ? ` · версия ${o.ver}` : ""} от ${o.date}</span><span>Действует до ${dateAdd(o.date, +o.valid)}</span></div></header>
    <p class="rt-kp-exec" data-testid="rt-kp-exec">Исполнитель: <b>${esc(pt.name)}</b>${c.exec.legal ? `, ${esc(c.exec.legal)}${c.exec.inn ? `, ИНН ${esc(c.exec.inn)}` : ""}` : ""}</p>
    <section class="rt-kp-hero"><div class="rt-kp-title"><small data-rt-kp-to ${c.to ? "" : "hidden"}>Для: <b>${esc(c.to)}</b></small><h2>${esc(c.name)}</h2><p>${esc(objSummary(i))}${c.address ? ` · ${esc(c.address)}` : ""}</p></div>
      <div class="rt-kp-price"><small>Стоимость ремонта</small>${save ? `<span class="rt-kp-save" data-testid="rt-kp-save"><s>${rub(repair + save)}</s><b>${ic("badge-percent")}Ваша выгода ${rub(save)}</b></span>` : ""}<strong>${rub(repair)}</strong><span>работы и материалы${extras ? ` · под ключ ${rub(turnkey)}` : ""}</span></div>
      <div class="rt-kp-chips">${chip("calendar-days", "Срок работ", durationRange(e.dmin, e.dmax))}${chip("ruler", "За квадратный метр", rub(Math.round(repair / (i.area || 1))))}${chip("layers", "Уровень ремонта", `«${esc(e.segment)}»`)}${chip("list-checks", "План работ", `${rows.length} ${plural(rows.length, "этап", "этапа", "этапов")}`)}</div></section>
    <table class="rt-kp-table ${S ? "" : "is-nosum"}"><thead><tr><th class="n">№</th><th>Этап работ</th>${S ? '<th class="s">Стоимость</th>' : ""}</tr></thead>
      <tbody>${rows.map(tr).join("")}${mine.map((x, k) => `<tr><td class="n"><i>${rows.length + k + 1}</i></td><td><b>${esc(x.label)}</b><small>${x.mode === "m2" ? `${fmt(x.perM2)} ₽/м² × ${i.area} м² · ` : ""}дополнительно ко всему ремонту</small></td>${S ? `<td class="s">${rub(x.sum)}</td>` : ""}</tr>`).join("")}</tbody>
      <tfoot>${conds.length ? foot("Этапы работ", rub(repair - condSum(p, e)), "is-sub") + adds.map((x) => foot(`${esc(x.label)}${x.unit === "pct" ? ` · ${fmt(x.value)} ${condUnit(x)}` : ""}`, signRub(x.sum), "is-cond")).join("") + (offs.length ? (adds.length ? foot("Стоимость без скидки", rub(repair + save), "is-sub") : "") + offs.map((x) => foot(`<span class="rt-kp-benefit" data-testid="rt-kp-benefit">${ic("badge-percent")}${x.id === "discount" ? "Ваша скидка" : esc(x.label)}${x.unit === "pct" ? ` · ${fmt(x.value)} %` : ""}</span>`, signRub(x.sum), "is-benefit")).join("") : "") : ""}${foot("Ремонт: работы и материалы", rub(repair), extras ? "" : "is-total")}${e.furniture ? foot(`Мебель — ${esc(by(E.furniture, i.furniture).label)}`, rub(e.furniture)) : ""}${e.appliance ? foot(`Техника — ${esc(by(E.appliances, i.appliance).label)}`, rub(e.appliance)) : ""}${extras ? foot("Итого под ключ", rub(turnkey), "is-total") : ""}${foot(`Резерв на непредвиденные работы, ${e.reservePercent} % — в стоимость не включён`, rub(Math.round((repair * e.reservePercent) / 100)), "is-reserve")}</tfoot></table>
    <div class="rt-kp-two"><div><h3>Что входит</h3><ul>${includes.map((x) => `<li>${x}</li>`).join("")}</ul></div><div><h3>Не входит в стоимость</h3><ul class="is-x">${exclList(p, e).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div>
    <div class="rt-kp-note" data-rt-kp-note ${o.note.trim() ? "" : "hidden"}><h3>Комментарий специалиста</h3><p>${esc(o.note.trim())}</p></div>
    ${o.status === "approved" ? `<p class="rt-kp-stamp" data-testid="rt-kp-stamp">${ic("circle-check")}<span>Согласовано заказчиком${c.to ? `: ${esc(c.to)}` : ""} · ${esc(o.okDate || o.date)}</span></p>` : ""}
    <section class="rt-kp-rc" data-testid="rt-kp-rc">${rcBrand()}<p><b>Предложение сформировано в RemCard.</b> Ответ онлайн, этапы и сроки, фотоотчёты и документы — в одном проекте.</p>
      <div class="rt-kp-rc-qr">${qrMock(o.num + o.ver)}<span><small>Предложение онлайн</small><b>${offerUrl(o)}</b></span></div></section>
    <div class="rt-kp-fine" data-testid="rt-kp-fine">${offerFine(e).map((x) => `<p>${esc(x)}</p>`).join("")}<p><button type="button" class="rt-kp-link" data-rt-action="offer-terms" data-testid="rt-kp-terms">Подробнее</button> — на странице специалиста в RemCard: ${esc(pt.page)}</p></div>
    <footer class="rt-kp-foot"><div class="rt-kp-contacts" data-testid="rt-kp-contacts"><b>${esc(pt.name)}</b>${c.resp ? `<span class="rt-kp-resp" data-testid="rt-kp-resp">На вопросы ответит: <b>${esc(c.resp.name)}</b>, ${esc(c.resp.role)}${c.resp.phone ? ` · ${esc(c.resp.phone)}` : ""}</span>` : ""}${c.contacts.map((x) => `<span>${esc(x.value)}</span>`).join("")}</div></footer>
  </article>`;
}
/* Ссылка: копирование и отправка — один общий блок для приглашения заказчика и для КП. */
const linkShare = (url, inputId, copyAct, sendAct, mailAct = "") => `<label class="field">Ссылка<input readonly value="${esc(url)}" id="${inputId}"></label>
  <div class="row rt-linkshare">${btn(`${ic("copy")} Скопировать ссылку`, copyAct, "primary", 'data-testid="rt-link-copy"')}${btn(`${ic("send")} Отправить в Telegram или MAX`, sendAct)}${mailAct ? btn(`${ic("mail")} Отправить на почту`, mailAct) : ""}</div>`;
const offerCard = (o, has) => { const st = OFFER_STATUS[o?.status || "draft"], made = !!o && (o.status !== "draft" || o.touched);
  return `<div class="rt-kpcard" data-testid="rt-offer-card"><span class="rt-ico">${ic("file-text")}</span><div><strong>Коммерческое предложение${made ? ` № ${esc(o.num)}` : ""}</strong><small>${made && o.status !== "draft" ? `${st[0]}${o.log[0] ? ` · ${esc(o.log[0].t)}` : ""}` : "Лист с вашим логотипом и контактами: стоимость, срок и этапы с суммами. Отправьте заказчику на согласование — в кабинет RemCard, ссылкой или PDF-файлом."}</small></div>${made && o.status !== "draft" ? pill(st[0], st[1]) : ""}${btn(`${ic(made ? "eye" : "file-plus-2")} ${made ? "Открыть КП" : "Сформировать КП"}`, "offer-open", made ? "" : "primary", 'data-testid="rt-offer-open"')}</div>`; };
function offerScreen(s, key) {
  const c = offerCtx(s, key);
  if (!c) return `${back("Проекты", "list")}<section class="panel"><p class="muted">Для коммерческого предложения нужен расчёт всего ремонта.</p></section>`;
  const { o, w } = c, st = OFFER_STATUS[o.status], url = `https://${offerUrl(o)}`, stale = offerStale(c), again = o.status !== "draft";
  o.touched = true;
  const toVal = !w ? "" : w.custMode === "existing" ? `client:${w.client}` : w.custMode === "new" ? "new" : "none";
  const set = `<section class="panel stack rt-offer-set" data-testid="rt-offer-set"><h3>Что в предложении</h3>
    ${w ? `<label class="field">Кому<select data-rt-offer-to>${cliShown().map((x) => `<option value="client:${x.id}" ${toVal === `client:${x.id}` ? "selected" : ""}>${esc(cliName(x))} · ${x.name.trim() ? "в RemCard" : esc(cliSub(x))}</option>`).join("")}<option value="new" ${toVal === "new" ? "selected" : ""}>Новый заказчик</option><option value="none" ${toVal === "none" ? "selected" : ""}>Без имени</option></select></label>
      ${w.custMode === "new" ? `<label class="field">Имя заказчика<input data-rt-offer-name value="${esc(w.members[0]?.name || "")}" placeholder="Имя" autocomplete="off"></label>` : ""}<small>Заказчик подставится в шаг «Заказчик» — второй раз вводить не нужно.</small>` : `<div class="rt-offer-to"><small>Кому</small><strong>${esc(c.to || "Заказчик не добавлен")}</strong><small>${c.to ? "Заказчик проекта." : "Добавьте заказчика на вкладке «Команда» — его имя появится в предложении."}</small></div>`}
    <label class="field">Срок действия<select data-rt-offer="valid">${[7, 14, 30].map((d) => `<option value="${d}" ${+o.valid === d ? "selected" : ""}>${d} дней — до ${dateAdd(o.date, d)}</option>`).join("")}</select></label>
    <label class="field">Комментарий для заказчика<textarea data-rt-offer="note" rows="3" maxlength="400" placeholder="Например: начать можем с 15 декабря, материалы закупаю со скидкой">${esc(o.note)}</textarea></label>
    <label class="rt-check"><input type="checkbox" data-rt-offer="stages" ${o.stages ? "checked" : ""}><span>Показывать суммы по этапам</span></label>
    ${offerContactsBox(s, key, c)}
    <div class="rt-offer-logo" data-testid="rt-offer-brand"><strong class="rt-offer-from">От кого предложение</strong><div class="rt-offer-logo-top"><span class="rt-offer-logo-prev">${c.logo ? `<img src="${esc(c.logo)}" alt="">` : esc(initials(c.partner.name))}</span><div><strong data-testid="rt-offer-brand-name">${esc(c.partner.name)}</strong><small data-testid="rt-offer-brand-src">${c.ownLogo ? "Название — из профиля. Логотип — свой, для предложений." : c.logo ? "Название и логотип — из профиля." : "Название — из профиля. Логотипа нет: на листе инициалы."}</small></div></div>
      <div class="row"><label class="btn rt-btn-sm rt-file">${ic("upload")}<span>${c.ownLogo ? "Заменить логотип" : "Загрузить свой логотип"}</span><input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-rt-logo-file data-testid="rt-offer-logo-file"></label>${c.ownLogo ? btn(brandOf().logo ? "Вернуть из профиля" : "Убрать свой логотип", "offer-logo-del", "rt-btn-sm ghost", 'data-testid="rt-offer-logo-del"') : brandCan ? btn(`${ic("user-round")} Изменить в профиле`, "offer-profile", "rt-btn-sm ghost", 'data-testid="rt-offer-brand-edit"') : ""}</div>
      <p class="field-error" role="alert" ${s.logoErr ? "" : "hidden"}>${esc(s.logoErr || "")}</p></div>
    <div class="rt-offer-exec" data-testid="rt-offer-exec"><label class="field">Статус исполнителя<select data-rt-exec="legal" data-testid="rt-exec-legal">${EXEC_LEGAL.map(([v, l]) => `<option value="${v}" ${c.exec.legal === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      ${c.exec.legal ? `<label class="field">ИНН<input data-rt-exec="inn" data-testid="rt-exec-inn" value="${esc(c.exec.inn)}" inputmode="numeric" maxlength="12" placeholder="Необязательно" autocomplete="off"></label>` : ""}
      <small>Необязательно: статус есть не у всех. Сохраняется в профиле.</small></div>
    ${btn(`${ic("pencil")} Изменить суммы и этапы`, "offer-close", "", 'data-testid="rt-offer-edit"')}</section>`;
  const send = `<section class="panel stack rt-offer-send" data-testid="rt-offer-send"><div class="row between"><h3>Отправить на согласование</h3><span data-testid="rt-offer-status">${pill(st[0], st[1])}</span></div>
    ${o.status === "changes" ? `<p class="notice accent rt-note">${ic("message-square")}<span><strong>Заказчик просит изменить${o.ask ? ":" : "."}</strong> ${o.ask ? `«${esc(o.ask)}»` : ""} Поправьте суммы и отправьте новую версию.</span></p>` : ""}
    ${stale ? `<p class="notice accent rt-note" data-testid="rt-offer-stale">${ic("triangle-alert")}<span>План изменился после отправки: у заказчика ${rub(o.sentTotal)}, сейчас ${rub(offerRepair(c))}. Отправьте новую версию.</span></p>` : ""}
    ${Math.abs(planDelta(c.p, c.e)) > c.e.total * 0.3 ? `<p class="notice rt-note" data-testid="rt-offer-diff">${ic("triangle-alert")}<span>Сумма заметно отличается от расчёта калькулятора — проверьте её перед отправкой.</span></p>` : ""}
    ${s.offerAck ? "" : `<label class="rt-check rt-offer-ack${s.offerAckErr ? " is-err" : ""}" data-testid="rt-offer-ack"><input type="checkbox" data-rt-offer-ack><span>Я понимаю, что отвечаю за цифры, состав работ и сроки в своих КП. Калькулятор RemCard — ориентир, а не смета. RemCard не сторона моего договора с заказчиком. <button type="button" class="linkbtn" data-rt-action="offer-terms">Условия КП и оферта для партнёров</button></span></label>${s.offerAckErr ? '<p class="field-error" role="alert">Отметьте, что отвечаете за расчёт, — и отправляйте.</p>' : '<small class="rt-offer-legal">Отметка нужна один раз, при первой отправке.</small>'}`}
    <small class="rt-offer-legal" data-testid="rt-offer-legal">Вы отправляете КП от своего имени. Проверьте суммы и пункты «Не входит в стоимость» — за них отвечаете вы.</small>
    <div class="rt-send">
      <div class="rt-send-row"><span class="rt-ico">${ic("user-round-check")}</span><div><strong>В кабинет RemCard</strong><small>${c.account ? `${esc(c.to)} увидит предложение в разделе «Мой ремонт» и получит уведомление.` : c.to ? "У заказчика пока нет аккаунта RemCard. Отправьте ссылкой: по ней он увидит предложение и сможет зарегистрироваться." : "Выберите заказчика, у которого есть аккаунт RemCard."}</small></div>${c.account ? btn(again ? "Отправить ещё раз" : "Отправить", "offer-send:cabinet", "primary rt-btn-sm", 'data-testid="rt-offer-send-cabinet"') : ""}</div>
      <div class="rt-send-row is-col"><span class="rt-ico">${ic("link")}</span><div><strong>Ссылкой</strong><small>Заказчик откроет лист в браузере, регистрация не нужна.</small></div><div class="rt-send-body">${linkShare(url, "rt-offer-url", "offer-send:copy", "offer-send:chat", "offer-send:mail")}</div></div>
      <div class="rt-send-row"><span class="rt-ico">${ic("file-down")}</span><div><strong>PDF-файлом</strong><small>Лист А4: можно приложить к письму или распечатать.</small></div>${btn(`${ic("download")} Скачать PDF`, "offer-pdf", "rt-btn-sm", 'data-testid="rt-offer-pdf"')}</div>
    </div>
    ${btn(`${ic("eye")} Как увидит заказчик`, "offer-preview:on", "", 'data-testid="rt-offer-preview"')}
    ${w ? `<div class="notice rt-note" data-testid="rt-offer-draft-note">${ic("save")}<span><b>КП сохранено в черновике проекта.</b> Отправьте его заказчику и продолжайте: этапы и заказчика заполните на следующих шагах. Вернуться к черновику можно из списка проектов.</span></div>${btn("Продолжить: мои этапы", "offer-continue", "primary", 'data-testid="rt-offer-continue"')}` : ""}

    ${o.log.length ? `<ul class="rt-offer-log" data-testid="rt-offer-log">${o.log.map((x) => `<li><span>${esc(x.text)}</span><small>${esc(x.t)}</small></li>`).join("")}</ul>` : ""}</section>`;
  const cust = `<section class="panel stack rt-offer-cust" data-testid="rt-offer-cust"><p class="rt-label">Так видит заказчик</p><p class="small">По ссылке или в разделе «Мой ремонт» на remcard.ru заказчик видит этот лист и две кнопки. В макете можно ответить за него.</p>
    ${o.status === "approved" ? `<p class="notice rt-note">${ic("circle-check")}<span>Предложение согласовано${o.okDate ? ` ${esc(o.okDate)}` : ""}.</span></p>` : `${btn(`${ic("check")} Согласовать`, "offer-answer:ok", "primary", 'data-testid="rt-offer-ok"')}<small class="rt-offer-legal">Это не заключение договора — исполнитель свяжется для осмотра и договора.</small>
    <label class="field">Что изменить<textarea id="rt-offer-ask" rows="3" maxlength="300" placeholder="Например: уложиться в 2,5 млн ₽"></textarea></label>${btn("Запросить изменения", "offer-answer:ask", "", 'data-testid="rt-offer-ask"')}`}
    ${btn(`${ic("arrow-left")} Вернуться к настройке`, "offer-preview:off", "ghost", 'data-testid="rt-offer-preview-off"')}</section>`;
  return `${back(w ? "К расчёту" : c.name, "offer-close")}
  <section class="rt-offer ${w ? "rt-wizard-sub" : ""} ${o.preview ? "is-preview" : ""}" data-testid="rt-offer"><div class="rt-offer-head"><div><h2 tabindex="-1">Коммерческое предложение</h2><small>${esc(c.name)} · № ${esc(o.num)}${o.ver > 1 ? ` · версия ${o.ver}` : ""}</small></div>${pill(st[0], st[1])}</div>
    <div class="rt-offer-grid">${o.preview ? cust : set}<div class="rt-offer-sheet">${offerSheet(c)}</div>${o.preview ? "" : send}</div>
  </section>`;
}

/* Путь навигатора: шаги этапа (L2) с сайта клиента, разложенные по работам. В новом проекте они становятся задачами этапа. */
const NAV_STEPS = {
  survey: ["0-1", "0-2", "0-4"], inspect: ["0-3", "0-5", "0-6"], design: ["1-2"], plan: ["1-1", "1-3", "1-4", "1-6"], estimate: ["1-5"], replan: ["2-1", "2-2", "2-5"], docs: ["2-3", "2-4"],
  foundation: ["3-5"], earth: ["3-1", "3-2", "3-3", "3-4"], demo: ["4-1", "4-2", "4-3", "4-4", "4-5"], debris: ["4-6"], masonry: ["5-1", "5-2", "5-3"], drywall: ["5-4"], windows: ["5-5"],
  roof: ["6-1", "6-2", "6-3"], insulation: ["6-4"], yard: ["6-5"], electric: ["7-1", "7-7"], plumbing: ["7-2", "7-3"], heat: ["7-4", "7-5", "7-8"], vent: ["7-6"],
  plaster: ["8-3", "8-4"], screed: ["8-2"], waterproof: ["8-1"], tile: ["9-3"], floor: ["9-6"], walls: ["9-1", "9-2", "9-5"], ceiling: ["9-4", "9-7", "9-8"],
  doors: ["10-3", "10-4"], light: ["10-2"], fixtures: ["10-1"], furniture: ["10-5", "10-6"], accept: ["11-2", "11-3"], clean: ["11-1"], handover: ["11-4", "11-5"],
};
function navSteps(obj, stageId, works) {
  const l1 = NAVD().stagesL1.find((x) => x.id === stageId), want = new Set(works.flatMap((wk) => (NAV_STEPS[wk] || []).map((n) => `L2-${n}`)));
  return (l1?.stages || []).filter((x) => want.has(x.id) && x.objectTypes.includes(obj.objectType));
}

/* Задачи этапа — как в навигаторе на сайте: шаг (L2) → его задачи (L3). У задачи те же поля плана: дата, сумма, ответственный, заметка.
   В кабинете добавлено: ответственный выбирается из команды проекта, а плановые суммы складываются по шагу и этапу. */
/* Свои подэтапы: в этапе — рядом с подэтапами навигатора, и вложенные — внутри любого подэтапа. У задачи step — подэтап, sub — вложенный подэтап. */
const SUBS = new Map();
/* Свой подэтап выглядит как подэтапы навигатора; тихая метка показывает, что он добавлен вручную. */
const OWN_TAG = ' <em class="rt-own-tag" data-testid="rt-own-tag">добавлен вручную</em>';
/* Удалить свой подэтап. Вложенный: задачи и расходы остаются у родителя. Верхний: задачи переносятся в другой подэтап (to), удаляются ("__del") или остаются в этапе (""). */
function subDrop(st, x, to) {
  const kids = (st.subs || []).filter((y) => y.parent === x.id).map((y) => y.id), gone = new Set([x.id, ...kids]);
  if (x.parent) { st.tasks.forEach((t) => { if (t.sub === x.id) delete t.sub; }); st.expenses.forEach((e) => { if (e.sub === x.id) delete e.sub; }); }
  else { if (to === "__del") st.tasks = st.tasks.filter((t) => t.step !== x.id); else st.tasks.forEach((t) => { if (t.step === x.id) { if (to) t.step = to; else delete t.step; delete t.sub; } });
    st.expenses.forEach((e) => { if (e.step === x.id) { if (to && to !== "__del") e.step = to; else delete e.step; delete e.sub; } }); }
  st.subs = st.subs.filter((y) => !gone.has(y.id)); gone.forEach((k) => { SUBS.delete(k); if (st.nodePlan) delete st.nodePlan[k]; });
}
const subNew = (st, title, parent = "") => { const x = { id: id("S"), title, parent, own: true, objectTypes: [], tasks: [], duration: "", description: "" }; (st.subs = st.subs || []).push(x); SUBS.set(x.id, x); return x; };
const l2ById = (l2) => { if (SUBS.has(l2)) return SUBS.get(l2); for (const l1 of NAVD().stagesL1) { const x = (l1.stages || []).find((y) => y.id === l2); if (x) return x; } return null; };
const stepWork = (l2) => Object.keys(NAV_STEPS).find((wk) => NAV_STEPS[wk].includes(String(l2).replace("L2-", "")));
const navTasks = (objectType, stageId, works, who = () => ME) => navSteps({ objectType }, stageId, works).flatMap((n) => n.tasks.map((t) => ({ ...task(t.title, who(n), 0), nav: t.id, step: n.id })));
const taskSum = (tasks) => tasks.reduce((a, t) => a + (t.sum || 0), 0);
const dateRu = (iso) => { const [, m, d] = String(iso).split("-"); return `${d}.${m}`; };
const timerOf = (t) => (t.nav ? (NAVD().timerConfigs || []).find((x) => x.taskId === t.nav) : null);
const qcOf = (l2) => (NAVD().qualityChecklists || []).find((x) => x.stageL2Id === l2);
const pauseRu = (h) => (h >= 48 ? daysRu(Math.round(h / 24)) : `${h} ч`);

/* Фото по шагу, таймеры технологических пауз и список покупок — то же, что в навигаторе на сайте. */
const PHOTO_CATS = [["process", "Рабочий процесс"], ["hidden", "Скрытые работы"], ["result", "Результат"], ["defect", "Дефект"]];
const catRu = (c) => (PHOTO_CATS.find((x) => x[0] === c) || [])[1] || "";
/* Одна карточка фото для шага, вкладки «Фото» и «Файлов». */
const photoFig = (ph, where = "") => `<figure class="rt-photo" data-testid="rt-photo"><div>${ic(ph.cat === "defect" ? "triangle-alert" : "image")}</div><figcaption>${esc(ph.title)}${[catRu(ph.cat), where, ph.date].filter(Boolean).length ? `<small>${[catRu(ph.cat), where, ph.date].filter(Boolean).map(esc).join(" · ")}</small>` : ""}${showToggle(ph.show, `photo-show:${ph.id}`, "Заказчику")}</figcaption></figure>`;
const dm = (ts) => { const d = new Date(ts); return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`; };
const leftRu = (ms) => { const h = Math.max(1, Math.ceil(ms / 3600e3)); return h >= 48 ? daysRu(Math.round(h / 24)) : `${h} ч`; };
const timerState = (st, tm) => { const start = st?.timers?.[tm.taskId]; if (!start) return null; const end = start + tm.durationHours * 3600e3; return { end, left: Math.max(0, end - Date.now()), over: end <= Date.now() }; };
const stageTimers = (st) => (NAVD().timerConfigs || []).filter((tm) => st.timers?.[tm.taskId] && st.tasks.some((t) => t.nav === tm.taskId)).map((tm) => ({ tm, ...timerState(st, tm) }));
const pauseNow = (st) => { const on = stageTimers(st).filter((x) => !x.over).sort((a, b) => a.end - b.end)[0]; return on ? `пауза до ${dm(on.end)}` : ""; };
/* Блок таймера — как в навигаторе: запустить, сколько осталось, сбросить. В кабинете добавлены дата окончания и состояние «пауза выдержана». */
function timerBlock(st, tm) {
  const x = timerState(st, tm), can = st.status === "active" || st.status === "review";
  if (x?.over) return `<div class="rt-timer is-over" data-testid="rt-timer">${ic("circle-check")}<div><strong>${esc(tm.title)} — пауза выдержана</strong><small>Закончилась ${dm(x.end)}. Можно продолжать работы.</small></div>${can ? btn("Убрать", `timer-stop:${tm.taskId}`, "rt-btn-sm") : ""}</div>`;
  if (x) return `<div class="rt-timer is-on" data-testid="rt-timer">${ic("hourglass")}<div><strong>${esc(tm.title)} — идёт, до ${dm(x.end)}</strong><small>Осталось ≈ ${leftRu(x.left)} · ${esc(tm.warningText || "")}</small></div>${can ? btn("Сбросить", `timer-stop:${tm.taskId}`, "rt-btn-sm", 'data-testid="rt-timer-stop"') : ""}</div>`;
  return `<div class="rt-timer" data-testid="rt-timer">${ic("timer")}<div><strong>${esc(tm.title)} · ${pauseRu(tm.durationHours)}</strong><small>${esc(tm.description || "")}${st.status === "todo" ? " Таймер запускается после начала этапа." : ""}</small></div>${can ? btn("Запустить таймер", `timer-start:${tm.taskId}`, "rt-btn-sm", 'data-testid="rt-timer-start"') : ""}</div>`;
}
/* Список покупок этапа: материалы из расчётов (количество и сумма уже посчитаны) и позиции, добавленные вручную или из памятки навигатора. */
const buyKey = (c, l) => `c:${c.id}:${l.name}`;
const navMats = (st) => (NAVD().materials || []).filter((m) => m.stageL1Id === st.id);
function buyItems(r, st) {
  const calc = r.calcs.filter((c) => c.stage === st.id).flatMap((c) => buildLines(c).filter((l) => l.k === "m" && l.qty > 0).map((l) => ({ key: buyKey(c, l), name: l.name, qty: `${fmt(l.qty)} ${l.unit}`, sum: l.qty * l.price, from: calcTitle(c) })));
  const own = (st.buy?.own || []).map((o) => ({ key: o.id, name: o.name, qty: o.qty, unit: o.unit, nav: o.nav, own: true }));
  const all = [...calc, ...own];
  return { calc, own, all, bought: all.filter((x) => st.buy?.done[x.key]).length, sum: calc.reduce((a, x) => a + x.sum, 0) };
}
/* Строка покупки — одна на вкладке этапа, в покупках проекта и в покупках по всем проектам. Проект и этап записаны на самой строке. */
function buyRow(r, st, x, memo = navMats(st)) {
  const locked = st.status === "done", on = !!st.buy?.done[x.key], hint = x.nav ? memo.find((m) => m.id === x.nav)?.hint : "";
  return `<div class="rt-buy ${on ? "is-done" : ""}" data-testid="rt-buy-row" data-rt-buy-at="${r.id}:${st.id}"><input type="checkbox" data-rt-buy="${esc(x.key)}" ${on ? "checked" : ""} ${locked ? "disabled" : ""} aria-label="Куплено: ${esc(x.name)}"><span class="rt-buy-main"><strong>${esc(x.name)}</strong><small>${x.own ? esc(hint || (x.nav ? "из памятки навигатора" : "своя позиция")) : `${esc(x.qty)} · ${rub(x.sum)} · расчёт «${esc(x.from)}»`}</small></span>${x.own ? `<span class="rt-buy-tail"><input class="rt-num" data-rt-buy-qty="${esc(x.key)}" value="${esc(x.qty || "")}" placeholder="${x.unit ? `сколько, ${esc(x.unit)}` : "сколько"}" aria-label="Количество: ${esc(x.name)}" ${locked ? "disabled" : ""}>${locked ? "" : `<button type="button" class="btn icon ghost" data-rt-action="buy-del:${x.key}" aria-label="Убрать из списка: ${esc(x.name)}">${ic("x")}</button>`}</span>` : ""}</div>`;
}
function buyTab(s, r, st) {
  const { calc, own, all, bought, sum } = buyItems(r, st), locked = st.status === "done", memo = navMats(st), added = new Set((st.buy?.own || []).map((o) => o.nav).filter(Boolean));
  const open = s.memoOpen != null ? s.memoOpen : !all.length;
  const row = (x) => buyRow(r, st, x, memo);
  return `${reqCard(r, st, all.length - bought)}<div class="rt-tasks-head" data-testid="rt-buy-head"><span>${all.length ? `Куплено ${bought} из ${all.length}` : "Список пока пуст"}</span><span>${sum ? `Материалы по расчётам: <strong>${rub(sum)}</strong>` : ""}</span></div>
    ${calc.length ? `<div class="rt-buy-group" data-testid="rt-buy-calc"><p class="rt-label">Из расчётов этапа · ${calc.length}</p><div class="rt-tasks">${calc.map(row).join("")}</div><small>Количество и цены меняются в расчёте — список обновится сам.</small></div>` : `<p class="notice rt-note">${ic("calculator")}<span>Расчётов с материалами по этому этапу пока нет. Сделайте расчёт — материалы с количеством и суммой попадут сюда сами.</span></p>`}
    ${own.length ? `<div class="rt-buy-group" data-testid="rt-buy-own"><p class="rt-label">Добавлено вручную · ${own.length}</p><div class="rt-tasks">${own.map(row).join("")}</div></div>` : ""}
    ${memo.length ? `<details class="rt-step rt-memo" data-testid="rt-buy-memo" ${open ? "open" : ""}><summary data-rt-action="memo-toggle:${open ? 0 : 1}"><span class="rt-step-n">${ic("lightbulb")}</span><span class="rt-step-title"><strong>Памятка навигатора: что обычно покупают</strong><small>${memo.length} ${plural(memo.length, "позиция", "позиции", "позиций")} · тот же список, что видит клиент на сайте</small></span>${ic("chevron-down")}</summary>
      ${open ? `<div class="rt-step-body"><div class="rt-tasks">${memo.map((m) => `<div class="rt-buy rt-buy--memo"><span class="rt-buy-main"><strong>${esc(m.name)} <em>· ${esc(m.unit)}</em></strong>${m.hint ? `<small>${esc(m.hint)}</small>` : ""}</span>${added.has(m.id) ? `<span class="rt-buy-in">${ic("check")} В списке</span>` : locked ? "" : `<button type="button" class="btn rt-btn-sm" data-rt-action="buy-memo:${m.id}" data-testid="rt-buy-memo-add">${ic("plus")} В список</button>`}</div>`).join("")}</div></div>` : ""}</details>` : ""}
    ${locked ? "" : `<form class="rt-add" data-rt-form="buy"><input name="name" placeholder="Что купить" aria-label="Что купить"><input name="qty" placeholder="Сколько" aria-label="Сколько" class="rt-num"><button class="btn" type="submit">${ic("plus")} Добавить</button></form>`}
    <div class="row">${btn(`${ic("shopping-bag")} Найти товары в каталоге`, `demo:Откроется каталог remcard.ru — товары и магазины партнёров для этапа «${stageById(st.id).name}».`)}</div>
    <small>Список видите вы и исполнители этапа, заказчик его не видит. Что купили — внесите во вкладку «Расходы», чтобы сумма попала в «Деньги».</small>`;
}
/* Покупки проекта и покупки по всем проектам — один блок. Группа — этап: сколько осталось купить и что с заявкой; внутри те же строки, что на вкладке этапа. */
const buyGroups = (routes) => routes.flatMap((r) => r.stages.map((st) => { const all = buyItems(r, st).all, todo = all.filter((x) => !st.buy?.done[x.key]); return { r, st, key: `${r.id}:${st.id}`, all, todo, done: all.filter((x) => st.buy?.done[x.key]), sum: todo.reduce((a, x) => a + (x.sum || 0), 0) }; }).filter((g) => g.all.length));
const reqPill = (q) => (!q?.touched ? "" : q.status === "replied" ? pill(`Ответы · ${q.replies.length}`, "accent") : q.status === "draft" ? pill("Заявка: черновик") : q.status === "sent" ? pill("Заявка отправлена") : pill(REQ_STATUS[q.status][0], REQ_STATUS[q.status][1]));
function buyBoard(s, routes, one) {
  const groups = buyGroups(routes), show = s.buyShow === "done" ? "done" : "todo", from = one ? "project" : "all";
  const projs = [...new Map(groups.map((g) => [g.r.id, g.r])).values()];
  const fr = one ? "" : projs.some((r) => r.id === s.buyRoute) ? s.buyRoute : (s.buyRoute = "");
  const byRoute = groups.filter((g) => !fr || g.r.id === fr), stageIds = [...new Set(byRoute.map((g) => g.st.id))];
  const fs = one ? "" : stageIds.includes(s.buyStage) ? s.buyStage : (s.buyStage = "");
  const base = byRoute.filter((g) => !fs || g.st.id === fs), list = base.filter((g) => g[show].length), filtered = !!(fr || fs);
  const nTodo = base.reduce((a, g) => a + g.todo.length, 0), nDone = base.reduce((a, g) => a + g.done.length, 0), money = base.reduce((a, g) => a + g.sum, 0);
  const openOf = (g) => s.buyOpen?.[g.key] ?? (list.length === 1 || g.st.status === "active");
  const group = (g) => { const meta = stageById(g.st.id), open = openOf(g), q = g.st.req, made = !!q?.touched, cmp = made && q.status === "replied";
    const sub = show === "todo" ? `Купить ${g.todo.length} из ${g.all.length}${g.sum ? ` · <span class="rt-nw">по расчётам ${rub(g.sum)}</span>` : ""}` : `Куплено ${g.done.length} из ${g.all.length}`;
    const reqBtn = made ? btn(`${ic(cmp ? "scale" : "eye")} ${cmp ? `Сравнить ответы · ${q.replies.length}` : "Открыть заявку"}`, `buy-req:${g.key}:${from}`, cmp ? "primary rt-btn-sm" : "rt-btn-sm", 'data-testid="rt-buys-req"') : g.todo.length && g.st.status !== "done" ? btn(`${ic("file-plus-2")} Сформировать заявку`, `buy-req:${g.key}:${from}`, "rt-btn-sm", 'data-testid="rt-buys-req"') : "";
    return `<details class="rt-tg rt-bg" data-testid="rt-buys-stage" ${open ? "open" : ""}><summary class="rt-tg-head" data-rt-action="buys-toggle:${g.key}:${open ? 0 : 1}"><span class="rt-ico">${ic(meta.icon)}</span><div class="rt-tg-title"><strong>${meta.name}</strong><small>${sub}</small></div>${made ? `<span class="rt-bg-pill">${reqPill(q)}</span>` : ""}${ic("chevron-down")}</summary>
      ${open ? `<div class="rt-tasks">${g[show].map((x) => buyRow(g.r, g.st, x)).join("")}</div><div class="rt-bg-foot">${reqBtn}${btn(`<span>Открыть этап</span>${ic("arrow-right")}`, `buy-stage:${g.key}`, "ghost rt-btn-sm", 'data-testid="rt-buys-stage-open"')}</div>` : ""}</details>`; };
  const body = list.map((g, n) => `${!one && (!n || list[n - 1].r !== g.r) ? `<div class="rt-bp" data-testid="rt-buys-proj"><strong>${esc(g.r.name)}</strong><button type="button" class="linkbtn" data-rt-action="open-buy:${g.r.id}">Покупки проекта</button></div>` : ""}${group(g)}`).join("");
  const empty = !groups.length ? "Покупок пока нет. Сделайте расчёт этапа — материалы с количеством и суммой попадут сюда сами." : show === "todo" ? (filtered ? "По этому фильтру всё куплено." : "Всё куплено.") : filtered ? "По этому фильтру купленного пока нет." : "Купленного пока нет. Отмечайте позиции галочкой — они перейдут сюда.";
  return `<div class="rt-toolbar rt-taskbar"><div class="rt-chips" role="group" aria-label="Что показать">${[["todo", "Купить", nTodo], ["done", "Куплено", nDone]].map(([k, l, n]) => `<button type="button" class="rt-chip" aria-pressed="${show === k}" data-rt-action="buys-show:${k}" data-testid="rt-buys-${k}">${l} <b>${n}</b></button>`).join("")}</div>
    ${one ? "" : `<div class="rt-taskfilters" data-testid="rt-buys-filters"><select data-rt-tf="buyRoute" aria-label="Объект"><option value="">Все объекты</option>${projs.map((r) => `<option value="${r.id}" ${fr === r.id ? "selected" : ""}>${esc(r.name)}</option>`).join("")}</select>
      <select data-rt-tf="buyStage" aria-label="Этап"><option value="">Все этапы</option>${stageIds.map((k) => `<option value="${k}" ${fs === k ? "selected" : ""}>${stageById(k).name}</option>`).join("")}</select>
      ${filtered ? `<button type="button" class="btn ghost rt-btn-sm" data-rt-action="buys-reset" data-testid="rt-buys-reset">${ic("x")} Сбросить</button>` : ""}</div>`}</div>
  <section class="panel stack" data-testid="rt-buys"><div class="rt-tasks-top"><div><h3>${show === "todo" ? "Нужно купить" : "Куплено"}</h3><small data-testid="rt-buys-sum">${show === "todo" ? (nTodo ? `${nTodo} ${plural(nTodo, "позиция", "позиции", "позиций")}${money ? ` · по расчётам ${rub(money)}` : ""}` : "открытых покупок нет") : `${nDone} ${plural(nDone, "позиция", "позиции", "позиций")}`}${filtered ? " · по фильтру" : ""}</small></div></div>
    ${body || `<p class="muted">${empty}</p>`}</section>
  ${note(`Список собирается сам из расчётов ${one ? "этапов" : "по всем проектам"}. Свою позицию и памятку навигатора добавляйте внутри этапа. Заказчик покупки не видит.`)}`;
}
const tabBuy = (s, r) => buyBoard(s, [r], true);
const renderBuys = (s) => buyBoard(s, s.routes.filter((r) => r.state !== "done" && !r.archived && !r.deleted), false);
/* Заявка на материалы этапа: собирается из списка покупок — что и сколько нужно, с разбивкой по работам. Цен в заявке нет: их называет продавец.
   Лист, отправка ссылкой и PDF — те же общие блоки, что у КП. Продавцы — партнёры RemCard, которые торгуют материалами этого этапа. */
const SELLERS = [
  { id: "sl1", name: "Стройбаза «Южная» · демо", about: "Черновые и отделочные материалы", city: "Краснодар", stages: ["L1-3", "L1-4", "L1-5", "L1-6", "L1-8", "L1-9"] },
  { id: "sl2", name: "ЭлектроСантех · демо", about: "Электрика, сантехника, тёплый пол", city: "Краснодар", stages: ["L1-7", "L1-10"] },
  { id: "sl3", name: "Инженерный центр «Контур» · демо", about: "Трубы, отопление, щитовое оборудование", city: "Краснодар", stages: ["L1-7"] },
  { id: "sl4", name: "Тандор", about: "Двери, фурнитура, погонаж", city: "Краснодар", stages: ["L1-9"] },
];
const REQ_STATUS = { draft: ["Черновик", ""], sent: ["Отправлена", "accent"], replied: ["Есть ответы", "accent"], chosen: ["Выбран продавец", "good"], bought: ["Куплено", "good"] };
const isoRu = (v) => (v ? v.split("-").reverse().join(".") : "");
const nowT = () => `сегодня, ${new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}`;
const reqOf = (r, st) => st.req || (st.req = { num: `ЗМ-${String(21 + r.stages.indexOf(st)).padStart(3, "0")}`, date: dateFull(new Date()), need: REL(3), get: "delivery", note: "", off: {}, sellers: [], sent: {}, status: "draft", log: [], touched: false, replies: [], rows: [], pick: "" });
const reqQty = (x) => (x.own ? (x.qty ? `${x.qty}${x.unit && /^[\d\s.,]+$/.test(x.qty) ? ` ${x.unit}` : ""}` : "") : x.qty);
const reqGroups = (list) => { const out = []; list.forEach((x) => { const t = x.own ? "Дополнительно" : x.from; (out.find((g) => g.title === t) || out[out.push({ title: t, list: [] }) - 1]).list.push(x); }); return out; };
function reqCtx(s, key) {
  const r = routeOf(s), st = r?.stages.find((x) => x.id === s.stageId);
  if (!st) return null;
  const q = reqOf(r, st), open = buyItems(r, st).all.filter((x) => !st.buy?.done[x.key]), items = open.filter((x) => !q.off[x.key]), near = SELLERS.filter((x) => x.stages.includes(st.id));
  return { r, st, q, open, items, groups: reqGroups(items), noQty: items.filter((x) => !reqQty(x)).length, sellers: near.length ? near : SELLERS, partner: partnerOf(key), logo: s.brandLogo || brandOf().logo, ownLogo: !!s.brandLogo,
    contacts: contactsOf(s, key).filter((x) => x.base && x.kind !== "page"), address: q.get === "delivery" && !/адрес не указан/.test(r.address) ? r.address.replace(/,\s*(кв|оф)\.\s*\S+$/i, "") : "", url: `remcard.ru/z/${q.num.replace(/\D/g, "")}-DEMO` };
}
function reqSheet(c) {
  const { q, st, r, partner: pt, items, groups } = c, meta = stageById(st.id), delivery = q.get === "delivery"; let k = 0;
  const chip = (icon, a, b) => `<span class="rt-kp-chip">${ic(icon)}<span><small>${a}</small><b>${b}</b></span></span>`;
  return `<article class="rt-kp rt-req" data-testid="rt-req-sheet">
    <header class="rt-kp-head">${kpBrand(pt, c.logo)}<div class="rt-kp-meta"><b>Заявка на материалы</b><span>№ ${esc(q.num)} от ${q.date}</span></div></header>
    <section class="rt-kp-hero"><div class="rt-kp-title"><small>Объект: <b>${esc(r.name)}</b></small><h2>Материалы: ${esc(meta.name)}</h2><p>${workNames(st).map(esc).join(" · ")}</p></div>
      <div class="rt-kp-price"><small>В заявке</small><strong data-testid="rt-req-count">${items.length} ${plural(items.length, "позиция", "позиции", "позиций")}</strong><span>${groups.length > 1 ? `по ${groups.length} видам работ` : "что и сколько нужно"}</span></div>
      <div class="rt-kp-chips rt-req-chips">${chip("calendar-days", "Нужно к", q.need ? isoRu(q.need) : "по договорённости")}${chip(delivery ? "truck" : "store", "Получение", delivery ? "Доставка на объект" : "Самовывоз")}${chip("map-pin", delivery && c.address ? "Адрес доставки" : "Город", esc(c.address || pt.city))}</div></section>
    ${items.length ? `<table class="rt-kp-table rt-req-table"><thead><tr><th class="n">№</th><th>Наименование</th><th class="s">Количество</th></tr></thead>
      <tbody>${groups.map((g) => `<tr class="rt-req-group"><td colspan="3"><b>${esc(g.title)}</b><small>${g.list.length} ${plural(g.list.length, "позиция", "позиции", "позиций")}</small></td></tr>${g.list.map((x) => `<tr><td class="n"><i>${(k += 1)}</i></td><td><b>${esc(x.name)}</b></td><td class="s">${reqQty(x) ? esc(reqQty(x)) : "<em>уточнить</em>"}</td></tr>`).join("")}`).join("")}</tbody></table>` : '<p class="rt-req-empty" data-testid="rt-req-empty">В заявке пока нет позиций. Отметьте их в блоке «Что в заявке».</p>'}
    <div class="rt-kp-note" data-rt-req-note ${q.note.trim() ? "" : "hidden"}><h3>Комментарий специалиста</h3><p>${esc(q.note.trim())}</p></div>
    <section class="rt-kp-rc" data-testid="rt-req-rc">${rcBrand()}<p><b>Заявка сформирована в RemCard.</b> Ответьте по ссылке: цена, наличие и срок по каждой позиции — специалист получит ответ сразу.</p>
      <div class="rt-kp-rc-qr">${qrMock(q.num)}<span><small>Ответить онлайн</small><b>${c.url}</b></span></div></section>
    <div class="rt-kp-fine"><p>Заявка — это запрос цен и наличия, а не заказ. Количество рассчитал специалист. Замену позиций согласуйте с ним.${c.address ? " Номер квартиры и время доставки специалист сообщит при заказе." : ""}</p></div>
    <footer class="rt-kp-foot"><div class="rt-kp-contacts"><b>${esc(pt.name)}</b>${c.contacts.map((x) => `<span>${esc(x.value)}</span>`).join("")}</div></footer>
  </article>`;
}
/* Ответы продавцов: по каждой позиции — сумма за нужное количество и наличие, плюс срок и доставка. Специалист сравнивает и выбирает одного продавца.
   RemCard деньги не принимает: заказ подтверждается у продавца напрямую. В макете ответы демонстрационные. */
const REPLY_DEMO = [
  { k: 0.95, days: 1, delivery: 0, miss: [], sub: {}, note: "Счёт выставим на ИП. Разгрузка до квартиры — бесплатно.", phone: "+7 861 200 00 11" },
  { k: 1.02, days: 0, delivery: 900, miss: [3], sub: {}, note: "", phone: "+7 861 200 00 22" },
  { k: 0.91, days: 3, delivery: 1500, miss: [], sub: { 1: "аналог другой марки" }, note: "Цена действует до конца недели.", phone: "+7 918 000 00 33" },
];
function demoReplies(q, items, sellers) {
  q.rows = items.map((x, i) => ({ key: x.key, name: x.name, qty: reqQty(x), base: x.sum || [4800, 1300, 2600][i % 3] }));
  const who = sellers.filter((x) => q.sent[x.id]).slice(0, 3).map((x) => ({ name: x.name.replace(" · демо", ""), via: "remcard" }));
  if (q.linkSent || who.length < 2) who.splice(2, 1, { name: "Строительный двор", via: "link" });
  q.replies = who.map((w, j) => { const d = REPLY_DEMO[j % 3], lines = {};
    q.rows.forEach((row, i) => { lines[row.key] = d.miss.includes(i) && q.rows.length > 3 ? { stock: "no" } : { sum: Math.round((row.base * d.k * (1 + (((i * 3 + j * 2) % 5) - 2) * 0.045)) / 10) * 10, stock: d.sub[i] ? "sub" : "yes", ...(d.sub[i] ? { sub: d.sub[i] } : {}) }; });
    return { id: `rp${j + 1}`, name: w.name, via: w.via, t: ["сегодня, 09:40", "сегодня, 10:15", "вчера, 18:05"][j % 3], days: d.days, delivery: q.get === "delivery" ? d.delivery : 0, note: d.note, phone: d.phone, lines }; });
  q.status = "replied"; q.pick = "";
}
const dayRu = (n) => (n <= 0 ? "сегодня" : n === 1 ? "завтра" : `через ${n} ${plural(n, "день", "дня", "дней")}`);
const replyStat = (q, x) => { const ok = q.rows.filter((w) => x.lines[w.key] && x.lines[w.key].stock !== "no"), goods = ok.reduce((a, w) => a + x.lines[w.key].sum, 0); return { ok: ok.length, n: q.rows.length, goods, total: goods + (x.delivery || 0) }; };
const replyBest = (q) => { const st = new Map(q.replies.map((x) => [x.id, replyStat(q, x)])), full = Math.max(...q.replies.map((x) => st.get(x.id).ok)); return { st, cheap: q.replies.filter((x) => st.get(x.id).ok === full).sort((a, b) => st.get(a.id).total - st.get(b.id).total)[0] }; };
const posRu = (n) => `${n} ${plural(n, "позиция", "позиции", "позиций")}`;
function reqReplies(c) {
  const { q, st } = c, rows = q.rows, list = q.replies;
  if (!list.length) return `<section class="panel rt-rp-empty" data-testid="rt-reply-empty"><span class="rt-ico">${ic("hourglass")}</span><h3>Ждём ответы продавцов</h3><p class="muted">Продавец укажет цену, наличие и срок по каждой позиции. Ответы появятся здесь, уведомление придёт в бот RemCard PROF.</p>${btn(`${ic("eye")} Показать пример ответов`, "req-demo", "", 'data-testid="rt-reply-demo"')}<small>Кнопка есть только в макете: в сервисе ответы присылают продавцы.</small></section>`;
  const { st: stats, cheap } = replyBest(q), minDays = Math.min(...list.map((x) => x.days)), fast = list.filter((x) => x.days === minDays).length === 1 ? list.find((x) => x.days === minDays) : null;
  const picked = list.find((x) => x.id === q.pick), bought = q.status === "bought", many = list.length > 1;
  const best = (w) => Math.min(...list.map((x) => x.lines[w.key]).filter((l) => l && l.stock !== "no").map((l) => l.sum));
  const card = (x) => { const t = stats.get(x.id), on = q.pick === x.id, tags = `${many && x === cheap ? '<span class="rt-rp-tag is-good">Лучшая цена</span>' : ""}${many && x === fast ? '<span class="rt-rp-tag">Быстрее всех</span>' : ""}`;
    return `<article class="rt-rp-card${on ? " is-on" : q.pick ? " is-off" : ""}" data-testid="rt-reply-card"><div class="rt-rp-top"><strong>${esc(x.name)}</strong><small>${x.via === "link" ? "ответ по ссылке" : "продавец RemCard"} · ${esc(x.t)}</small></div>
      <p class="rt-rp-sum"><span><strong>${rub(t.total)}</strong>${tags}</span><small>${q.get !== "delivery" ? "самовывоз" : x.delivery ? `с доставкой ${rub(x.delivery)}` : "доставка бесплатно"}</small></p>
      <ul class="rt-rp-facts"><li class="${t.ok === t.n ? "is-ok" : "is-warn"}">${ic(t.ok === t.n ? "circle-check" : "triangle-alert")}В наличии ${t.ok} из ${t.n}</li><li>${ic(q.get === "delivery" ? "truck" : "store")}${q.get === "delivery" ? "Привезут" : "Можно забрать"} ${dayRu(x.days)}</li></ul>
      ${x.note ? `<p class="rt-rp-note">«${esc(x.note)}»</p>` : ""}
      ${bought ? (on ? `<span class="rt-buy-in">${ic("check")} Куплено здесь</span>` : "") : on ? btn("Изменить выбор", "req-unpick", "ghost", 'data-testid="rt-reply-unpick"') : btn("Выбрать", `req-choose:${x.id}`, x === cheap && !q.pick ? "primary" : "", 'data-testid="rt-reply-choose"')}</article>`; };
  const cell = (x, w) => { const l = x.lines[w.key], on = q.pick === x.id ? " is-on" : "";
    return !l || l.stock === "no" ? `<td class="is-no${on}" data-l="${esc(x.name)}"><span>нет в наличии</span></td>` : `<td class="${many && l.sum === best(w) ? "is-best" : ""}${on}" data-l="${esc(x.name)}"><span><b>${rub(l.sum)}</b>${l.stock === "sub" ? `<small>замена: ${esc(l.sub)}</small>` : ""}</span></td>`; };
  const foot = (label, f, cls = "") => `<tr class="${cls}"><th scope="row">${label}</th>${list.map((x) => `<td class="${q.pick === x.id ? "is-on" : ""}" data-l="${esc(x.name)}"><span><b>${f(x)}</b></span></td>`).join("")}</tr>`;
  const banner = picked ? (() => { const t = stats.get(picked.id), miss = t.n - t.ok;
    return `<div class="rt-kpcard rt-rp-pick" data-testid="rt-reply-pick"><span class="rt-ico">${ic(bought ? "circle-check" : "handshake")}</span><div><strong>${bought ? "Куплено" : "Выбран продавец"}: ${esc(picked.name)} · ${rub(t.total)}</strong><small>${bought ? `Расход внесён в этап, ${posRu(t.ok)} ${plural(t.ok, "отмечена купленной", "отмечены купленными", "отмечено купленными")}.${miss ? ` Осталось купить: ${posRu(miss)}.` : ""}` : `Подтвердите заказ у продавца: ${esc(picked.phone)}. Оплата — напрямую продавцу, RemCard деньги не принимает.${miss ? ` Нет в наличии: ${posRu(miss)} — ${plural(miss, "останется", "останутся", "останутся")} в списке покупок.` : ""}`}</small></div>${bought ? btn("Расходы этапа", `stage:${st.id}:expenses`, "", 'data-testid="rt-reply-expenses"') : btn(`${ic("check")} Куплено — внести в расходы`, "req-bought", "primary", 'data-testid="rt-reply-bought"')}</div>`; })() : "";
  return `<div class="rt-rp" data-testid="rt-replies">${banner}
    <div class="rt-rp-cards">${list.map(card).join("")}</div>
    <section class="panel stack"><div class="rt-tasks-top"><div><h3>Цены по позициям</h3><small>${posRu(rows.length)} · сумма за нужное количество${many ? " · лучшая цена выделена" : ""}</small></div></div>
      <table class="rt-rp-table" data-testid="rt-reply-table"><thead><tr><th>Позиция</th>${list.map((x) => `<th class="${q.pick === x.id ? "is-on" : ""}">${esc(x.name)}</th>`).join("")}</tr></thead>
        <tbody>${rows.map((w) => `<tr><th scope="row"><b>${esc(w.name)}</b><small>${esc(w.qty || "количество уточнить")}</small></th>${list.map((x) => cell(x, w)).join("")}</tr>`).join("")}</tbody>
        <tfoot>${q.get === "delivery" ? foot("Доставка", (x) => (x.delivery ? rub(x.delivery) : "бесплатно")) : ""}${foot("Итого", (x) => rub(stats.get(x.id).total), "is-total")}</tfoot></table></section>
    <small>Цены, наличие и срок указал продавец. RemCard не продаёт и не принимает оплату: заказ вы подтверждаете у продавца напрямую.</small></div>`;
}
const reqBrief = (q) => { if (q.status === "sent") return `Отправлена${q.log[0] ? ` · ${esc(q.log[0].t)}` : ""}. Ждём ответы продавцов.`; const { st, cheap } = replyBest(q), p = q.replies.find((x) => x.id === q.pick);
  return q.status === "replied" ? `${q.replies.length} ${plural(q.replies.length, "ответ", "ответа", "ответов")} продавцов · лучшая цена ${rub(st.get(cheap.id).total)}` : `${q.status === "bought" ? "Куплено у продавца" : "Выбран продавец"}: ${esc(p.name)} · ${rub(st.get(p.id).total)}`; };
const reqCard = (r, st, left) => { const q = st.req, made = !!q?.touched, live = made && q.status !== "draft", cmp = live && q.status === "replied";
  if (!made && (!left || st.status === "done")) return "";
  return `<div class="rt-kpcard" data-testid="rt-req-card"><span class="rt-ico">${ic("clipboard-list")}</span><div><strong>Заявка на материалы${made ? ` № ${esc(q.num)}` : ""}</strong><small>${live ? reqBrief(q) : "Лист с разбивкой: что и сколько нужно по этапу. Отправьте продавцам RemCard или PDF-файлом — на почту и в мессенджер."}</small></div>${live ? pill(REQ_STATUS[q.status][0], REQ_STATUS[q.status][1]) : ""}${btn(`${ic(cmp ? "scale" : made ? "eye" : "file-plus-2")} ${cmp ? "Сравнить ответы" : made ? "Открыть заявку" : "Сформировать заявку"}`, "req-open", made && !cmp ? "" : "primary", 'data-testid="rt-req-open"')}</div>`; };
function requestScreen(s, key) {
  const c = reqCtx(s, key);
  if (!c) { s.view = "route"; return renderRoute(s); }
  const { q, st, r, open, items } = c, meta = stageById(st.id), stt = REQ_STATUS[q.status], pick = !!s.reqPick, chosen = c.sellers.filter((x) => q.sellers.includes(x.id)), fresh = chosen.filter((x) => !q.sent[x.id]).length;
  q.touched = true;
  const view = (s.reqView = q.status !== "draft" && s.reqView === "replies" ? "replies" : "form"), from = s.reqFrom === "all" ? "Покупки" : s.reqFrom === "project" ? `${r.name} · покупки` : `${meta.name} · покупки`;
  const tabs = q.status === "draft" ? "" : `<div class="tabs proc-tabs rt-reqtabs" role="tablist">${[["form", "Заявка"], ["replies", `Ответы${q.replies.length ? ` · ${q.replies.length}` : ""}`]].map(([k, l]) => `<button type="button" role="tab" aria-selected="${view === k}" class="${view === k ? "selected" : ""}" data-rt-action="req-view:${k}" data-testid="rt-req-tab-${k}">${l}</button>`).join("")}</div>`;
  const set = `<section class="panel stack rt-offer-set" data-testid="rt-req-set"><h3>Что в заявке</h3>
    <details class="rt-req-pick" data-testid="rt-req-pick" ${pick ? "open" : ""}><summary data-rt-action="req-pick:${pick ? 0 : 1}"><span><strong>Позиции: ${items.length} из ${open.length}</strong><small>Купленное в заявку не попадает</small></span>${ic("chevron-down")}</summary>
      ${pick ? `<div class="rt-req-pick-body">${reqGroups(open).map((g) => `<p class="rt-label">${esc(g.title)}</p>${g.list.map((x) => `<label class="rt-check"><input type="checkbox" data-rt-req-item="${esc(x.key)}" ${q.off[x.key] ? "" : "checked"}><span><b>${esc(x.name)}</b><small>${esc(reqQty(x) || "количество не указано")}</small></span></label>`).join("")}`).join("") || '<p class="muted">Все позиции этапа уже куплены.</p>'}</div>` : ""}</details>
    <label class="field">Нужно к<input type="date" data-rt-req="need" value="${esc(q.need)}"></label>
    <label class="field">Получение<select data-rt-req="get"><option value="delivery" ${q.get === "delivery" ? "selected" : ""}>Доставка на объект</option><option value="pickup" ${q.get === "pickup" ? "selected" : ""}>Самовывоз</option></select></label>
    <label class="field">Комментарий для продавца<textarea data-rt-req="note" rows="3" maxlength="400" placeholder="Например: нужен счёт на ИП, разгрузка до квартиры">${esc(q.note)}</textarea></label>
    ${btn(`${ic("pencil")} Изменить список покупок`, "req-edit", "", 'data-testid="rt-req-edit"')}
    <small>Количество берётся из расчётов этапа и списка покупок. Заявку видите вы и исполнители этапа.</small></section>`;
  const send = `<section class="panel stack rt-offer-send" data-testid="rt-req-send"><div class="row between"><h3>Отправить заявку</h3><span data-testid="rt-req-status">${pill(stt[0], stt[1])}</span></div>
    ${c.noQty ? `<p class="notice accent rt-note" data-testid="rt-req-noqty">${ic("triangle-alert")}<span>У ${c.noQty} ${plural(c.noQty, "позиции", "позиций", "позиций")} не указано количество. Впишите его в списке покупок — продавец посчитает точнее.</span></p>` : ""}
    <div class="rt-send">
      <div class="rt-send-row is-col"><span class="rt-ico">${ic("store")}</span><div><strong>Продавцам RemCard</strong><small>Заявка придёт в кабинет продавца. Цены, наличие и срок он пришлёт вам в ответ.</small></div>
        <div class="rt-send-body"><div class="rt-req-sellers" data-testid="rt-req-sellers">${c.sellers.map((x) => `<label class="rt-check rt-req-seller"><input type="checkbox" data-rt-req-seller="${x.id}" ${q.sellers.includes(x.id) ? "checked" : ""}><span><b>${esc(x.name)}</b><small>${esc(x.about)} · ${esc(x.city)}</small></span>${q.replies.some((p) => p.via === "remcard" && p.name === x.name.replace(" · демо", "")) ? "<em>Ответил</em>" : q.sent[x.id] ? "<em>Ждём ответа</em>" : ""}</label>`).join("")}</div>
          ${btn(`${ic("send")} ${chosen.length && !fresh ? "Отправить ещё раз" : fresh ? `Отправить · ${fresh}` : "Отправить"}`, "req-send:sellers", chosen.length && !fresh ? "" : "primary", 'data-testid="rt-req-send-sellers"')}</div></div>
      <div class="rt-send-row is-col"><span class="rt-ico">${ic("link")}</span><div><strong>Ссылкой</strong><small>Для любого продавца: откроет заявку в браузере и ответит без регистрации.</small></div><div class="rt-send-body">${linkShare(`https://${c.url}`, "rt-req-url", "req-send:copy", "req-send:chat", "req-send:mail")}</div></div>
      <div class="rt-send-row"><span class="rt-ico">${ic("file-down")}</span><div><strong>PDF-файлом</strong><small>Лист А4 с разбивкой: приложить к письму, переслать в мессенджере или распечатать.</small></div>${btn(`${ic("download")} Скачать PDF`, "req-pdf", "rt-btn-sm", 'data-testid="rt-req-pdf"')}</div>
    </div>
    ${q.log.length ? `<ul class="rt-offer-log" data-testid="rt-req-log">${q.log.map((x) => `<li><span>${esc(x.text)}</span><small>${esc(x.t)}</small></li>`).join("")}</ul>` : ""}</section>`;
  return `${back(from, "req-close")}
  <section class="rt-offer rt-reqpage" data-testid="rt-req"><div class="rt-offer-head"><div><h2 tabindex="-1">Заявка на материалы</h2><small>${esc(r.name)} · ${esc(meta.name)} · № ${esc(q.num)}</small></div>${pill(stt[0], stt[1])}</div>
    ${tabs}${view === "replies" ? reqReplies(c) : `<div class="rt-offer-grid">${set}<div class="rt-offer-sheet">${reqSheet(c)}</div>${send}</div>`}
  </section>`;
}
function photosTab(st) {
  const l1 = NAVD().stagesL1.find((x) => x.id === st.id), steps = (l1?.stages || []).filter((x) => st.tasks.some((t) => t.step === x.id));
  const groups = [...steps.map((x) => ({ id: x.id, title: x.title, list: st.photos.filter((p) => p.step === x.id) })), { id: "", title: steps.length ? "Без подэтапа" : "", list: st.photos.filter((p) => !steps.some((x) => x.id === p.step)) }].filter((g) => g.list.length);
  const hidden = st.photos.filter((p) => p.cat === "hidden").length, shown = st.photos.filter((p) => p.show).length;
  return `${st.photos.length ? `<div class="rt-tasks-head" data-testid="rt-photos-head"><span>${steps.length ? `Скрытые работы: ${hidden}` : `Всего: ${st.photos.length}`}</span><span>Заказчик видит: <strong>${shown} из ${st.photos.length}</strong></span></div>
      ${groups.map((g) => `<div class="rt-buy-group">${g.title ? `<p class="rt-label">${esc(g.title)} · ${g.list.length}</p>` : ""}<div class="rt-photos">${g.list.map((ph) => photoFig(ph)).join("")}</div></div>`).join("")}` : '<p class="muted">Добавьте фото: до начала, скрытые работы, результат. Они пригодятся при сдаче этапа.</p>'}
    ${st.status !== "done" ? `<form class="rt-add" data-rt-form="photo">${steps.length ? `<select name="step" aria-label="Подэтап">${steps.map((x) => `<option value="${x.id}">${esc(x.title)}</option>`).join("")}<option value="">Без подэтапа</option></select>` : ""}<select name="cat" aria-label="Тип фото">${PHOTO_CATS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select><button class="btn" type="submit">${ic("camera")} Добавить фото</button></form>` : ""}
    <small>${steps.length ? "Фото привязаны к подэтапам навигатора: их можно добавить и прямо в подэтапе на вкладке «Задачи». " : ""}Фото скрытых работ — ваш аргумент в спорах и для гарантии. Заказчик видит только фото с отметкой «Заказчику».</small>`;
}
/* Группы для вкладки «Задачи»: шаги навигатора по порядку, затем свои задачи без шага. */
/* Подсказки для исполнителей. В кабинете это не советы клиенту из навигатора, а указания ведущего проекта:
   свои для каждого проекта и шага, всем исполнителям или одному. Опыт коллег — отдельным списком, его можно взять в проект. */
/* Источники подсказок и рекомендаций для команды проекта. Выбирает тот, кто создал проект; исполнители видят то, что он выбрал. */
const KNOW = [
  ["own", "Только свои", "Ваши подсказки и ваши прошлые правки задач.", "user-round"],
  ["peers", "Свои и опыт коллег", "Плюс «Опыт специалистов»: подсказки и правки других специалистов RemCard — без названий объектов и имён.", "users-round"],
  ["remcard", "Свои, опыт коллег и RemCard", "Плюс подсказки редакции RemCard по подэтапам навигатора.", "badge-check"],
];
const knowOf = (o) => (KNOW.some((x) => x[0] === o?.know) ? o.know : "peers");
const knowRu = (k) => KNOW.find((x) => x[0] === k)[1];
const knowHas = (k, src) => src === "own" || (src === "peers" ? k !== "own" : k === "remcard");
/* Один общий выбор источников: в мастере, во вкладке «Команда» и в окне из этапа. */
const knowPicker = (value, ctx) => `<fieldset class="rt-choice rt-choice--3 rt-know" data-testid="rt-know"><legend>Что показывать команде проекта</legend>${KNOW.map(([k, t, d, i2]) => `<label class="rt-radio"><input type="radio" name="rt-know-${ctx}" data-rt-know="${k}" data-testid="rt-know-${k}" ${k === value ? "checked" : ""}><span><strong>${ic(i2)} ${t}</strong><small>${d}</small></span></label>`).join("")}</fieldset>`;
const RC_HINTS = {
  "L2-0-1": ["Замечания к застройщику фиксируйте письменно в день осмотра: устные договорённости при повторной приёмке не учитываются."],
  "L2-7-1": ["До закрытия штроб составьте исполнительную схему трасс и приложите её к акту скрытых работ: это основа гарантии на проводку.", "Сечение кабеля и номиналы автоматов сверяйте с проектом по каждой группе — так большинство ошибок находится до штукатурки."],
  "L2-7-2": ["Давление и время опрессовки запишите в акт, манометр сфотографируйте в начале и в конце испытания."],
  "L2-9-3": ["Перед укладкой проверьте, что пауза гидроизоляции выдержана: таймер паузы — в этапе «Черновая отделка»."],
};
const EXP_HINTS = {
  "L2-0-1": [["Розетки и щит проверяю индикатором до подписания акта, а не после: замечания по электрике застройщик потом принимает неохотно.", "Инженер-приёмщик · Краснодар", 23], ["Замечания пишу в акт со ссылкой на пункт СП — застройщик устраняет быстрее и без споров.", "Прораб · Краснодар", 17], ["Снимаю видео обхода вместе с заказчиком: потом не нужно доказывать, что дефект был до начала работ.", "Прораб · Сочи", 11]],
  "L2-7-1": [["Фотографирую каждую стену с рулеткой в кадре до закрытия штроб: через год по фото нахожу трассу за минуту.", "Электрик · Краснодар", 31], ["Кабель на варочную панель и духовой шкаф веду отдельными линиями, даже если в проекте одна: переделывать после кухни дороже.", "Электрик · Ростов-на-Дону", 19]],
  "L2-7-2": [["Опрессовку оставляю на ночь и показываю манометр заказчику утром: вопросов по скрытым трубам потом нет.", "Сантехник · Краснодар", 27], ["Ревизионные люки согласую с плиточником до разводки, а не после — иначе люк попадает на середину плитки.", "Прораб · Краснодар", 14]],
  "L2-8-3": [["Маяки снимаю на следующий день и заделываю борозды тем же составом: ржавчина от маяков проступает через год.", "Штукатур · Краснодар", 22]],
  "L2-9-3": [["Раскладку плитки рисую на стене до закупки: считаю подрезку и показываю заказчику, где будут швы.", "Плиточник · Краснодар", 35], ["Плитку из разных партий раскладываю на полу до укладки: разнотон виден только при дневном свете.", "Плиточник · Анапа", 18]],
};
const hintTo = (h) => (!h.to ? `всем исполнителям ${h.step ? "подэтапа" : "этапа"}` : h.to === ME ? "вам" : esc(h.to));
function stepHints(s, r, st, stepId, lead, locked, people, client = []) {
  const all = (st.hints || []).filter((h) => (h.step || "") === stepId), list = lead ? all : all.filter((h) => !h.to || h.to === ME), know = knowOf(r), exp = knowHas(know, "peers") ? EXP_HINTS[stepId] || [] : [], rc = knowHas(know, "remcard") ? RC_HINTS[stepId] || [] : [], form = lead && !locked && s.hintForm === `${st.id}:${stepId}`;
  const taken = new Set(all.filter((h) => h.exp != null).map((h) => h.exp)), likes = s.hintLikes || {};
  if (!lead && !list.length && !exp.length && !rc.length && !client.length) return "";
  return `<div class="rt-hints" data-testid="rt-step-hints"><div class="rt-step-sub"><strong>${ic("message-square-text")} ${lead ? "Подсказки для исполнителей" : `Указания ведущего: ${esc(r.lead)}`}${list.length ? ` · ${list.length}` : ""}</strong>${lead && !locked && !form ? `<button type="button" class="rt-chip rt-chip--add" data-rt-action="hint-form:${st.id}:${stepId}" data-testid="rt-hint-add">+ Добавить подсказку</button>` : ""}</div>
    ${list.map((h) => `<div class="rt-hint ${h.to ? "is-personal" : ""}" data-testid="rt-hint"><p>${esc(h.text)}</p><small>${lead ? `Кому: ${hintTo(h)}` : h.to ? "Лично вам" : `Всем исполнителям ${h.step ? "подэтапа" : "этапа"}`}${h.exp != null ? " · из опыта специалистов" : ""}${h.saved ? " · в моих подсказках" : ""}${h.shared ? " · вы делитесь с коллегами" : ""}</small>${lead && !locked ? `<button type="button" class="rt-pick-del" data-rt-action="hint-del:${st.id}:${h.id}" aria-label="Удалить подсказку">${ic("x")}</button>` : ""}</div>`).join("")}
    ${!list.length && !form && !lead ? "<small>По этому подэтапу указаний пока нет.</small>" : ""}
    ${form ? `<form class="rt-hint-form" data-rt-form="hint:${st.id}:${stepId}" data-testid="rt-hint-form"><label class="field">Подсказка<textarea name="text" rows="3" maxlength="400" placeholder="Например: штробы под кондиционер — только после согласования трассы с заказчиком" required></textarea><small class="muted">На что обратить внимание именно на этом объекте. Видят только исполнители, заказчик не видит.</small></label>
      <label class="field">Кому<select name="to"><option value="">Всем исполнителям ${stepId ? "подэтапа" : "этапа"}</option>${people.map((n) => `<option>${esc(n)}</option>`).join("")}</select></label>
      <label class="rt-check"><input type="checkbox" name="save"><span>Сохранить в мои подсказки — подставлять в этот подэтап в новых проектах</span></label>
      <label class="rt-check"><input type="checkbox" name="share"><span>Поделиться со специалистами RemCard — подсказка появится в «Опыте специалистов» без названия объекта и имён</span></label>
      <div class="row"><button type="submit" class="btn primary" data-testid="rt-hint-save">Сохранить</button>${btn("Отмена", "hint-form:")}</div></form>` : ""}
    ${exp.length ? `<details class="rt-step-more" data-testid="rt-step-exp" ${s.expOpen === `${st.id}:${stepId}` ? "open" : ""}><summary data-rt-action="exp-toggle:${st.id}:${stepId}">${ic("users-round")} Опыт специалистов · ${exp.length}</summary><div class="rt-exp">${exp.map(([text, who, n], k) => { const key = `${stepId}:${k}`, liked = !!likes[key];
      return `<div class="rt-exp-item"><p>${esc(text)}</p><small>${esc(who)}</small><div class="row"><button type="button" class="rt-chip ${liked ? "is-on" : ""}" data-rt-action="hint-like:${key}" aria-pressed="${liked}" data-testid="rt-exp-like">${ic("thumbs-up")} Полезно · ${n + (liked ? 1 : 0)}</button>${lead && !locked ? (taken.has(k) ? '<span class="rt-exp-taken">уже в проекте</span>' : `<button type="button" class="rt-chip rt-chip--add" data-rt-action="hint-take:${st.id}:${key}" data-testid="rt-exp-take">+ В подсказки проекта</button>`) : ""}</div></div>`; }).join("")}<small>Подсказками делятся сами специалисты RemCard. Полезные поднимаются выше.</small></div></details>` : ""}
    ${rc.length ? `<details class="rt-step-more" data-testid="rt-step-rc"><summary>${ic("badge-check")} Подсказки RemCard · ${rc.length}</summary><div class="rt-exp">${rc.map((text) => `<div class="rt-exp-item"><p>${esc(text)}</p><small>Редакция RemCard</small></div>`).join("")}<small>Готовит редакция RemCard по подэтапам навигатора. ${HINT_LEGAL}</small></div></details>` : ""}
${list.length || exp.length || rc.length ? `    <p class="rt-know-line" data-testid="rt-know-line">${ic(KNOW.find((x) => x[0] === know)[3])}<span>${lead ? "Команда видит" : `${esc(r.lead)} показывает команде`}: <b>${knowRu(know).replace(/^./, (x) => x.toLowerCase())}</b></span>${lead && !locked ? `<button type="button" class="linkbtn" data-rt-action="know" data-testid="rt-know-open">Изменить</button>` : ""}</p>` : ""}
    ${client.length ? `<details class="rt-step-more" data-testid="rt-step-client"><summary>${ic("eye")} Что по этому подэтапу читает заказчик на сайте · ${client.length}</summary><ul class="rt-plan-list rt-step-tips">${client.map(([i2, lab, txt]) => `<li>${ic(i2)}<span><b>${lab}:</b> ${esc(txt)}</span></li>`).join("")}</ul><small>Это советы навигатора для клиента. Исполнителям они не показываются как указания.</small></details>` : ""}</div>`;
}
/* Отдельной группы «Свои задачи» нет: если в этапе есть подэтапы, задачи без подэтапа собираются в обычный свой подэтап «Общие задачи». */
function tidySteps(st, l1) {
  const top = () => [...(l1?.stages || []).map((x) => x.id), ...(st.subs || []).filter((x) => !x.parent).map((x) => x.id)];
  const ok = (t) => t.step && top().includes(t.step), loose = st.tasks.filter((t) => !ok(t));
  if (!loose.length || !(st.tasks.some(ok) || (st.subs || []).some((x) => !x.parent))) return;
  const m = (st.subs || []).find((x) => x.misc && !x.parent) || Object.assign(subNew(st, "Общие задачи"), { misc: true });
  loose.forEach((t) => { t.step = m.id; delete t.sub; });
}
function stepGroups(st) {
  const l1 = NAVD().stagesL1.find((x) => x.id === st.id); tidySteps(st, l1);
  const subs = st.subs || [], order = [...(l1?.stages || []).map((x) => x.id), ...subs.filter((x) => !x.parent).map((x) => x.id)], map = new Map();
  st.tasks.forEach((t) => { const k = t.step && order.includes(t.step) ? t.step : ""; if (!map.has(k)) map.set(k, []); map.get(k).push(t); });
  return [...order.filter((k) => map.has(k) || SUBS.has(k)).map((k) => { const tasks = map.get(k) || []; return { id: k, l2: l2ById(k), own: SUBS.has(k), tasks, subs: subs.filter((x) => x.parent === k).map((x) => ({ id: x.id, sub: x, tasks: tasks.filter((t) => t.sub === x.id) })) }; }), ...(map.has("") ? [{ id: "", l2: null, tasks: map.get(""), subs: [] }] : [])];
}
/* План и факт подэтапа. План — внесённый вручную (товары и услуги) или сумма плановых сумм задач; факт — расходы, привязанные к подэтапу. */
const nodeTasks = (st, top, sub) => st.tasks.filter((t) => (t.step || "") === top && (!sub || t.sub === sub));
const nodePlan = (st, top, sub) => { const own = st.nodePlan?.[sub || top]; if (own) return own.m + own.w; if (sub) return taskSum(nodeTasks(st, top, sub)); const kids = (st.subs || []).filter((x) => x.parent === top); return taskSum(nodeTasks(st, top).filter((t) => !kids.some((x) => x.id === t.sub))) + kids.reduce((a, x) => a + nodePlan(st, top, x.id), 0); };
const nodeFact = (st, top, sub) => st.expenses.filter((e) => e.step === top && (!sub || e.sub === sub)).reduce((a, e) => a + e.sum, 0);
const nodeName = (k) => l2ById(k)?.title || "";
const nodeMoney = (st, top, sub) => { const p = nodePlan(st, top, sub), f = nodeFact(st, top, sub); return `${p ? ` · план ${rub(p)}` : ""}${f ? ` · <span class="${p && f > p ? "rt-over" : ""}">факт ${rub(f)}</span>` : ""}`; };
const taskMeta = (t, lead = [], st = null) => { const tm = timerOf(t), x = tm && st ? timerState(st, tm) : null; return [...lead, t.done ? "выполнено" : "", !t.done && t.date ? `до ${dateRu(t.date)}` : !t.done && t.due ? `срок: ${esc(t.due)}` : "", t.sum ? `план ${rub(t.sum)}` : "", tm ? (x?.over ? "пауза выдержана" : x ? `пауза до ${dm(x.end)}` : `пауза ${pauseRu(tm.durationHours)}`) : "", t.note ? "есть заметка" : ""].filter(Boolean).join(" · "); };
/* Одна строка задачи для этапа и для «Моих задач»: галочка отмечает выполнение, название открывает «План по задаче». */
const taskRow = (t, boxAttr, editAct, lead = [], tail = "", st = null) => `<div class="rt-task ${t.done ? "is-done" : ""}" data-testid="rt-task-row"><input type="checkbox" ${boxAttr} ${t.done ? "checked" : ""} aria-label="Выполнено: ${esc(t.title)}"><button type="button" class="rt-task-main" data-rt-action="${editAct}" data-testid="rt-task-open"><strong>${esc(t.title)}</strong><small>${taskMeta(t, lead, st)}</small></button>${tail || `<button type="button" class="btn icon ghost rt-task-more" data-rt-action="${editAct}" aria-label="План по задаче: ${esc(t.title)}">${ic("ellipsis")}</button>`}</div>`;
const whoRu = (w) => (w === ME ? "Вы" : esc(w));
/* Рекомендации по задачам: что специалисты добавляют и убирают на похожих объектах, и собственные прошлые правки.
   В прототипе — демонстрационные данные; в продукте список строится из правок задач в проектах (обезличенно). */
const TASK_RECO = [
  { id: "k1", kind: "add", step: "L2-0-1", title: "Простукать стяжку застройщика на пустоты", why: "добавляют 71 % специалистов в новостройках", when: (o) => o.objectType === "apartment-new" },
  { id: "k2", kind: "add", step: "L2-7-1", title: "Вывести отдельные линии под кондиционеры", why: "добавляют 64 % на квартирах от 50 м²", when: (o) => +o.area >= 50 },
  { id: "k3", kind: "add", step: "L2-7-5", title: "Согласовать с заказчиком зоны без обогрева — под кухней и шкафами", why: "добавляют 58 % там, где выбран тёплый пол", when: (o) => (o.options || []).includes("warmFloor") },
  { id: "k4", kind: "skip", step: "L2-0-1", nav: "L3-0-1-7", title: "Проверить входную дверь", why: "убирают 46 %: дверь застройщика меняют до чистовой отделки", when: (o) => o.objectType === "apartment-new" },
  { id: "k5", kind: "skip", step: "L2-8-2", nav: "L3-8-2-5", title: "Уложить армирующую сетку", why: "убирают 52 % при полусухой стяжке с фиброй", when: () => true },
  { id: "k6", kind: "add", src: "own", step: "L2-7-1", title: "Сфотографировать щит с подписанными группами", why: "вы добавляли это в 3 прошлых проектах", when: () => true },
  { id: "k7", kind: "add", src: "remcard", step: "L2-7-1", title: "Составить акт скрытых работ по электрике со схемой трасс", why: "рекомендует RemCard: основа гарантии на скрытую проводку", when: () => true },
  { id: "k8", kind: "add", src: "remcard", step: "L2-7-2", title: "Записать давление и время опрессовки в акт", why: "рекомендует RemCard: подтверждает герметичность скрытых труб", when: () => true },
];
const recoFor = (o, know = "peers") => TASK_RECO.filter((x) => knowHas(know, x.src || "peers") && x.when(o) && l2ById(x.step)?.objectTypes.includes(o.objectType));
const l1OfStep = (step) => NAVD().stagesL1.find((x) => (x.stages || []).some((y) => y.id === step));
/* Шаги навигатора, в которые можно добавить свой пункт: только этапы и шаги этого объекта. */
const recoSteps = (w) => wizardStages(w).map((st) => ({ st, steps: navSteps(w.obj, st.id, st.works.map((x) => x.id)) })).filter((x) => x.steps.length);
/* Подсказки вынесены из расчёта: на шаге «Мои этапы» — одна спокойная строка, сам выбор — на отдельном необязательном экране. */
function recoLine(w) {
  const hidden = new Set(w.recoHidden || []), list = recoFor(w.obj, knowOf(w)).filter((x) => !hidden.has(x.id)), on = new Set(w.reco || []), own = (w.recoOwn || []).length;
  const total = list.length + own, n = list.filter((x) => on.has(x.id)).length + own;
  return `<div class="rt-integ rt-recoline${n ? " is-done" : ""}" data-testid="rt-reco-line">${ic(n ? "circle-check" : "lightbulb")}<span class="rt-integ-text"><strong>${n ? `Подсказки по задачам: отмечено ${n}` : `Подсказки по задачам · ${total}`}</strong><small>${n ? "Попадут в задачи проекта." : "Из вашего опыта и опыта коллег. Необязательно — можно пропустить."}</small></span>${btn(n ? "Изменить" : "Посмотреть", "reco-open", "rt-btn-sm", 'data-testid="rt-reco-open"')}</div>`;
}
function recoScreen(w) {
  return `${back("К моим этапам", "reco-close")}
  <section class="panel stack rt-wizard" data-testid="rt-reco-screen"><div class="rt-wizard-head"><div class="stack"><h2>Подсказки по задачам</h2><p class="muted">Необязательный шаг. Отметьте, что подходит этому объекту, — пункты попадут в задачи проекта. Изменить выбор можно позже во вкладке «Команда».</p></div></div>
    ${recoBlock(w)}
    <div class="rt-wizard-foot">${btn("Пропустить", "reco-close", "", 'data-testid="rt-reco-skip"')}${btn("Готово", "reco-close", "primary", 'data-testid="rt-reco-done"')}</div></section>`;
}
function recoBlock(w) {
  const know = knowOf(w), hidden = new Set(w.recoHidden || []), all = recoFor(w.obj, know), list = all.filter((x) => !hidden.has(x.id)), nh = all.length - list.length, on = new Set(w.reco || []);
  const own = w.recoOwn || [], d = w.recoDraft || { title: "", step: "", err: "" }, groups = recoSteps(w);
  const n = list.filter((x) => on.has(x.id)).length + own.length;
  const where = (step) => `${esc(l1OfStep(step)?.title || "")} · ${esc(l2ById(step)?.title || "")}`;
  return `<div class="rt-block rt-reco" data-testid="rt-reco"><div class="rt-levels-head"><p class="rt-label">Рекомендации · ${list.length + own.length}</p><small>${n ? `Отмечено ${n} — попадёт в задачи проекта` : list.length ? "Отметьте, что подходит этому объекту" : ""}</small></div>
    ${knowPicker(know, "wiz")}
    ${list.length || own.length ? `<p class="rt-reco-how" data-testid="rt-reco-how"><span>${ic("square-check")} Галочка — применить к проекту</span><span>${ic("x")} Крестик — убрать пункт из списка</span><span>${ic("plus")} Свой пункт — в форме под списком</span></p>` : ""}
    ${list.length || own.length ? "" : `<p class="muted" data-testid="rt-reco-empty">Своих правок по похожим объектам пока нет: рекомендации появятся, когда вы добавите или уберёте задачи в проектах. Свой пункт можно добавить ниже.</p>`}
    ${list.length || own.length ? `<div class="rt-reco-list">${list.map((x) => `<div class="rt-reco-row${on.has(x.id) ? " is-on" : ""}"><label class="rt-reco-item"><input type="checkbox" data-rt-reco="${x.id}" data-testid="rt-reco-item" ${on.has(x.id) ? "checked" : ""}><span><b><i class="rt-reco-kind is-${x.kind}">${x.kind === "add" ? "Добавить" : "Убрать"}</i> ${esc(x.title)}</b><small>${where(x.step)} · ${ic(x.src === "own" ? "user-round" : x.src === "remcard" ? "badge-check" : "users-round")} ${esc(x.why)}</small></span></label><button type="button" class="rt-pick-del" data-rt-action="reco-hide:${x.id}" data-testid="rt-reco-hide" aria-label="Убрать из списка: ${esc(x.title)}" title="Убрать из списка">${ic("x")}</button></div>`).join("")}${own.map((x) => `<div class="rt-reco-row is-on is-own" data-testid="rt-reco-own"><div class="rt-reco-item"><span class="rt-reco-check">${ic("check")}</span><span><b><i class="rt-reco-kind is-own">Свой пункт</i> ${esc(x.title)}</b><small>${where(x.step)} · ${ic("user-round")} добавили вы — запомнится для похожих объектов</small></span></div><button type="button" class="rt-pick-del" data-rt-action="reco-own-del:${x.id}" data-testid="rt-reco-own-del" aria-label="Удалить свой пункт: ${esc(x.title)}" title="Удалить">${ic("trash-2")}</button></div>`).join("")}</div>` : ""}
    ${nh ? `<p class="rt-reco-hidden" data-testid="rt-reco-hidden">Убрано из списка: ${nh}. <button type="button" class="linkbtn" data-rt-action="reco-restore" data-testid="rt-reco-restore">Вернуть</button></p>` : ""}
    <div class="rt-reco-add" data-testid="rt-reco-add"><p class="rt-label">Добавить свой пункт</p>
      <div class="rt-custom-form rt-reco-form"><label class="field">Задача<input type="text" data-rt-reco-draft="title" data-testid="rt-reco-own-title" value="${esc(d.title)}" maxlength="90" placeholder="Например, проверить тягу в вентканалах" autocomplete="off"></label><label class="field">В какой подэтап<select data-rt-reco-draft="step" data-testid="rt-reco-own-step"><option value="">Выберите подэтап</option>${groups.map((g) => `<optgroup label="${esc(g.st.name)}">${g.steps.map((x) => `<option value="${x.id}" ${d.step === x.id ? "selected" : ""}>${esc(x.title)}</option>`).join("")}</optgroup>`).join("")}</select></label>${btn(`${ic("plus")} Добавить`, "reco-own-add", "", 'data-testid="rt-reco-own-add"')}</div>
      <p class="field-error" role="alert" ${d.err ? "" : "hidden"}>${esc(d.err)}</p></div>
    <small class="rt-plan-hint">${know === "own" ? "RemCard запоминает, какие задачи навигатора вы убираете и какие добавляете, и подсказывает это на похожих объектах" : "RemCard запоминает, какие задачи навигатора специалисты убирают и какие добавляют, и подсказывает это на похожих объектах"}: тип, состояние, площадь, город, опции. Применится к этапам, которые вы возьмёте себе. Убрать ненужную задачу навигатора можно и в проекте: в этапе выберите задачи списком — поручить, отметить или убрать. ${HINT_LEGAL}</small></div>`;
}
/* Ненужные на объекте задачи не удаляются, а убираются из проекта: в прогресс не входят, их можно вернуть. */
function skipTasks(st, pred) { const out = st.tasks.filter(pred); out.forEach((t) => { t.pos = st.tasks.indexOf(t); }); st.tasks = st.tasks.filter((t) => !pred(t)); st.skipped = [...(st.skipped || []), ...out]; return out.length; }
function restoreTasks(st, pred) { const back = (st.skipped || []).filter(pred).sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0)); st.skipped = (st.skipped || []).filter((t) => !pred(t)); back.forEach((t) => st.tasks.splice(Math.min(t.pos ?? st.tasks.length, st.tasks.length), 0, t)); return back.length; }
function stageTasks(s, r, st, lead) {
  const groups = stepGroups(st), hasSteps = groups.some((g) => g.l2), plan = taskSum(st.tasks), est = r.estimate?.breakdown.find((b) => b.id === st.id);
  const edit = (t) => `task-edit:${r.id}:${st.id}:${t.id}`;
  const firstOpen = groups.find((g) => g.l2 && g.tasks.some((t) => !t.done))?.id;
  const isOpen = (g) => (s.stepOpen && g.id in s.stepOpen ? s.stepOpen[g.id] : g.id === firstOpen);
  const locked = st.status === "done";
  const selOf = (g) => (!locked && s.sel?.key === `${st.id}:${g.id}` ? s.sel : null);
  const rows = (g, list = g.tasks) => { const sel = selOf(g);
    return list.map((t) => sel ? `<div class="rt-task is-pick${sel.ids.includes(t.id) ? " is-sel" : ""}${t.done ? " is-done" : ""}" data-testid="rt-task-row"><input type="checkbox" data-rt-sel="${t.id}" data-testid="rt-sel-box" ${sel.ids.includes(t.id) ? "checked" : ""} aria-label="Выбрать: ${esc(t.title)}"><button type="button" class="rt-task-main" data-rt-action="sel-toggle:${t.id}"><strong>${esc(t.title)}</strong><small>${taskMeta(t, [whoRu(t.who)], st)}</small></button></div>` : taskRow(t, `data-rt-task="${t.id}"`, edit(t), [whoRu(t.who)], locked ? "" : `<span class="rt-task-acts"><button type="button" class="btn icon ghost rt-task-more" data-rt-action="${edit(t)}" aria-label="План по задаче: ${esc(t.title)}" title="Ответственный, дата, сумма">${ic("ellipsis")}</button><button type="button" class="btn icon ghost rt-task-x" data-rt-action="task-skip:${t.id}" data-testid="rt-task-skip" aria-label="Убрать задачу: ${esc(t.title)}" title="Убрать из проекта">${ic("x")}</button></span>`, st)).join(""); };
  /* Добавить задачу прямо в шаг: поле под списком задач шага. */
  const addIn = (g, x) => locked || selOf(g) ? "" : `<form class="rt-add rt-add--step${x ? " rt-add--sub" : ""}" data-rt-form="task" data-rt-step-add="${x ? x.id : g.id}" data-testid="${x ? "rt-sub-add" : "rt-step-add"}"><input type="hidden" name="step" value="${g.id}">${x ? `<input type="hidden" name="sub" value="${x.id}">` : ""}<input name="title" placeholder="${x || g.l2 ? "Добавить задачу" : "Добавить свою задачу"}" aria-label="Новая задача${x ? `: ${esc(x.sub.title)}` : g.l2 ? `: ${esc(g.l2.title)}` : ""}" autocomplete="off"><button class="btn rt-btn-sm" type="submit" data-testid="rt-add-task">${ic("plus")} Задача</button></form>`;
  /* Одинаковые действия на любом уровне — у подэтапа и у вложенного подэтапа: поручить, план, расход; остальное — в «Ещё». */
  const nodeBar = (g, x) => { if (locked || (x && selOf(g))) return ""; const key = `${g.id}${x ? `:${x.id}` : ""}`, tasks = x ? x.tasks : g.tasks, own = x || g.own, nid = x ? x.id : g.id;
    const chip = (icon, label, act, tid) => `<button type="button" class="rt-chip rt-chip--add" data-rt-action="${act}" data-testid="${tid}">${ic(icon)} ${label}</button>`, item = (icon, label, act, tid) => `<button type="button" data-rt-action="${act}" data-testid="${tid}">${ic(icon)} ${label}</button>`;
    const more = [!x && g.tasks.length ? item("list-checks", "Выбрать задачи", `sel-start:${g.id}`, "rt-sel-start") : "", tasks.some((t) => !t.done) ? item("check-check", "Отметить все выполненными", `step-done:${key}`, "rt-step-alldone") : "", !x ? item("folder-plus", "Добавить подэтап внутри", `work-add:${st.id}:${g.id}`, "rt-sub-in") : "", own ? item("pencil", "Переименовать", `sub-rename:${st.id}:${nid}`, "rt-sub-rename") : "", own ? item("trash-2", "Удалить подэтап", `sub-del:${st.id}:${nid}`, "rt-sub-del") : item("circle-slash", "Подэтап не нужен", `step-skip:${g.id}`, "rt-step-skip")].filter(Boolean).join("");
    return `<div class="rt-bulk rt-nodebar" data-testid="${x ? "rt-sub-bar" : "rt-bulk"}">${lead && tasks.length ? chip("user-plus", "Поручить", `assign:${st.id}:${key}`, "rt-step-assign") : ""}${chip("target", "План", `node-plan:${st.id}:${key}`, "rt-node-plan")}${chip("receipt", "Расход", `node-fact:${st.id}:${key}`, "rt-node-fact")}${more ? `<details class="rt-more" data-testid="rt-more"><summary class="rt-chip rt-chip--add" aria-label="Ещё действия" title="Ещё">${ic("ellipsis")}</summary><div class="rt-more-menu">${more}</div></details>` : ""}</div>`; };
  /* Групповые действия с задачами шага: выбрать все или часть — поручить, отметить выполненными, убрать ненужные; шаг целиком можно пропустить. */
  const bulk = (g, people) => { if (locked || (!g.tasks.length && !g.l2)) return ""; const sel = selOf(g);
    if (!sel) return g.l2 ? nodeBar(g) : `<div class="rt-bulk" data-testid="rt-bulk"><button type="button" class="rt-chip rt-chip--add" data-rt-action="sel-start:${g.id}" data-testid="rt-sel-start">${ic("list-checks")} Выбрать задачи</button>${g.tasks.some((t) => !t.done) ? `<button type="button" class="rt-chip rt-chip--add" data-rt-action="step-done:${g.id}" data-testid="rt-step-alldone">${ic("check-check")} Отметить все</button>` : ""}</div>`;
    const n = sel.ids.length, all = n === g.tasks.length, off = n ? "" : "disabled";
    return `<div class="rt-bulk is-on" data-testid="rt-bulk-bar"><label class="rt-check"><input type="checkbox" data-rt-sel-all="${g.id}" data-testid="rt-sel-all" ${all ? "checked" : ""}><span>Выбрать все</span></label><span class="rt-bulk-n" data-testid="rt-sel-count">Выбрано ${n} из ${g.tasks.length}</span>
      <div class="rt-bulk-acts"><select data-rt-sel-who data-testid="rt-sel-who" aria-label="Поручить выбранные задачи" ${off}><option value="">Поручить…</option><option value="${ME}">Вам</option>${lead ? people.map((x) => `<option>${esc(x)}</option>`).join("") : ""}</select><button type="button" class="btn" data-rt-action="sel-done" data-testid="rt-sel-done" ${off}>${ic("check")} Выполнены</button><button type="button" class="btn" data-rt-action="sel-skip" data-testid="rt-sel-skip" ${off}>${ic("circle-slash")} Не нужны</button><button type="button" class="btn ghost" data-rt-action="sel-cancel" data-testid="rt-sel-cancel">Готово</button></div></div>`; };
  const skippedBody = (list) => `<div class="rt-skipped">${list.map((t) => `<div><span>${esc(t.title)}</span>${locked ? "" : `<button type="button" class="linkbtn" data-rt-action="task-restore:${t.id}" data-testid="rt-task-restore">Вернуть</button>`}</div>`).join("")}<small>На другие проекты это не влияет. RemCard учтёт ваш выбор в рекомендациях для похожих объектов.</small></div>`;
  const skipped = (gid) => { const list = (st.skipped || []).filter((t) => (t.step || "") === gid); if (!list.length) return "";
    return `<details class="rt-step-more" data-testid="rt-step-skipped"><summary>${ic("circle-slash")} Убрано из этого проекта · ${list.length}</summary>${skippedBody(list)}</details>`; };
  const stepTimers = (g) => g.tasks.map(timerOf).filter(Boolean);
  const stepPhotos = (g) => { const list = st.photos.filter((p) => p.step === g.id);
    return `<div class="rt-step-photos" data-testid="rt-step-photos"><div class="rt-step-sub"><strong>${ic("camera")} Фото подэтапа${list.length ? ` · ${list.length}` : ""}</strong>${locked ? "" : `<div class="rt-chips">${PHOTO_CATS.map(([k, l]) => `<button type="button" class="rt-chip rt-chip--add" data-rt-action="photo-add:${g.id}:${k}" data-testid="rt-step-photo-add">+ ${l}</button>`).join("")}</div>`}</div>
      ${list.length ? `<div class="rt-photos rt-photos--sm">${list.map((ph) => photoFig(ph)).join("")}</div>` : "<small>Снимите скрытые работы до того, как их закроют: это ваш аргумент в спорах и для гарантии.</small>"}</div>`; };
  const group = (g, n) => {
    const people = [...new Set([...g.tasks.map((t) => t.who), ...r.team.map((m) => m.name)])].filter((x) => x && x !== ME);
    if (!g.l2) return `<div class="rt-step rt-step--own" data-testid="rt-step-own">${hasSteps ? `<p class="rt-label">Свои задачи · ${g.tasks.filter((t) => t.done).length} из ${g.tasks.length}</p>` : ""}${bulk(g, people)}<div class="rt-tasks">${rows(g)}</div>${hasSteps ? "" : addIn(g)}${skipped("")}${hasSteps ? "" : stepHints(s, r, st, "", lead, locked, people)}</div>`;
    const done = g.tasks.filter((t) => t.done).length, open = isOpen(g), qc = qcOf(g.id), l2 = g.l2, tms = stepTimers(g), nPh = st.photos.filter((p) => p.step === g.id).length, pct = g.tasks.length ? Math.round((done / g.tasks.length) * 100) : 0, full = g.tasks.length > 0 && done === g.tasks.length;
    const pause = tms.map((tm) => timerState(st, tm)).filter((x) => x && !x.over).sort((a, b) => a.end - b.end)[0];
    const tips = [...(l2.criticalError ? [["triangle-alert", "Важно", l2.criticalError]] : []), ...(l2.sequence ? [["list-ordered", "Когда делать", l2.sequence]] : []), ...(l2.tips || []).map((x) => ["lightbulb", "Совет", x]), ...(l2.warnings || []).map((x) => ["triangle-alert", "Ошибка", x]), ...(l2.lifehacks || []).map((x) => ["sparkles", "Лайфхак", x])];
    const direct = g.tasks.filter((t) => !g.subs.some((x) => x.id === t.sub)), hintsHtml = stepHints(s, r, st, g.id, lead, locked, people, tips), nH = (st.hints || []).filter((h) => (h.step || "") === g.id && (lead || !h.to || h.to === ME)).length;
    /* Второстепенное — одной строкой пилюль, открыта только одна: фото, подсказки, приёмка, убранное. */
    const skl = (st.skipped || []).filter((t) => (t.step || "") === g.id), mk = `${st.id}:${g.id}`, exKey = s.more?.[mk] ?? (!lead && nH ? "hints" : "");
    const ex = [["photos", "camera", `Фото${nPh ? ` · ${nPh}` : ""}`, () => stepPhotos(g), "rt-photos-box"],
      hintsHtml && ["hints", "message-square-text", `Подсказки${nH ? ` · ${nH}` : ""}`, () => hintsHtml, "rt-hints-box"],
      qc && ["qc", "clipboard-check", `Приёмка · ${qc.checks.length}`, () => `<ul class="rt-plan-list rt-step-tips">${qc.checks.map((c) => `<li>${ic(c.critical ? "circle-alert" : "circle-check")}<span><b>${esc(c.text)}</b>${c.tool ? ` — ${esc(c.tool)}` : ""}${c.tolerance ? `: ${esc(c.tolerance)}` : ""}</span></li>`).join("")}</ul>`, "rt-step-qc"],
      skl.length && ["skipped", "circle-slash", `Убрано · ${skl.length}`, () => skippedBody(skl), "rt-step-skipped"]].filter(Boolean);
    const exOn = ex.find((x) => x[0] === exKey);
    const extras = `<div class="rt-extras" data-testid="rt-extras"><div class="rt-extras-tabs">${ex.map(([k, i2, lab, , tid]) => `<button type="button" class="rt-chip rt-chip--add ${exKey === k ? "is-on" : ""}" aria-expanded="${exKey === k}" data-rt-action="more-toggle:${mk}:${k}" data-testid="${tid}">${ic(i2)} ${lab}</button>`).join("")}</div>${exOn ? `<div class="rt-extras-panel" data-testid="rt-extras-panel">${exOn[3]()}</div>` : ""}</div>`;
    /* Вложенный подэтап выглядит и работает так же, как остальные: номер 1.1, та же строка, те же действия. */
    const sub = (x, k) => { const d2 = x.tasks.filter((t) => t.done).length, o2 = s.stepOpen && x.id in s.stepOpen ? s.stepOpen[x.id] : true, f2 = x.tasks.length > 0 && d2 === x.tasks.length;
      return `<details class="rt-sub ${f2 ? "is-done" : ""}" data-testid="rt-sub" ${o2 ? "open" : ""}><summary data-rt-action="step-toggle:${x.id}:${o2 ? 0 : 1}"><span class="rt-step-n" style="--p:${x.tasks.length ? Math.round((d2 / x.tasks.length) * 100) : 0}"><span>${f2 ? ic("check") : `${n}.${k + 1}`}</span></span><span class="rt-step-title"><strong>${esc(x.sub.title)}${OWN_TAG}</strong><small>${x.tasks.length ? `${d2} из ${x.tasks.length} · <span class="rt-step-who" data-testid="rt-sub-who">${stepWhoRu(x.tasks)}</span>` : "задач пока нет"}${nodeMoney(st, g.id, x.id)}</small></span>${ic("chevron-down")}</summary>${o2 ? `<div class="rt-sub-body">${nodeBar(g, x)}${x.tasks.length ? `<div class="rt-tasks">${rows(g, x.tasks)}</div>` : ""}${addIn(g, x)}</div>` : ""}</details>`; };
    return `<details class="rt-step ${full ? "is-done" : ""}" data-testid="rt-step" ${open ? "open" : ""}><summary data-rt-action="step-toggle:${g.id}:${open ? 0 : 1}"><span class="rt-step-n" style="--p:${pct}"><span>${full ? ic("check") : n}</span></span><span class="rt-step-title"><strong>${esc(l2.title)}${g.own ? OWN_TAG : ""}</strong><small>${g.tasks.length ? `${done} из ${g.tasks.length} · <span class="rt-step-who" data-testid="rt-step-who">${stepWhoRu(g.tasks)}</span>` : "задач пока нет"}${nodeMoney(st, g.id)}${pause ? ` · <b class="rt-pause">пауза до ${dm(pause.end)}</b>` : ""}</small></span>${ic("chevron-down")}</summary>
      ${open ? `<div class="rt-step-body">${l2.description || l2.duration ? `<p class="rt-step-desc">${esc(l2.description || "")}${l2.duration ? `${l2.description ? " · " : ""}обычно ${esc(l2.duration)}` : ""}</p>` : ""}
        ${bulk(g, people)}
        ${direct.length ? `<div class="rt-tasks">${rows(g, direct)}</div>` : ""}
        ${g.subs.length ? `<div class="rt-subs" data-testid="rt-subs">${g.subs.map(sub).join("")}</div>` : ""}
        ${addIn(g)}
        ${tms.length ? `<div class="rt-timers" data-testid="rt-step-timers">${tms.map((tm) => timerBlock(st, tm)).join("")}</div>` : ""}
        ${extras}</div>` : ""}</details>`;
  };
  let n = 0;
  return `${hasSteps ? `<div class="rt-tasks-head" data-testid="rt-tasks-head"><span>${groups.filter((g) => g.l2).length} ${plural(groups.filter((g) => g.l2).length, "подэтап", "подэтапа", "подэтапов")} · ${st.tasks.filter((t) => t.done).length} из ${st.tasks.length} ${plural(st.tasks.length, "задачи", "задач", "задач")}</span><span>${plan ? `План по задачам: <strong>${rub(plan)}</strong>` : "Плановые суммы не внесены"}${est?.total ? ` · расчёт этапа ≈ ${moneyShort(planRow(r.estimate, est).total)}` : ""}</span></div>` : ""}
    <div class="rt-steps-list">${groups.map((g) => group(g, g.l2 ? ++n : 0)).join("") || '<p class="muted">Задач пока нет.</p>'}</div>
    ${(() => { const have = new Set(groups.map((g) => g.id)), by2 = new Map(); (st.skipped || []).forEach((t) => { const k = t.step || ""; if (!have.has(k)) by2.set(k, (by2.get(k) || 0) + 1); });
      return by2.size ? `<div class="rt-skipsteps" data-testid="rt-skipped-steps"><p class="rt-label">Пропущенные подэтапы · ${by2.size}</p>${[...by2].map(([k, c]) => `<div><span><strong>${esc(l2ById(k)?.title || "Задачи этапа")}</strong><small>${c} ${plural(c, "задача", "задачи", "задач")} · не нужен на этом объекте, в прогресс этапа не входит</small></span>${locked ? "" : `<button type="button" class="btn" data-rt-action="step-restore:${k}" data-testid="rt-step-restore">${ic("undo-2")} Вернуть подэтап</button>`}</div>`).join("")}</div>` : ""; })()}
    ${!locked ? `<button type="button" class="rt-chip rt-chip--add rt-steps-add" data-rt-action="work-add:${st.id}" data-testid="rt-work-add">${ic("plus")} Добавить подэтап</button>` : ""}
    ${!locked && !hasSteps && !groups.some((g) => !g.l2) ? `<div class="rt-step rt-step--own" data-testid="rt-step-own">${addIn({ id: "", tasks: [] })}</div>` : ""}
    <small class="rt-edit-hint">Нажмите на задачу, чтобы указать ответственного, срок и сумму.${hasSteps ? " Свой подэтап можно добавить и внутри любого подэтапа — меню «⋯»." : ""}${st.tasks.some(timerOf) ? " Запущенную паузу видит и заказчик: понятно, почему работы стоят." : ""}</small>`;
}

/* Вопросы калькулятора «Весь ремонт»: один вопрос — один экран. auto — переход сразу после выбора; optional — можно пропустить. */
const fn = (v, i) => (typeof v === "function" ? v(i) : v);
const pick = (on, html, act, cls = "") => `<button type="button" class="rt-pick ${cls} ${on ? "is-on" : ""}" data-rt-action="wq:${act}" aria-pressed="${on ? "true" : "false"}">${html}</button>`;
const WQ = [
  { id: "type", title: "Что ремонтируем?", auto: true, valid: (i) => !!i.objectType,
    render: (i) => `<div class="rt-picks rt-picks--2">${objTypes().map((t) => pick(i.objectType === t.id, `<span class="rt-pick-ico">${ic(t.icon)}</span><b>${t.label}</b><span>${t.desc}</span>`, `type:${t.id}`)).join("")}</div>` },
  { id: "scope", title: "Весь объект или одна комната?", auto: true, valid: (i) => !!i.scope,
    render: (i) => `<div class="rt-picks rt-picks--2">${pick(i.scope === "full", `<span class="rt-pick-ico">${ic("home")}</span><b>Весь объект</b>`, "scope:full", "rt-pick--center")}${pick(i.scope === "room", `<span class="rt-pick-ico">${ic("door-open")}</span><b>Одну комнату</b>`, "scope:room", "rt-pick--center")}</div>` },
  { id: "room", title: "Какую комнату?", auto: true, when: (i) => i.scope === "room", valid: (i) => !!i.roomType,
    render: (i) => `<div class="rt-picks rt-picks--3">${EST().rooms.map((r) => pick(i.roomType === r.id, `<span class="rt-pick-ico">${ic(ROOM_ICONS[r.id])}</span><b>${r.label}</b>`, `room:${r.id}`, "rt-pick--center")).join("")}</div>` },
  { id: "city", title: "Где объект?", auto: (i) => !LOC().isCustom(i), valid: (i) => LOC().cityStepValid(i, EST().cities),
    render: (i) => {
      const L = LOC(), custom = L.isCustom(i), vn = custom ? L.validateName(i.localityName) : { ok: true }, vr = custom ? L.validateRegion(i.localityRegion) : { ok: true };
      const err = custom && i.localityName ? (!vn.ok ? vn.msg : !vr.ok ? vr.msg : "") : "";
      return `<div class="rt-picks rt-picks--3">${EST().cities.map((c) => pick(!custom && i.city === c.id, `<b>${c.label}</b>${c.cost !== 1 ? `<span>${pctRu(c.cost)} к ценам</span>` : ""}`, `city:${c.id}`, "rt-pick--center")).join("")}${pick(custom, "<b>Другой населённый пункт</b><span>село, посёлок, станица…</span>", `city:${L.CUSTOM}`, "rt-pick--center")}</div>
      ${custom ? `<div class="rt-locality"><label class="field">Населённый пункт<input type="text" data-rt-obj="localityName" value="${esc(i.localityName || "")}" maxlength="100" placeholder="Например, станица Старощербиновская" autocomplete="off"></label>
        <label class="field">Регион · необязательно<input type="text" data-rt-obj="localityRegion" value="${esc(i.localityRegion || "")}" maxlength="100" placeholder="Краснодарский край" autocomplete="off"></label>
        <p class="small">${esc(L.CAVEAT)}</p><p class="field-error" data-rt-wq-err role="alert" ${err ? "" : "hidden"}>${esc(err)}</p></div>` : ""}`;
    } },
  { id: "area", title: (i) => (i.scope === "room" ? "Какая площадь всего объекта?" : "Какая площадь?"),
    hint: (i) => (i.scope === "room" && i.roomType ? `Как в калькуляторе на сайте: одну комнату считаем долей от ремонта всего объекта. ${by(EST().rooms, i.roomType).label} — ${Math.round((by(EST().rooms, i.roomType).factor || 0.15) * 100)} %.` : "Примерно — потом можно уточнить"), valid: (i) => i.area >= 10,
    render: (i) => `<div class="rt-bignum"><input type="number" data-rt-obj="area" inputmode="decimal" min="10" step="1" value="${i.area || ""}" placeholder="64" aria-label="Площадь, м²"><span>м²</span></div>
      <div class="rt-qchips">${[35, 45, 60, 80, 100, 150, 250].map((a) => `<button type="button" class="rt-chip" aria-pressed="${i.area === a}" data-rt-action="wq:area:${a}">${a}</button>`).join("")}</div>` },
  { id: "rooms", title: "Сколько комнат?", auto: true, when: (i) => i.scope !== "room", valid: (i) => i.rooms >= 1,
    render: (i) => `<div class="rt-picks rt-picks--5 rt-picks--num">${[1, 2, 3, 4, 5].map((n) => pick(i.rooms === n || (n === 5 && i.rooms > 5), `<b>${n}${n === 5 ? "+" : ""}</b>`, `rooms:${n}`, "rt-pick--center")).join("")}</div>
      ${i.rooms >= 5 ? `<div class="rt-bignum rt-bignum--sm"><input type="number" data-rt-obj="rooms" min="5" step="1" value="${i.rooms}" aria-label="Точное количество комнат"><span>комнат</span></div>` : ""}` },
  { id: "stage", title: "В каком состоянии сейчас?", auto: true, valid: (i) => !!i.stage,
    render: (i) => `<div class="rt-picks rt-picks--2">${EST().stages.map((s) => pick(i.stage === s.id, `<b>${s.label}</b><span>${s.desc}</span>${s.cost !== 1 ? `<em class="rt-pick-tag ${s.cost > 1 ? "is-up" : "is-down"}">${pctRu(s.cost)}</em>` : ""}`, `stage:${s.id}`)).join("")}</div>` },
  { id: "segment", title: "Какой уровень ремонта?", auto: true, valid: (i) => !!i.segment,
    render: (i) => `<div class="rt-picks rt-picks--2">${EST().segments.map((s) => { const c = estFor({ ...i, style: null }, s.id), k = i.scope === "room" && i.roomType ? by(EST().rooms, i.roomType).factor || 0.15 : 1; return pick(i.segment === s.id, `${s.popular ? '<span class="pill accent">Чаще всего</span>' : ""}<b class="rt-pick-lg">${s.label}</b><span>${s.desc}</span><strong>≈ ${moneyShort(c.total * k)} · ${duration(k !== 1 ? Math.max(14, c.days * k) : c.days)}</strong>`, `segment:${s.id}`); }).join("")}</div>` },
  { id: "style", title: "Какой стиль нравится?", hint: "Если заказчик уже определился. Стиль влияет на цену материалов.", optional: true, auto: true, valid: () => true,
    render: (i) => `<div class="rt-styles">${EST().styles.map((s) => `<button type="button" class="rt-style ${i.style === s.id ? "is-on" : ""}" data-rt-action="wq:style:${s.id}" aria-pressed="${i.style === s.id}"><span class="rt-style-img"><img src="../client/assets/styles/${s.id}.webp" alt="" loading="lazy"></span><span class="rt-style-body"><b>${s.label}</b><em>${s.cost === 1 ? "базовая цена" : `${pctRu(s.cost)} к материалам`}</em></span></button>`).join("")}</div>` },
  { id: "options", title: "Что-то из этого нужно?", hint: "Можно несколько. Если нужного нет в списке — добавьте свой пункт.", optional: true, valid: () => true,
    render: (i) => { const all = optAll(i), n = optCount(i), d = i.customDraft || { label: "", sum: "", err: "" }, m2 = d.mode !== "sum";
      return `<div class="rt-optbar"><small data-testid="rt-opt-count">${n ? `Выбрано: ${n}` : "Ничего не выбрано"}</small><button type="button" class="btn rt-btn-sm" data-rt-action="wq:opt-all" data-testid="rt-opt-all" aria-pressed="${all}">${ic(all ? "square" : "check-check")} ${all ? "Снять все" : "Выбрать все"}</button></div>
      <div class="rt-picks rt-picks--2">${EST().options.map((o) => pick(i.options.includes(o.id), `<span class="rt-pick-box">${ic("check")}</span><span class="rt-pick-grow"><b>${o.label}</b><span>+${fmt(o.perM2)} ₽/м²</span></span>`, `opt:${o.id}`, "rt-pick--check")).join("")}
        ${(i.custom || []).map((c) => `<div class="rt-pick rt-pick--check rt-pick--custom ${c.on ? "is-on" : ""}" data-testid="rt-custom-item"><button type="button" class="rt-pick-main" data-rt-action="wq:custom-toggle:${c.id}" aria-pressed="${c.on}"><span class="rt-pick-box">${ic("check")}</span><span class="rt-pick-grow"><b>${esc(c.label)}</b><span>${c.mode === "m2" ? `+${fmt(c.perM2)} ₽/м²` : `+${rub(c.sum)}`} · свой пункт</span></span></button><button type="button" class="rt-pick-del" data-rt-action="wq:custom-del:${c.id}" aria-label="Удалить пункт «${esc(c.label)}»">${ic("x")}</button></div>`).join("")}</div>
      <div class="rt-custom" data-testid="rt-custom"><div class="rt-custom-head"><p class="rt-label">Свой пункт</p><div class="tabs proc-tabs rt-seg" role="group" aria-label="Как считать свой пункт">${[["m2", "За м²"], ["sum", "Общая сумма"]].map(([k, l]) => `<button type="button" class="${(k === "m2") === m2 ? "selected" : ""}" aria-pressed="${(k === "m2") === m2}" data-rt-action="wq:custom-mode:${k}" data-testid="rt-custom-mode-${k}">${l}</button>`).join("")}</div></div>
        <div class="rt-custom-form"><label class="field">Что добавить<input type="text" data-rt-custom="label" value="${esc(d.label)}" maxlength="60" placeholder="Например, камин или сауна" autocomplete="off"></label><label class="field">${m2 ? "Цена, ₽/м²" : "Сумма, ₽"}<input type="text" data-rt-custom="sum" value="${esc(d.sum)}" inputmode="numeric" maxlength="12" placeholder="${m2 ? "1 500" : "150 000"}" autocomplete="off"></label>${btn(`${ic("plus")} Добавить`, "wq:custom-add", "", 'data-testid="rt-custom-add"')}</div>
        <p class="field-error" role="alert" ${d.err ? "" : "hidden"}>${esc(d.err)}</p><small>${m2 ? `<b class="rt-custom-calc" data-rt-custom-calc data-testid="rt-custom-calc">${customCalc(d, i)}</b>Цена умножится на площадь (${i.area} м²), как у пунктов выше.` : "Сумма прибавится к расчёту целиком: работы и материалы вместе."} Пункт увидите в «Расчёте всего ремонта».</small></div>`; } },
  { id: "furn", title: "Мебель считать?", optional: true, auto: true, valid: () => true,
    render: (i) => `<div class="rt-picks rt-picks--2">${EST().furniture.map((f) => pick(i.furniture === f.id, `<b>${f.label}</b><span>${f.perM2 ? `${fmt(f.perM2)} ₽/м²` : "не считаем"}</span>`, `furn:${f.id}`, "rt-pick--center")).join("")}</div>` },
  { id: "appl", title: "А технику?", optional: true, auto: true, last: true, valid: () => true,
    render: (i) => `<div class="rt-picks rt-picks--2">${EST().appliances.map((a) => pick(i.appliance === a.id, `<b>${a.label}</b><span>${a.fixed ? rub(a.fixed) : "не считаем"}</span>`, `appl:${a.id}`, "rt-pick--center")).join("")}</div>` },
];
const wqVisible = (w) => WQ.filter((q) => !q.when || q.when(w.obj));
const wqCur = (w) => { const v = wqVisible(w); w.q = Math.max(0, Math.min(w.q, v.length - 1)); return v[w.q]; };
const wqEst = (i) => { if (!objReady(i)) return ""; const e = estimate(i); return `<small>Пока выходит</small><b>${moneyShort(e.min)} – ${moneyShort(e.max)}</b>`; };
function renderQuestion(w) {
  const v = wqVisible(w), q = wqCur(w), k = w.q, i = w.obj, ok = q.valid(i), optional = fn(q.optional, i), last = fn(q.last, i);
  return `<div class="rt-q" data-testid="rt-wq" data-rt-q="${q.id}">
    <div class="rt-q-top"><button type="button" class="btn icon ghost" data-rt-action="wq-prev" aria-label="Назад" ${k === 0 ? "disabled" : ""}>${ic("arrow-left")}</button><div class="rt-q-bar" role="img" aria-label="Вопрос ${k + 1} из ${v.length}"><i style="width:${((k + 1) / (v.length + 1)) * 100}%"></i></div></div>
    <div class="rt-q-body"><span class="rt-q-eyebrow" data-testid="rt-wq-count">Вопрос ${k + 1} из ${v.length}${optional ? " · необязательно" : ""}</span><h3 class="rt-q-title" tabindex="-1">${fn(q.title, i)}</h3>${q.hint ? `<p class="muted rt-q-hint">${fn(q.hint, i)}</p>` : ""}<div class="rt-q-content">${q.render(i)}</div></div>
    <div class="rt-q-foot"><div class="rt-q-est" data-rt-wq-est>${wqEst(i)}</div><div class="row rt-q-actions">
      ${optional ? `<button type="button" class="linkbtn" data-rt-action="wq-skip-all" data-testid="rt-wq-skip-all">Сразу к расчёту</button>${btn("Пропустить", "wq-skip", "ghost", 'data-testid="rt-wq-skip"')}` : ""}
      ${!fn(q.auto, i) || last || (ok && !w.auto) ? `<button type="button" class="btn primary" data-rt-action="wq-next" data-testid="rt-wq-next" ${ok ? "" : "disabled"}>${last ? "К моим этапам" : "Далее"} ${ic("arrow-right")}</button>` : ""}
    </div></div>
  </div>`;
}

/* ───────── Создание проекта ───────── */
function newWizard() {
  return { step: 1, q: 0, obj: freshObj(), name: "", nameTouched: false, address: "", start: "", finish: "", finishTouched: false, scope: ownNow ? "part" : "whole", kind: ownWizardKind(), works: null, custMode: "existing", custKind: "person", client: cliShown()[0]?.id || "", members: [{ name: "", main: true }], org: "", join: true, error: "", plan: { own: {}, items: {} } };
}
const wizardStages = (w) => { const ids = objStageIds(w.obj); return RT_STAGES.filter((st) => ids.has(st.id)); };
function presetWorks(w) {
  const kind = KINDS[w.kind], allowed = new Set(wizardStages(w).flatMap((st) => st.works.map((x) => x.id)));
  if (w.scope === "whole") return allowed;
  return new Set(kind.works.filter((x) => allowed.has(x)));
}
const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
/* Шаг «Расчёт»: то же, что клиент видит на сайте после калькулятора, — стоимость, срок, состав и план по этапам с суммами. */
function planStep(w, e, s) {
  const i = w.obj, E = EST(), p = w.plan || (w.plan = { own: {}, items: {} }), dlt = planDelta(p, e), sd = stageDelta(p, e), cs = dlt - sd, changed = planChanged(p, e), total = e.total + dlt;
  const row = (label, value, cls = "") => `<div class="${cls}"><span>${label}</span><b>${value}</b></div>`;
  const cur = e.comparison.find((c) => c.id === i.segment);
  const delta = (c) => { if (c.id === cur.id) return "выбран"; const p = Math.round(((c.total - cur.total) / cur.total) * 100); return p === 0 ? "та же стоимость" : p < 0 ? `дешевле на ${Math.abs(p)} %` : `дороже на ${p} %`; };
  const o = w.offer, ost = OFFER_STATUS[o?.status || "draft"], made = !!o && (o.status !== "draft" || o.touched), extras = e.furniture || e.appliance;
  return `<div class="rt-plan" data-testid="rt-wiz-plan">
    <div class="rt-plan-head"><div><h3 tabindex="-1">Расчёт готов: проверьте, что влияет на цену</h3><small>${esc(objSummary(i))}</small></div>${btn(`${ic("pencil")} Изменить ответы`, "wiz-edit", "rt-btn-sm")}</div>
    <label class="field rt-plan-name">Название проекта<input data-rt-field="name" data-testid="rt-wiz-name" value="${esc(w.nameTouched ? w.name : objName(i))}" placeholder="${esc(objName(i))}" maxlength="80" autocomplete="off"></label>
    <div class="rt-block rt-levels" data-testid="rt-plan-compare">
      <button type="button" class="rt-levelbar${s.levelsOpen ? " is-open" : ""}" data-rt-action="levels-toggle" aria-expanded="${!!s.levelsOpen}" aria-controls="rt-levels-list" data-testid="rt-levels-toggle"><span class="rt-ico">${ic("layers")}</span><span class="rt-levelbar-main"><small>Уровень ремонта</small><b>${esc(cur?.label || "")} · ${moneyShort(cur?.total || 0)}</b><small>${fmt(cur?.perM2 || 0)} ₽/м² · ${duration(cur?.days || 0)}</small></span><span class="rt-levelbar-cta">${s.levelsOpen ? "Свернуть сравнение" : `Сравнить ${e.comparison.length} ${plural(e.comparison.length, "уровень", "уровня", "уровней")} и выбрать другой`}${ic(s.levelsOpen ? "chevron-up" : "chevron-down")}</span></button>
      ${s.levelsOpen ? `<div class="rt-level-list" id="rt-levels-list" role="radiogroup" aria-label="Уровень ремонта" data-testid="rt-levels-list"><div class="rt-level-head" aria-hidden="true"><span>Уровень</span><span>₽/м²</span><span>Срок</span><span>Стоимость</span><span></span></div>${e.comparison.map((c) => { const on = c.id === i.segment; return `<button type="button" class="rt-level${on ? " is-on" : ""}" role="radio" aria-checked="${on}" data-rt-action="wiz-level:${c.id}" data-testid="rt-level-${c.id}"><b>${esc(c.label)}</b><span class="rt-level-m2">${fmt(c.perM2)} ₽/м²</span><span class="rt-level-days">${duration(c.days)}</span><span class="rt-level-sum"><strong>${moneyShort(c.total)}</strong><small>${on ? "текущий расчёт" : delta(c)}</small></span><span class="rt-level-mark">${on ? `${ic("check")} Выбран` : "Выбрать"}</span></button>`; }).join("")}</div>
      <small class="rt-plan-hint">Сравнение при тех же ответах, без мебели и техники. Нажмите на строку — расчёт и план по этапам пересчитаются.</small>` : ""}</div>
    <div class="rt-block"><div class="rt-levels-head"><p class="rt-label">Этапы и суммы · ${e.breakdown.length} ${plural(e.breakdown.length, "этап", "этапа", "этапов")}</p>${changed ? `<button type="button" class="linkbtn" data-rt-action="plan-reset" data-testid="rt-plan-reset">Вернуть расчёт калькулятора</button>` : `<small>«Изменить» — своя сумма этапа и пункты, которые не учёл калькулятор</small>`}</div>
      ${planBars(e, p, s.planOpen, s.planDraft)}
    </div>
    ${condBlock(p, e, s)}
    <div class="rt-block rt-total" data-testid="rt-plan-total"><p class="rt-label">Из чего складывается стоимость</p>
  <div class="rt-plan-rows" data-testid="rt-plan-rows">
      ${row("Работы", rub(e.works))}${row("Материалы", rub(e.materials))}
      ${e.options ? row(`Дополнительные работы (${i.options.length})`, rub(e.options)) : ""}
      ${e.extra ? row(`Свои пункты (${customOn(i).length})`, rub(e.extra)) : ""}
      ${e.furniture ? row(`Мебель — ${esc(by(E.furniture, i.furniture).label)}`, rub(e.furniture)) : ""}
      ${e.appliance ? row(`Техника — ${esc(by(E.appliances, i.appliance).label)}`, rub(e.appliance)) : ""}
      ${sd ? row("Ваши правки по этапам", signRub(sd), "is-own") : ""}
      ${cs ? row(`Условия объекта (${condOn(p, e).length})`, signRub(cs), "is-own") : ""}
      ${row(`Рекомендуемый резерв ${e.reservePercent} %`, `+ ${rub(Math.round((total * e.reservePercent) / 100))}`, "is-reserve")}
    </div>
    <details class="rt-plan-more" data-testid="rt-plan-factors"><summary>Как посчитал калькулятор · ${e.factors.length} ${plural(e.factors.length, "фактор", "фактора", "факторов")}</summary><ul class="rt-plan-list">${e.factors.map((f) => `<li>${ic("trending-up")}<span>${esc(f)}</span></li>`).join("")}</ul></details>
      <div class="rt-total-bar"><div class="rt-total-sum rt-plan-kpis"><small>Итоговая стоимость ремонта</small><strong data-testid="rt-plan-sum">${rub(total)}</strong><span>${changed || cs ? `с вашими правками · по калькулятору ${moneyShort(e.total)}` : `диапазон ${moneyShort(e.min)} – ${moneyShort(e.max)}`} · срок ${durationRange(e.dmin, e.dmax)} · ${fmt(Math.round(total / (+i.area || 1)))} ₽/м²${extras ? ` · под ключ с мебелью и техникой ${moneyShort(e.turnkey + dlt)}` : ""}</span></div>
        <div class="rt-total-kp" data-testid="rt-offer-card"><small>${made && o.status !== "draft" ? `Коммерческое предложение № ${esc(o.num)} · ${ost[0].toLowerCase()}` : "Коммерческое предложение — лист с вашим логотипом, стоимостью и этапами"}</small>${btn(`${ic(made ? "eye" : "file-plus-2")} ${made ? "Открыть КП" : "Сформировать КП"}`, "offer-open", "primary", 'data-testid="rt-offer-open"')}</div></div>
    </div>
  </div>`;
}
/* Общий выбор клиента: шаг «Заказчик», «Для какого заказчика КП?» и «Заказчик проекта». Списки и действия те же, что в разделе «Клиенты». */
function cliPicker(w) {
  const all = cliAll(), b = ["archive", "trash"].includes(w.cliBucket) ? w.cliBucket : "active", list = all[b], q = (w.cliQ || "").trim().toLowerCase();
  const find = (c) => `${cliName(c)} ${cliSub(c)}`.toLowerCase();
  const cells = (c) => `<span class="rt-cli-name"><strong>${esc(cliName(c))}</strong></span><span class="rt-cli-req">${esc(c.request)}</span><span class="rt-cli-src">${esc(c.source)}</span>`;
  const item = (c, act, icon, label) => `<button type="button" data-rt-action="cli-${act}:${c.id}" data-testid="rt-cli-${act}">${ic(icon)} ${label}</button>`;
  const menu = (c, items) => `<details class="rt-more rt-cli-more"><summary class="btn icon ghost" aria-label="Действия: ${esc(cliName(c))}" data-testid="rt-cli-more">${ic("ellipsis")}</summary><div class="rt-more-menu">${items}</div></details>`;
  const attrs = (c) => `data-rt-cli-row="${c.id}" data-find="${esc(find(c))}" ${q && !find(c).includes(q) ? "hidden" : ""}`;
  const row = (c) => (b === "active" && w.cliEdit === c.id
    ? `<div class="rt-cli-row is-edit" data-rt-cli-row="${c.id}" data-testid="rt-cli-edit"><label class="field">Имя клиента<input data-rt-cli-name value="${esc(w.cliDraft ?? c.name)}" maxlength="120" placeholder="Имя или название" autocomplete="off"><small>Имя изменится и в разделе «Клиенты».</small></label>${w.cliErr ? `<p class="field-error" role="alert">${esc(w.cliErr)}</p>` : ""}<div class="rt-cli-acts">${btn("Сохранить", "cli-rename-save", "primary", 'data-testid="rt-cli-save"')}${btn("Отмена", "cli-rename-cancel")}</div></div>`
    : b === "active"
      ? `<div class="rt-cli-row" ${attrs(c)}><label class="rt-who rt-cli-pick"><input type="radio" name="rt-cli" value="${c.id}" data-rt-field="client" data-rt-rerender ${w.client === c.id ? "checked" : ""}>${cells(c)}</label>${menu(c, item(c, "rename", "pencil", "Переименовать") + item(c, "archive", "archive", "В архив") + item(c, "delete", "trash-2", "Удалить"))}</div>`
      : b === "archive"
        ? `<div class="rt-cli-row is-off" ${attrs(c)}><span class="rt-who rt-cli-pick">${cells(c)}</span>${menu(c, item(c, "unarchive", "undo-2", "Вернуть в активные") + item(c, "delete", "trash-2", "В корзину"))}</div>`
        : `<div class="rt-cli-row is-off" ${attrs(c)}><span class="rt-who rt-cli-pick">${cells(c)}</span>${btn("Восстановить", `cli-restore:${c.id}`, "", 'data-testid="rt-cli-restore"')}</div>`);
  const empty = b === "archive" ? "В архиве пока пусто." : b === "trash" ? "Корзина пуста." : "В активных никого нет. Верните клиента из архива или добавьте нового заказчика.";
  const picked = cliShown().find((c) => c.id === w.client);
  return `<fieldset class="rt-cli" data-rt-cli data-bucket="${b}" data-testid="rt-cli"><legend>Клиент</legend>
      <div class="ca-seg rt-cli-tabs" role="tablist" aria-label="Список клиентов">${[["active", "Активные"], ["archive", "Архив"], ["trash", "Корзина"]].map(([k, l]) => `<button type="button" role="tab" aria-selected="${b === k}" data-rt-action="cli-bucket:${k}" data-testid="rt-cli-tab-${k}">${l}</button>`).join("")}</div>
      ${list.length > 5 ? `<label class="field rt-cli-find"><input data-rt-cli-q value="${esc(w.cliQ || "")}" placeholder="Найти клиента" aria-label="Поиск клиента" autocomplete="off"></label>` : ""}
      ${list.length ? `<div class="rt-cli-head" aria-hidden="true"><span>Клиент</span><span>Запрос</span><span>Источник</span></div><div class="rt-cli-list" data-rt-cli-list data-testid="rt-cli-list-${b}">${list.map(row).join("")}</div><p class="small" data-rt-cli-none hidden>Такого клиента в списке нет.</p>` : `<p class="small" data-testid="rt-cli-empty">${empty}</p>`}
      ${b !== "active" && picked ? `<p class="small" data-testid="rt-cli-picked">Для проекта выбран: <strong>${esc(cliName(picked))}</strong>.</p>` : ""}
      <p class="small rt-cli-foot">Список общий с разделом «Клиенты».</p>
    </fieldset>`;
}
function custBlock(w) {
  cliFix(w);
  const client = cliOf(w.client);
  const modes = [["existing", "Из моих клиентов"], ["new", "Новый заказчик"], ["later", "Добавлю позже"]];
    return `<div class="tabs proc-tabs rt-seg">${modes.map(([k, l]) => `<button type="button" class="${w.custMode === k ? "selected" : ""}" data-rt-action="wiz-cust:${k}">${l}</button>`).join("")}</div>
    ${w.custMode === "existing" ? `${cliPicker(w)}
      ${cliOwn(client) ? `<label class="rt-check rt-check--box"><input type="checkbox" data-rt-field="join" data-rt-rerender ${w.join ? "checked" : ""}><span><strong>У заказчика уже есть свой маршрут ремонта «${esc(cliOwn(client))}» на remcard.ru</strong><small>Добавить мои этапы в него. Этап сохранится и у заказчика, и у вас: вы оба видите одно и то же.</small></span></label>` : ""}` : ""}
    ${w.custMode === "new" ? `<fieldset class="rt-choice rt-choice--3"><legend>Кто заказчик</legend>${[["person", "Один человек", "user-round"], ["group", "Несколько человек", "users-round"], ["org", "Организация", "building-2"]].map(([k, t, i]) => `<label class="rt-radio ${w.custKind === k ? "is-on" : ""}"><input type="radio" name="rt-ck" value="${k}" data-rt-field="custKind" data-rt-rerender ${w.custKind === k ? "checked" : ""}><span>${ic(i)}<strong>${t}</strong></span></label>`).join("")}</fieldset>
      ${w.custKind === "org" ? `<div class="rt-form rt-form--one">${field("Название организации", "org", 'placeholder="ООО «Светлый интерьер»"')}</div>` : ""}
      <div class="rt-members">${w.members.map((m, n) => `<div class="rt-member"><label class="field">${w.custKind === "org" ? "Представитель" : n === 0 ? "Имя заказчика" : `Участник ${n + 1}`}<input data-rt-member="${n}" value="${esc(m.name)}" placeholder="Имя"></label>${w.custKind !== "person" ? `<label class="rt-check"><input type="radio" name="rt-main" data-rt-main="${n}" ${m.main ? "checked" : ""}><span>Главный</span></label>` : ""}${n > 0 ? `<button type="button" class="btn icon ghost" data-rt-action="wiz-member-del:${n}" aria-label="Убрать участника">${ic("x")}</button>` : ""}</div>`).join("")}</div>
      ${w.custKind !== "person" ? `<div>${btn(`${ic("user-plus")} Добавить участника`, "wiz-member-add")}</div>${note("Сторона заказчика одна. Проект видят все её участники. Сметы и этапы принимает главный заказчик; он может дать это право другим участникам.")}` : ""}
      ${note("После создания вы получите ссылку-приглашение. Заказчик откроет её и увидит проект у себя на remcard.ru в разделе «Мой ремонт». Телефон заказчика вводить не нужно.", "link")}` : ""}
    ${w.custMode === "later" ? note("Проект можно создать без заказчика: расчёт по объекту уже готов, этапы выбраны. Заказчика добавите позже на вкладке «Команда».") : ""}`;
}
function renderWizard(s, key) {
  const w = s.wizard;
  const steps = ["Объект", "Расчёт", "Мои этапы", "Заказчик"];
  const head = `<ol class="rt-steps">${steps.map((t, n) => `<li class="${w.step === n + 1 ? "is-current" : w.step > n + 1 ? "is-done" : ""}"><span>${w.step > n + 1 ? ic("check") : n + 1}</span><b>${t}</b></li>`).join("")}</ol>`;
  const field = (label, name, attrs = "", hint = "", value = w[name]) => `<label class="field">${label}<input data-rt-field="${name}" value="${esc(value)}" ${attrs}>${hint ? `<small>${hint}</small>` : ""}</label>`;
  if (w.sub === "offer" && w.step === 2) return offerScreen(s, key);
  if (w.sub === "offer-who" && w.step === 2) return `${back("Расчёт", "offer-who-close")}
  <section class="panel stack rt-wizard rt-wizard-sub" data-testid="rt-offer-who"><div class="rt-wizard-head"><h2 tabindex="-1">Для какого заказчика КП?</h2></div>
    <p class="small">Имя заказчика будет на листе предложения. КП сохранится в черновике проекта — заказчика можно сменить на шаге «Заказчик».</p>
    ${custBlock(w)}${w.error ? `<p class="field-error rt-err" role="alert" data-rt-err>${esc(w.error)}</p>` : ""}
    <div class="rt-wizard-foot">${btn("Назад", "offer-who-close")}${btn(`${ic("file-plus-2")} Сформировать КП`, "offer-who-go", "primary", 'data-testid="rt-offer-who-go"')}</div>
  </section>`;
  if (w.sub === "reco" && w.step === 3) return recoScreen(w);
  let body = "";
  if (w.step === 1) body = renderQuestion(w);
  const est = w.step > 1 ? estimate(w.obj) : null;
  if (w.step === 2) body = planStep(w, est, s);
  if (w.step === 3) {
    if (!w.works) w.works = presetWorks(w);
    const picked = w.works, sums = new Map(est.breakdown.map((b) => [b.id, { ...b, total: planRow(w.plan, b).total }])), estAll = est.total + planDelta(w.plan, est), estOwn = planChanged(w.plan, est);
    const stages = wizardStages(w), mine = stages.filter((st) => st.works.some((x) => picked.has(x.id)));
    const mineSum = mine.reduce((a, st) => a + (sums.get(st.id)?.total || 0), 0);
    const whole = w.scope === "whole", people = wizPeople(s, key, w), given = mine.filter((st) => st.works.some((x) => picked.has(x.id) && wizWho(w, x.id) !== ME)).length;
    const stageWho = (st) => { const a = [...new Set(st.works.filter((x) => picked.has(x.id)).map((x) => wizWho(w, x.id)))], others = a.filter((x) => x !== ME);
      const label = !others.length ? "Я сам" : a.length > 2 ? `${a.length} ${plural(a.length, "исполнитель", "исполнителя", "исполнителей")}` : `${others[0]}${a.length > 1 ? " и я" : ""}`;
      return `<button type="button" class="rt-stagewho ${others.length ? "is-set" : ""}" data-rt-action="wiz-who:${st.id}" data-testid="rt-wiz-who" aria-label="Кто делает этап «${st.name}»: ${esc(label)}. Изменить"><span class="rt-ava">${!others.length ? ic("user") : a.length > 1 ? a.length : esc(initials(others[0]))}</span><span><small>Кто делает</small><b>${esc(label)}</b></span>${ic("chevron-down")}</button>`; };
    const team = `<div class="rt-block rt-wteam" data-testid="rt-wiz-team"><p class="rt-label">Команда проекта</p>
      <div class="rt-wteam-list">${people.map((m, k) => { const parts = wizParts(w, m.name); return `<div class="rt-wteam-row ${parts.length ? "is-on" : ""}" data-testid="rt-wiz-team-row"><span class="rt-ava">${esc(initials(m.name))}</span><div class="rt-row-main"><strong>${esc(m.name)}</strong><small>${whoSub(m)}</small>${parts.length ? `<small class="rt-wteam-parts">${esc(parts.join("; "))}</small>` : ""}</div>${m.ext && parts.length ? btn(`${ic("link")} Ссылка`, `wiz-link:${k}`, "primary rt-btn-sm", 'data-testid="rt-wiz-team-link"') : ""}${btn(parts.length ? "Изменить" : `${ic("user-plus")} Поручить`, `wiz-who::${k}`, "rt-btn-sm", 'data-testid="rt-wiz-team-give"')}</div>`; }).join("")}
        <button type="button" class="rt-wteam-row rt-wteam-add" data-rt-action="wiz-who::new" data-testid="rt-wiz-team-ext"><span class="rt-ava">${ic("link")}</span><span class="rt-row-main"><strong>Внешний мастер</strong><small>Не из команды: вы сразу получите ссылку для него</small></span>${ic("plus")}</button></div>
      <small class="rt-wteam-note">Сотрудники увидят поручения у себя в кабинете. Внешнему мастеру отправьте ссылку — кнопка «Ссылка» рядом с его именем.</small></div>`;
    body = `<div class="rt-est" data-testid="rt-wiz-est"><div><small>${estOwn ? "Расчёт по объекту — калькулятор «Весь ремонт» с вашими правками" : "Расчёт по объекту — как в калькуляторе «Весь ремонт»"}</small><strong>${estOwn ? moneyShort(estAll) : `${moneyShort(est.min)} – ${moneyShort(est.max)}`}</strong><span>${esc(objSummary(w.obj))} · срок ${durationRange(est.dmin, est.dmax)}</span></div>${btn(`${ic("pencil")} Изменить ответы`, "wiz-edit", "rt-btn-sm")}</div>
    <div class="rt-block"><p class="rt-label" id="rt-scope-label">Что вы берёте на себя</p><div class="rt-choice" role="radiogroup" aria-labelledby="rt-scope-label">
      ${[["whole", "Весь ремонт", "Веду проект от старта до финиша и поручаю этапы своей команде."], ["part", "Только свою часть", "Отвечаю за отдельные работы: например, электрику или двери. Их тоже можно поручить."]].map(([k, t, d]) => `<label class="rt-radio ${w.scope === k ? "is-on" : ""}"><input type="radio" name="rt-scope" value="${k}" data-rt-field="scope" data-rt-rerender data-rt-reset-works ${w.scope === k ? "checked" : ""}><span><strong>${t}</strong><small>${d}</small></span></label>`).join("")}
    </div></div>
    <div class="rt-form rt-form--one"><label class="field">Специализация<select data-rt-field="kind" data-rt-rerender data-rt-reset-works>${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${w.kind === k ? "selected" : ""}>${v.label}${k === ownWizardKind() ? " · из профиля" : ""}</option>`).join("")}</select><small>Подставили этапы по специализации из профиля. Отметьте или снимите работы — список можно менять и после создания.</small></label></div>
    <div class="rt-block"><p class="rt-label">План по этапам — тот же путь, что в навигаторе на сайте</p><p class="rt-wteam-hint" data-testid="rt-wiz-who-hint">${ic("users-round")}<span>Делаете сами — ничего не меняйте. Чтобы поручить этап сотруднику или внешнему мастеру, нажмите «Кто делает».</span></p><div class="rt-stagepick">${stages.map((st) => {
      const on = st.works.filter((x) => picked.has(x.id)).length, sum = sums.get(st.id);
      return `<div class="rt-stagepick-row ${on ? "is-on" : ""} ${on ? "has-who" : ""}"><div class="rt-stagepick-name"><span class="rt-ico">${ic(st.icon)}</span><div><strong>${st.name}</strong><small>${on ? `${whole ? "Работ" : "Мои работы"}: ${on} из ${st.works.length}` : whole ? "Не входит в проект" : "Не моя часть"}</small>${sum ? `<small class="rt-stagepick-plan">${sum.total ? `≈ ${moneyShort(sum.total)} · ` : ""}${daysRu(sum.days)}</small>` : ""}</div></div>
        <div class="rt-works">${st.works.map((x) => `<label class="rt-work ${picked.has(x.id) ? "is-on" : ""}"><input type="checkbox" data-rt-work="${x.id}" ${picked.has(x.id) ? "checked" : ""}><span>${esc(x.name)}${x.calc.length ? `<em title="Есть калькулятор">${ic("calculator")}</em>` : ""}${picked.has(x.id) && wizWho(w, x.id) !== ME ? `<i class="rt-work-who" title="${esc(wizWho(w, x.id))}">${esc(initials(wizWho(w, x.id)))}</i>` : ""}</span></label>`).join("")}</div>${on ? stageWho(st) : ""}</div>`;
    }).join("")}</div></div>
    ${team}
    <p class="rt-picked" data-testid="rt-wiz-picked">${ic("sigma")}<span>${w.scope === "whole" && mine.length === stages.length ? `Все ${stages.length} этапов проекта ваши${given ? `, команде поручено: ${given}` : ""}. По расчёту: <strong>${moneyShort(estAll)}</strong>.` : `Этапов с вашими работами: ${mine.length} из ${stages.length}${given ? `, команде поручено: ${given}` : ""}. По расчёту эти этапы целиком: <strong>≈ ${moneyShort(mineSum)}</strong> из ${moneyShort(estAll)}.`} Суммы по этапам — ориентир; точную сумму дадут калькуляторы работ. Подэтапы навигатора по вашим работам станут задачами этапов.</span></p>
    ${recoLine(w)}
    ${note(`${ic("calculator")} — для работы есть калькулятор: площадь, комнаты и город подставятся из ваших ответов. Где калькулятора нет, смету можно внести вручную. В любом калькуляторе можно включить «Свой расчёт».`, "info")}`;
  }
  if (w.step === 4) {
    body = `${custBlock(w)}
    <div class="rt-block rt-block--line"><p class="rt-label">Адрес и сроки</p><div class="rt-form rt-form--addr">
      ${field(`Адрес объекта · ${esc(objCity(w.obj))}`, "address", 'placeholder="Улица, дом, квартира"', "Можно добавить позже. Вы вносите адрес сами. Его увидят заказчик и специалисты, которым вы поручите этапы. Больше никто.")}
      ${field("Начало работ", "start", 'type="date" data-rt-rerender')}<label class="field rt-tipfield" data-testid="rt-finish-field"><span class="rt-tipfield-label">Сдача объекта<span class="rt-tip-ico" aria-hidden="true">${ic("info")}</span></span><input data-rt-field="finish" value="${esc(w.finish)}" type="date" aria-describedby="rt-finish-tip"><span class="rt-tip" role="tooltip" id="rt-finish-tip">По расчёту работы займут ${durationRange(est.dmin, est.dmax)}. Дату можно поправить.</span></label>
    </div></div>`;
  }
  return `${back("Проекты", "list")}
  <section class="panel stack rt-wizard" data-testid="rt-wizard" data-rt-step="${w.step}"><div class="rt-wizard-head"><h2>Новый проект</h2>${head}</div>
    ${body}${w.error ? `<p class="field-error" role="alert">${esc(w.error)}</p>` : ""}
    ${w.step === 1 ? "" : `<div class="rt-wizard-foot">${btn("Назад", "wiz-prev")}${w.step < 4 ? btn(w.step === 2 ? "Дальше: мои этапы" : "Дальше", "wiz-next", w.step === 2 ? "" : "primary", 'data-testid="rt-wiz-next"') : btn("Создать проект", "wiz-create", "primary", 'data-testid="rt-wiz-create"')}</div>`}
  </section>`;
}
function custScreen(s) {
  const w = s.wizard, r = s.routes.find((x) => x.id === w.addTo);
  if (!r) return "";
  return `${back(r.name, `tab:team`)}
  <section class="panel stack rt-wizard" data-testid="rt-cust-add"><div class="rt-wizard-head"><h2>Заказчик проекта</h2></div>
    <p class="small">${esc(r.address)}</p>
    ${custBlock(w)}${w.error ? `<p class="field-error" role="alert">${esc(w.error)}</p>` : ""}
    <div class="rt-wizard-foot">${btn("Отмена", "cust-cancel")}${btn("Добавить заказчика", "cust-save", "primary", 'data-testid="rt-cust-save"')}</div>
  </section>`;
}
function makeCustomer(w) {
  let customer = null;
  if (w.custMode === "existing") customer = { kind: "person", title: cliName(cliOf(w.client)), members: [{ name: cliName(cliOf(w.client)), main: true, access: "В RemCard" }], ownRoute: w.join ? cliOwn(cliOf(w.client)) : "" };
  if (w.custMode === "new") {
    const members = w.members.filter((m) => m.name.trim()).map((m) => ({ name: m.name.trim(), main: m.main, access: "Приглашение по ссылке" }));
    if (members.length && !members.some((m) => m.main)) members[0].main = true;
    const title = w.custKind === "org" ? w.org.trim() || "Организация" : members.map((m) => m.name).join(", ") || "Заказчик";
    customer = { kind: w.custKind === "group" && members.length < 2 ? "person" : w.custKind, title, members: members.length ? members : [{ name: title, main: true, access: "Приглашение по ссылке" }] };
  }
  return customer;
}
function createRoute(s, key) {
  const w = s.wizard, est = estimate(w.obj), city = objCity(w.obj);
  est.own = { ...(w.plan?.own || {}) }; est.items = Object.fromEntries(Object.entries(w.plan?.items || {}).map(([k, v]) => [k, v.map((x) => ({ ...x }))]));
  est.conds = Object.fromEntries(Object.entries(w.plan?.conds || {}).map(([k, v]) => [k, { ...v }])); est.condsOwn = (w.plan?.condsOwn || []).map((x) => ({ ...x })); est.exclOff = [...(w.plan?.exclOff || [])]; est.exclOwn = [...(w.plan?.exclOwn || [])];
  s.planOpen = null; s.planDraft = null; s.condDraft = null; s.exclDraft = null;
  const stages = wizardStages(w).map((st) => ({ st, works: st.works.filter((x) => w.works.has(x.id)).map((x) => x.id) })).filter((x) => x.works.length);
  const dt = (v) => v ? v.split("-").reverse().join(".") : "";
  const kind = KINDS[w.kind];
  const customer = makeCustomer(w);
  const addr = w.address.trim();
  const r = {
    id: w.pid || id("r"), name: (w.nameTouched && w.name.trim()) || objName(w.obj), type: routeType(w.obj), area: +w.obj.area || 0, obj: est.input, estimate: est, offer: w.offer ? { ...w.offer, log: [...w.offer.log], preview: false } : null,
    address: addr ? `${city}, ${addr}` : `${city} · адрес не указан`,
    start: dt(w.start) || "не задано", finish: dt(w.finish) || `по расчёту ${durationRange(est.dmin, est.dmax)}`, lead: ME, scope: w.scope, role: w.scope === "whole" ? "Веду весь проект" : `Моя часть: ${kind.label === "Свой вариант" ? "выбранные работы" : stages.flatMap((x) => x.works.map((id2) => workById(id2).name)).slice(0, 2).join(", ")}`,
    state: "draft", know: knowOf(w), customer, received: 0, stages: stages.map((x) => mkStage(x.st.id, { works: x.works, resp: Object.fromEntries(x.works.filter((wk) => wizWho(w, wk) !== ME).map((wk) => [wk, wizWho(w, wk)])), tasks: navTasks(w.obj.objectType, x.st.id, x.works, (n) => wizWho(w, stepWork(n.id))) })), calcs: [],
    team: wizPeople(s, key, w).map((m) => ({ m, parts: wizParts(w, m.name) })).filter((x) => x.parts.length).map(({ m, parts }) => ({ name: m.name, role: m.role[0].toUpperCase() + m.role.slice(1), part: parts.join("; "), access: m.staff ? "В RemCard" : "По ссылке, без регистрации", sees: (w.sees && w.sees[m.name]) || seesDefault(!m.staff), ...(m.staff ? { staff: true } : {}) })), files: [],
  };
  r.stages.forEach((st) => { const steps = new Set(st.tasks.map((t) => t.step)); (s.hintLib || []).filter((h) => steps.has(h.step)).forEach((h) => st.hints.push({ id: id("h"), step: h.step, text: h.text, to: "", by: ME, saved: true, shared: h.shared })); });
  recoFor(w.obj, knowOf(w)).filter((x) => (w.reco || []).includes(x.id)).forEach((x) => { const st = r.stages.find((y) => y.tasks.some((t) => t.step === x.step)); if (!st) return;
    if (x.kind === "add") st.tasks.splice(st.tasks.map((t) => t.step).lastIndexOf(x.step) + 1, 0, { ...task(x.title, ME, 0), step: x.step, reco: true });
    else skipTasks(st, (t) => t.nav === x.nav); });
  (w.recoOwn || []).forEach((x) => { const st = r.stages.find((y) => y.tasks.some((t) => t.step === x.step)); if (st) st.tasks.splice(st.tasks.map((t) => t.step).lastIndexOf(x.step) + 1, 0, { ...task(x.title, ME, 0), step: x.step, reco: true, own: true }); });
  s.routes.unshift(r);
  s.draft = null;
  s.wizard = null; s.view = "route"; s.routeId = r.id; s.tab = "overview";
  return r;
}
/* Блок «Расчёт всего ремонта» в проекте: результат калькулятора или свой расчёт по этапам. */
function estPanel(r, s) {
  const e = r.estimate;
  if (!e || !leads(r) || r.scope !== "whole") return "";
  const own = planTouched(e, e), locked = r.state === "done", dlt = planDelta(e, e);
  return `<section class="panel stack rt-estpanel" data-testid="rt-estimate"><div class="row between"><div><h3>Расчёт всего ремонта</h3><small>${esc(objSummary(e.input))}</small></div>${pill(own ? "Свой расчёт" : "По калькулятору", own ? "accent" : "")}</div>
    <div class="rt-totals">${own ? `<div><small>По калькулятору</small><strong>${moneyShort(e.total)}</strong></div><div><small>Ваши правки</small><strong>${signRub(dlt)}</strong></div>` : `<div><small>Работы</small><strong>${moneyShort(e.works)}</strong></div><div><small>Материалы</small><strong>${moneyShort(e.materials)}</strong></div>`}<div><small>Срок</small><strong>${durationRange(e.dmin, e.dmax)}</strong></div>${e.extra ? `<div><small>Свои пункты</small><strong>${moneyShort(e.extra)}</strong></div>` : ""}${e.furniture ? `<div><small>Мебель, отдельно</small><strong>${moneyShort(e.furniture)}</strong></div>` : ""}${e.appliance ? `<div><small>Техника, отдельно</small><strong>${moneyShort(e.appliance)}</strong></div>` : ""}<div class="is-main"><small>${own ? "Итого по своему расчёту" : "Ремонт под ключ"}</small><strong>${estLabel(e)}</strong></div></div>
    <details class="rt-estrows" ${own || e.open ? "open" : ""} ><summary data-rt-action="est-open">По этапам${locked ? "" : " — «Изменить»: своя сумма этапа и свои пункты"}</summary>
      ${planBars(e, e, s?.planOpen, s?.planDraft, locked)}</details>
    <details class="rt-estrows rt-estconds" ${condSum(e, e) || s?.condOpen ? "open" : ""}><summary data-rt-action="cond-open">Условия объекта и что не входит в стоимость${condOn(e, e).length ? ` · учтено ${condOn(e, e).length}: ${signRub(condSum(e, e))}` : ""}</summary>${condBlock(e, e, s, locked)}</details>
    ${offerCard(r.offer)}
    ${locked ? "" : `<div class="rt-calc-foot"><div class="row">${own ? btn(`${ic("rotate-ccw")} Вернуть расчёт калькулятора`, "est-own:off", "", 'data-testid="rt-est-reset"') : ""}${btn(`${ic("sliders-horizontal")} Изменить ответы`, "demo:Откроются те же вопросы об объекте, что при создании проекта. После изменения расчёт пересчитается.")}</div>${showToggle(e.show, "est-show")}</div>`}
    <small>Это ориентир по объекту${own ? ": суммы по этапам вы поправили сами" : " — считает так же, как калькулятор «Весь ремонт» на сайте"}. Его можно отправить заказчику как коммерческое предложение. Смета складывается из расчётов по работам ниже.</small></section>`;
}

/* ───────── Проект ───────── */
const routeOf = (s) => s.routes.find((r) => r.id === s.routeId);
const leads = (r) => r.lead === ME;
const leadDat = (r) => (r.leadRole === "прораб" ? "прорабу" : r.leadRole === "дизайнер" ? "дизайнеру" : "ведущему проекта");
const leadNom = (r) => (r.leadRole === "прораб" ? "Прораб" : r.leadRole === "дизайнер" ? "Дизайнер" : "Ведущий проекта");
const leadGen = (r) => (r.leadRole === "прораб" ? "прораба" : r.leadRole === "дизайнер" ? "дизайнера" : "ведущего проекта");
/* Статус этапа словами: исполнитель сдаёт не заказчику, а ведущему. */
const stageStatus = (r, st) => { const [l, tone] = STAGE_STATUS[st.status]; return [st.status === "review" && !leads(r) ? `На приёмке у ${leadGen(r)}` : l, tone]; };
const doneDate = (r) => (leads(r) ? r.finish : r.stages[r.stages.length - 1]?.finish || r.finish);
/* Путь этапа: три шага от задач до приёмки. Один блок — в обзоре проекта и в шапке этапа: видно, что сделано, что сейчас и что потом. */
function stagePath(r, st) {
  const mine = leads(r), n = st.tasks.length, d = st.tasks.filter((t) => t.done).length;
  const at = st.status === "done" ? 3 : st.status === "review" ? 2 : st.status === "active" && n && d === n ? 1 : 0;
  const steps = [
    ["Выполнить задачи", at > 0 ? (n ? `${n} из ${n}` : "готово") : st.status === "todo" ? "после старта этапа" : n ? `${d} из ${n}` : "задач пока нет"],
    [`Сдать ${mine ? "заказчику" : leadDat(r)}`, at > 1 ? "сдан" : at === 1 ? "пора сдавать" : "когда всё выполнено"],
    [`${mine ? "Заказчик" : leadNom(r)} принимает`, at > 2 ? `принят${st.finish ? ` ${esc(st.finish)}` : ""}` : at === 2 ? "ждём ответа" : "этап закрыт"],
  ];
  const fill = at === 0 && st.status === "active" ? stageProgress(st) : 0;
  return `<ol class="rt-path" data-testid="rt-path" data-rt-at="${at}" aria-label="Путь этапа">${steps.map(([b, sm], k) => `<li class="${k < at ? "is-ok" : k === at ? "is-now" : ""}"${k === at ? ' aria-current="step"' : ""}${k === 0 && fill ? ` style="--fill:${fill}%"` : ""}><span class="rt-path-dot">${k < at ? ic("check") : k + 1}</span><span class="rt-path-text"><b>${b}</b><small>${sm}</small></span></li>`).join("")}</ol>`;
}
/* Шапка проекта — «навигатор ремонта»: где мы на пути, сколько пройдено, идём ли по графику. */
const parseDmy = (v) => { const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(String(v || "")); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
function routePace(r) {
  const a = parseDmy(r.start), b = parseDmy(r.finish); if (!a || !b || b <= a) return null;
  const total = Math.round((b - a) / 864e5) + 1, raw = Math.floor((Date.now() - a) / 864e5) + 1, day = Math.min(total, Math.max(0, raw)), t = Math.round((day / total) * 100), d = routeProgress(r) - t;
  if (r.state === "done") return { day: total, total, label: "Сдан в срок", tone: "good" };
  return { day, total, label: raw < 1 ? "Старт впереди" : d >= 5 ? "С опережением графика" : d <= -10 ? "Отстаёте от графика" : "По графику", tone: raw < 1 ? "" : d >= 5 ? "good" : d <= -10 ? "warn" : "" };
}
const ring = (p, label) => { const c = 2 * Math.PI * 52; return `<div class="rt-ring" role="img" aria-label="${label}: ${p}%"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="rt-ring-bg" cx="60" cy="60" r="52"/>${p ? "" : "<!--"}<circle class="rt-ring-fg" cx="60" cy="60" r="52" stroke-dasharray="${((c * p) / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 60 60)"/>${p ? "" : "-->"}</svg><span><strong>${p}<i>%</i></strong><small>готово</small></span></div>`; };
function routeHead(s, r) {
  const p = routeProgress(r), [stLabel, stTone] = STATE[r.state] || STATE.draft, pace = routePace(r);
  const tabs = [["overview", "Обзор"], ["stages", "Мои этапы"], ["calcs", "Расчёты и смета"], ...(r.state !== "done" ? [["buy", "Покупки"]] : []), ["team", "Команда"], ["money", "Деньги"], ["files", "Файлы"]];
  const nSt = r.stages.length, dSt = r.stages.filter((x) => x.status === "done").length, nT = r.stages.reduce((a, x) => a + x.tasks.length, 0), dT = r.stages.reduce((a, x) => a + x.tasks.filter((t) => t.done).length, 0);
  const fact = (k, v, sub = "", tone = "") => `<div class="rt-fact${tone ? ` is-${tone}` : ""}"><small>${k}</small><strong>${v}</strong>${sub ? `<span>${sub}</span>` : ""}</div>`;
  return `${back("Проекты", "list")}
  <section class="panel rt-head rt-hero" data-testid="rt-route">
    <div class="rt-hero-main">
      <div class="rt-head-top"><div><p class="rt-eyebrow">Навигатор ремонта</p><h2>${esc(r.name)}</h2><small>${ic("map-pin")}${esc(r.address)}</small></div><div class="rt-head-pills rt-head-split"><div class="rt-head-labels">${r.archived ? pill("В архиве", "") : pill(stLabel, stTone)}${pill(r.role)}${r.pendingTransfer ? pill("Передача: ждёт принятия", "") : ""}</div>${headActs(r)}</div></div>
      <div class="rt-head-meta"><span>${ic("user-round")}${r.customer ? `${esc(r.customer.title)} <em>${custKind(r.customer)}</em>` : `Заказчик не добавлен${r.lead === ME ? ` <button type="button" class="rt-link" data-rt-action="cust-add:${r.id}" data-testid="rt-head-cust-add">Добавить</button>` : ""}`}</span><span>${ic("calendar")}${esc(r.start)} — ${esc(r.finish)}</span>${r.lead !== ME ? `<span>${ic("hard-hat")}Ведёт ${esc(r.lead)}, ${esc(r.leadRole || "")}</span>` : ""}</div>
      <div class="rt-facts" data-testid="rt-facts">${fact("Этапы", `${dSt} <i>из ${nSt}</i>`, "принято")}${fact("Задачи", `${dT} <i>из ${nT}</i>`, "выполнено")}${r.state === "done" && !leads(r) ? fact("Принят", esc(doneDate(r)), `принял ${esc(leadNom(r).toLowerCase())}`, "good") : pace ? fact("Срок", pace.day ? `День ${pace.day} <i>из ${pace.total}</i>` : `${pace.total} ${plural(pace.total, "день", "дня", "дней")}`, pace.label, pace.tone) : fact("Срок", "—", "даты не заданы")}</div>
    </div>
    <div class="rt-hero-ring">${ring(p, `Готово по ${r.scope === "part" ? "моей части" : "проекту"}`)}<small>по ${r.scope === "part" ? "моей части" : "проекту"}</small></div>
  </section>
  <div class="rt-tabwrap"><div class="tabs proc-tabs rt-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" aria-selected="${s.tab === k}" class="${s.tab === k ? "selected" : ""}" data-rt-action="tab:${k}" data-testid="rt-tab-${k}">${l}</button>`).join("")}</div></div>`;
}
/* Карта проекта: станции от старта до финиша. Пройденные — с отметкой, текущая выделена, остальные впереди. */
function routeLine(r) {
  const mine = new Map(r.stages.map((st) => [st.id, st]));
  const ids = r.obj ? objStageIds(r.obj) : null;
  const all = RT_STAGES.filter((st) => (ids ? ids.has(st.id) : r.type === "house" || !st.house) || mine.has(st.id));
  const here = r.state !== "done" && r.stages.length ? currentStage(r) : null;
  /* Если хоть один этап поручен, под каждым своим этапом подписано, кто его делает. */
  const shared = sharedRoute(r);
  const who = (m) => (shared ? ownTag(r, m, "rt-track-who") : "");
  const cnt = { me: 0, mix: 0, team: 0 }; r.stages.forEach((st) => cnt[own(r, st)]++);
  const legend = shared ? `<ul class="rt-own-legend" data-testid="rt-own-legend">${["me", "mix", "team"].filter((k) => cnt[k]).map((k) => `<li data-own="${k}">${ownSwatch(k, teamIcon(r))}<span><b>${OWN_RU[k]} · ${cnt[k]}</b>${k === "team" ? ` — ${TEAM_MODE[teamMode(r)][1]}` : ""}</span></li>`).join("")}</ul>` : "";
  return `${legend}<div class="rt-track-wrap"><ol class="rt-track" style="--n:${all.length}" data-testid="rt-track">${all.map((st, k) => {
    const m = mine.get(st.id), prev = k ? mine.get(all[k - 1].id) : null;
    const fill = (!m || m.status === "todo") && prev && (prev.status === "active" || prev.status === "review") ? (prev.status === "review" ? 100 : stageProgress(prev)) : null;
    const cls = `${m ? `is-mine is-${m.status}` : "is-other"}${m && m === here ? " is-here" : ""}${m && shared ? ` is-own-${own(r, m)}` : ""}`;
    const inner = `<span class="rt-track-dot">${m ? (m.status === "done" ? ic("check") : m.status === "todo" ? `<b>${k + 1}</b>` : ic(st.icon)) : ic(r.scope === "part" ? "lock" : "minus")}</span><span class="rt-track-text">${m && m === here ? '<i class="rt-track-here" data-testid="rt-track-here">Вы здесь</i>' : ""}<strong>${st.name}</strong><small>${m ? `${m.status === "review" ? "На приёмке" : m.status === "done" && m.finish ? `Принят ${esc(m.finish)}` : m.status === "todo" && m.start ? `Старт ${esc(m.start)}` : STAGE_STATUS[m.status][0]}${m.status === "active" ? ` · ${stageProgress(m)}%` : ""}${m.status === "active" && pauseNow(m) ? `<em>${pauseNow(m)}</em>` : ""}` : r.scope === "part" ? "Не моя часть" : "Нет в проекте"}</small>${m ? who(m) : ""}</span>`;
    return `<li class="${cls}"${fill != null ? ` style="--fill:${fill}%"` : ""}>${m ? `<button type="button" data-rt-action="stage:${st.id}" data-testid="rt-line-${st.id}">${inner}</button>` : `<div>${inner}</div>`}</li>`;
  }).join("")}</ol></div>${r.stages.length ? `<p class="rt-track-hint" data-testid="rt-track-hint">${r.stages.some((st) => teamHidden(r, st)) ? "Просмотр работы исполнителей отключён: в их этапах видно только, кто делает и сколько выполнено." : "Нажмите на этап — откроются задачи, фото и что уже сделано."}</p>` : ""}`;
}
/* Как читать карту: четыре состояния станции и действие, которое переводит в следующее. */
function routeLegend(r) {
  const part = r.scope === "part" || r.lead !== ME;
  const st = (cls, dot, name, text) => `<li class="rt-legend-st ${cls}"><span class="rt-track-dot">${dot}</span><span><strong>${name}</strong><small>${text}</small></span></li>`;
  const go = (text) => `<li class="rt-legend-go" aria-hidden="true">${ic("arrow-right")}<small>${text}</small></li>`;
  return `<details class="rt-legend" data-testid="rt-legend"><summary>${ic("circle-help")}Как меняется карта${ic("chevron-down")}</summary>
    <ol class="rt-legend-chain">${st("is-todo", "<b>1</b>", "Впереди", "номер и дата старта")}${go("«Начать этап»")}${st("is-active", ic("hammer"), "В работе", "процент по задачам")}${go(part ? "«Сдать этап»" : "«Сдать заказчику»")}${st("is-review", ic("hourglass"), "На приёмке", part ? "ждёт ведущего" : "ждёт заказчика")}${go(part ? "ведущий принял" : "заказчик принял")}${st("is-done", ic("check"), "Принят", "галочка и дата")}</ol>
    <p class="rt-legend-note">Метка «Вы здесь» стоит на текущем этапе и сама переходит дальше, когда этап принят. Линия закрашивается по мере выполнения задач. Добавили или убрали этап в «Мои этапы» — станция появится или исчезнет.</p></details>`;
}
/* Вехи проекта: считаются из данных проекта. Знак получен — когда событие произошло. */
function routeMiles(r) {
  const p = routeProgress(r), ph = r.stages.flatMap((x) => x.photos), lead = leads(r);
  return [
    ["flag", "Проект создан", true],
    ...(lead ? [["user-round-check", "Заказчик в проекте", !!r.customer]] : []),
    ["file-check-2", lead ? "Смета согласована" : "Расчёт согласован", r.calcs.some((c) => c.status === "accepted") || r.offer?.status === "agreed"],
    ["camera", "Скрытые работы сняты", ph.some((x) => x.cat === "hidden")],
    ["circle-check-big", "Первый этап принят", r.stages.some((x) => x.status === "done")],
    ["milestone", "Половина пути", p >= 50],
    ...(lead && r.scope === "whole" ? [["users-round", "Команда собрана", r.team.length >= 2]] : []),
    ["trophy", r.scope === "part" ? "Моя часть сдана" : "Объект сдан", r.state === "done"],
  ];
}
/* Главная карточка обзора: какой этап ваш, три шага до приёмки и одно следующее действие. После приёмки всех этапов — итог и что дальше. */
function routeNow(r) {
  if (!r.stages.length) return "";
  if (r.state === "done") return routeDone(r);
  const cur = currentStage(r), meta = stageById(cur.id), left = cur.tasks.filter((t) => !t.done), nextT = left.find((t) => t.who === ME) || left[0];
  const also = r.stages.filter((x) => x !== cur && (x.status === "active" || x.status === "review"));
  const k = r.stages.indexOf(cur) + 1, part = !leads(r), to = part ? leadDat(r) : "заказчику", ready = cur.status === "active" && cur.tasks.length && !left.length;
  const other = foreign(r, cur);
  const eyebrow = `${part ? (cur.status === "review" ? "Ваш этап на приёмке" : "Вам поручен этап") : cur.status === "todo" ? "Следующий этап" : cur.status === "review" ? "Этап на приёмке" : "Сейчас в работе"}${part && r.stages.length === 1 ? "" : ` · этап ${k} из ${r.stages.length}`}`;
  const cta = cur.status === "todo" ? btn(`${ic("play")} Открыть и начать этап`, `stage:${cur.id}:tasks`, "primary", 'data-testid="rt-now-open"')
    : cur.status === "review" ? btn(`${ic("arrow-right")} Открыть этап`, `stage:${cur.id}:tasks`, "", 'data-testid="rt-now-open"')
    : ready ? btn(`${ic("flag")} Сдать ${to}`, `stage-submit-at:${cur.id}`, "primary", 'data-testid="rt-now-submit"')
    : btn(`${ic("arrow-right")} ${left.length < cur.tasks.length ? "Продолжить этап" : "Перейти к задачам"}`, `stage:${cur.id}:tasks`, "primary", 'data-testid="rt-now-open"');
  const line = (icon, html) => `<p class="rt-now-next" data-testid="rt-now-next">${ic(icon)}<span>${html}</span></p>`;
  const now = other && cur.status === "todo" ? line("corner-down-right", `<b>Сейчас:</b> этап начнёт ${esc(whoNames(r, cur))}. Вы увидите, когда работы пойдут.`)
    : cur.status === "todo" ? line("corner-down-right", `<b>Сейчас:</b> начните этап, когда приступите к работам — ${part ? leadNom(r).toLowerCase() : "заказчик"} увидит, что работы идут.`)
    : cur.status === "review" ? line("clock", `<b>Этап сдан ${to}.</b> Ответ придёт уведомлением: этап примут или вернут с замечаниями.`)
    : nextT ? line("corner-down-right", `<b>${nextT.who === ME ? "Ваша следующая задача" : "Следующая задача"}:</b> ${esc(nextT.title)}${nextT.who !== ME ? ` — ${esc(nextT.who)}` : ""}${nextT.due ? ` · срок: ${esc(nextT.due)}` : nextT.date ? ` · до ${dateRu(nextT.date)}` : ""}`)
    : ready ? line("circle-check", `<b>Все задачи выполнены.</b> Осталось сдать этап ${to}.`) : "";
  return `<section class="panel rt-now${other ? " is-team" : ""}" data-testid="rt-now"><span class="rt-now-ico">${ic(meta.icon)}</span>
    <div class="rt-now-main"><p class="rt-eyebrow">${eyebrow}</p><h3>${meta.name}</h3>
      <small>${[other ? `<b data-testid="rt-now-who">делает ${esc(whoNames(r, cur))}</b>` : "", part ? esc(workNames(cur).join(", ")) : "", cur.start ? `${esc(cur.start)} — ${esc(cur.finish)}` : "", part ? `поручил ${esc(r.lead)}${r.leadRole ? `, ${esc(r.leadRole)}` : ""}` : "", pauseNow(cur)].filter(Boolean).join(" · ")}</small>
      ${stagePath(r, cur)}
      ${now}
      ${also.length ? `<p class="rt-now-also">Ещё в работе: ${also.map((x) => `<button type="button" class="linkbtn" data-rt-action="stage:${x.id}">${stageById(x.id).name} · ${stageProgress(x)}%</button>`).join(", ")}</p>` : ""}</div>
    <div class="rt-now-cta">${other ? btn(`${ic("eye")} Посмотреть этап`, `stage:${cur.id}:tasks`, "", 'data-testid="rt-now-open"') : cta}</div></section>`;
}
/* Все этапы приняты: что получилось и что делать дальше. */
function routeDone(r) {
  const part = !leads(r), one = r.stages.length === 1, last = r.stages[r.stages.length - 1], mp = r.myPay || { sum: 0, paid: 0 }, when = doneDate(r);
  const text = part ? `${leadNom(r)} ${esc(r.lead)} принял ${one ? `этап «${stageById(last.id).name}»` : `все ваши этапы — ${r.stages.length}`}${when ? ` ${esc(when)}` : ""}. Работы по этому проекту у вас закрыты.` : `Все этапы приняты заказчиком${when ? ` ${esc(when)}` : ""}.`;
  const row = (icon, html, b = "") => `<li>${ic(icon)}<span>${html}</span>${b}</li>`;
  const next = part ? [
    row("wallet", mp.sum ? `<b>Оплата за вашу часть.</b> Назначено ${rub(mp.sum)}, получено ${rub(mp.paid)}${mp.paid < mp.sum ? ` — осталось ${rub(mp.sum - mp.paid)}` : ""}.` : `<b>Оплата за вашу часть.</b> Сумму вносит ${leadNom(r).toLowerCase()}.`, btn("Открыть «Деньги»", "tab:money", "rt-btn-sm", 'data-testid="rt-done-money"')),
    row("image", "<b>Покажите работу.</b> Фото этапа можно добавить в портфолио профиля.", btn("В портфолио", "demo:Фото этапа добавятся в портфолио профиля после согласия заказчика.", "rt-btn-sm")),
    row("bell", `Если ${leadNom(r).toLowerCase()} поручит вам ещё этап, он появится здесь, а проект вернётся в работу.`),
  ] : [
    row("image", "<b>Покажите работу.</b> Фото объекта можно добавить в портфолио профиля.", btn("В портфолио", "demo:Фото объекта добавятся в портфолио профиля после согласия заказчика.", "rt-btn-sm")),
    row("message-circle", "<b>Попросите отзыв.</b> Заказчик получит просьбу оценить работу.", btn("Попросить отзыв", "demo:Заказчик получит просьбу оставить отзыв о работе.", "rt-btn-sm")),
    row("copy", "<b>Похожий объект.</b> Копия проекта сохранит этапы, расчёты и расценки.", btn("Создать копию", "demo:Создан новый проект с теми же этапами, расчётами и расценками, без заказчика и дат.", "rt-btn-sm")),
  ];
  return `<section class="panel rt-now is-done" data-testid="rt-done"><span class="rt-now-ico">${ic("circle-check-big")}</span>
    <div class="rt-now-main"><p class="rt-eyebrow">${part ? "Ваша часть проекта закрыта" : "Проект завершён"}</p><h3>${part ? (one ? "Этап принят" : "Все ваши этапы приняты") : "Объект сдан"}</h3>
      <small>${text}</small>
      ${one ? stagePath(r, last) : ""}
      <p class="rt-label rt-done-label">Что дальше</p>
      <ul class="rt-done-next" data-testid="rt-done-next">${next.join("")}</ul></div></section>`;
}
/* Обзор: план из расчёта и факт по ходу работ. По умолчанию — текущий этап, остальные по кнопке. */
function planFact(s, r) {
  if (!leads(r) || r.state === "done") return "";
  const plan = r.stages.reduce((a, st) => a + stagePlan(r, st), 0) + (r.estimate && r.scope === "whole" ? condSum(r.estimate, r.estimate) : 0), fact = routeFact(r), cur = currentStage(r), open = !!s?.pfOpen, share = plan ? Math.min(100, Math.round((fact / plan) * 100)) : 0;
  const rows = open ? r.stages : r.stages.filter((st) => st === cur);
  const row = (st) => { const meta = stageById(st.id), p = stagePlan(r, st), f = stageFact(st), over = p && f > p;
    return `<div class="rt-pf-row${st === cur ? " is-cur" : ""}${over ? " is-over" : ""}" data-testid="rt-pf-row" data-rt-stage="${st.id}"><span class="rt-ico">${ic(meta.icon)}</span><span class="rt-pf-name"><strong>${meta.name}</strong><small>${st === cur && st.status === "active" ? "сейчас в работе" : st === cur && st.status === "todo" ? "ближайший этап" : STAGE_STATUS[st.status][0].toLowerCase()}</small></span><span class="rt-pf-num"><small>План${planByHand(r, st) && p ? " · внесён вручную" : ""}</small>${planCell(r, st, st.status === "done")}</span><span class="rt-pf-num is-fact"><small>${over ? `Факт · выше плана на ${rub(f - p)}` : "Факт"}</small><b>${f ? rub(f) : "—"}</b></span>${st.status === "done" ? btn("Открыть", `stage:${st.id}:expenses`, "rt-btn-sm", 'data-testid="rt-pf-open"') : btn(`${ic("plus")} Внести факт`, `fact-add:${st.id}`, "rt-btn-sm", 'data-testid="rt-pf-add"')}</div>`; };
  return `<section class="panel stack rt-pf" data-testid="rt-planfact"><div class="rt-pf-head"><div><h3>План и факт</h3><small>${r.stages.some((st) => planByHand(r, st)) ? "План — из вашего расчёта; где расчёта нет, внесите сумму сами." : "План — из вашего расчёта."} Факт вносите по ходу работ: что купили или оплатили и сумму.</small></div><div class="rt-pf-sum"><span><small>План</small><b data-testid="rt-pf-plan">${rub(plan)}</b></span><span><small>Факт</small><b data-testid="rt-pf-fact">${rub(fact)}</b></span></div></div>
    <div class="rt-bar rt-bar--thin" role="img" aria-label="Факт: ${share} % плана"><span style="width:${share}%"></span></div>
    <div class="rt-pf-rows">${rows.map(row).join("")}</div>
    ${r.stages.length > 1 ? `<button type="button" class="rt-addline rt-pf-more" data-rt-action="pf-open" data-testid="rt-pf-more" aria-expanded="${open}">${ic(open ? "chevron-up" : "chevron-down")} ${open ? "Только текущий этап" : `Все этапы · ${r.stages.length}`}</button>` : ""}</section>`;
}
function tabOverview(s, r) {
  const acts = routeActions(r).filter((a) => !a.text.startsWith("Ваша задача")), total = routeTotal(r), plan = routePlan(r), accepted = r.calcs.filter((c) => c.status === "accepted").reduce((a, c) => a + calcSum(c), 0);
  const done = r.state === "done";
  const miles = routeMiles(r), got = miles.filter((m) => m[2]).length, pct = (a, b) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);
  const statBar = (label, value, noteText, share) => `<div class="rt-stat">${`<small>${label}</small><strong>${value}</strong>`}${noteText ? `<span>${noteText}</span>` : ""}${share != null ? `<div class="rt-bar rt-bar--thin" role="img" aria-label="${share}%"><span style="width:${share}%"></span></div>` : ""}</div>`;
  return `${routeNow(r)}
  <section class="panel stack rt-map" data-testid="rt-map"><div class="row between"><h3>Проект: от старта до финиша</h3><small>${r.scope === "part" ? "Выделена ваша часть" : `Принято ${r.stages.filter((x) => x.status === "done").length} из ${r.stages.length} ${plural(r.stages.length, "этапа", "этапов", "этапов")}`}</small></div>${routeLine(r)}
    ${done ? "" : routeLegend(r)}
    ${r.scope === "part" ? note(leads(r) ? "Вы видите свою часть и работу исполнителей, которых добавили сами. Остальные этапы ведут другие специалисты, их данные вам не показываются." : "В этом проекте вы видите только свою часть. Остальные этапы ведут другие специалисты, их данные вам не показываются.", "lock") : ""}
    <div class="rt-miles-head"><p class="rt-label">Вехи проекта</p><small>${got} из ${miles.length}</small></div>
    <ul class="rt-miles" data-testid="rt-miles">${miles.map(([icon, label, ok]) => `<li class="rt-mile${ok ? " is-got" : ""}"><span>${ic(ok ? icon : "lock")}</span>${label}</li>`).join("")}</ul></section>
  ${acts.length ? `<section class="panel stack rt-actions" data-testid="rt-actions"><div class="row between"><h3>Нужно действие</h3><span class="rt-count">${acts.length}</span></div>${acts.map((a) => `<div class="rt-action">${ic("bell")}<span>${esc(a.text)}</span>${btn(a.cta, a.act, "rt-btn-sm")}</div>`).join("")}</section>` : ""}
  ${planFact(s, r)}
  <div class="rt-stats">${!leads(r) ? `${stat("Мой расчёт", total ? rub(total) : "—", "по моей части")}${stat("Назначено мне", r.myPay?.sum ? rub(r.myPay.sum) : "—", r.myPay?.sum ? `внёс ${esc(r.lead)}` : "сумму вносит ведущий")}${stat("Мои расходы", rub(routeSpent(r)))}` : `${statBar(planName(r), plan ? rub(plan) : "—", accepted ? `согласовано ${rub(accepted)}` : total ? "ещё не согласована" : r.offer?.status === "agreed" ? "согласован с заказчиком" : plan ? "ещё не согласован с заказчиком" : "расчёта пока нет", total ? pct(accepted, total) : null)}${statBar("Получено от заказчика", rub(r.received), plan ? `${pct(r.received, plan)} % ${total ? "сметы" : "плана"}` : "", plan ? pct(r.received, plan) : null)}${statBar("Расходы", rub(routeSpent(r)), r.received ? `${pct(routeSpent(r), r.received)} % от полученного` : "", r.received ? pct(routeSpent(r), r.received) : null)}`}${leads(r) && r.scope === "whole" ? statBar("Фонд оплаты мастерам", rub(routeFund(r)), `выплачено ${rub(routeFundPaid(r))}`, routeFund(r) ? pct(routeFundPaid(r), routeFund(r)) : null) : ""}</div>
  ${!done ? `<div class="row">${!leads(r) ? "" : r.customer ? btn(`${ic("share-2")} Ссылка для заказчика`, "share") : btn(`${ic("user-plus")} Добавить заказчика`, `cust-add:${r.id}`, "primary")}${btn(`${ic("calculator")} Добавить расчёт`, "calc-add")}${leads(r) ? btn(`${ic("user-plus")} Поручить этап`, "assign") : ""}</div>` : ""}
  ${r.customer?.ownRoute ? note(`Ваши этапы добавлены в маршрут ремонта заказчика «${esc(r.customer.ownRoute)}» на remcard.ru. Этап сохраняется и у заказчика, и у вас.`, "link") : ""}`;
}
function stageCard(r, st) {
  const meta = stageById(st.id), p = stageProgress(st), [l, tone] = stageStatus(r, st);
  const who = stageWho(r, st);
  const shared = sharedRoute(r);
  return `<article class="rt-stage${foreign(r, st) ? " is-team" : ""}${shared ? ` is-own-${own(r, st)}` : ""}" data-testid="rt-stage-${st.id}"><button type="button" class="rt-card-open" data-rt-action="stage:${st.id}" aria-label="Открыть этап ${meta.name}"></button>
    <div class="rt-stage-head"><span class="rt-ico">${ic(meta.icon)}</span><div><h3>${meta.name}</h3><small>${workNames(st).join(" · ")}</small></div>${pill(l, tone)}</div>
    <div class="rt-stage-meta"><span>${ic("list-checks")}${st.tasks.filter((t) => t.done).length} из ${st.tasks.length} ${plural(st.tasks.length, "задачи", "задач", "задач")}</span>${shared ? ownTag(r, st, "rt-stage-own") : `<span>${ic("users-round")}${who.map(esc).join(", ")}</span>`}${st.start ? `<span>${ic("calendar")}${esc(st.start)} — ${esc(st.finish)}</span>` : ""}${pauseNow(st) ? `<span>${ic("hourglass")}${pauseNow(st)}</span>` : ""}</div>
    ${st.status === "todo" ? "" : bar(p)}
  </article>`;
}
function tabStages(s, r) {
  return `<div class="rt-toolbar"><p class="muted">Мои этапы — часть проекта, за которую отвечаете вы. Внутри этапа видно, кто делает каждую работу.</p>${r.state !== "done" ? btn(`${ic("pencil")} Изменить мои этапы`, "demo:Откроется тот же выбор этапов и работ, что при создании проекта.") : ""}</div>
  ${(() => { const other = r.stages.filter((st) => foreign(r, st)), mix = r.stages.filter((st) => !foreign(r, st) && own(r, st) === "mix"), mine = r.stages.filter((st) => !foreign(r, st) && own(r, st) !== "mix"), list = (a) => `<div class="rt-stagelist">${a.map((st) => stageCard(r, st)).join("")}</div>`;
    const head = (k, n, tid) => `<h3 class="rt-list-h" data-testid="${tid}">${ownSwatch(k, teamIcon(r))}${OWN_RU[k]} · ${n}</h3>`;
    return other.length || mix.length ? `${mine.length ? `${head("me", mine.length, "rt-stages-mine")}${list(mine)}` : ""}${mix.length ? `${head("mix", mix.length, "rt-stages-mix")}${list(mix)}` : ""}${!other.length ? "" : `${head("team", other.length, "rt-stages-team")}<p class="rt-list-sub">${r.editTeam ? "Эти этапы вы поручили. Вы можете их менять; о каждом изменении исполнитель получит уведомление." : "Эти этапы вы поручили. Они открываются только для просмотра."}</p>${list(other)}`}` : list(r.stages); })()}`;
}
function calcRow(c) {
  const [l, tone] = CALC_STATUS[c.status];
  return `<div class="rt-row rt-calcrow" data-testid="rt-calc-${c.id}"><div class="rt-row-main"><button type="button" class="rt-link" data-rt-action="calc:${c.id}">${esc(calcTitle(c))}</button><small>${stageById(c.stage).name} · ${c.door === "calc" ? "Калькулятор дверей" : c.door === "linked" ? "Заказ монтажника" : SOURCE[c.source]} · версия ${c.version}</small></div>
    <strong class="rt-sum">${rub(calcSum(c))}</strong>${pill(l, tone)}${showToggle(c.show, `calc-show:${c.id}`)}</div>`;
}
function tabCalcs(s, r) {
  const total = routeTotal(r), mat = r.calcs.reduce((a, c) => a + calcSum(c, "m"), 0);
  const drafts = r.calcs.filter((c) => c.status === "draft" && c.show).length;
  return `${estPanel(r, s)}<div class="rt-toolbar">${btn(`${ic("plus")} Добавить расчёт`, "calc-add", "primary", 'data-testid="rt-calc-add"')}<p class="muted">${leads(r) ? "Расчёт привязан к этапу. Из расчётов складывается смета для заказчика." : `Расчёт привязан к этапу. ${leadNom(r)} включает ваши расчёты в общую смету.`}</p></div>
  <section class="panel stack">${r.calcs.length ? r.calcs.map(calcRow).join("") : `<p class="muted">${r.estimate ? "План по этапам уже взят из расчёта всего ремонта. Расчёт по отдельной работе добавляйте, когда нужно уточнить этап." : "Расчётов по работам пока нет. Выберите калькулятор или внесите смету вручную."}</p>`}</section>
  ${r.calcs.length ? `<section class="panel stack rt-total"><h3>${leads(r) ? "Смета по проекту" : "Смета по моей части"}</h3><div class="rt-totals"><div><small>Материалы</small><strong>${rub(mat)}</strong></div><div><small>Работы</small><strong>${rub(total - mat)}</strong></div><div class="is-main"><small>Итого</small><strong>${rub(total)}</strong></div></div>
    <div class="row">${btn(`${ic("send")} ${leads(r) ? "Отправить смету заказчику" : `Передать смету ${leadDat(r)}`}`, "send-estimate", "primary")}${btn(`${ic("file-text")} Скачать PDF`, "demo:Смета сохранится в PDF с вашим именем и контактами из профиля.")}</div>
    <small>${!leads(r) ? `${leadNom(r)} получит ваши расчёты, включит их в общую смету и согласует её с заказчиком. Каждая передача сохраняется как версия.</small></section>` : `Заказчик увидит только расчёты с отметкой «Показать заказчику»${drafts ? `. Черновиков с отметкой: ${drafts} — они отправятся вместе со сметой` : ""}. Он может согласовать смету или попросить правки; каждая отправка сохраняется как версия.</small></section>`}` : ""}
  ${note("Калькулятор даёт ориентир. Если вы считаете иначе, включите в расчёте «Свой расчёт»: поправьте объёмы и цены или замените расчёт целиком.")}`;
}
function tabTeam(s, r) {
  const c = r.customer;
  const cust = c ? `<div class="rt-people">${c.members.map((m) => `<div class="rt-person"><span class="rt-ava">${esc(m.name.replace(/[«»"]/g, "").split(" ").filter((x) => !/^(ООО|ИП)$/.test(x)).map((x) => x[0]).slice(0, 2).join(""))}</span><div><strong>${esc(m.name)}</strong><small>${m.main ? "Главный заказчик: принимает сметы и этапы" : "Участник: видит проект"} · ${esc(m.access)}</small></div></div>`).join("")}</div>
    ${leads(r) ? `<div class="row">${btn(`${ic("user-plus")} Добавить участника`, "demo:Участник получит ссылку и увидит проект. Принимать сметы и этапы он сможет, если главный заказчик даст такое право.")}${btn(`${ic("share-2")} Ссылка для заказчика`, "share")}</div>` : ""}` : `<p class="muted">Заказчик пока не добавлен.</p><div>${btn(`${ic("user-plus")} Добавить заказчика`, `cust-add:${r.id}`, "primary")}</div>`;
  const can = (v) => (v ? pill("Да", "good") : pill("Нет", ""));
  const rights = [["Архивировать, удалить, восстановить проект", 1, 0, 0], ["Скачать «Для заказчика»", 1, r.allowDl ? 1 : 0, 0], ["Скачать «Полную» версию", 1, 0, 0], ["Видеть журнал действий", 1, 0, 0], ["Видеть работу исполнителей, которых добавил", r.hideTeam ? 0 : 1, 0, 0], ["Менять этапы, порученные исполнителям", r.editTeam && !r.hideTeam ? 1 : 0, 1, 0]];
  const journal = [...(r.log || []), { who: leads(r) ? ME : r.lead, text: "Создал проект", at: esc(r.start) }];
  const execs = leads(r)
    ? [{ name: "Игорь Волков (вы)", role: r.scope === "whole" ? "Прораб" : "Исполнитель", part: r.scope === "whole" ? "Весь проект" : r.role.replace("Моя часть: ", ""), access: "Ведёт проект", me: true }, ...r.team]
    : [{ name: `${r.lead}`, role: r.leadRole || "", part: "Ведёт проект, поручил вам часть", access: "В RemCard" }, { name: "Игорь Волков (вы)", role: "Электрик", part: r.role.replace("Моя часть: ", ""), access: "В RemCard", me: true }];
  const extra = leads(r) ? `<section class="panel stack" data-testid="rt-rights"><div class="row between"><h3>Права на проект</h3></div><div class="rt-rights"><div class="rt-rights-h"><span></span><b>Ведущий</b><b>Исполнитель</b><b>Заказчик</b></div>${rights.map(([n, a, b, c]) => `<div class="rt-rights-r"><span>${n}</span>${can(a)}${can(b)}${can(c)}</div>`).join("")}</div><div class="rt-row" data-testid="rt-dl-allow"><div class="rt-row-main"><strong>Исполнителям можно скачивать проект</strong><small>${r.allowDl ? "Разрешено: версия «Для заказчика» по их части. Отключить можно в любой момент." : "Запрещено: кнопка «Скачать проект» у исполнителей скрыта."}</small></div>${pill(r.allowDl ? "Разрешено" : "Запрещено", r.allowDl ? "good" : "")}${btn(r.allowDl ? "Запретить" : "Разрешить", `dl-allow:${r.id}`, "rt-btn-sm")}</div><div class="rt-row" data-testid="rt-team-view"><div class="rt-row-main"><strong>Вы видите работу исполнителей</strong><small>${r.hideTeam ? "Отключено: в порученных этапах видно только, кто делает и сколько выполнено." : "Включено: вы создали проект и открываете этапы тех, кого добавили, — задачи, фото, покупки и расходы."}</small></div>${pill(r.hideTeam ? "Отключено" : "Включено", r.hideTeam ? "" : "good")}${btn(r.hideTeam ? "Включить" : "Отключить", `team-view:${r.id}`, "rt-btn-sm", 'data-testid="rt-team-view-toggle"')}</div>${r.hideTeam ? "" : `<div class="rt-row" data-testid="rt-team-edit"><div class="rt-row-main"><strong>Вы можете менять этапы исполнителей</strong><small>${r.editTeam ? "Включено: вы меняете порученные этапы. О каждом изменении исполнитель получает уведомление." : "Выключено: порученные этапы открываются только для просмотра, случайно ничего не изменить."}</small></div>${pill(r.editTeam ? "Включено" : "Выключено", r.editTeam ? "good" : "")}${btn(r.editTeam ? "Выключить" : "Включить", `team-edit:${r.id}`, "rt-btn-sm", 'data-testid="rt-team-edit-toggle"')}</div>`}${note("Архивирует, удаляет и выгружает полную версию только ведущий проекта. Скачивание версии «Для заказчика» исполнителям разрешает и отзывает он же.")}</section>
  <section class="panel stack" data-testid="rt-journal"><div class="row between"><h3>Журнал действий</h3>${pill(`Записей: ${journal.length}`)}</div>${journal.map((j) => `<div class="rt-row"><div class="rt-row-main"><strong>${esc(j.text)}</strong><small>${esc(j.who)}</small></div><small>${j.at}</small></div>`).join("")}${note("Журнал хранится вместе с проектом и не редактируется. Видит только ведущий.")}</section>` : "";
  return `${!leads(r) && !mySees(r).cust ? `<section class="panel stack" data-testid="rt-cust-closed"><h3>Заказчик</h3><p class="muted">Данные заказчика ведущий вам не открыл.</p></section>` : `<section class="panel stack"><div class="row between"><h3>Заказчик</h3>${c ? pill(custKind(c)) : ""}</div>${cust}
    ${c && c.kind !== "person" ? note("Сторона заказчика одна. Доступ к проекту есть у всех её участников: они видят смету, ход работ и то, что отмечено «Показать заказчику».") : ""}</section>`}
  <section class="panel stack"><div class="row between"><h3>Исполнители и нагрузка</h3>${leads(r) && r.state !== "done" ? btn(`${ic("user-plus")} Поручить этап`, "assign", "primary rt-btn-sm", 'data-testid="rt-assign"') : ""}</div>
    ${execs.map((m, n) => { const items = m.me ? itemsOf([r], ME) : leads(r) ? itemsOf([r], m.name) : [];
      return `<div class="rt-row rt-exec" data-testid="rt-exec"><div class="rt-row-main"><strong>${esc(m.name)}</strong><small>${esc(m.role)}${m.role ? " · " : ""}${esc(m.part)}</small>${leads(r) && !m.me ? `<small data-testid="rt-exec-sees">${seesText(seesOf(m))}</small>` : ""}</div>${pill(m.access, /В RemCard|Ведёт/.test(m.access) ? "good" : "")}${leads(r) && !m.me && /ссылк/i.test(m.access) ? `<button type="button" class="btn rt-btn-sm" data-rt-action="worker-link:${n - 1}" data-testid="rt-worker-link">${ic("link")} Ссылка мастеру</button>` : ""}${leads(r) && !m.me ? `<button type="button" class="btn rt-btn-sm" data-rt-action="reassign:${n - 1}">Сменить</button><button type="button" class="btn rt-btn-sm" data-rt-action="sees:${n - 1}" data-testid="rt-exec-sees-btn">Доступ</button>` : ""}${items.length ? `<div class="rt-exec-load" data-testid="rt-exec-load">${loadBar(loadOf(items))}<div class="rt-exec-stages">${items.map(({ st }) => `<button type="button" class="rt-exec-stage is-${busy(st) ? "active" : st.status}" data-rt-action="goto:${r.id}:${st.id}">${ic(stageById(st.id).icon)}<span>${stageById(st.id).name}</span><small>${esc(stageStatus(r, st)[0])}</small></button>`).join("")}${leads(r) && !m.me ? `<button type="button" class="linkbtn rt-exec-all" data-rt-action="person:${esc(m.name)}" data-testid="rt-exec-all">Во всех проектах</button>` : ""}</div></div>` : ""}</div>`; }).join("")}
    ${note(leads(r) ? "Каждый исполнитель видит свою часть проекта и адрес объекта. Что ещё ему открыть, решаете вы — кнопка «Доступ». Если сменить ответственного, этап увидит новый исполнитель, а прежний перестанет его видеть. Уже сделанное и начисленное в фонде оплаты остаётся в учёте." : `Что вам открыто в проекте, решает ведущий — ${esc(r.lead)}. Другие исполнители и их суммы вам не показываются.`, "lock")}</section>
  ${extra}
  <section class="panel stack" data-testid="rt-know-panel"><div class="row between"><h3>Подсказки и рекомендации</h3>${pill(knowRu(knowOf(r)))}</div>
    ${leads(r) ? `${knowPicker(knowOf(r), "team")}${note("Вы создали проект и решаете, что видит команда в подэтапах этапов. Ваши подсказки исполнителям показываются всегда. Выбор действует только в этом проекте.", "message-square-text")}` : note(`Источники выбрал ведущий проекта — ${esc(r.lead)}. В подэтапах этапа вы видите его указания${knowHas(knowOf(r), "peers") ? ", «Опыт специалистов»" : ""}${knowHas(knowOf(r), "remcard") ? " и подсказки RemCard" : ""}.`, "message-square-text")}</section>`;
}
function tabMoney(s, r) {
  const total = routeTotal(r), spent = routeSpent(r), fund = routeFund(r), paid = routeFundPaid(r);
  const ops = r.stages.flatMap((st) => st.expenses.map((e) => ({ ...e, st })));
  const funds = r.stages.flatMap((st) => st.fund.map((f) => ({ f, st })));
  const lead = leads(r) && r.scope === "whole";
  if (!leads(r)) { const mp = r.myPay || { sum: 0, paid: 0 }; const open = mySees(r).sum;
    return `<div class="rt-stats">${stat("Мой расчёт", total ? rub(total) : "—", "по моей части")}${open ? `${stat("Назначено мне", mp.sum ? rub(mp.sum) : "—", mp.sum ? `внёс ${esc(r.lead)}` : "сумму вносит ведущий")}${stat("Получено мной", rub(mp.paid), mp.sum ? `осталось ${rub(Math.max(0, mp.sum - mp.paid))}` : "")}` : ""}${stat("Мои расходы", rub(spent))}</div>
  ${!open ? `<section class="panel stack" data-testid="rt-pay-closed"><h3>Моя оплата</h3><p class="muted">Сумму за работу ведущий вам не открыл.</p></section>` : `<section class="panel stack"><h3>Моя оплата</h3><div class="rt-row"><div class="rt-row-main"><strong>${stageById(r.stages[0].id).name} · ${esc(workNames(r.stages[0]).join(", "))}</strong><small>Сумму назначил ${esc(r.lead)}${r.leadRole ? `, ${esc(r.leadRole)}` : ""}</small></div><strong class="rt-sum">${mp.sum ? rub(mp.sum) : "—"}</strong>${pill(mp.paid >= mp.sum && mp.sum ? "Выплачено" : mp.paid ? "Выплачено частично" : "Не выплачено", mp.paid ? "good" : "")}</div>
    <small>Вы видите только свою строку фонда оплаты. Суммы других исполнителей, общая смета и оплаты заказчика вам не показываются.</small></section>`}
  <section class="panel stack"><h3>Мои расходы</h3>${ops.length ? ops.map((e) => `<div class="rt-row"><div class="rt-row-main"><strong>${esc(e.title)}</strong><small>${stageById(e.st.id).name} · ${esc(e.date)}${e.bill ? " · чек приложен" : ""}</small></div><strong class="rt-sum">${rub(e.sum)}</strong></div>`).join("") : '<p class="muted">Расходы вносятся внутри этапа.</p>'}<small>Ваши расходы видит ${esc(r.lead)}. Что показать заказчику, решает он.</small></section>
  ${note("RemCard не принимает и не переводит деньги. Здесь только учёт: что назначено, что выплачено и что потрачено.")}`; }
  return `<div class="rt-stats">${stat(planName(r), routePlan(r) ? rub(routePlan(r)) : "—")}${stat("Получено от заказчика", rub(r.received), routePlan(r) ? `осталось ${rub(Math.max(0, routePlan(r) - r.received))}` : "")}${stat("Расходы", rub(spent))}${lead ? stat("Фонд оплаты мастерам", rub(fund), `выплачено ${rub(paid)}`) : ""}</div>
  <section class="panel stack"><div class="row between"><h3>Оплаты заказчика</h3>${r.state !== "done" ? btn(`${ic("plus")} Отметить оплату`, "demo:Вы вносите сумму и дату, заказчик видит запись у себя. RemCard деньги не проводит.", "rt-btn-sm") : ""}</div>
    ${r.received ? `<div class="rt-row"><div class="rt-row-main"><strong>Аванс по смете</strong><small>${esc(r.start)} · отметили вы, заказчик подтвердил</small></div><strong class="rt-sum">${rub(r.received)}</strong>${pill("Видит заказчик", "good")}</div>` : '<p class="muted">Оплат пока нет.</p>'}</section>
  <section class="panel stack"><h3>Расходы и материалы</h3>
    ${ops.length ? ops.map((e) => `<div class="rt-row"><div class="rt-row-main"><strong>${esc(e.title)}</strong><small>${stageById(e.st.id).name} · ${esc(e.date)} · внёс: ${esc(e.who === ME ? "вы" : e.who)}${e.bill ? " · чек приложен" : ""}</small></div><strong class="rt-sum">${rub(e.sum)}</strong>${showToggle(e.show, `exp-show:${e.st.id}:${e.id}`)}</div>`).join("") : '<p class="muted">Расходы вносятся внутри этапа.</p>'}
    <small>Заказчик видит только расходы с отметкой «Показать заказчику». Остальное остаётся вашим внутренним учётом.</small></section>
  ${lead ? `<section class="panel stack" data-testid="rt-fund"><h3>Фонд оплаты мастерам</h3><p class="muted">Вы сами вносите сумму по каждому типу работ и каждому ответственному. Формулы нет. Заказчик фонд не видит, мастер видит только свою строку.</p>
    ${funds.length ? `<div class="rt-fund">${fundHead()}${funds.map(({ f, st }) => fundRow(f, st, true)).join("")}<div class="rt-fund-row is-total"><span>Итого</span><span></span><strong>${rub(fund)}</strong><strong>${rub(paid)}</strong><strong>${rub(fund - paid)}</strong></div></div>` : '<p class="muted">Фонд пока пуст. Строки добавляются внутри этапа.</p>'}</section>` : ""}
  ${note("RemCard не принимает и не переводит деньги. Здесь только учёт: что согласовано, что оплачено и что потрачено.")}`;
}
const fundHead = () => `<div class="rt-fund-row is-head"><span>Тип работ</span><span>Ответственный</span><span>Сумма</span><span>Выплачено</span><span>Остаток</span></div>`;
const fundRow = (f, st, withStage) => `<div class="rt-fund-row"><span data-l="Тип работ"><strong>${esc(f.work)}</strong>${withStage ? `<small>${stageById(st.id).name}</small>` : ""}</span><span data-l="Ответственный">${esc(f.who)}</span>
  <span data-l="Сумма"><input class="rt-num" inputmode="numeric" value="${f.sum}" data-rt-fund="${st.id}:${f.id}:sum" aria-label="Сумма, ${esc(f.work)}"></span><span data-l="Выплачено"><input class="rt-num" inputmode="numeric" value="${f.paid}" data-rt-fund="${st.id}:${f.id}:paid" aria-label="Выплачено, ${esc(f.work)}"></span><span data-l="Остаток"><strong>${rub((+f.sum || 0) - (+f.paid || 0))}</strong></span></div>`;
function tabFiles(s, r) {
  const photos = r.stages.flatMap((st) => st.photos.map((p) => ({ ...p, st })));
  return `<section class="panel stack"><div class="row between"><h3>Документы</h3>${r.state !== "done" ? btn(`${ic("plus")} Добавить файл`, "demo:Файл загрузится в проект. Заказчик увидит его, если отметить «Показать заказчику».", "rt-btn-sm") : ""}</div>
    ${r.files.length ? r.files.map((f, n) => `<div class="rt-row"><div class="rt-row-main"><strong>${ic("file-text")} ${esc(f.name)}</strong><small>${esc(f.kind)} · ${esc(f.date)}</small></div>${showToggle(f.show, `file-show:${n}`)}</div>`).join("") : '<p class="muted">Файлов пока нет: договор, планировка, акты.</p>'}</section>
  <section class="panel stack"><h3>Фото по этапам</h3>${photos.length ? `<div class="rt-photos">${photos.map((p) => `<figure class="rt-photo"><div>${ic("image")}</div><figcaption>${esc(p.title)}<small>${stageById(p.st.id).name}${p.show ? " · видит заказчик" : ""}</small></figcaption></figure>`).join("")}</div>` : '<p class="muted">Фото добавляются внутри этапа: до, в процессе и после.</p>'}</section>`;
}
function renderRoute(s) {
  const r = routeOf(s);
  if (!r) { s.view = "list"; return renderList(s); }
  if (s.tab === "buy" && r.state === "done") s.tab = "overview";
  const body = { overview: tabOverview, stages: tabStages, calcs: tabCalcs, buy: tabBuy, team: tabTeam, money: tabMoney, files: tabFiles }[s.tab](s, r);
  return `${routeHead(s, r)}<div class="stack rt-tabbody" data-testid="rt-tab-body-${s.tab}">${body}</div>`;
}

/* «Что дальше»: после последней задачи этап не обрывается — видно три шага до следующего этапа и одно главное действие. */
function stageNext(r, st, compact = false) {
  const left = st.tasks.filter((t) => !t.done).length, mine = r.lead === ME, to = mine ? "заказчику" : leadDat(r), who = mine ? "Заказчик" : leadNom(r);
  const i = r.stages.indexOf(st), nx = r.stages.slice(i + 1).find((x) => x.status !== "done") || r.stages.find((x) => x !== st && x.status !== "done");
  const nxName = nx ? stageById(nx.id).name : "", shown = st.photos.filter((p) => p.show).length, hid = st.photos.filter((p) => p.cat === "hidden").length, needHid = st.tasks.some((t) => t.step);
  const pauses = stageTimers(st).filter((x) => !x.over);
  const goNext = nx ? btn(`${ic("arrow-right")} ${nx.status === "todo" ? "Перейти к этапу" : "Открыть этап"} «${nxName}»`, `stage:${nx.id}`, st.status === "active" ? "" : "primary", 'data-testid="rt-next-stage"') : btn(`${ic("arrow-right")} К проекту`, "route", "primary", 'data-testid="rt-next-route"');
  if (st.status === "active" && !left) {
    const submit = btn(`${ic("flag")} Сдать ${to}`, "stage-submit", "primary", `data-testid="${compact ? "rt-next-submit-bottom" : "rt-stage-submit"}"`);
    if (compact) return `<div class="rt-next rt-next--line" data-testid="rt-next-bottom">${ic("circle-check")}<span><strong>Все задачи выполнены.</strong> Дальше — сдать этап ${to}${nx ? `, затем этап «${nxName}»` : ""}.</span>${submit}</div>`;
    const okPh = shown && (!needHid || hid);
    return `<div class="rt-next" data-testid="rt-next"><p class="rt-next-title">${ic("circle-check")}<strong>Все задачи выполнены. Что дальше</strong></p>
      <ol class="rt-next-steps">
        <li class="${okPh ? "is-ok" : "is-warn"}"><b>Проверьте, что увидит ${mine ? "заказчик" : leadNom(r).toLowerCase()}</b><small>${shown ? `Фото для заказчика: ${shown}` : "Нет фото, которые видит заказчик"}${needHid ? ` · ${hid ? `скрытые работы: ${hid}` : "нет фото скрытых работ"}` : ""}${pauses.length ? ` · идёт пауза до ${dm(pauses[0].end)}` : ""}. <button type="button" class="linkbtn" data-rt-action="stage-tab:photos" data-testid="rt-next-photos">${okPh ? "Открыть фото" : "Добавить фото"}</button></small></li>
      </ol>
      <p class="rt-next-text">${who} получит уведомление и ${mine ? "примет этап или вернёт его с замечаниями" : "проверит вашу часть и сдаст этап заказчику"}. ${nx ? `Этап «${nxName}» можно начать уже сейчас, не дожидаясь ответа.` : `После приёмки ${mine ? "проект будет сдан" : "ваша часть проекта закрыта"}, итог по деньгам и файлам останется в проекте.`}</p>
      <div class="row rt-next-cta">${submit}${nx ? goNext : ""}</div></div>`;
  }
  if (compact) { const go2 = nx ? goNext.replace('data-testid="rt-next-stage"', 'data-testid="rt-next-stage-bottom"') : "";
    return st.status === "review" ? `<div class="rt-next rt-next--line" data-testid="rt-next-bottom">${ic("clock")}<span><strong>Этап сдан ${to}.</strong> ${nx ? `Пока ждёте ответа — этап «${nxName}».` : "Ответ придёт уведомлением."}</span>${go2}</div>`
      : st.status === "done" ? `<div class="rt-next rt-next--line" data-testid="rt-next-bottom">${ic("circle-check")}<span><strong>Этап принят.</strong> ${nx ? `Дальше — этап «${nxName}».` : "Ваша часть проекта закрыта."}</span>${go2 || goNext.replace('data-testid="rt-next-route"', 'data-testid="rt-next-route-bottom"')}</div>` : ""; }
  if (st.status === "review") return `<div class="rt-next" data-testid="rt-next"><p class="rt-next-title">${ic("clock")}<strong>Этап на приёмке. Что дальше</strong></p>
      <p class="rt-next-text">Этап сдан ${to}. Ответ придёт уведомлением: этап примут или вернут с замечаниями. ${nx ? `Пока ждёте, можно перейти к этапу «${nxName}»: приёмка идёт параллельно.` : "Больше этапов в вашей части нет."}</p>
      <div class="row rt-next-cta">${nx ? goNext : ""}${btn("Отозвать со сдачи", "stage-recall", "", 'data-testid="rt-stage-recall"')}<button type="button" class="linkbtn" data-rt-action="stage-accept-demo" data-testid="rt-accept-demo">В макете: показать, что этап принят</button></div></div>`;
  if (st.status === "done") return `<div class="rt-next is-done" data-testid="rt-next"><p class="rt-next-title">${ic("circle-check")}<strong>Этап принят${nx ? `. Дальше — этап «${nxName}»` : ". Ваша часть проекта закрыта"}</strong></p><div class="row rt-next-cta">${goNext}</div></div>`;
  return "";
}

/* ───────── Этап ───────── */
/* ───────── Двери в проекте (стр. 175, блок 5 сервиса установки) ─────────
   В этапе с работой «Двери» ведущий проекта видит одну карточку «Установка дверей»:
   расчёт из калькулятора дверей (товары — в материалы сметы, услуги — в работы), исполнитель
   (я сам, мастер из команды, партнёр-установщик) либо заказ монтажника, принятый в проект.
   Вид исполнителя и подписи — те же классы, что в карточке заказа службы сервиса (partner/orders.css). */
const DJ_PARTNERS = [
  { id: "pz", name: "Павел Жуков", post: "монтажник", color: "#7a5cc8", phone: "+7 918 400 20 20", pay: { v: 2000, u: "door" } },
  { id: "dy", name: "Салон «Двери Юга»", post: "служба сервиса", color: "#2f7d6b", phone: "+7 861 200 30 40", pay: { v: 60, u: "pct" } },
];
const DJ_EX = { wait: ["ждёт ответа", ""], ok: ["принял", "ok"], no: ["отклонил", "warn"] };
const hasDoors = (st) => st.works.includes("doors");
const doorOf = (st) => st.door || (st.door = { calc: null, ex: null, linked: null });
const djTasks = (st) => st.tasks.filter((t) => t.work === "doors");
const djTeamWho = (st) => djTasks(st).map((t) => t.who).find((w) => w && w !== ME) || "";
const djPaySum = (c, p) => (p && p.v ? (p.u === "pct" ? Math.round(((c?.svc || 0) * p.v) / 100) : p.v * (c?.n || 1)) : 0);
const djPayBasis = (c, p) => (p && p.v ? (p.u === "pct" ? `${p.v} % от суммы услуг` : `${rub(p.v)} за проём × ${c?.n || 1}`) : "согласуете с исполнителем");
const djOpen = (n) => `${n} ${plural(n, "проём", "проёма", "проёмов")}`;
const djCust = (r) => (r.customer?.members?.find((m) => m.main) || r.customer?.members?.[0])?.name || r.customer?.title || "";
let djOrg = "specialist";
const djCalcHref = (r, st) => `../door-calc/wizard.html?ctx=lk&${djOrg === "company" ? "as=svc&org=company" : "as=inst"}&mode=both&prj=${encodeURIComponent(st.id)}&client=${encodeURIComponent(djCust(r))}&addr=${encodeURIComponent(r.address || "")}`;
const djPerson = (m, sub) => `<div class="or-person"><span class="or-ava" style="--c:${m.color || "var(--ink)"}">${esc(initials(String(m.name).replace(/[«»"]/g, "")))}</span><span class="or-person-t"><strong>${esc(m.name)}</strong><small>${esc(sub)}</small></span></div>`;
const transfersOf = (s) => s.transfers || (s.transfers = s.routes.some((r) => r.id === "r1" && leads(r)) ? [{ id: "tr1", from: "Павел Жуков", post: "монтажник", color: "#7a5cc8", phone: "+7 918 400 20 20", no: 41, client: "Семён Рогов", addr: "Краснодар, ул. Зиповская, 12, кв. 84", work: "Установка 4 дверей", n: 4, svc: 24000, when: "пн, 15 февраля, 10:00", status: "Замер сделан", photos: 3, pay: "direct", routeId: "r1" }] : []);
const djPayNote = (x) => (x.pay === "foreman"
  ? `Оплата через вас: клиент платит вам, после завершения в кошельке появится запись «Оплата работ исполнителю» на ${rub(x.svc)}.`
  : "Оплачивается отдельно: клиент платит монтажнику напрямую. В деньги проекта заказ не входит.");
function applyDoorCalc(r, st, c) {
  const n = (v) => Math.max(0, Math.round(Number(v) || 0)), d = doorOf(st);
  const m = { n: n(c.n), goods: n(c.goods), svc: n(c.svc), total: n(c.total), work: String(c.work || "").slice(0, 80) };
  if (!m.n || !m.total) return false;
  r.calcs = r.calcs.filter((x) => !(x.door === "calc" && x.stage === st.id));
  const calc = mkCalc({ title: `Двери: ${m.work || djOpen(m.n)}`, work: "doors", stage: st.id, source: "manual", door: "calc", lines: [...(m.goods ? [{ k: "m", name: "Двери, погонаж и фурнитура", unit: "компл.", qty: 1, price: m.goods }] : []), ...(m.svc ? [{ k: "w", name: `Установка и доп. работы · ${djOpen(m.n)}`, unit: "услуга", qty: 1, price: m.svc }] : [])] });
  r.calcs.push(calc); d.calc = { ...m, calcId: calc.id };
  if (d.ex) d.ex.sum = djPaySum(d.calc, d.ex.pay);
  return true;
}
function transferCards(s) {
  const list = transfersOf(s);
  return list.length ? `<div class="rt-dj-in" data-testid="rt-transfers">${list.map((x) => `<section class="panel or-card rt-dj rt-dj--in" data-testid="rt-transfer"><div class="or-card-head"><h3>${ic("share-2")} Вам передают заказ</h3>${pill("ждёт вашего решения", "accent")}</div>
    ${djPerson({ name: x.from, color: x.color }, `партнёр · ${x.post}`)}
    <p class="rt-dj-what"><strong>${esc(x.work)}</strong><span>${esc(x.client)} · ${esc(x.addr)}</span></p>
    <div class="row">${btn("Посмотреть и принять", `dj-in:${x.id}`, "primary", 'data-testid="rt-transfer-open"')}</div></section>`).join("")}</div>` : "";
}
function doorJob(r, st) {
  const d = doorOf(st), c = d.calc, x = d.ex, L = d.linked, locked = st.status === "done";
  const head = (label, tone) => `<div class="or-card-head"><h3>${ic("door-open")} Установка дверей</h3>${pill(label, tone)}</div>`;
  if (L) return `<section class="panel or-card rt-dj" data-testid="rt-door-job" data-door-state="linked">${head("ведёт монтажник", "good")}
    ${djPerson({ name: L.from, color: L.color }, `партнёр · ${L.post} · заказ № ${L.no}`)}
    <dl class="or-dl"><div><dt>Работа</dt><dd>${esc(L.work)}</dd></div><div><dt>Дата</dt><dd>${esc(L.when)}</dd></div><div><dt>Статус заказа</dt><dd>${esc(L.status)}</dd></div><div><dt>Услуги</dt><dd>${rub(L.svc)}</dd></div><div><dt>Фото</dt><dd>${L.photos}</dd></div></dl>
    <p class="or-exnote" data-testid="rt-door-pay">${ic(L.pay === "foreman" ? "wallet" : "info")}<span>${djPayNote(L)}</span></p>
    <div class="row"><a class="btn" href="tel:${esc(L.phone.replace(/[^+\d]/g, ""))}">${ic("phone")} Позвонить</a>${btn("Отвязать от проекта", `dj-unlink:${st.id}`, "", 'data-testid="rt-door-unlink"')}</div>
    <p class="or-hint">${ic("lock")} Монтажник ведёт заказ у себя. Дата, статус и фото обновляются здесь сами. Остальной проект и смету он не видит.</p></section>`;
  if (!c) return `<section class="panel or-card rt-dj" data-testid="rt-door-job" data-door-state="none">${head("нет расчёта", "")}
    <p class="muted">Замер и расчёт делаются в калькуляторе дверей. Клиент и адрес возьмутся из проекта, расчёт попадёт в смету.</p>
    ${locked ? "" : `<div class="row"><a class="btn" href="${djCalcHref(r, st)}" data-testid="rt-door-calc-open">${ic("calculator")} Рассчитать двери</a></div>`}</section>`;
  const team = !x ? djTeamWho(st) : "";
  const exec = x ? (() => { const m = x.link ? { name: x.name, color: "" } : DJ_PARTNERS.find((p) => p.id === x.id), [label, cls] = DJ_EX[x.state];
      return `<div class="rt-dj-exec" data-testid="rt-door-exec" data-exec="partner"><div class="or-card-head">${djPerson(m, x.link ? "приглашён по ссылке" : `партнёр · ${m.post}`)}<span class="pill ${cls}" data-testid="rt-door-ex-state">${x.state === "ok" ? `${ic("check")} ` : ""}${label}</span></div>
        <dl class="or-dl"><div data-testid="rt-door-ex-pay"><dt>Оплата исполнителю<small class="muted">${esc(djPayBasis(c, x.pay))}</small></dt><dd>${x.sum ? rub(x.sum) : "—"}</dd></div><div><dt>Оплату услуг принимает</dt><dd>${x.payer === "inst" ? "исполнитель на месте" : "вы"}</dd></div>${x.date ? `<div><dt>Дата установки</dt><dd>${esc(x.date.split("-").reverse().join("."))}</dd></div>` : ""}</dl>
        ${x.state === "wait" ? `<div class="row">${btn("Напомнить", "dj-remind", "", 'data-testid="rt-door-remind"')}${btn("Отозвать", `dj-cancel:${st.id}`, "", 'data-testid="rt-door-cancel"')}</div><div class="or-terms-demo" role="group" aria-label="Демонстрация ответа исполнителя"><span class="or-eyebrow">Ответ исполнителя · демо</span><div class="row">${btn("Принял", `dj-demo:${st.id}:ok`, "", 'data-testid="rt-door-demo-ok"')}${btn("Отклонил", `dj-demo:${st.id}:no`, "", 'data-testid="rt-door-demo-no"')}</div></div>`
          : `<div class="row">${x.state === "ok" && m.phone ? `<a class="btn" href="tel:${esc(m.phone.replace(/[^+\d]/g, ""))}">${ic("phone")} Позвонить</a>` : ""}${btn(x.state === "no" ? `${ic("user-check")} Поручить другому` : "Сменить", `dj-exec:${st.id}`, "", 'data-testid="rt-door-exec-open"')}</div>`}
        <p class="or-hint">${ic("wallet")} У исполнителя это заказ в разделе «Заказы». После завершения в кошельке появится запись «${x.payer === "inst" ? "Вознаграждение за заказ" : "Оплата работ исполнителю"}».</p></div>`; })()
    : `<div class="rt-dj-exec" data-testid="rt-door-exec" data-exec="${team ? "team" : "me"}"><div class="or-card-head">${team ? djPerson({ name: team }, "моя команда · оплата в фонде оплаты мастерам") : `<span class="rt-dj-me"><strong>Устанавливаю сам</strong><small>Можно поручить мастеру из команды или партнёру-установщику.</small></span>`}${locked ? "" : btn(team ? "Сменить" : "Изменить", `dj-exec:${st.id}`, "", 'data-testid="rt-door-exec-open"')}</div></div>`;
  return `<section class="panel or-card rt-dj" data-testid="rt-door-job" data-door-state="calc">${head("расчёт готов", "good")}
    <dl class="or-dl"><div data-testid="rt-door-sum"><dt>${esc(c.work || djOpen(c.n))}<small class="muted">в смете проекта</small></dt><dd>${rub(c.total)}</dd></div>
      ${c.goods ? `<div class="or-sub"><dt>Товары → материалы</dt><dd>${rub(c.goods)}</dd></div>` : ""}${c.svc ? `<div class="or-sub"><dt>Услуги → работы</dt><dd>${rub(c.svc)}</dd></div>` : ""}</dl>
    <div class="row">${btn("Открыть в смете", `calc:${c.calcId}`, "", 'data-testid="rt-door-calc-view"')}${locked ? "" : `<a class="btn" href="${djCalcHref(r, st)}" data-testid="rt-door-calc-open">${ic("calculator")} Пересчитать</a>`}</div>
    <h4 class="rt-dj-sub">Кто устанавливает</h4>${exec}</section>`;
}
function djExecDialog(r, st) {
  const d = doorOf(st), c = d.calc, x = d.ex, team = djTeamWho(st), cur = x ? "partner" : team ? "team" : "me";
  const opt = (v, t, sub) => `<label class="or-opt or-opt-s"><input type="radio" name="exec" value="${v}" ${cur === v ? "checked" : ""} data-testid="rt-dj-exec-${v}"><span><strong>${t}</strong><small>${sub}</small></span></label>`;
  return `<form class="stack rt-dialog rt-dj-form" data-rt-form="dj-exec:${st.id}" data-testid="rt-dj-form">
    <fieldset class="or-fs"><legend>Исполнитель</legend>${opt("me", "Я сам", "Работа остаётся за вами.")}${opt("team", "Мастер из моей команды", "Оплата — в фонде оплаты мастерам, кошелёк не участвует.")}${opt("partner", "Партнёр-установщик", "У него это будет заказ в разделе «Заказы». Расчёт между вами — в кошельке.")}</fieldset>
    <div class="rt-dj-team stack">${r.team.length ? `<label class="field">Кому<select name="who" data-testid="rt-dj-who">${r.team.map((m) => `<option ${m.name === team ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></label>${r.scope === "whole" ? `<label class="field">Сумма в фонд оплаты, ₽<input name="fund" inputmode="numeric" placeholder="Можно внести позже"></label>` : ""}` : `<p class="muted">В команде проекта пока никого нет. Добавьте мастера на вкладке «Команда».</p>`}</div>
    <div class="rt-dj-partner stack"><fieldset class="or-fs"><legend>Кому</legend><p class="small muted" data-testid="rt-dj-hint">В списке — ваши партнёры, которые устанавливают двери. Найти других: Партнёры → специализация «Двери».</p><div class="rt-dj-list">${DJ_PARTNERS.map((p, n) => `<label class="or-opt or-opt-s"><input type="radio" name="partner" value="${p.id}" ${(x && !x.link ? x.id === p.id : n === 0) ? "checked" : ""} data-testid="rt-dj-partner-${p.id}"><span><strong>${esc(p.name)}</strong><small>${esc(p.post)} · по условиям сотрудничества: ${esc(djPayBasis(c, p.pay))} = ${rub(djPaySum(c, p.pay))}</small></span></label>`).join("")}
      <label class="or-opt or-opt-s"><input type="radio" name="partner" value="__link" ${x?.link ? "checked" : ""} data-testid="rt-dj-partner-link"><span><strong>Установщика нет в RemCard</strong><small>Отправите ссылку. Оплату согласуете, когда он примет приглашение.</small></span></label></div>
      <label class="field rt-dj-linkname">Имя установщика<input name="linkname" maxlength="60" placeholder="Например, Сергей, двери" autocomplete="off"></label></fieldset>
      <fieldset class="or-fs"><legend>Кому клиент платит за услуги</legend><div class="or-chips"><label class="or-chip"><input type="radio" name="payer" value="me" ${x?.payer === "inst" ? "" : "checked"}><span>Мне</span></label><label class="or-chip"><input type="radio" name="payer" value="inst" ${x?.payer === "inst" ? "checked" : ""} data-testid="rt-dj-payer-inst"><span>Исполнителю</span></label></div></fieldset>
      <label class="field">Дата установки<input type="date" name="date" value="${esc(x?.date || "")}"></label>
      <p class="or-hint">${ic("lock")} Исполнитель увидит замер, расчёт услуг, адрес и клиента. Остальной проект и смету он не видит.</p></div>
    <div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="rt-dj-save">Сохранить</button></div></form>`;
}
function djAcceptDialog(s, x) {
  const mine = s.routes.filter((r) => leads(r) && r.state !== "done");
  return `<form class="stack rt-dialog rt-dj-form" data-rt-form="dj-accept:${x.id}" data-testid="rt-dj-accept-form">
    ${djPerson({ name: x.from, color: x.color }, `партнёр · ${x.post} · заказ № ${x.no}`)}
    <dl class="or-dl"><div><dt>Работа</dt><dd>${esc(x.work)}</dd></div><div><dt>Клиент</dt><dd>${esc(x.client)}</dd></div><div><dt>Адрес</dt><dd class="rt-dj-wrap">${esc(x.addr)}</dd></div><div><dt>Дата</dt><dd>${esc(x.when)}</dd></div><div><dt>Услуги</dt><dd>${rub(x.svc)}</dd></div></dl>
    <label class="field">В какой проект<select name="route" data-testid="rt-dj-route">${mine.map((r) => `<option value="${r.id}" ${r.id === x.routeId ? "selected" : ""}>${esc(r.name)}</option>`).join("")}</select>${mine.some((r) => r.id === x.routeId) ? `<small class="rt-dj-match">${ic("check")} Адрес и клиент совпали с этим проектом.</small>` : ""}</label>
    <p class="or-exnote" data-testid="rt-dj-accept-pay">${ic(x.pay === "foreman" ? "wallet" : "info")}<span>${djPayNote(x)} Так выбрал монтажник при передаче.</span></p>
    <p class="or-hint">${ic("info")} Заказ встанет в этап «Оборудование» блоком «Установка дверей». Вы увидите замер, расчёт, дату, статус и фото. Монтажник продолжит вести заказ у себя.</p>
    <div class="rt-dialog-foot"><button type="button" class="btn" data-rt-action="dj-reject:${x.id}" data-testid="rt-dj-reject">Отклонить</button><button type="submit" class="btn primary" data-testid="rt-dj-accept">${ic("check")} Принять</button></div></form>`;
}

function renderStage(s) {
  const r = routeOf(s), st = r?.stages.find((x) => x.id === s.stageId);
  if (!st) { s.view = "route"; return renderRoute(s); }
  const meta = stageById(st.id), p = stageProgress(st), [l, tone] = stageStatus(r, st), lead = leads(r);
  const left = st.tasks.filter((t) => !t.done).length;
  const doneLine = st.tasks.length ? `выполнено ${st.tasks.filter((t) => t.done).length} из ${st.tasks.length}` : "";
  const whoLine = !givenTo(r, st).length ? "" : `${foreign(r, st) ? "" : `<span data-testid="rt-stage-who">${ownTag(r, st, "rt-stage-own")}</span>`}${doneLine ? `<span data-testid="rt-stage-done">${ic("list-checks")}${doneLine[0].toUpperCase()}${doneLine.slice(1)}</span>` : ""}`;
  const headCls = `panel rt-head${sharedRoute(r) ? ` is-own-${own(r, st)}` : ""}`;
  const title = `<div class="rt-head-top"><div class="rt-stage-title"><span class="rt-ico">${ic(meta.icon)}</span><div><h2>${meta.name}</h2><small>${workNames(st).join(" · ")}</small></div></div><div class="rt-head-pills">${pill(l, tone)}</div></div>`;
  if (teamHidden(r, st)) return `${back(r.name, "route")}
  <section class="${headCls}" data-testid="rt-stage-page">${ownBand(r, st)}${title}
    <div class="rt-head-meta">${whoLine}${st.start ? `<span>${ic("calendar")}${esc(st.start)} — ${esc(st.finish)}</span>` : ""}</div>
  </section>`;
  const tabs = [["tasks", `Задачи · ${st.tasks.length}`], ["photos", `Фото · ${st.photos.length}`], ["buy", `Покупки${buyItems(r, st).all.length ? ` · ${buyItems(r, st).all.length}` : ""}`], ["expenses", `Расходы · ${st.expenses.length}`], ["extras", `Доп. работы · ${st.extras.length}`], ...(lead && r.scope === "whole" ? [["fund", "Фонд оплаты"]] : [])];
  if (!tabs.some(([k]) => k === s.stageTab)) s.stageTab = "tasks";
  const vo = viewOnly(r, st);
  /* В режиме просмотра остаётся одно действие ведущего: сдать заказчику этап, в котором исполнитель закрыл все задачи. */
  const cta = vo ? (st.status === "active" && st.tasks.length && !left ? btn(`${ic("flag")} Сдать заказчику`, "stage-submit", "primary", 'data-testid="rt-stage-submit"') : "")
    : st.status === "todo" ? btn(`${ic("play")} Начать этап`, "stage-start", "primary", 'data-testid="rt-stage-start"')
    : st.status === "active" ? btn(`${ic("flag")} Сдать ${r.lead === ME ? "заказчику" : leadDat(r)}`, "stage-submit", left ? "" : "primary", 'data-testid="rt-stage-submit"')
    : "";
  const next = !vo && st.tasks.length ? stageNext(r, st) : "";
  let body = "";
  if (s.stageTab === "tasks") body = stageTasks(s, r, st, lead) + (!vo && st.tasks.length ? stageNext(r, st, true) : "");
  if (s.stageTab === "photos") body = photosTab(st);
  if (s.stageTab === "buy") body = buyTab(s, r, st);
  if (s.stageTab === "expenses") body = `${stagePlan(r, st) || leads(r) ? stagePlanFact(r, st) : ""}${st.expenses.map((e) => `<div class="rt-row"><div class="rt-row-main"><strong>${esc(e.title)}</strong><small>${COST[e.kind === "w" ? "w" : "m"][1]}${e.step ? ` · ${esc(nodeName(e.sub || e.step))}` : ""} · ${esc(e.date)} · внёс: ${esc(e.who === ME ? "вы" : e.who)}${e.bill ? " · чек приложен" : ""}</small></div><strong class="rt-sum">${rub(e.sum)}</strong>${showToggle(e.show, `exp-show:${st.id}:${e.id}`)}</div>`).join("") || '<p class="muted">Расходов пока нет.</p>'}
      ${st.status !== "done" ? `<form class="rt-add rt-add--exp" data-rt-form="expense"><select name="kind" aria-label="Товар или услуга" data-testid="rt-exp-kind"><option value="m">${COST.m[1]}</option><option value="w">${COST.w[1]}</option></select><input name="title" placeholder="Что купили или оплатили" aria-label="Расход"><input name="sum" inputmode="numeric" placeholder="Сумма, ₽" aria-label="Сумма" class="rt-num"><button class="btn" type="submit">${ic("plus")} Добавить</button></form>` : ""}
      <small>Расход — это факт по этапу. Отмечайте, товар это или услуга: так видно, где перерасход, а где экономия. Заказчик видит расход, только если включить «Показать заказчику».</small>`;
  if (s.stageTab === "extras") body = `${st.extras.map((x) => `<div class="rt-row"><div class="rt-row-main"><strong>${esc(x.title)}</strong><small>Дополнительно к смете</small></div><strong class="rt-sum">${rub(x.sum)}</strong>${pill(x.status === "accepted" ? "Согласовано" : "Ждёт ответа заказчика", x.status === "accepted" ? "good" : "accent")}</div>`).join("") || '<p class="muted">Дополнительных работ нет.</p>'}
      ${st.status !== "done" ? `<form class="rt-add" data-rt-form="extra"><input name="title" placeholder="Что нужно сделать дополнительно" aria-label="Доп. работа"><input name="sum" inputmode="numeric" placeholder="Сумма, ₽" aria-label="Сумма" class="rt-num"><button class="btn" type="submit">${ic("send")} Предложить заказчику</button></form>` : ""}
      <small>Работа вне сметы начинается после согласия заказчика. Согласованная сумма добавляется к смете.</small>`;
  if (s.stageTab === "fund") body = `<p class="muted">Сколько вы платите мастерам за этот этап. Суммы вносите сами: по каждому типу работ и каждому ответственному.</p>
      ${st.fund.length ? `<div class="rt-fund">${fundHead()}${st.fund.map((f) => fundRow(f, st, false)).join("")}</div>` : '<p class="muted">Строк пока нет.</p>'}
      <form class="rt-add rt-add--fund" data-rt-form="fund"><input name="work" placeholder="Тип работ" aria-label="Тип работ"><select name="who" aria-label="Ответственный">${r.team.map((m) => `<option>${esc(m.name)}</option>`).join("") || "<option>Мастер</option>"}</select><input name="sum" inputmode="numeric" placeholder="Сумма, ₽" aria-label="Сумма" class="rt-num"><button class="btn" type="submit">${ic("plus")} Добавить</button></form>
      <small>Заказчик фонд не видит. Мастер видит только свою строку. RemCard деньги не переводит, это ваш учёт.</small>`;
  return `${back(r.name, "route")}
  <section class="${headCls}" data-testid="rt-stage-page">${foreign(r, st) ? ownBand(r, st) : ""}${title}
    ${st.start || stageTimers(st).some((x) => !x.over) || whoLine ? `<div class="rt-head-meta">${whoLine}${st.start ? `<span>${ic("calendar")}${esc(st.start)} — ${esc(st.finish)}</span>` : ""}${stageTimers(st).filter((x) => !x.over).map((x) => `<span data-testid="rt-stage-pause">${ic("hourglass")}${esc(x.tm.title)}: пауза до ${dm(x.end)}</span>`).join("")}</div>` : ""}
    ${stagePath(r, st)}
    ${st.status === "active" && left ? `<p class="rt-now-next" data-testid="rt-path-hint">${ic("corner-down-right")}<span><b>Сейчас:</b> ${foreign(r, st) ? `задачи отмечает ${esc(whoNames(r, st))}. Когда все будут закрыты — этап сдаётся заказчику.` : `отмечайте задачи ниже по мере выполнения. Когда все будут закрыты — сдайте этап ${r.lead === ME ? "заказчику" : leadDat(r)}.`}</span></p>` : st.status === "todo" ? `<p class="rt-now-next" data-testid="rt-path-hint">${ic("corner-down-right")}<span><b>Сейчас:</b> ${foreign(r, st) ? `этап начнёт ${esc(whoNames(r, st))}.` : "начните этап, когда приступите к работам."}</span></p>` : ""}
    ${next}
    ${vo && !cta ? "" : `<div class="row rt-head-cta">${next ? "" : cta}${!vo && lead && st.status !== "done" ? btn(`${ic("user-plus")} Поручить`, `assign:${st.id}`, "", 'data-testid="rt-stage-assign"') : ""}</div>`}
  </section>
  ${vo ? '<div class="rt-viewonly" data-rt-viewonly data-testid="rt-viewonly">' : foreign(r, st) ? '<div class="rt-ownscope">' : ""}${lead && hasDoors(st) ? doorJob(r, st) : ""}
  <div class="rt-tabwrap"><div class="tabs proc-tabs rt-tabs" role="tablist">${tabs.map(([k, t]) => `<button type="button" role="tab" aria-selected="${s.stageTab === k}" class="${s.stageTab === k ? "selected" : ""}" data-rt-action="stage-tab:${k}" data-testid="rt-stage-tab-${k}">${t}</button>`).join("")}</div></div>
  <section class="panel stack" data-testid="rt-stage-body-${s.stageTab}">${body}</section>${foreign(r, st) ? "</div>" : ""}`;
}

/* ───────── Команда по проектам ─────────
   Разрез «у кого что»: все, кому я поручил этапы в своих проектах, и мои сотрудники. В «папке» человека — его проекты и этапы. */
const peopleOf = (s, key) => {
  const map = new Map(), get = (name) => map.get(name) || map.set(name, { name, role: "", access: "", items: [] }).get(name);
  const live = s.routes.filter((r) => !r.archived && !r.deleted), led = live.filter((r) => r.lead === ME);
  Object.assign(get(ME), { role: "вы", me: true, items: itemsOf(live, ME) });
  staffOf(s, key).forEach((m) => Object.assign(get(m.name), { role: m.role, staff: true }));
  led.forEach((r) => r.team.forEach((m) => { const x = get(m.name); x.role = x.role || m.role || ""; x.access = x.access || m.access || ""; }));
  led.forEach((r) => r.stages.forEach((st) => givenTo(r, st).forEach((n) => get(n))));
  map.forEach((x) => { if (!x.me) x.items = itemsOf(led, x.name); x.load = loadOf(x.items); });
  return [...map.values()].sort((a, b) => !!b.me - !!a.me || b.load.active - a.load.active || b.load.stages - a.load.stages);
};
function renderPeople(s, key) {
  const all = peopleOf(s, key), cap = (x) => (x ? x[0].toUpperCase() + x.slice(1) : "Исполнитель");
  const shown = (m) => (m.me ? ME_NAME : m.name), ava = (m) => `<span class="rt-ava">${esc(initials(shown(m).replace(/[«»"]/g, "")))}</span>`;
  const sub = (m) => (m.me ? "Ваши этапы во всех проектах" : `${esc(cap(m.role))}${m.staff ? " · ваш сотрудник" : ""}`);
  const state = (q) => (q.active ? pill(`В работе · ${q.active}`, "accent") : q.stages && q.done === q.stages ? pill("Всё принято", "good") : pill("Не начато", ""));
  const x = all.find((m) => m.name === s.person);
  if (!x) { s.person = "";
    return `<p class="rt-list-sub rt-pp-lead">Кто чем занят: этапы в работе, впереди и принятые. Откройте человека — увидите его проекты и этапы.</p>
    <div class="rt-pp-list" data-testid="rt-people">${all.map((m) => { const q = m.load, free = !q.stages, now = m.items.filter((i) => busy(i.st));
      return `<article class="rt-card rt-pp${free ? " is-free" : ""}${m.me ? " is-me" : ""}" data-testid="rt-person">${free ? "" : `<button type="button" class="rt-card-open" data-rt-action="person:${esc(m.name)}" aria-label="Открыть: ${esc(shown(m))}"></button>`}${ava(m)}
        <div class="rt-pp-main"><strong>${esc(shown(m))}</strong><small>${sub(m)}</small></div>
        <div class="rt-pp-nums">${free ? "<small>Поручений нет</small>" : `<strong>${q.routes} ${plural(q.routes, "проект", "проекта", "проектов")} · ${stagesRu(q.stages)}</strong>`}</div>
        ${free ? "" : `<div class="rt-pp-state">${state(q)}</div>${ic("chevron-right")}
        <div class="rt-pp-load">${loadBar(q)}${now.length ? `<ul class="rt-pp-now" data-testid="rt-person-now">${now.slice(0, 3).map(({ r, st }) => `<li>${ic(stageById(st.id).icon)}<span><b>${stageById(st.id).name}</b> · ${esc(r.name)}${st.finish ? ` · до ${esc(st.finish)}` : ""}</span></li>`).join("")}${now.length > 3 ? `<li class="is-more">и ещё ${now.length - 3}</li>` : ""}</ul>` : ""}</div>`}</article>`; }).join("")}</div>`; }
  const q = x.load, groups = [...new Map(x.items.map((i) => [i.r.id, i.r])).values()];
  return `${back("Команда", "person")}
  <section class="panel rt-head rt-pp-head" data-testid="rt-person-page"><div class="rt-stage-title">${ava(x)}<div><h2>${esc(shown(x))}</h2><small>${x.me ? sub(x) : `${esc(cap(x.role))}${x.staff ? " · ваш сотрудник" : x.access ? ` · ${esc(x.access[0].toLowerCase() + x.access.slice(1))}` : ""}`}</small></div></div>
    <div class="rt-head-meta"><span>${ic("route")}${q.routes} ${plural(q.routes, "проект", "проекта", "проектов")}</span><span>${ic("layers")}${stagesRu(q.stages)}</span><span>${ic("list-checks")}задачи: ${q.tasks - q.left} из ${q.tasks}</span></div>${loadBar(q)}</section>
  ${groups.map((r) => { const items = x.items.filter((i) => i.r === r), lq = loadOf(items);
    return `<section class="rt-tg rt-pp-route" data-testid="rt-person-route"><div class="rt-tg-head"><span class="rt-ico">${ic("route")}</span><div class="rt-tg-title"><strong>${esc(r.name)}</strong><small>${stagesRu(items.length)} из ${r.stages.length}${lq.active ? ` · в работе ${lq.active}` : ""}${r.finish ? ` · проект до ${esc(r.finish)}` : ""}</small></div><button type="button" class="btn ghost rt-btn-sm" data-rt-action="open:${r.id}" aria-label="Открыть проект: ${esc(r.name)}"><span>Открыть проект</span>${ic("arrow-right")}</button></div>
      ${items.map(({ st, tasks }) => { const m = stageById(st.id), [l, tone] = stageStatus(r, st), d = tasks.filter((t) => t.done).length;
        return `<button type="button" class="rt-pp-stage" data-rt-action="goto:${r.id}:${st.id}" data-testid="rt-person-stage"><span class="rt-ico">${ic(m.icon)}</span><span class="rt-pp-main"><strong>${m.name}</strong><small>${[tasks.length ? `задачи: ${d} из ${tasks.length}` : "", st.start ? `${esc(st.start)} — ${esc(st.finish)}` : ""].filter(Boolean).join(" · ") || "сроки не заданы"}</small></span>${pill(l, tone)}${ic("chevron-right")}</button>`; }).join("")}</section>`; }).join("")}`;
}

/* ───────── Расчёт ───────── */
function renderCalc(s) {
  const r = routeOf(s), c = r?.calcs.find((x) => x.id === s.calcId);
  if (!c) { s.view = "route"; s.tab = "calcs"; return renderRoute(s); }
  const lines = buildLines(c), [l, tone] = CALC_STATUS[c.status], own = c.source !== "calc", manual = c.source === "manual";
  const tmpl = TEMPLATES[c.calc] || TEMPLATES.generic, locked = c.status === "accepted";
  const inputs = manual ? "" : `<section class="panel stack"><h3>Данные для калькулятора</h3><div class="rt-form rt-form--calc">${tmpl.fields.map((f) => f === "level"
    ? `<label class="field">${FIELD_LABELS[f][0]}<select data-rt-calc-input="level" ${locked ? "disabled" : ""}>${Object.entries(LEVELS).map(([k, v]) => `<option value="${k}" ${c.inputs.level === k ? "selected" : ""}>${v[0]}</option>`).join("")}</select></label>`
    : `<label class="field">${FIELD_LABELS[f][0]}${FIELD_LABELS[f][1] ? `, ${FIELD_LABELS[f][1]}` : ""}<input inputmode="decimal" value="${esc(c.inputs[f])}" data-rt-calc-input="${f}" ${locked ? "disabled" : ""}></label>`).join("")}</div></section>`;
  const group = (k, title) => {
    const rows = lines.filter((x) => x.k === k);
    if (!rows.length && locked) return "";
    const one = k === "m" ? "материал" : "работу", changed = rows.filter((x) => own && !manual && x.base != null && (x.qty !== x.base || x.price !== x.basePrice)).length;
    const meta = rows.length ? `${rows.length} ${plural(rows.length, "позиция", "позиции", "позиций")}${changed ? ` · <b class="rt-group-ch">${changed} ${plural(changed, "изменена", "изменены", "изменено")}</b>` : ""}` : "строк пока нет";
    const adding = s.lineAdd === k;
    return `<div class="rt-lines rt-group" data-testid="rt-group-${k}"><div class="rt-group-head"><span class="rt-ico">${ic(k === "m" ? "package" : "hammer")}</span><div class="rt-group-title"><h3>${title}</h3><small>${meta}</small></div><div class="rt-group-sum"><small>Всего</small><strong data-testid="rt-group-sum-${k}">${rub(calcSum(c, k))}</strong></div></div>
      ${rows.length ? `<div class="rt-line-row is-head"><span>Наименование</span><span>Кол-во</span><span>Цена, ₽</span><span>Сумма</span></div>` : ""}
      ${rows.map((x) => {
        const idx = lines.indexOf(x), ch = own && !manual && x.base != null && (x.qty !== x.base || x.price !== x.basePrice);
        const edit = own && !locked;
        return `<div class="rt-line-row ${ch ? "is-changed" : ""}"><span data-l="${title}"><strong>${esc(x.name)}</strong>${ch ? `<small>по калькулятору: ${num(x.base)} ${esc(x.unit)} × ${num(x.basePrice)} ₽</small>` : ""}</span>
          <span data-l="Кол-во${edit && x.unit ? `, ${esc(x.unit)}` : ""}" class="rt-line-qty${edit ? " is-edit" : ""}">${edit ? `<em>${esc(x.unit)}</em><input class="rt-num" inputmode="decimal" value="${x.qty}" data-rt-line="${idx}:qty" aria-label="Количество, ${esc(x.unit)}, ${esc(x.name)}">` : `${num(x.qty)} <em>${esc(x.unit)}</em>`}</span>
          <span data-l="Цена, ₽">${edit ? `<input class="rt-num" inputmode="decimal" value="${x.price}" data-rt-line="${idx}:price" aria-label="Цена, ${esc(x.name)}">` : num(x.price)}</span>
          <span data-l="Сумма" class="rt-line-sum"><strong>${rub(x.qty * x.price)}</strong></span></div>`;
      }).join("")}
      ${own && !locked ? (adding
        ? `<form class="rt-add rt-add--line" data-rt-form="line:${k}"><input name="name" placeholder="${k === "m" ? "Материал" : "Работа"}" aria-label="Название"><input name="unit" placeholder="Ед." aria-label="Единица" class="rt-unit"><input name="qty" inputmode="decimal" placeholder="Кол-во" aria-label="Количество" class="rt-num"><input name="price" inputmode="decimal" placeholder="Цена, ₽" aria-label="Цена" class="rt-num"><button class="btn primary" type="submit">${ic("plus")}<span>Добавить</span></button><button class="btn ghost" type="button" data-rt-action="line-add:">Готово</button></form>`
        : `<button type="button" class="rt-line-more" data-rt-action="line-add:${k}" data-testid="rt-line-add-${k}">${ic("plus")}<span>Добавить ${one}</span></button>`) : ""}</div>`;
  };
  const mat = calcSum(c, "m"), total = calcSum(c);
  return `${back(`${r.name} · Расчёты`, "route-calcs")}
  <section class="panel rt-head" data-testid="rt-calc-page"><div class="rt-head-top"><div><h2>${esc(calcTitle(c))}</h2><small>${stageById(c.stage).name} · версия ${c.version}${c.door === "calc" ? " · из калькулятора дверей" : c.door === "linked" ? " · заказ монтажника" : c.hub ? " · из раздела «Калькулятор»" : manual ? (c.replaced ? " · расчёт заменён своим" : " · калькулятора для этой работы нет") : ""}</small></div><div class="rt-head-pills">${pill(l, tone)}</div></div>
    ${manual ? "" : `<div class="tabs proc-tabs rt-seg" role="group" aria-label="Способ расчёта"><button type="button" class="${!own ? "selected" : ""}" data-rt-action="calc-mode:calc" data-testid="rt-mode-calc" ${locked ? "disabled" : ""}>${ic("calculator")} По калькулятору</button><button type="button" class="${own ? "selected" : ""}" data-rt-action="calc-mode:own" data-testid="rt-mode-own" ${locked ? "disabled" : ""}>${ic("pencil")} Свой расчёт</button></div>`}
    <p class="muted">${locked ? "Расчёт согласован заказчиком. Строки закрыты от правок." : c.door === "calc" ? "Расчёт сделан в калькуляторе дверей: товары попали в материалы, услуги — в работы. Чтобы изменить замер или модель, пересчитайте двери в этапе. Свои строки можно добавить здесь." : c.door === "linked" ? "Сумма услуг из заказа монтажника. Она обновляется, когда монтажник меняет расчёт." : c.hub ? "Расчёт сделан в разделе «Калькулятор». Строки можно поправить здесь.": manual ? "Внесите материалы и работы вручную. Цены работ можно взять из «Моих расценок»." : own ? "Меняйте количество и цену в любой строке, добавляйте свои строки или замените расчёт целиком. Изменённые строки подсвечены, рядом видно значение калькулятора." : "Количество и цены посчитал калькулятор по данным ниже. Если считаете иначе, включите «Свой расчёт»."}</p>
    ${c.comment ? note(esc(c.comment), "message-circle") : ""}
  </section>
  ${inputs}
  <section class="panel stack rt-calc-lines" data-testid="rt-calc-lines">${group("m", "Материалы")}${group("w", "Работы")}
    ${own && !manual && !locked ? `<div class="rt-calc-tools"><small>Весь расчёт</small><div class="row">${btn(`${ic("tags")} Подставить мои расценки`, "calc-rates", "rt-btn-sm")}${btn(`${ic("rotate-ccw")} Вернуть значения калькулятора`, "calc-reset", "ghost rt-btn-sm")}${btn(`${ic("pencil")} Заменить расчёт целиком`, "calc-replace", "ghost rt-btn-sm")}</div></div>` : ""}
    ${manual && !locked ? `<div class="rt-calc-tools"><small>Весь расчёт</small><div class="row">${btn(`${ic("tags")} Подставить мои расценки`, "calc-rates", "rt-btn-sm")}${c.replaced ? btn(`${ic("calculator")} Вернуть калькулятор`, "calc-restore", "ghost rt-btn-sm") : ""}</div></div>` : ""}</section>
  <section class="panel stack rt-total"><div class="rt-totals"><div><small>Материалы</small><strong>${rub(mat)}</strong></div><div><small>Работы</small><strong>${rub(total - mat)}</strong></div><div class="is-main"><small>Итого</small><strong>${rub(total)}</strong></div></div>
    <div class="rt-calc-foot">${showToggle(c.show, `calc-show:${c.id}`)}<div class="row">${locked ? btn("Создать новую версию", "calc-version") : `${btn("Сохранить версию", "calc-version")}${btn(`${ic("send")} ${leads(r) ? "Отправить заказчику" : `Передать ${leadDat(r)}`}`, "calc-send", "primary", 'data-testid="rt-calc-send"')}`}</div></div>
    ${c.history.length ? `<details class="rt-history"><summary>История версий · ${c.history.length}</summary>${c.history.map((h) => `<div class="rt-row"><div class="rt-row-main"><strong>Версия ${h.v}</strong><small>${esc(h.date)} · ${esc(h.note)}</small></div></div>`).join("")}</details>` : ""}
    <small>${locked ? "Расчёт согласован заказчиком и закрыт от правок. Чтобы изменить, создайте новую версию — заказчик согласует её отдельно." : leads(r) ? "Заказчик увидит расчёт после отправки. Он может согласовать его или попросить правки." : `${leadNom(r)} включит ваш расчёт в общую смету и согласует её с заказчиком.`}</small></section>`;
}
function calcAddDialog(r) {
  const groups = r.stages.map((st) => ({ st, meta: stageById(st.id), works: st.works.map(workById) }));
  return `<div class="stack rt-dialog"><p class="small">Выберите калькулятор по своему этапу. В любом из них можно включить «Свой расчёт». Для работ без калькулятора — смета вручную.</p>
    ${groups.map(({ st, meta, works }) => `<div class="rt-pick"><h3>${meta.name}</h3><div class="rt-pick-list">${works.map((w) => w.calc.length ? w.calc.map((c) => `<button type="button" class="rt-pick-item" data-rt-action="calc-new:${c}" data-testid="rt-pick-${c}">${ic("calculator")}<span><strong>${CALCS[c]}</strong><small>Калькулятор · ${esc(w.name)}</small></span></button>`).join("") : `<button type="button" class="rt-pick-item" data-rt-action="calc-manual:${st.id}:${w.id}">${ic("pencil")}<span><strong>${esc(w.name)}</strong><small>Смета вручную</small></span></button>`).join("")}</div></div>`).join("")}
  </div>`;
}

/* ───────── Мои задачи и мои расценки ───────── */
function renderTasks(s) {
  const all = allTasks(s), mine = all.filter((t) => t.who === ME), given = all.filter((t) => t.who !== ME && t.route.lead === ME);
  const isGiven = s.taskFilter === "given", base = isGiven ? given : mine;
  const todayIso = new Date().toISOString().slice(0, 10), weekIso = addDays(todayIso, 7);
  const over = (t) => !t.done && t.date && t.date < todayIso, soon = (t) => !t.done && t.date && t.date >= todayIso && t.date <= weekIso, noDue = (t) => !t.done && !t.date && !t.due;
  const routes = [...new Map(base.map((t) => [t.route.id, t.route])).values()], people = [...new Set(given.map((t) => t.who))];
  if (s.taskRoute && !routes.some((r) => r.id === s.taskRoute)) s.taskRoute = "";
  if (!isGiven || !people.includes(s.taskWho)) s.taskWho = "";
  const byRoute = base.filter((t) => !s.taskRoute || t.route.id === s.taskRoute);
  const dueOk = (t) => !s.taskDue || (s.taskDue === "over" ? over(t) : s.taskDue === "week" ? soon(t) : noDue(t));
  const list = byRoute.filter((t) => (!s.taskWho || t.who === s.taskWho) && (t.done || dueOk(t)));
  const open = list.filter((t) => !t.done).sort((x, y) => (x.date || "9999") < (y.date || "9999") ? -1 : (x.date || "9999") > (y.date || "9999") ? 1 : 0), done = s.taskDue ? [] : list.filter((t) => t.done);
  const group = isGiven && !s.taskWho ? "who" : "route";
  const row = (t) => taskRow(t, `data-rt-task-global="${t.route.id}:${t.stage.id}:${t.id}"${viewOnly(t.route, t.stage) ? ' disabled title="Этап делают другие: только просмотр"' : ""}`, `task-edit:${t.route.id}:${t.stage.id}:${t.id}`, [...(over(t) ? ['<b class="rt-over">просрочено</b>'] : []), ...(group === "route" || routes.length < 2 || s.taskRoute ? [] : [esc(t.route.name)]), stageById(t.stage.id).name, ...(isGiven && group !== "who" ? [esc(t.who)] : [])], `<button type="button" class="btn icon ghost" data-rt-action="goto:${t.route.id}:${t.stage.id}" aria-label="Открыть этап">${ic("chevron-right")}</button>`, t.stage);
  const nearest = (ts) => ts.map((t) => t.date).filter(Boolean).sort()[0];
  const sumLine = (ts) => { const o = ts.filter(over).length, nd = nearest(ts.filter((t) => !over(t))); return `${ts.length} ${plural(ts.length, "задача", "задачи", "задач")}${o ? ` · <b class="rt-over">${o} ${plural(o, "просрочена", "просрочены", "просрочено")}</b>` : ""}${nd ? ` · ближайший срок ${dateRu(nd)}` : ""}`; };
  const role = (n) => s.routes.flatMap((r) => r.team).find((m) => m.name === n)?.role || "Исполнитель";
  const ava = (n) => `<span class="rt-ava">${esc(initials(n.replace(/[«»"]/g, "")))}</span>`;
  const groups = group === "who" ? people.map((n) => [n, open.filter((t) => t.who === n)]).filter((g) => g[1].length).map(([n, ts]) => ({ key: n, head: `${ava(n)}<div class="rt-tg-title"><strong>${esc(n)}</strong><small>${esc(role(n))} · ${sumLine(ts)}</small></div><button type="button" class="btn ghost rt-btn-sm" data-rt-action="task-remind:${esc(n)}" data-testid="rt-task-remind" aria-label="Напомнить: ${esc(n)}">${ic("bell-ring")}<span>Напомнить</span></button>`, ts }))
    : routes.map((r) => [r, open.filter((t) => t.route.id === r.id)]).filter((g) => g[1].length).map(([r, ts]) => ({ key: r.id, head: `<span class="rt-ico">${ic("route")}</span><div class="rt-tg-title"><strong>${esc(r.name)}</strong><small>${sumLine(ts)}</small></div><button type="button" class="btn ghost rt-btn-sm" data-rt-action="open:${r.id}" aria-label="Открыть проект: ${esc(r.name)}"><span>Открыть проект</span>${ic("arrow-right")}</button>`, ts }));
  const openBase = byRoute.filter((t) => !t.done), cnt = (f) => openBase.filter((t) => (!s.taskWho || t.who === s.taskWho) && f(t)).length;
  const dueOpts = [["", "Любой срок"], ["over", `Просрочено · ${cnt(over)}`], ["week", `Ближайшие 7 дней · ${cnt(soon)}`], ["none", `Без срока · ${cnt(noDue)}`]];
  const filtered = !!(s.taskRoute || s.taskWho || s.taskDue);
  return `<div class="rt-toolbar rt-taskbar"><div class="rt-chips" role="group" aria-label="Чьи задачи">${[["mine", "Мне", mine.filter((t) => !t.done).length], ["given", "Я поручил", given.filter((t) => !t.done).length]].map(([k, l, n]) => `<button type="button" class="rt-chip" aria-pressed="${s.taskFilter === k}" data-rt-action="task-filter:${k}">${l} <b>${n}</b></button>`).join("")}</div>
    <div class="rt-taskfilters" data-testid="rt-taskfilters"><select data-rt-tf="taskRoute" aria-label="Объект"><option value="">Все объекты</option>${routes.map((r) => `<option value="${r.id}" ${s.taskRoute === r.id ? "selected" : ""}>${esc(r.name)}</option>`).join("")}</select>
      ${isGiven ? `<select data-rt-tf="taskWho" aria-label="Ответственный"><option value="">Вся команда</option>${people.map((n) => `<option ${s.taskWho === n ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>` : ""}
      <select data-rt-tf="taskDue" aria-label="Срок">${dueOpts.map(([k, l]) => `<option value="${k}" ${(s.taskDue || "") === k ? "selected" : ""}>${l}</option>`).join("")}</select>
      ${filtered ? `<button type="button" class="btn ghost rt-btn-sm" data-rt-action="task-reset" data-testid="rt-task-reset">${ic("x")} Сбросить</button>` : ""}</div></div>
  <section class="panel stack" data-testid="rt-tasks"><div class="rt-tasks-top"><div><h3>${isGiven ? "В работе у команды" : "Нужно сделать"}</h3><small>${open.length ? sumLine(open) : "открытых задач нет"}${filtered ? " · по фильтру" : ""}</small></div>
    </div>
    ${groups.map((g) => `<div class="rt-tg" data-testid="rt-task-group"><div class="rt-tg-head">${g.head}</div><div class="rt-tasks">${(s.taskOpen?.[g.key] ? g.ts : g.ts.slice(0, 5)).map(row).join("")}</div>${g.ts.length > 5 ? `<button type="button" class="rt-tg-more" data-rt-action="task-more:${esc(g.key)}" data-testid="rt-task-more">${s.taskOpen?.[g.key] ? `${ic("chevron-up")} Свернуть` : `${ic("chevron-down")} Показать ещё ${g.ts.length - 5}`}</button>` : ""}</div>`).join("") || `<p class="muted">${filtered ? "По этому фильтру открытых задач нет." : "Открытых задач нет."}</p>`}</section>
  ${done.length ? `<details class="rt-history panel"><summary>Выполнено · ${done.length}</summary><div class="rt-tasks">${done.map(row).join("")}</div></details>` : ""}
  ${note("Здесь собраны задачи со всех проектов. Поручения приходят и в бот RemCard PROF: исполнитель может отметить задачу выполненной прямо оттуда.")}`;
}
/* Загрузка расценок таблицей: .xlsx читается прямо в браузере (zip + xml), .csv — текстом. */
async function readXlsx(buf) {
  const u = new Uint8Array(buf), v = new DataView(buf), td = new TextDecoder();
  let e = u.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e -= 1;
  if (e < 0) throw new Error("zip");
  const cnt = v.getUint16(e + 10, true), files = {}; let o = v.getUint32(e + 16, true);
  for (let k = 0; k < cnt; k += 1) { const nl = v.getUint16(o + 28, true); files[td.decode(u.subarray(o + 46, o + 46 + nl))] = { m: v.getUint16(o + 10, true), cs: v.getUint32(o + 20, true), lo: v.getUint32(o + 42, true) }; o += 46 + nl + v.getUint16(o + 30, true) + v.getUint16(o + 32, true); }
  const get = async (name) => { const f = files[name]; if (!f) return ""; const st = f.lo + 30 + v.getUint16(f.lo + 26, true) + v.getUint16(f.lo + 28, true), raw = u.slice(st, st + f.cs); return f.m === 0 ? td.decode(raw) : new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text(); };
  const xml = (t) => new DOMParser().parseFromString(t || "<x/>", "application/xml");
  const ss = [...xml(await get("xl/sharedStrings.xml")).getElementsByTagName("si")].map((si) => [...si.getElementsByTagName("t")].filter((t) => t.parentNode.nodeName !== "rPh").map((t) => t.textContent).join(""));
  const sheet = Object.keys(files).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((x, y) => x.length - y.length || (x < y ? -1 : 1))[0];
  if (!sheet) throw new Error("sheet");
  return [...xml(await get(sheet)).getElementsByTagName("row")].map((row) => { const out = [];
    [...row.getElementsByTagName("c")].forEach((c) => { const col = [...(c.getAttribute("r") || "A").replace(/\d/g, "")].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1, t = c.getAttribute("t"), val = c.getElementsByTagName("v")[0]?.textContent ?? "";
      out[col] = t === "s" ? ss[+val] ?? "" : t === "inlineStr" ? [...c.getElementsByTagName("t")].map((x) => x.textContent).join("") : val; });
    return Array.from(out, (x) => String(x ?? "").trim()); });
}
function readCsv(buf) {
  let text; try { text = new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch { text = new TextDecoder("windows-1251").decode(buf); }
  const first = text.replace(/^\uFEFF/, "").split(/\r?\n/)[0] || "", sep = [";", "\t", ","].sort((x, y) => first.split(y).length - first.split(x).length)[0];
  return text.replace(/^\uFEFF/, "").split(/\r?\n/).map((line) => { const out = []; let cur = "", q = false;
    for (let k = 0; k < line.length; k += 1) { const ch = line[k]; if (q) { if (ch === '"' && line[k + 1] === '"') { cur += '"'; k += 1; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === sep) { out.push(cur); cur = ""; } else cur += ch; }
    out.push(cur); return out.map((x) => x.trim()); });
}
const RATE_DEMO = [["Вид работ", "Работа", "Единица", "Цена, ₽"], ["Электрика", "Штробление стены под кабель", "м", "420"], ["Электрика", "Установка розетки или выключателя", "шт", "450"], ["Плитка", "Укладка плитки", "м²", "1950"], ["Плитка", "Затирка швов", "м²", "250"], ["Штукатурка", "Штукатурка стен по маякам", "м²", "650"], ["Штукатурка", "Шпаклёвка под покраску", "м²", ""], ["", "Вынос мусора", "", "150"], ["Сантехника", "", "точка", "6500"], ["Полы", "Укладка ламината", "м²", "по договорённости"]];
/* Разбор таблицы: что добавится, где обновится цена, какие строки с ошибкой. */
function rateAnalyze(s, table) {
  const rows = table.filter((r) => r.some((x) => x)), hi = rows.slice(0, 5).findIndex((r) => r.some((x) => /цена|стоим|расцен/i.test(x)) && r.some((x) => /работа|наимен|услуг/i.test(x)));
  let col = { work: 0, name: 1, unit: 2, price: 3 };
  if (hi >= 0) { const h = rows[hi], find = (re) => h.findIndex((x) => re.test(x)); col = { work: find(/^вид|раздел|категор/i), name: h.findIndex((x) => /работа|наимен|услуг/i.test(x) && !/^вид/i.test(x)), unit: find(/^ед|единиц/i), price: find(/цена|стоим|расцен/i) }; }
  else if ((rows[0] || []).length === 3) col = { work: -1, name: 0, unit: 1, price: 2 };
  const works = RT_STAGES.flatMap((st) => st.works), seen = new Set();
  return rows.slice(hi + 1, hi + 501).map((r) => {
    const g = (k) => (col[k] >= 0 ? r[col[k]] || "" : ""), name = g("name"), unitRaw = g("unit"), unit = unitRaw || "шт", wn = g("work"), raw = g("price"), price = +raw.replace(/\s|₽|руб\.?|р\.?$/gi, "").replace(",", ".");
    const w = wn ? works.find((x) => x.name.toLowerCase() === wn.toLowerCase()) || works.find((x) => x.name.toLowerCase().includes(wn.toLowerCase())) : null, key = `${name.toLowerCase()}|${unit.toLowerCase()}`;
    const row = { name, unit, price, work: w?.id || "", workName: w?.name || wn, st: "new", msg: unitRaw ? "" : "единица не указана — поставим «шт»" };
    if (!name) return { ...row, st: "err", msg: "нет названия работы" };
    if (!raw) return { ...row, st: "err", msg: "нет цены" };
    if (!(price > 0)) return { ...row, price: 0, st: "err", msg: `цена не число: «${raw}»` };
    if (seen.has(key)) return { ...row, st: "err", msg: "повтор в файле" };
    seen.add(key);
    const ex = s.rates.find((q) => q.name.toLowerCase() === name.toLowerCase() && q.unit.toLowerCase() === unit.toLowerCase());
    return ex ? { ...row, ex: ex.id, st: ex.price === price ? "same" : "upd", msg: ex.price === price ? "" : `было ${rub(ex.price)}` } : row;
  });
}
const RATE_ST = { new: ["Добавится", "good"], upd: ["Обновится цена", "accent"], same: ["Без изменений", ""], err: ["Ошибка", "bad"] };
const INTEG = [["1c", "1С", "1С:Предприятие, УНФ, Бухгалтерия", "database"], ["moysklad", "МойСклад", "Услуги, товары и цены", "boxes"], ["other", "Другая программа", "CRM, своя система, выгрузка по расписанию", "plug"]];
function rateImportPanel(s) {
  const im = s.rateImport, cnt = (k) => im.rows.filter((x) => x.st === k).length, ok = cnt("new") + cnt("upd"), order = ["err", "upd", "new", "same"];
  const rows = [...im.rows].sort((x, y) => order.indexOf(x.st) - order.indexOf(y.st)), shown = im.all ? rows : rows.slice(0, 6);
  return `<div class="stack rt-impcheck" data-testid="rt-rate-preview"><div class="row between"><h4>Проверьте перед загрузкой</h4><small>${esc(im.file)} · ${im.rows.length} ${plural(im.rows.length, "строка", "строки", "строк")}</small></div>
    <div class="rt-impsum">${["new", "upd", "same", "err"].filter((k) => cnt(k)).map((k) => `<span class="rt-impstat is-${k}"><b>${cnt(k)}</b>${k === "new" ? plural(cnt(k), "новая", "новые", "новых") : k === "upd" ? "с новой ценой" : k === "same" ? "без изменений" : "с ошибкой"}</span>`).join("")}</div>
    <div class="rt-lines"><div class="rt-line-row is-head rt-imp-row"><span>Работа</span><span>Ед.</span><span>Цена, ₽</span><span>Что будет</span></div>
      ${shown.map((x) => `<div class="rt-line-row rt-imp-row is-${x.st}" data-testid="rt-imp-row"><span data-l="Работа"><strong>${esc(x.name) || "—"}</strong><small>${esc(x.workName || "Свой вид работ")}</small></span><span data-l="Ед.">${esc(x.unit)}</span><span data-l="Цена, ₽">${x.price ? num(x.price) : "—"}</span><span data-l="Что будет"><b class="rt-impmark">${RATE_ST[x.st][0]}</b>${x.msg ? `<small>${esc(x.msg)}</small>` : ""}</span></div>`).join("")}</div>
    ${rows.length > 6 ? `<button type="button" class="rt-tg-more" data-rt-action="rate-import-all">${im.all ? `${ic("chevron-up")} Свернуть` : `${ic("chevron-down")} Показать все строки · ${rows.length}`}</button>` : ""}
    <small class="muted">${cnt("err") ? "Строки с ошибкой не загрузятся: поправьте их в файле и загрузите снова. " : ""}Расценки, которых нет в файле, останутся как есть.</small>
    <div class="row rt-imp-acts">${ok ? btn(`${ic("check")} Загрузить ${ok} ${plural(ok, "позицию", "позиции", "позиций")}`, "rate-import-apply", "primary", 'data-testid="rt-rate-import-apply"') : ""}${btn(ok ? "Отмена" : "Закрыть", "rate-import-cancel", "", 'data-testid="rt-rate-import-cancel"')}</div></div>`;
}
/* ───────── Готовый набор «Установка дверей» (стр. 182) ─────────
   Те же работы и цены, что в калькуляторе дверей (door-calc/services.js). Пустая цена — работа попадает в расчёт без цены. */
const DOOR_SET = [
  ["Замер", [["measure", "Замер проёмов", "выезд", 500]]],
  ["Установка дверей", [["inst_swing", "Межкомнатная распашная", "проём", 4500], ["inst_double", "Двустворчатая", "проём", 9000], ["inst_slide", "Купе", "проём", 6000], ["inst_hidden", "Скрытая", "проём", 8000], ["inst_entry", "Входная", "проём", 5000], ["portal", "Проём без двери (портал)", "проём", 3000]]],
  ["Доборы, наличники, фурнитура", [["dobor", "Монтаж доборов", "проём", 1000], ["nal", "Монтаж наличников", "сторона", 500], ["hinge", "Врезка петель", "дверь", 600], ["lock", "Врезка замка", "шт", 600], ["handle", "Установка ручки", "шт", 300], ["sill", "Установка порога", "шт", 500]]],
  ["Доп. работы", [["demont", "Демонтаж старой двери", "проём", 800], ["widen", "Расширение проёма", "проём", ""], ["narrow", "Сужение проёма", "проём", 1500, true], ["trim", "Подрезка полотна", "шт", 700]]],
  ["Выезды", [["trip", "Выезд за город", "выезд", 1000], ["lift", "Подъём без лифта", "этаж", 200]]],
];
const seedDoorSet = (filled) => ({ prices: Object.fromEntries(DOOR_SET.flatMap(([, rows]) => rows.map(([k, , , p]) => [k, filled ? p : ""]))), from: Object.fromEntries(DOOR_SET.flatMap(([, rows]) => rows.filter((x) => filled && x[4]).map(([k]) => [k, true]))), high: true, pct: 1, top: 2000, dbl: true });
const doorSetOf = (s, config) => { if (s.doorSet === undefined) s.doorSet = config.install ? seedDoorSet(!config.empty) : null; return s.doorSet; };
function renderDoorSet(s, config) {
  const d = doorSetOf(s, config);
  if (!d) return `<div class="rt-set-offer" data-testid="rt-door-offer"><span class="rt-ico">${ic("door-open")}</span><span class="rt-integ-text"><strong>Готовый набор «Установка дверей»</strong><small>Замер, установка, доборы, фурнитура, выезды. Работы уже перечислены, остаётся вписать свои цены.</small></span>${btn(`${ic("plus")}<span>Добавить набор</span>`, "door-add", "", 'data-testid="rt-door-add"')}</div>`;
  const all = DOOR_SET.flatMap(([, rows]) => rows), auto = (k) => k === "inst_double" && d.dbl;
  const val = (k) => (auto(k) ? (d.prices.inst_swing === "" ? "" : d.prices.inst_swing * 2) : d.prices[k]);
  const done = all.filter(([k]) => val(k) !== "").length;
  const row = ([k, name, unit]) => `<div class="rt-door-row" data-testid="rt-door-row"><span class="rt-door-name"><strong>${esc(name)}</strong><small>за ${esc(unit)}${auto(k) ? " · две установки" : ""}</small></span>
    <span class="rt-door-price"><button type="button" class="rt-chip rt-door-from" data-rt-action="door-from:${k}" aria-pressed="${d.from[k] ? "true" : "false"}" aria-label="Цена «от», ${esc(name)}" ${auto(k) || val(k) === "" ? "disabled" : ""}>от</button><input class="rt-num" inputmode="decimal" value="${val(k)}" placeholder="в расчёте" data-rt-door="${k}" aria-label="Цена, ${esc(name)}" ${auto(k) ? "disabled" : ""}></span></div>`;
  return `<section class="panel stack rt-door" data-testid="rt-door-set"><div class="row between"><h3>Установка дверей</h3><small data-testid="rt-door-count">цены указаны: ${done} из ${all.length}</small></div>
    <p class="muted">Из этих цен собирается расчёт в калькуляторе дверей. Пустая цена: работа попадёт в расчёт без цены, впишете на месте. «От»: клиент увидит «от 1 500 ₽».</p>
    ${DOOR_SET.map(([title, rows]) => `<div class="rt-door-sec"><h4>${esc(title)}</h4>${rows.map(row).join("")}</div>`).join("")}
    <div class="rt-door-sec rt-door-rules" data-testid="rt-door-rules"><h4>Правила</h4>
      <label class="rt-check"><input type="checkbox" data-rt-door-rule="high" ${d.high ? "checked" : ""}><span>Надбавка за высоту: + <input class="rt-num rt-door-mini" inputmode="decimal" value="${d.pct}" data-rt-door-rule="pct" aria-label="Процент надбавки" ${d.high ? "" : "disabled"}> % к установке за каждый сантиметр полотна выше <input class="rt-num rt-door-mini rt-door-mm" inputmode="numeric" value="${d.top}" data-rt-door-rule="top" aria-label="Высота полотна, мм" ${d.high ? "" : "disabled"}> мм</span></label>
      <label class="rt-check"><input type="checkbox" data-rt-door-rule="dbl" ${d.dbl ? "checked" : ""}><span>Двустворчатая дверь считается как две установки</span></label>
      <p class="rt-door-note">${ic("info")}<span>Доп. работы отмечаются галочкой в замере проёма и сами попадают в расчёт.</span></p></div>
    <div class="row between rt-door-foot"><a class="btn" href="${config.calcHref || "../door-calc/wizard.html?ctx=lk&as=inst"}" data-testid="rt-door-calc">${ic("calculator")}<span>Открыть калькулятор</span></a><button type="button" class="linkbtn" data-rt-action="door-del">Убрать набор</button></div></section>`;
}

function renderRates(s, config) {
  const rq = s.integReq;
  return `${renderDoorSet(s, config)}<section class="panel stack" data-testid="rt-rates"><div class="row between"><h3>Мои расценки</h3><small>${s.rates.length} ${plural(s.rates.length, "позиция", "позиции", "позиций")}</small></div>
    <p class="muted">Ваши цены на работы. Они подставляются в расчёты вместо цен калькулятора. Заказчик видит только цены в смете, которую вы ему отправили.</p>
    <div class="rt-import" data-testid="rt-rate-import"><span class="rt-ico">${ic("file-spreadsheet")}</span><div class="rt-import-text"><strong>Много позиций? Загрузите таблицей</strong><small>Скачайте шаблон, впишите работы и цены в Excel и загрузите файл. До загрузки покажем, что добавится и где ошибки.</small></div>
      <div class="rt-import-acts"><a class="btn rt-btn-sm" href="./assets/remcard-rascenki-shablon.xlsx" download="RemCard-rascenki-shablon.xlsx" data-testid="rt-rate-template">${ic("download")}<span>Шаблон Excel</span></a><label class="btn primary rt-btn-sm rt-file">${ic("upload")}<span>Загрузить таблицу</span><input type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" data-rt-rate-file data-testid="rt-rate-file"></label></div>
      <p class="rt-import-more">Подходит .xlsx и .csv, до 500 строк. <button type="button" class="linkbtn" data-rt-action="rate-import-demo" data-testid="rt-rate-demo">Показать пример проверки</button>${s.rates.length ? ` · <button type="button" class="linkbtn" data-rt-action="rate-export" data-testid="rt-rate-export">Выгрузить мои расценки</button>` : ""}</p>
      ${s.rateErr ? `<p class="rt-import-err" role="alert">${ic("circle-alert")}<span>${esc(s.rateErr)}</span></p>` : ""}</div>
    ${s.rateImport ? rateImportPanel(s) : ""}
    <div class="rt-lines" data-testid="rt-rates-list"><div class="rt-line-row is-head rt-rate-row"><span>Работа</span><span>Ед.</span><span>Цена, ₽</span><span></span></div>
      ${s.rates.map((q) => `<div class="rt-line-row rt-rate-row${s.rateNew?.includes(q.id) ? " is-fresh" : ""}"><span data-l="Работа"><strong>${esc(q.name)}</strong><small>${esc(workById(q.work)?.name || q.workName || "Свой вид работ")}</small></span><span data-l="Ед.">${esc(q.unit)}</span><span data-l="Цена, ₽"><input class="rt-num" inputmode="decimal" value="${q.price}" data-rt-rate="${q.id}" aria-label="Цена, ${esc(q.name)}"></span><span><button type="button" class="btn icon ghost" data-rt-action="rate-del:${q.id}" aria-label="Удалить расценку">${ic("trash-2")}</button></span></div>`).join("") || '<p class="muted rt-lines-empty">Расценок пока нет. Добавьте первую — и она появится в расчётах.</p>'}
      <form class="rt-add rt-add--line" data-rt-form="rate"><input name="name" placeholder="Работа" aria-label="Работа"><input name="unit" placeholder="Ед." aria-label="Единица" class="rt-unit"><input name="price" inputmode="decimal" placeholder="Цена" aria-label="Цена" class="rt-num"><button class="btn" type="submit">${ic("plus")}<span>Добавить</span></button></form></div>
  </section>
  <div class="rt-integ${rq ? " is-done" : ""}" data-testid="rt-integ">${ic(rq ? "circle-check" : "plug")}
    ${rq ? `<span class="rt-integ-text" data-testid="rt-integ-done"><strong>Заявка на интеграцию отправлена · ${esc(rq.prog)}</strong><small>Менеджер RemCard свяжется с вами: ${esc(rq.contact)}</small></span><button type="button" class="linkbtn" data-rt-action="integ-cancel">Отозвать</button>`
      : `<span class="rt-integ-text"><strong>Интеграция с вашей программой учёта</strong><small>Подключим по заявке — расценки будут обновляться сами.</small></span><span class="rt-integ-opts" role="group" aria-label="Варианты программы учёта">${INTEG.map(([k, name]) => `<button type="button" class="rt-chip" data-rt-action="integ:${k}" data-testid="rt-integ-${k}">${k === "other" ? "Другая" : name}</button>`).join("")}</span>`}
  </div>`;
}

/* ───────── Вход ───────── */
/* Набор «Установка дверей» вне раздела «Проекты»: расценки службы сервиса магазина и компании (стр. 203). */
export function renderDoorRates(config) {
  ic = config.icon || ic;
  const s = ws(config.key, !!config.empty);
  if (s.doorSet == null && !s.doorSetSeeded) { s.doorSet = seedDoorSet(!config.empty); s.doorSetSeeded = true; }
  return `<div class="stack rt-section" data-rt-scope="door" data-testid="rt-door-scope">${renderDoorSet(s, { ...config, install: true })}</div>`;
}
export function renderRoutes(config) {
  cliSrc = config.clients || cliSrc;
  profSrc = config.profile || profSrc;
  brandCan = !config.brandLocked;
  djOrg = String(config.key).split(":")[0] === "company" ? "company" : "specialist";
  ic = config.icon || ic;
  const s = ws(config.key, config.empty);
  let body;
  if (s.top === "tasks") body = renderTasks(s);
  else if (s.top === "people") body = renderPeople(s, config.key);
  else if (s.top === "buys") body = renderBuys(s);
  else if (s.top === "rates") body = renderRates(s, config);
  else body = s.view === "new" && s.wizard ? renderWizard(s, config.key) : s.view === "cust" && s.wizard ? custScreen(s) : s.view === "offer" ? offerScreen(s, config.key) : s.view === "request" ? requestScreen(s, config.key) : s.view === "route" ? renderRoute(s) : s.view === "stage" ? renderStage(s) : s.view === "calc" ? renderCalc(s) : renderList(s);
  const deep = s.top === "routes" && s.view !== "list";
  return `<div class="stack rt-section" data-testid="routes-section" data-rt-view="${s.top === "routes" ? s.view : s.top}" data-rt-page="${s.top !== "routes" ? s.top : s.view === "route" ? s.tab : s.view === "request" && s.reqView === "replies" ? "replies" : s.view}">${deep ? "" : topTabs(s)}${body}</div>`;
}

/* Блок «Сегодня» на главной кабинета. */
export function routesHomeToday(config) {
  cliSrc = config.clients || cliSrc;
  ic = config.icon || ic;
  if (config.empty) return "";
  const s = ws(config.key, false);
  const items = s.routes.filter((r) => r.state !== "done" && !r.archived && !r.deleted).flatMap((r) => routeActions(r).slice(0, 2).map((a) => ({ r, a }))).slice(0, 4);
  if (!items.length) return "";
  return `<section class="panel stack rt-today" data-testid="rt-today"><div class="row between"><h2>Сегодня по проектам</h2><button type="button" class="linkbtn" data-rt-action="home-open">Все проекты</button></div>
    ${items.map(({ r, a }) => `<div class="rt-action">${ic("route")}<span><strong>${esc(r.name)}</strong><small>${esc(a.text)}</small></span>${btn("Открыть", `home-go:${r.id}:${a.act}`, "rt-btn-sm")}</div>`).join("")}</section>`;
}
/* Главная специалиста. Порядок — по пользе: что сделать сейчас → дела на сегодня → мои проекты → деньги → клиенты → быстрые действия.
   Бонусы по сертификатам — отдельная программа и отдельная строка внизу, с деньгами проектов не смешиваются. */
const HOME_LEADS = [["Виктор Рябов", "Уточнить на встрече", "добавлен вручную · 24 дня"], ["Анна Смирнова", "Кухня на заказ", "направил Андрей Ким · 25 дней"]];
export function routesHomeHello(config) {
  const h = new Date().getHours(), first = partnerOf(config.key).name.split(" ")[0];
  return `${h < 5 ? "Доброй ночи" : h < 12 ? "Доброе утро" : h < 18 ? "Добрый день" : "Добрый вечер"}, ${esc(first)}`;
}
export const routesHomeDay = () => { const d = new Date().toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" }); return `Сегодня ${d}.`; };
/* Главная специалиста: один главный шаг, короткий список дел, проекты, четыре быстрых действия. Остальное — в разделах меню. */
export function routesHome(config) {
  cliSrc = config.clients || cliSrc;
  ic = config.icon || ic;
  const s = ws(config.key, !!config.empty), me = partnerOf(config.key), first = me.name.split(" ")[0];
  const nav = (label, action, cls = "", extra = "") => `<button type="button" class="btn ${cls}" data-action="${action}" ${extra}>${label}</button>`;
  const q = (icon, title, attr) => `<button type="button" class="rt-hm-q" ${attr}><span class="rt-ico">${ic(icon)}</span><strong>${title}</strong></button>`;
  const quick = config.quick || `<div class="rt-hm-quick" data-testid="rt-home-quick" role="group" aria-label="Быстрые действия">${q("ticket-plus", "Создать сертификат", 'data-action="action:recommend" data-testid="rt-home-cert"')}${q("scan-line", "Принять сертификат", 'data-action="action:scan" data-testid="rt-home-scan"')}${q("user-plus", "Добавить клиента", 'data-action="nav:clients"')}${q("handshake", "Найти партнёра", 'data-action="nav:partners"')}</div>`;
  const bonusCell = `<div class="rt-hm-cell" data-testid="rt-home-bonus">${ic("ticket")}<span><small>Бонусы RemCard · отдельная программа</small><strong>Сертификатов: ${config.certs || 0} · начислено 0 ₽</strong></span><button type="button" class="linkbtn" data-action="nav:wallet">Кошелёк</button></div>`;
  if (config.empty || !s.routes.length) return `<div class="rt-home rt-hm" data-testid="rt-home">
    <section class="panel rt-home-start" data-testid="rt-home-start"><div class="stack"><p class="rt-hero-eyebrow">С чего начать</p><h2>${esc(first)}, создайте первый проект</h2><p class="muted">Проект — это ремонт объекта от расчёта до сдачи: план, задачи, заказчик и деньги в одном месте.</p>
      <ol class="rt-next-steps"><li class="is-now"><b>Рассчитайте ремонт</b><small>Ответьте на вопросы калькулятора — получите стоимость, срок и план по этапам.</small></li><li><b>Отправьте предложение заказчику</b><small>Коммерческое предложение с вашими контактами: в кабинет RemCard, ссылкой или PDF.</small></li><li><b>Ведите работы по шагам</b><small>Задачи навигатора, фото скрытых работ, сдача этапов заказчику.</small></li></ol>
      <div class="row">${btn(`${ic("plus")} Создать проект`, "home-new", "primary", 'data-testid="rt-home-new"')}${nav("Добавить клиента", "nav:clients")}</div></div></section>
    ${quick}<div class="rt-hm-foot">${bonusCell}</div></div>`;
  const live = s.routes.filter((r) => r.state !== "done" && !r.archived && !r.deleted);
  const all = live.flatMap((r) => routeActions(r).map((a) => ({ r, a }))), mine = all.filter((x) => !x.a.wait), wait = all.filter((x) => x.a.wait);
  const top = mine[0], go = (x) => `home-go:${x.r.id}:${x.a.act}`, short = (t) => esc(String(t).replace(/^Ваша задача(?: \([^)]*\))?: /, ""));
  const lead = live.filter((r) => leads(r)), received = lead.reduce((a, r) => a + (r.received || 0), 0), toGet = lead.reduce((a, r) => a + Math.max(0, routeTotal(r) - (r.received || 0)), 0);
  const stat = (n, label, attr) => `<button type="button" class="rt-hm-stat" ${attr}><strong>${n}</strong><span>${label}</span></button>`;
  const row = (x, waiting) => `<button type="button" class="rt-hm-row${waiting ? " is-wait" : ""}" data-rt-action="${go(x)}"><span class="rt-hm-dot">${ic(waiting ? "hourglass" : "circle-dot")}</span><span class="rt-hm-row-text"><strong>${short(x.a.text)}</strong><small>${esc(x.r.name)}${!waiting && x.a.tag && /срок/i.test(x.a.tag) ? ` · <b>${esc(x.a.tag.toLowerCase())}</b>` : ""}</small></span>${ic("chevron-right")}</button>`;
  const leadRow = ([n, what]) => `<button type="button" class="rt-hm-row" data-action="nav:clients"><span class="rt-hm-dot">${ic("user-round")}</span><span class="rt-hm-row-text"><strong>Новое обращение: ${n}</strong><small>${what}</small></span>${ic("chevron-right")}</button>`;
  const inRow = (x) => `<button type="button" class="rt-hm-row" data-rt-action="home-open" data-testid="rt-home-transfer"><span class="rt-hm-dot">${ic("share-2")}</span><span class="rt-hm-row-text"><strong>${esc(x.from)} передаёт вам заказ: ${esc(x.work)}</strong><small>${esc(x.client)} · ждёт вашего решения</small></span>${ic("chevron-right")}</button>`;
  const items = [...transfersOf(s).map(inRow), ...mine.slice(1).map((x) => row(x)), ...HOME_LEADS.map(leadRow)], shown = s.homeAll ? items : items.slice(0, 4);
  const route = (r) => { const cur = currentStage(r), k = r.stages.indexOf(cur) + 1, p = routeProgress(r), pace = routePace(r);
    return `<button type="button" class="rt-hm-route" data-testid="rt-home-route" data-rt-action="${cur.status === "todo" ? `home-go:${r.id}:tab:overview` : `home-go:${r.id}:stage:${cur.id}:tasks`}"><span class="rt-hm-route-top"><strong>${esc(r.name)}</strong><b>${p}%</b></span><span class="rt-bar rt-bar--thin" role="img" aria-label="Готово ${p}%"><span style="width:${p}%"></span></span><small>Этап ${k} из ${r.stages.length} · ${esc(stageById(cur.id)?.name || cur.id)}${pace ? ` · ${pace.label.replace(/^./, (c) => c.toLowerCase())}` : ""}</small></button>`; };
  return `<div class="rt-home rt-hm" data-testid="rt-home">
    <section class="panel rt-hm-hero" data-testid="rt-home-main"><div class="rt-hm-hero-main">${top
      ? `<p class="rt-hero-eyebrow">Главное сейчас</p><h2>${short(top.a.text)}</h2><p class="rt-hm-hero-sub">${ic("route")}<span>${esc(top.r.name)}</span></p><div class="row">${btn(`${ic("arrow-right")} ${esc(top.a.cta || "Открыть")}`, go(top), "", 'data-testid="rt-home-main-go"')}</div>`
      : `<p class="rt-hero-eyebrow">Сегодня</p><h2>Срочных дел нет</h2><p class="rt-hm-hero-sub">${ic("check")}<span>Можно сделать расчёт для нового клиента или спланировать следующий объект.</span></p><div class="row">${btn(`${ic("plus")} Создать проект`, "home-new", "primary")}</div>`}</div>
      <div class="rt-hm-stats" data-testid="rt-home-kpis">${stat(mine.length, plural(mine.length, "дело за вами", "дела за вами", "дел за вами"), 'data-rt-scroll="rt-today"')}${stat(wait.length, "ждём заказчика", 'data-rt-scroll="rt-today"')}${stat(HOME_LEADS.length, plural(HOME_LEADS.length, "новое обращение", "новых обращения", "новых обращений"), 'data-action="nav:clients"')}</div></section>
    <div class="rt-hm-cols">
      <section class="panel stack rt-today" id="rt-today" data-testid="rt-today"><div class="row between"><h2>Дела на сегодня</h2></div>
        <div class="rt-hm-list">${shown.join("") || '<p class="muted">Других дел на сегодня нет.</p>'}</div>
        ${items.length > 4 ? `<button type="button" class="rt-tg-more" data-rt-action="home-all" data-testid="rt-home-all">${s.homeAll ? `${ic("chevron-up")} Свернуть` : `${ic("chevron-down")} Показать ещё ${items.length - 4}`}</button>` : ""}
        ${wait.length ? `<details class="rt-hm-wait" data-testid="rt-home-wait"><summary>${ic("hourglass")}<span>Ждём заказчика · ${wait.length}</span>${ic("chevron-down")}</summary><div class="rt-hm-list">${wait.map((x) => row(x, true)).join("")}</div></details>` : ""}</section>
      <section class="panel stack" data-testid="rt-home-routes"><div class="row between"><h2>Мои проекты</h2><button type="button" class="linkbtn" data-rt-action="home-open">Все · ${live.length}</button></div>
        <div class="rt-hm-routes">${live.slice(0, 3).map(route).join("")}</div>
        <button type="button" class="rt-hm-new" data-rt-action="home-new" data-testid="rt-home-new">${ic("plus")} Создать проект</button></section>
    </div>
    ${quick}
    <div class="rt-hm-foot"><div class="rt-hm-cell" data-testid="rt-home-money">${ic("wallet")}<span><small>Деньги по проектам</small><strong>Получено ${rub(received)} · осталось получить ${rub(toGet)}</strong></span><button type="button" class="linkbtn" data-rt-action="home-open">Проекты</button></div>${bonusCell}</div></div>`;
}
/* Блок «Проекты клиента» в карточке клиента. */
export function routesClientBlock(config, clientName) {
  cliSrc = config.clients || cliSrc;
  ic = config.icon || ic;
  const s = ws(config.key, false);
  const list = s.routes.filter((r) => r.customer?.members.some((m) => m.name === clientName));
  return `<section class="panel stack rt-client" data-testid="rt-client-block"><div class="row between"><h3>Проекты клиента</h3>${btn(`${ic("plus")} Создать проект`, `home-new:${esc(clientName)}`, "rt-btn-sm")}</div>
    ${list.map((r) => `<div class="rt-row"><div class="rt-row-main"><button type="button" class="rt-link" data-rt-action="home-go:${r.id}:tab:overview">${esc(r.name)}</button><small>${esc(r.role)} · ${STATE[r.state][0]} · ${routeProgress(r)}%</small></div><strong class="rt-sum">${routeTotal(r) ? rub(routeTotal(r)) : ""}</strong></div>`).join("") || '<p class="muted">Проектов с этим клиентом пока нет. Создайте проект, чтобы сделать расчёт и вести ремонт по этапам.</p>'}</section>`;
}
/* Раздел «Калькулятор»: список проектов для кнопки «В проект» и приём готового расчёта в этап проекта.
   Расчёт приходит строками (материалы и работы) и открывается в проекте как обычный расчёт этапа. */
export function routesHubTargets(key, empty) {
  const s = ws(key, !!empty);
  return s.routes.filter((r) => r.state !== "done" && !r.archived && !r.deleted).map((r) => ({ id: r.id, name: r.name, customer: r.customer?.title || "", stages: r.stages.map((x) => ({ id: x.id, name: stageById(x.id).name, icon: stageById(x.id).icon })) }));
}
/* К какой работе и этапу относится расчёт из раздела «Калькулятор». У двух калькуляторов код в разделе другой (кладка, кровля);
   у потолков калькулятора внутри проекта нет, но работа «Потолки» в этапе есть. «Весь ремонт» к одному этапу не относится. */
const HUB_CALC = { brick: "masonry", roofing: "roof" };
const hubWork = (calcId) => { const cw = calcWork(HUB_CALC[calcId] || calcId); return cw ? workById(cw.work) : calcId === "ceiling" ? workById("ceiling") : null; };
export function routesHubStage(calcId) { const w = hubWork(calcId); return w ? { id: w.stage, name: stageById(w.stage).name, work: w.name } : null; }
export const routesHubStageInfo = (id) => { const x = stageById(id); return x ? { id: x.id, name: x.name, icon: x.icon } : null; };
/* «Весь ремонт»: расчёт делится по этапам. В каждый этап проекта ложится своя часть (материалы и работы); этапа нет в проекте — он добавляется. */
function hubAddAll(s, r, sum) {
  const ids = [...new Set([...(sum.lines || []), ...(sum.works || [])].map((l) => String(l.k || "").replace(/^x?[mw]_/, "")))].filter((x) => stageById(x) && [...(sum.lines || []), ...(sum.works || [])].some((l) => String(l.k || "").endsWith("_" + x) && Number(l.sum) > 0));
  if (!ids.length) return false;
  ids.forEach((sid) => {
    if (!r.stages.some((x) => x.id === sid)) r.stages.push(mkStage(sid));
    const mine = [...(sum.lines || []), ...(sum.works || [])].filter((l) => String(l.k || "").endsWith("_" + sid)), st = stageById(sid);
    const part = (l) => ({ k: /^x?m_/.test(l.k) ? "m" : "w", name: String(l.n || st.name).slice(0, 120), unit: l.unit || "этап", qty: Math.round((Number(l.qty) || 1) * 100) / 100, price: Math.round((Number(l.sum) || 0) / (Number(l.qty) || 1)) });
    r.calcs.push(mkCalc({ title: `${sum.title} · ${st.name}`, work: st.works[0].id, stage: sid, source: "manual", hub: sum.calcId, lines: mine.map(part) }));
  });
  r.stages.sort((a, b) => RT_STAGES.findIndex((x) => x.id === a.id) - RT_STAGES.findIndex((x) => x.id === b.id));
  s.top = "routes"; s.wizard = null; s.view = "route"; s.routeId = r.id; s.tab = "calcs";
  return true;
}
export function routesHubAdd(key, empty, routeId, stageId, sum) {
  const s = ws(key, !!empty), r = s.routes.find((x) => x.id === routeId), stg = r?.stages.find((x) => x.id === stageId) || r?.stages[0];
  if (r && sum?.calcId === "all") return hubAddAll(s, r, sum);
  if (!r || !stg || !sum) return false;
  const row = (k) => (l) => ({ k, name: String(l.n || "Позиция").slice(0, 120), unit: l.unit || "шт", qty: Math.round((Number(l.qty) || 1) * 100) / 100, price: Math.round((Number(l.sum) || 0) / (Number(l.qty) || 1)) });
  const made = mkCalc({ title: sum.title, work: hubWork(sum.calcId)?.id || stg.works[0], stage: stg.id, source: "manual", hub: sum.calcId, lines: [...(sum.lines || []).map(row("m")), ...(sum.works || []).map(row("w"))] });
  r.calcs.push(made);
  s.top = "routes"; s.wizard = null; s.view = "calc"; s.routeId = r.id; s.tab = "calcs"; s.calcId = made.id;
  return true;
}

/* «Весь ремонт» в разделе «Калькулятор»: у партнёров это тот же мастер, что в «Проекты → Новый проект» (объект, расчёт с правками и условиями, мои этапы, заказчик).
   Расчёт сохраняется проектом. Кнопки «К проектам» внутри раздела нет. */
export function routesHubWizard(key, empty, icon) {
  ic = icon || ic; djOrg = String(key).split(":")[0] === "company" ? "company" : "specialist";
  const s = ws(key, !!empty);
  if (s.hubWiz && s.view === "route") {
    const x = s.routes.find((q) => q.id === s.routeId);
    if (x) return `<section class="panel stack rt-hubdone" data-testid="ch-all-done"><div class="rt-hubdone__ic">${ic("circle-check")}</div><h3>Проект «${esc(x.name)}» создан</h3><p class="small">Расчёт всего ремонта сохранён в проекте: суммы по этапам, условия и «Не входит в стоимость».</p><div class="rt-wizard-foot"><button type="button" class="btn" data-ch-action="all-new" data-testid="ch-all-new">Новый расчёт</button><button type="button" class="btn primary" data-ch-action="all-open" data-testid="ch-all-open">Открыть проект</button></div></section>`;
  }
  if (!(s.view === "new" && s.wizard)) { s.top = "routes"; s.view = "new"; s.wizard = newWizard(); }
  s.hubWiz = true;
  const html = renderWizard(s, key).replace(/<button type="button" class="rt-back" data-rt-action="list">[\s\S]*?<\/button>/, "");
  return `<div class="stack rt-section" data-testid="routes-section" data-rt-view="new" data-rt-page="new">${html}</div>`;
}
export function routesHubWizardNew(key) { const s = ws(key, false); s.top = "routes"; s.view = "new"; s.wizard = newWizard(); s.hubWiz = true; }
export function routesHubWizardOpen(key) { const s = ws(key, false); s.hubWiz = false; s.top = "routes"; }

export function primeRoutesView(key, view, extra = {}) {
  const s = ws(key, false);
  s.top = "routes"; s.view = "list"; s.wizard = null;
  /* Демо: вариант передачи заказа монтажника с оплатой через прораба (rt_tr_pay=foreman). */
  if (extra.trPay === "foreman") transfersOf(s).forEach((x) => { x.pay = "foreman"; });
  const r1 = s.routes.find((r) => r.id === "r1") || s.routes[0];
  if (!r1) return;
  const open = (tab) => { s.view = "route"; s.routeId = r1.id; s.tab = tab; };
  if (view === "new") { s.view = "new"; s.wizard = newWizard(); }
  else if (["overview", "stages", "calcs", "buy", "team", "money", "files"].includes(view)) open(view);
  else if (view === "buys") { s.top = "buys"; s.buyShow = "todo"; s.buyRoute = ""; s.buyStage = ""; }
  else if (view === "stage") { open("stages"); s.view = "stage"; s.stageId = r1.stages.some((x) => x.id === extra.stage) ? extra.stage : "L1-7"; s.stageTab = "tasks";
    const st = r1.stages.find((x) => x.id === s.stageId);
    if (st && hasDoors(st) && extra.calc) { let c = null; try { c = JSON.parse(extra.calc); } catch (_) { c = null; } if (c) applyDoorCalc(r1, st, c); } }
  else if (view === "calc") { open("calcs"); s.view = "calc"; s.calcId = (r1.calcs.find((c) => c.calc === "tile") || r1.calcs[0])?.id; }
  else if (view === "offer") { open("calcs"); s.view = "offer"; if (!r1.offer) r1.offer = newOffer({ date: "06.11.2026", status: "approved", okDate: "08.11.2026", touched: true, sentTotal: estTotal(r1.estimate), note: "Начать можем 10 ноября. Черновые материалы закупаю со скидкой партнёра.", log: [{ text: "Согласовано заказчиком: Семён Рогов", t: "08.11.2026" }, { text: "Отправлено в кабинет RemCard", t: "06.11.2026" }] }); }
  else if (view === "request") { open("stages"); s.view = "request"; s.stageId = "L1-7"; s.reqView = "form"; s.reqFrom = "stage"; }
  else if (view === "replies") { open("stages"); s.view = "request"; s.stageId = "L1-7"; s.reqView = "replies"; s.reqFrom = "stage";
    const st = r1.stages.find((x) => x.id === "L1-7"), q = st && reqOf(r1, st);
    if (q && !q.replies.length) { const items = buyItems(r1, st).all.filter((x) => !st.buy?.done[x.key] && !q.off[x.key]); Object.assign(q, { touched: true, sellers: ["sl2", "sl3"], sent: { sl2: true, sl3: true }, linkSent: true }); demoReplies(q, items, SELLERS);
      q.log = [{ text: "Пришли ответы продавцов: 3", t: "сегодня, 10:15" }, { text: "Отправлено ссылкой в Telegram или MAX", t: "вчера, 16:30" }, { text: `Отправлено продавцам RemCard: ЭлектроСантех, Инженерный центр «Контур» · ${posRu(items.length)}`, t: "вчера, 16:20" }, ...q.log]; } }
  else if (view === "tasks" || view === "rates") s.top = view;
  else if (view === "people") { s.top = "people"; s.person = ""; }
}

let bound = false;
/* Переход из КП в профиль за названием и логотипом: в профиле показывается ссылка назад к КП. */
let brandTripKey = "";
export function routesBrandReturn(key) { return brandTripKey === key ? `<button type="button" class="rt-back rt-kp-return" data-action="kp-profile:return" data-kp-profile-return data-testid="rt-kp-profile-return">${ic("arrow-left")}<span>Вернуться к КП</span></button>` : ""; }
export function routesBrandReturnClear() { brandTripKey = ""; }
export function hydrateRoutes(config) {
  if (bound) return;
  bound = true;
  const cur = () => ws(config.key(), config.empty());
  const active = () => !!document.querySelector('[data-testid="routes-section"], [data-rt-scope], [data-testid="rt-home"], [data-testid="rt-today"], [data-testid="rt-client-block"], dialog[open] .rt-dialog');
  /* Переход на следующий экран: экран всегда начинается сверху, новое содержимое въезжает, полоса вопросов доезжает до нового значения. */
  const enter = (dir, prevBar) => {
    const sec = document.querySelector('[data-testid="routes-section"]'), wz = sec?.querySelector('[data-testid="rt-wizard"], .rt-wizard-sub');
    window.scrollTo(0, wz ? Math.max(0, Math.round(sec.getBoundingClientRect().top + window.scrollY - 12)) : 0);
    const box = wz ? wz.querySelector(".rt-q") || wz : sec;
    if (!box) return;
    box.classList.remove("rt-enter", "rt-enter-back"); void box.offsetWidth; box.classList.add(dir === "back" ? "rt-enter-back" : "rt-enter");
    const bar = wz?.querySelector(".rt-q-bar i");
    if (bar && prevBar) { const to = bar.style.width; bar.style.transition = "none"; bar.style.width = prevBar; void bar.offsetWidth; bar.style.transition = ""; bar.style.width = to; }
    (wz || sec).querySelector(".rt-q-title, .rt-plan-head h3, .rt-offer-head h2")?.focus({ preventScroll: true });
  };
  /* Мастер, открытый по прямой ссылке, тоже начинается с верха экрана. */
  { let stop = false; const off = () => { stop = true; };
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((ev) => window.addEventListener(ev, off, { once: true, passive: true }));
    const first = () => { if (stop) return; const sec = document.querySelector('[data-testid="routes-section"]'); if (sec?.querySelector('[data-testid="rt-wizard"], .rt-wizard-sub') && window.scrollY === 0) window.scrollTo(0, Math.max(0, Math.round(sec.getBoundingClientRect().top - 12))); };
    [0, 200, 600, 1200].forEach((ms) => setTimeout(first, ms)); }
  /* Карта проекта шире экрана (12 этапов дома) — показываем текущий этап по центру. */
  const centerTrack = () => { const w = document.querySelector(".rt-track-wrap"), a = w?.querySelector(".is-active, .is-review, .is-mine.is-todo"); if (w && a && w.scrollWidth > w.clientWidth + 4) w.scrollLeft = a.offsetLeft - (w.clientWidth - a.offsetWidth) / 2; };
  const rerender = (top) => { const prevBar = top ? document.querySelector(".rt-q-bar i")?.style.width : ""; config.refresh(); if (top) enter(top, prevBar); centerTrack(); };
  setTimeout(centerTrack, 60); setTimeout(centerTrack, 600);
  const say = (m) => config.notify(m);
  /* Печать листа А4 — одна для КП и заявки на материалы. */
  const printSheet = (sel) => { const sheet = document.querySelector(sel); if (!sheet) return false;
    let box = document.getElementById("rt-print"); if (!box) { box = document.createElement("div"); box.id = "rt-print"; document.body.append(box); }
    box.innerHTML = sheet.outerHTML; document.documentElement.classList.add("rt-printing");
    const done = () => { document.documentElement.classList.remove("rt-printing"); box.innerHTML = ""; };
    window.addEventListener("afterprint", done, { once: true });
    say("В продукте сразу скачается PDF-файл. В макете открывается печать листа: выберите «Сохранить как PDF».");
    setTimeout(() => { try { window.print(); } catch {} setTimeout(done, 1500); rerender(); }, 150);
    return true; };
  /* После действия, которое меняет «что дальше» (все задачи выполнены, этап сдан, этап принят), страница переходит к блоку следующего действия. */
  const toNext = () => { const box = document.querySelector('[data-testid="rt-next"]'); if (!box) return; const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.setAttribute("tabindex", "-1"); box.classList.remove("is-flash"); void box.offsetWidth; box.classList.add("is-flash");
    box.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); box.focus({ preventScroll: true }); };
  const stageOf = (s, r) => r?.stages.find((x) => x.id === s.stageId);
  const buyAt = (t, s) => { const [rid, sid] = (t.closest?.("[data-rt-buy-at]")?.dataset.rtBuyAt || "").split(":"); return s.routes.find((x) => x.id === rid)?.stages.find((x) => x.id === sid); };
  const addPhoto = (st, step, cat) => { const n = st.photos.filter((p) => (p.step || "") === (step || "")).length + 1; st.photos.push({ id: id("p"), title: step ? `${catRu(cat) || "Фото"} ${n}` : `Фото ${st.photos.length + 1}`, show: false, date: today, ...(step ? { step } : {}), ...(cat ? { cat } : {}) }); };
  const calcOf = (s, r) => r?.calcs.find((x) => x.id === s.calcId);
  const toOwn = (c) => { if (c.source === "calc") { c.source = "own"; } };
  const today = "сегодня";
  let wqTimer = null;
  const planOf = (s) => { const p = s.view === "new" && s.wizard ? s.wizard.plan || (s.wizard.plan = {}) : routeOf(s)?.estimate; if (p) { p.own = p.own || {}; p.items = p.items || {}; p.conds = p.conds || {}; p.condsOwn = p.condsOwn || []; p.exclOff = p.exclOff || []; p.exclOwn = p.exclOwn || []; } return p; };
  const numDec = (v) => Math.max(0, +String(v).replace(/[\s₽%]/g, "").replace(",", ".") || 0);
  const condAdd = (s) => {
    const p = planOf(s), d = s.condDraft || (s.condDraft = { label: "", value: "", kind: "add-rub", err: "" }), label = d.label.trim(), [, unit, off] = COND_KIND[d.kind] || COND_KIND["add-rub"], v = numDec(d.value);
    d.err = !label ? "Напишите, что учесть." : v <= 0 ? "Укажите значение больше нуля." : unit === "pct" && v > 100 ? "Процент не может быть больше 100." : p.condsOwn.length >= 10 ? "Можно добавить до 10 своих условий." : [...PRICE_CONDS, ...p.condsOwn].some((x) => x.label.toLowerCase() === label.toLowerCase()) ? "Такое условие уже есть в списке." : "";
    if (!d.err) { p.condsOwn = [...p.condsOwn, { id: id("pc"), label, unit, off, value: v }]; d.label = ""; d.value = ""; }
    rerender();
    document.querySelector(`[data-rt-cond-draft="${d.err && label ? "value" : "label"}"]`)?.focus({ preventScroll: true });
    if (!d.err) say(`Условие «${label}» учтено в стоимости.`);
  };
  const exclAdd = (s) => {
    const p = planOf(s), d = s.exclDraft || (s.exclDraft = { text: "", err: "" }), text = d.text.trim(), e2 = s.view === "new" ? estimate(s.wizard.obj) : routeOf(s)?.estimate;
    d.err = !text ? "Напишите, что не входит в стоимость." : p.exclOwn.length >= 10 ? "Можно добавить до 10 своих пунктов." : [...(e2?.exclusions || []), ...p.exclOwn].some((x) => x.toLowerCase() === text.toLowerCase()) ? "Такой пункт уже есть." : "";
    if (!d.err) { p.exclOwn = [...p.exclOwn, text]; d.text = ""; }
    rerender();
    document.querySelector('[data-rt-excl-draft="text"]')?.focus({ preventScroll: true });
  };
  const numRub = (v) => Math.max(0, Math.round(+String(v).replace(/[\s₽]/g, "").replace(",", ".") || 0));
  const planOwnSet = (s, t) => { const p = planOf(s); if (!p) return; if (String(t.value).trim() === "") delete p.own[t.dataset.rtPlanOwn]; else p.own[t.dataset.rtPlanOwn] = numRub(t.value); };
  const recoOwnAdd = (w) => {
    const d = w.recoDraft || (w.recoDraft = { title: "", step: "", err: "" }), title = d.title.trim(), own = w.recoOwn || [];
    d.err = !title ? "Напишите задачу." : !d.step ? "Выберите подэтап, в который попадёт задача." : own.length >= 20 ? "В проект можно добавить до 20 своих пунктов." : own.some((x) => x.step === d.step && x.title.toLowerCase() === title.toLowerCase()) ? "Такой пункт в этом подэтапе уже есть." : "";
    if (!d.err) { w.recoOwn = [...own, { id: id("ko"), title, step: d.step }]; d.title = ""; }
    rerender();
    document.querySelector(`[data-rt-reco-draft="${d.err && title ? "step" : "title"}"]`)?.focus({ preventScroll: true });
    if (!d.err) say(`Свой пункт добавлен в подэтап «${l2ById(d.step)?.title || ""}».`);
  };
  const planItemAdd = (s, sid) => {
    const p = planOf(s), d = s.planDraft || (s.planDraft = { label: "", sum: "", err: "" }), label = d.label.trim(), sum = numRub(d.sum), list = p.items[sid] || [];
    d.err = !label ? "Напишите, что добавить." : sum <= 0 ? "Укажите сумму в рублях." : list.length >= 10 ? "В этапе может быть до 10 своих пунктов." : list.some((x) => x.label.toLowerCase() === label.toLowerCase()) ? "Такой пункт в этапе уже есть." : "";
    if (!d.err) { p.items[sid] = [...list, { id: id("pi"), label, sum }]; d.label = ""; d.sum = ""; }
    rerender();
    document.querySelector(`[data-rt-plan-item="${d.err && label ? "sum" : "label"}"]`)?.focus({ preventScroll: true });
  };
  const customAdd = (w) => {
    const i = w.obj, d = i.customDraft || (i.customDraft = { label: "", sum: "", err: "" }), label = d.label.trim(), sum = customNum(d.sum), m2 = d.mode !== "sum";
    d.err = !label ? "Напишите, что добавить." : sum <= 0 ? (m2 ? "Укажите цену за м² в рублях." : "Укажите сумму в рублях.") : i.custom.length >= 10 ? "Можно добавить до 10 своих пунктов." : i.custom.some((x) => x.label.toLowerCase() === label.toLowerCase()) ? "Такой пункт уже есть." : "";
    if (!d.err) { i.custom.push(m2 ? { id: id("o"), label, mode: "m2", perM2: sum, sum: 0, on: true } : { id: id("o"), label, mode: "sum", sum, on: true }); d.label = ""; d.sum = ""; }
    rerender();
    document.querySelector(`[data-rt-custom="${d.err && label ? "sum" : "label"}"]`)?.focus();
  };
  const wqNext = (w) => { clearTimeout(wqTimer); w.auto = false; const v = wqVisible(w), q = wqCur(w); if (!q.valid(w.obj)) return; if (fn(q.last, w.obj) || w.q >= v.length - 1) w.step = 2; else w.q += 1; rerender(true); };

  /* «План по задаче» — те же поля, что в навигаторе на сайте: плановая дата, плановая сумма, ответственный, заметка. */
  function taskDialog(s, rid, sid, tid) {
    const r = s.routes.find((x) => x.id === rid), st = r?.stages.find((x) => x.id === sid), t = st?.tasks.find((x) => x.id === tid);
    if (!t) return;
    const l2 = t.step ? l2ById(t.step) : null, lead = leads(r), locked = st.status === "done", tm = timerOf(t);
    const people = [...new Set([ME, ...(lead ? r.team.map((m) => m.name) : []), t.who])];
    const places = stepGroups(st).filter((g) => g.l2).flatMap((g) => [[g.id, g.l2.title], ...g.subs.map((x) => [`${g.id}|${x.id}`, `— ${x.sub.title}`])]), place = places.some(([v]) => v === `${t.step}|${t.sub}`) ? `${t.step}|${t.sub}` : places.some(([v]) => v === t.step) ? t.step : "";
    config.openDialog("План по задаче", `<form class="stack rt-dialog rt-taskdlg" data-rt-form="task-meta:${rid}:${sid}:${tid}" data-testid="rt-task-dialog">
      <div class="rt-taskdlg-head"><strong>${esc(t.title)}</strong><small>${esc(stageById(sid).name)}${l2 ? ` · ${esc(l2.title)}` : " · своя задача"}</small></div>
      ${tm ? `<p class="notice rt-note">${ic("hourglass")}<span><strong>${esc(tm.title)}: ${(() => { const x = timerState(st, tm); return x?.over ? `пауза выдержана ${dm(x.end)}` : x ? `идёт, до ${dm(x.end)}` : pauseRu(tm.durationHours); })()}.</strong> ${esc(tm.warningText || tm.description || "")}</span></p>` : ""}
      ${t.nav ? "" : `<label class="field">Название задачи<input name="title" value="${esc(t.title)}" ${locked ? "disabled" : ""}></label>`}
      <div class="rt-form"><label class="field">Плановая дата<input type="date" name="date" value="${esc(t.date || "")}" ${locked ? "disabled" : ""}></label>
      <label class="field">Плановая сумма, ₽<input name="sum" inputmode="numeric" value="${t.sum || ""}" placeholder="по желанию" ${locked ? "disabled" : ""}></label></div>
      <label class="field">Ответственный<select name="who" ${lead && !locked ? "" : "disabled"}>${people.map((n) => `<option value="${esc(n)}" ${n === t.who ? "selected" : ""}>${n === ME ? "Я" : esc(n)}</option>`).join("")}</select><small>${lead ? "Список — команда проекта. Нового человека добавьте кнопкой «Поручить» на этапе или во вкладке «Команда». Задача появится у ответственного в «Моих задачах»." : `Ответственного меняет ${leadNom(r).toLowerCase()}.`}</small></label>
      ${places.length ? `<label class="field">Подэтап<select name="place" data-testid="rt-task-place" ${locked ? "disabled" : ""}>${places.map(([v, tt]) => `<option value="${v}" ${v === place ? "selected" : ""}>${esc(tt)}</option>`).join("")}${place ? "" : '<option value="" selected>Без подэтапа</option>'}</select></label>` : ""}
      <label class="field">Заметка<textarea name="note" rows="2" placeholder="Что важно не забыть" ${locked ? "disabled" : ""}>${esc(t.note || "")}</textarea></label>
      <small>Плановые поля необязательны. Сумма — ваш ориентир: в смету заказчика и в расходы она не попадает. Заказчик заметки и суммы по задачам не видит.</small>
      <div class="rt-dialog-foot">${!t.nav && !locked ? `<button type="button" class="btn" data-rt-action="task-del:${rid}:${sid}:${tid}" data-testid="rt-task-del">${ic("trash-2")} Удалить</button>` : "<span></span>"}<div class="row"><button type="button" class="btn" data-action="close-dialog">Отмена</button>${locked ? "" : '<button type="submit" class="btn primary" data-testid="rt-task-save">Сохранить</button>'}</div></div>
    </form>`);
  }
  function assignDialog(s, r, stId, key, subId) {
    const st = r.stages.find((x) => x.id === stId) || currentStage(r);
    const steps = stepGroups(st).filter((g) => g.l2), meta = stageById(st.id);
    const sel = key && steps.some((g) => g.id === key) ? key : "*";
    const tasksOf = (k) => (k === "*" ? st.tasks : st.tasks.filter((t) => t.step === k));
    const curFor = (k) => { const a = whoSet(tasksOf(k)); return a.length === 1 && a[0] !== ME ? a[0] : ""; };
    const keys = [...steps.map((g) => g.id), "*"], cur0 = curFor(sel);
    const person = (m) => whoRow(m.name, m.name, `${m.staff ? whoSub(m) : `${esc(m.role)}${/ссылк/i.test(m.access) ? " · по ссылке" : /отправлено/i.test(m.access) ? " · приглашён" : ""}`}<i class="rt-who-cur"> · отвечает сейчас</i>`, { on: m.name === cur0, cur: cur0 === m.name, attrs: `data-rt-who-works="${esc(keys.filter((k) => curFor(k) === m.name).join(" "))}" ${seesAttr(seesOf(m))}` });
    const staff = staffOf(s, config.key()).filter((m) => !r.team.some((x) => x.name === m.name)).map((m) => ({ name: m.name, role: m.role, staff: true }));
    config.openDialog(`Поручить: ${meta.name}`, `<form class="stack rt-dialog rt-assign" data-rt-form="assign:${st.id}" data-testid="rt-assign-form">
      ${steps.length ? `<fieldset class="rt-assign-block"><legend>Что поручаете</legend><div class="rt-works">${[...steps.map((g, k) => [g.id, `${k + 1}. ${g.l2.title}`]), ["*", "Весь этап"]].map(([k, t]) => `<label class="rt-work"><input type="radio" name="work" value="${k}" data-rt-assign-work ${k === sel ? "checked data-coop-autofocus" : ""}><span>${esc(t)}</span></label>`).join("")}</div></fieldset>
      <div class="rt-assign-tasks" data-rt-assign-tasks data-sel="${sel}">${steps.map((g) => { const open = g.tasks.filter((t) => !t.done); return `<div class="rt-atasks" data-step="${g.id}" data-testid="rt-assign-tasks"${g.id === sel ? "" : " hidden"}><div class="rt-atasks-head"><span>Какие задачи · невыполненных ${open.length}</span>${open.length > 1 ? `<button type="button" class="linkbtn" data-rt-action="assign-all:${g.id}" data-testid="rt-assign-all">Снять все</button>` : ""}</div>${open.length ? `<div class="rt-atasks-list">${[{ id: "", tasks: open.filter((t) => !g.subs.some((x) => x.id === t.sub)) }, ...g.subs.map((x) => ({ id: x.id, title: x.sub.title, tasks: open.filter((t) => t.sub === x.id) }))].filter((x) => x.tasks.length).map((x) => `${x.title ? `<p class="rt-atasks-sub">${esc(x.title)}</p>` : ""}${x.tasks.map((t) => `<label class="rt-check"><input type="checkbox" name="t" value="${t.id}" ${!subId || g.id !== sel || t.sub === subId ? "checked" : ""}><span>${esc(t.title)}<small>сейчас: ${t.who === ME || !t.who ? "вы" : esc(t.who)}</small></span></label>`).join("")}`).join("")}</div><small class="muted">Снимите галочку с задач, которые остаются у прежнего ответственного.</small>` : `<small class="muted">Все задачи подэтапа выполнены — поручать нечего.</small>`}</div>`; }).join("")}<p class="small muted rt-atasks-all" data-step="*"${sel === "*" ? "" : " hidden"}>Весь этап: все невыполненные задачи — ${st.tasks.filter((t) => !t.done).length}. Чтобы у задач были разные ответственные, выберите подэтап и отметьте нужные задачи.</p></div>` : `<input type="hidden" name="work" value="*"><p class="small muted">Поручаете все невыполненные задачи этапа — ${st.tasks.filter((t) => !t.done).length}. Отдельную задачу можно поручить в самой задаче: кнопка «…» в строке.</p>`}
      <fieldset class="rt-assign-block"><legend>Кому</legend><div class="rt-who-list" data-rt-who-list data-work="${sel}">
        ${[...r.team, ...staff].map(person).join("")}
        ${whoLink(false, true)}
        ${whoRow("__find", "Найти партнёра", "Поиск по партнёрам RemCard", { alt: true, icon: "search", testid: "rt-who-find", attrs: seesAttr(seesDefault(false)) })}
      </div>
      ${whoLinkName()}</fieldset>
      <div class="rt-form rt-assign-terms"><label class="field">Срок<input type="date" name="due"></label>
      ${leads(r) && r.scope === "whole" ? `<label class="field">Сумма в фонд оплаты, ₽<input name="sum" inputmode="numeric" placeholder="Можно внести позже"></label>` : ""}</div>
      ${seesBlock(seesOf(r.team.find((m) => m.name === cur0) || {}))}
      <p class="rt-assign-note">${ic("lock")}<span>Задачи без галочки останутся у прежнего ответственного. Что видит исполнитель, можно изменить позже: «Команда» → «Доступ».</span></p>
      <div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="rt-assign-save">${ic("user-check")} Поручить</button></div>
    </form>`);
  }
  const COPY_SCOPE = `<div class="notice rt-note">${ic("info")}<span><b>Перенесём:</b> этапы и задачи без отметок о выполнении, расчёты и смету, список работ.</span></div><div class="notice rt-note">${ic("lock")}<span><b>Не перенесём:</b> сроки, фото и файлы, расходы, покупки и оплаты, команду и ссылки, данные заказчика и адрес объекта.</span></div>`;
  const xferMates = (r) => ((r && r.team) || []).filter((m) => /^В RemCard/.test(m.access || ""));
  const xferUrl = (r) => `https://prof.remcard.ru/projects?transfer=${r.id.toUpperCase()}-DEMO`;
  function xferDialog(r, who) {
    const mates = xferMates(r);
    if (!mates.length) who = "link";
    const opt = (v, title, sub, off) => `<button type="button" class="rt-pick${who === v ? " is-on" : ""}" aria-pressed="${who === v}" ${off ? "disabled" : ""} data-rt-action="xfer-set:${v}:${r.id}" data-testid="rt-xfer-${v}"><strong>${title}</strong><small>${sub}</small></button>`;
    config.openDialog("Передать проект", `<div class="stack rt-dialog" data-testid="rt-xfer-dialog">
      <p class="small">Новый ведущий получит проект целиком: команду, деньги, ссылки и журнал. Пока он не принял передачу, проект остаётся у вас.</p>
      <div class="stack"><b>Кому</b><div class="rt-picks rt-picks--2">${opt("team", "Коллега из команды", mates.length ? "участник проекта с аккаунтом RemCard" : "в команде нет специалистов с аккаунтом RemCard", !mates.length)}${opt("link", "По ссылке", "специалист RemCard не из команды")}</div></div>
      ${who === "team" ? `<label class="field">Коллега<select id="rt-xfer-mate" data-testid="rt-xfer-mate">${mates.map((m) => `<option value="${esc(m.name)}">${esc(m.name)} · ${esc(m.role)}</option>`).join("")}</select></label>` : ""}
      <div class="notice rt-note">${ic("info")}<span>${who === "link" ? "Ссылка одноразовая и действует 7 дней. " : ""}После принятия вы станете исполнителем по своим задачам. Вернуть проект сможет только новый ведущий.</span></div>
      <div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="button" class="btn primary" data-rt-action="xfer-yes:${r.id}" data-testid="rt-xfer-yes">${ic(who === "link" ? "link" : "send")} ${who === "link" ? "Создать ссылку" : "Отправить"}</button></div></div>`);
  }
  function xferLinkDialog(r) {
    config.openDialog("Ссылка для передачи проекта", `<div class="stack rt-dialog" data-testid="rt-xfer-link-dialog"><p class="small">Отправьте ссылку специалисту RemCard. Он войдёт в свой кабинет, увидит проект «${esc(r.name)}» и примет его. Ссылка одноразовая и действует 7 дней.</p>
      ${linkShare(xferUrl(r), "rt-xfer-url", "xfer-copy", "demo:Ссылка уйдёт специалисту через бота RemCard.")}
      <small>Пока проект не принят, он остаётся у вас. Отменить передачу можно в меню «Ещё».</small></div>`);
  }
  function xferInDialog(r) {
    config.openDialog("Вам передают проект", `<div class="stack rt-dialog" data-testid="rt-xfer-in-dialog"><p class="small">${esc(r.incoming.from)} передаёт вам проект «${esc(r.name)}». После принятия вы станете ведущим.</p>
      <div class="notice rt-note">${ic("info")}<span><b>Перейдёт к вам:</b> команда, деньги, ссылки и журнал проекта. Прежний ведущий останется исполнителем по своим задачам.</span></div>
      <div class="rt-dialog-foot"><button type="button" class="btn" data-rt-action="xfer-in-no:${r.id}" data-testid="rt-xfer-in-no">Отказаться</button><button type="button" class="btn primary" data-rt-action="xfer-in-yes:${r.id}" data-testid="rt-xfer-in-yes">${ic("check")} Принять</button></div></div>`);
  }
  function exportDialog(r, e) {
    const opt = (k, v, title, sub) => `<button type="button" class="rt-pick${e[k] === v ? " is-on" : ""}" aria-pressed="${e[k] === v}" data-rt-action="export-set:${k}:${v}:${r.id}" data-testid="rt-exp-${k}-${v}"><strong>${title}</strong><small>${sub}</small></button>`;
    if (r.lead !== ME) e.ver = "client";
    const client = e.ver === "client", zip = e.fmt === "zip", own = r.lead === ME;
    config.openDialog("Скачать проект", `<div class="stack rt-dialog" data-testid="rt-export-dialog">
      <p class="small">Файл можно отправить заказчику или команде. Он открывается без сайта, входа и интернета: данные берутся из проекта на момент скачивания.</p>
      <div class="stack"><b>Версия</b><div class="rt-picks rt-picks--2">${opt("ver", "client", "Для заказчика", "только то, что отмечено «Показать заказчику»")}${own ? opt("ver", "full", "Полная", "всё, включая ваши расходы и закупочные цены") : ""}</div></div>
      <div class="stack"><b>Формат</b><div class="rt-picks rt-picks--2">${opt("fmt", "pdf", "PDF", "один файл для чтения и отправки")}${opt("fmt", "zip", "Архив ZIP", "PDF, таблица Excel, фото и файл данных")}</div></div>
      <div class="notice rt-note">${ic("info")}<span><b>Войдёт:</b> сведения о проекте, этапы и задачи, ${client ? "смета для заказчика, принятые работы, фото «для заказчика»" : "расчёты и смета, покупки, расходы и деньги, команда, все фото и файлы"}${zip ? "; в архиве также таблица Excel со сметой и покупками, папка с фото и файл project.json для переноса" : ""}.</span></div>
      <small>${client ? "Адрес объекта и контакты заказчика включены, только если вы их указали в проекте." : "Полную версию не отправляйте заказчику: в ней ваши внутренние цены и расходы."}</small>
      <button type="button" class="btn rt-linkbtn" data-rt-action="export-preview:${r.id}" data-testid="rt-export-preview">${ic("eye")} Как выглядит PDF</button><div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="button" class="btn primary" data-rt-action="export-go:${r.id}" data-testid="rt-export-go">${ic("download")} Скачать ${zip ? "ZIP" : "PDF"}</button></div></div>`);
  }
  function pdfPreview(r, e) {
    const client = e.ver === "client", src = `project-report.html?ver=${client ? "client" : "full"}`;
    config.openDialog("Как выглядит PDF", `<div class="stack rt-dialog rt-pdfdlg" data-testid="rt-pdf-preview"><p class="small">Образец отчёта: ${client ? "версия «Для заказчика», 3 страницы" : "полная версия, 4 страницы"}. Данные в образце показаны для примера.</p><iframe class="rt-pdf-frame" src="${src}&embed=1" title="Образец PDF-отчёта по проекту" data-testid="rt-pdf-frame"></iframe><div class="rt-dialog-foot"><button type="button" class="btn rt-linkbtn" data-rt-action="export-ask:${r.id}">${ic("arrow-left")} К выбору файла</button><a class="btn" href="${src}" target="_blank" rel="noopener" data-testid="rt-pdf-open">${ic("external-link")} На весь экран</a></div></div>`);
  }
  function shareDialog(r) {
    const url = `https://remcard.ru/route/${r.id.toUpperCase()}-DEMO`;
    config.openDialog("Ссылка для заказчика", `<div class="stack rt-dialog"><p class="small">Заказчик откроет ссылку и увидит проект у себя на remcard.ru в разделе «Мой ремонт»: этапы, смету и всё, что вы отметили «Показать заказчику».</p>
      ${linkShare(url, "rt-share-url", "share-copy", "demo:Ссылка уйдёт заказчику через бота RemCard.")}
      <small>Приглашение и копирование работают так же, как ссылки-приглашения в разделе «Партнёры»: это один общий компонент.</small></div>`);
  }
  function workerLinkDialog(r, name, fresh = false) {
    const url = workerUrl(r, name);
    config.openDialog(`Ссылка для мастера: ${name}`, `<div class="stack rt-dialog" data-testid="rt-worker-link-dialog">${fresh ? `<div class="notice rt-note">${ic("circle-check")}<span><b>Задачи поручены.</b> Отправьте ссылку мастеру — без неё он не попадёт в проект.</span></div>` : ""}<p class="small">Мастер откроет ссылку без регистрации: увидит свои задачи и то, что вы открыли, сможет отмечать выполнение, прикладывать фото и сообщить вам о готовности.</p>
      ${linkShare(url, "rt-share-url", "share-copy", "demo:Ссылка уйдёт мастеру через Telegram или MAX.", "demo:Откроется письмо со ссылкой для мастера.")}
      <small>Ссылку всегда можно найти в проекте: «Команда» → «Ссылка мастеру». Тот же блок копирования и мессенджеров, что у ссылки для заказчика.</small></div>`);
  }
  /* «Команда» → «Доступ»: тот же блок «Что видит исполнитель», что в окне «Поручить». */
  function seesDialog(r, k) {
    const m = r.team[k]; if (!m) return null;
    return config.openDialog(`Доступ: ${m.name}`, `<form class="stack rt-dialog rt-assign" data-rt-form="sees:${k}" data-testid="rt-sees-form">${seesBlock(seesOf(m))}
      <p class="rt-assign-note">${ic("lock")}<span>Действует только в этом проекте${/ссылк/i.test(m.access) ? ", в том числе на странице по ссылке" : ""}.</span></p>
      <div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="rt-sees-save">Сохранить</button></div></form>`);
  }
  /* Распределение в мастере нового проекта. Открывается от этапа («Кто делает») или от человека («Команда проекта»). */
  function wizWhoDialog(s, w, stId, who) {
    const people = wizPeople(s, config.key(), w), stages = wizardStages(w).map((st) => ({ st, works: st.works.filter((x) => w.works.has(x.id)) })).filter((x) => x.works.length);
    const here = stages.find((x) => x.st.id === stId), set = here ? [...new Set(here.works.map((x) => wizWho(w, x.id)))] : [], sel = who || (set.length === 1 ? set[0] : "");
    const group = (g, name, on) => `<div class="rt-wwho-g" data-testid="rt-wwho-stage"><p class="rt-atasks-sub">${esc(g.st.name)}</p><div class="rt-works">${g.works.map((x) => `<label class="rt-work"><input type="checkbox" name="${name}" value="${x.id}" ${on(x) ? "checked" : ""}><span>${esc(x.name)}</span></label>`).join("")}</div></div>`;
    const rest = stages.filter((x) => x !== here);
    config.openDialog(here ? `Кто делает: ${here.st.name}` : sel === "__link" ? "Внешний мастер" : `Что поручить: ${sel}`, `<form class="stack rt-dialog rt-assign rt-wwho" data-rt-form="wiz-who:${here ? here.st.id : ""}" data-testid="rt-wiz-who-form">
      <fieldset class="rt-assign-block"><legend>Кому</legend><div class="rt-who-list" data-rt-who-list>
        ${here ? whoRow(ME, "Я сам", "Работа остаётся за вами", { on: sel === ME, icon: "user", testid: "rt-who-me" }) : ""}
        ${people.map((m) => whoRow(m.name, m.name, whoSub(m), { on: m.name === sel, attrs: `${m.ext ? "data-ext " : ""}${seesAttr((w.sees && w.sees[m.name]) || seesDefault(!!m.ext))}` })).join("")}
        ${whoLink(sel === "__link")}
        ${whoFind(sel === "__find")}
      </div>${whoLinkName()}${whoFindBox()}</fieldset>
      <fieldset class="rt-assign-block"><legend>Что поручаете</legend>${here ? `${group(here, "wk", () => true)}${rest.length ? `<details class="rt-wwho-more" data-testid="rt-wwho-more"><summary>${ic("plus")} Ещё этапы этому же исполнителю</summary>${rest.map((g) => group(g, "wk2", () => false)).join("")}</details>` : ""}` : stages.map((g) => group(g, "wk", (x) => sel !== "__link" && wizWho(w, x.id) === sel)).join("")}</fieldset>
      ${seesBlock(sel === "__link" ? seesDefault(true) : (w.sees && w.sees[sel]) || seesDefault((w.ext || []).includes(sel)))}
      <p class="rt-assign-note">${ic("send")}<span>Сотруднику поручение придёт в кабинет. Для внешнего мастера сразу появится ссылка — её можно скопировать или отправить.</span></p>
      <div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="rt-wiz-who-save">${ic("user-check")} <span class="rt-wwho-go">Поручить</span><span class="rt-wwho-golink">Поручить и получить ссылку</span></button></div>
    </form>`);
  }
  /* Ссылка внешнему мастеру прямо в мастере: та же, что будет в проекте и в окне после создания. */
  function wizLinkDialog(w, name, fresh = false) {
    const parts = wizParts(w, name);
    config.openDialog(`Ссылка для мастера: ${name}`, `<div class="stack rt-dialog" data-testid="rt-wiz-link-dialog"><div class="notice rt-note">${ic("circle-check")}<span><b>${fresh ? "Поручено" : "Поручение"}:</b> ${esc(parts.join("; "))}.</span></div>
      ${linkShare(workerUrl({ id: wizPid(w) }, name), "rt-share-url", "share-copy", "demo:Ссылка уйдёт мастеру через Telegram или MAX.")}
      <small>Мастер откроет ссылку без регистрации и увидит только свои задачи. Задачи появятся у него, когда вы создадите проект. Черновик сохранён в «Проектах».</small>
      <div class="rt-dialog-foot"><span></span><button type="button" class="btn primary" data-action="close-dialog" data-testid="rt-wiz-link-done">Готово</button></div></div>`);
  }
  /* После создания проекта: кому что поручено и ссылки для внешних мастеров — тот же блок копирования, что у ссылки для заказчика. */
  function handoutDialog(r) {
    const ext = (m) => /ссылк/i.test(m.access), links = r.team.filter(ext).length;
    config.openDialog(links ? "Проект создан. Отправьте ссылки мастерам" : "Проект создан. Поручения отправлены", `<div class="stack rt-dialog rt-handout" data-testid="rt-handout">
      ${r.team.map((m, k) => `<div class="rt-handout-row" data-testid="rt-handout-row"><div class="rt-wteam-row is-on"><span class="rt-ava">${esc(initials(m.name))}</span><div class="rt-row-main"><strong>${esc(m.name)}</strong><small class="rt-wteam-parts">${esc(m.part)}</small></div>${ext(m) ? "" : pill("Поручение в кабинете", "good")}</div>${ext(m) ? linkShare(workerUrl(r, m.name), `rt-wl-${k}`, `share-copy:rt-wl-${k}`, "demo:Ссылка уйдёт мастеру через Telegram или MAX.") : ""}</div>`).join("")}
      <small>${links ? "По ссылке мастер увидит свои задачи и то, что вы открыли, — без регистрации. " : ""}Поручения и ссылки всегда есть в проекте: вкладка «Команда».</small>
      <div class="rt-dialog-foot"><span></span><button type="button" class="btn primary" data-action="close-dialog" data-testid="rt-handout-done">Готово</button></div></div>`);
  }
  function workAddDialog(r, st, parent = "") {
    const meta = stageById(st.id), free = leads(r) && !parent ? meta.works.filter((w) => !st.works.includes(w.id)) : [];
    const stepsOf = (w) => (r.obj?.objectType ? navSteps(r.obj, st.id, [w.id]) : []);
    config.openDialog(parent ? "Добавить подэтап внутри" : `Добавить подэтап: ${meta.name}`, `<form class="stack rt-dialog rt-workdlg" data-rt-form="work-add:${st.id}:${parent}" data-testid="rt-work-dialog">
      ${parent ? `<div class="rt-taskdlg-head"><strong>${esc(nodeName(parent))}</strong><small>${esc(meta.name)} · новый подэтап появится внутри этого</small></div>` : ""}
      <label class="field">${parent ? "Название" : "Свой подэтап"}<input name="own" maxlength="60" placeholder="Например, Слаботочные сети" autocomplete="off" data-coop-autofocus data-testid="rt-sub-name"><small class="muted">Назовите как удобно. Задачи, ответственных, план и расходы добавите внутри.</small></label>
      ${free.length ? `<p class="rt-label">Или из навигатора — вместе с задачами</p><div class="rt-addsteps">${free.map((w) => { const t = stepsOf(w), nt = t.reduce((a, x) => a + x.tasks.length, 0); return `<label class="rt-addstep"><input type="checkbox" name="w" value="${w.id}"><span><b>${esc(t.length === 1 ? t[0].title : w.name)}</b><small>${t.length > 1 ? `${t.map((x) => esc(x.title)).join(" · ")} · ` : ""}${t.length ? `${nt} ${plural(nt, "задача", "задачи", "задач")}` : "одна задача"}</small></span></label>`; }).join("")}</div>` : ""}
      <div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="rt-work-save">${ic("plus")} Добавить</button></div></form>`);
  }
  function submitDialog(r, st) {
    const left = st.tasks.filter((t) => !t.done).length, shown = st.photos.filter((p) => p.show).length;
    const to = r.lead === ME ? "заказчику" : leadDat(r);
    config.openDialog(`Сдать этап ${to}`, `<form class="stack rt-dialog" data-rt-form="submit"><div class="rt-checklist">
        <div class="${left ? "is-warn" : "is-ok"}">${ic(left ? "triangle-alert" : "circle-check")}<span>${left ? `Не закрыто задач: ${left}` : "Все задачи выполнены"}</span></div>
        <div class="${shown ? "is-ok" : "is-warn"}">${ic(shown ? "circle-check" : "triangle-alert")}<span>${shown ? `Фото для заказчика: ${shown}` : "Нет фото, которые видит заказчик"}</span></div>
        ${st.tasks.some((t) => t.step) ? (() => { const h = st.photos.filter((p) => p.cat === "hidden").length; return `<div class="${h ? "is-ok" : "is-warn"}">${ic(h ? "circle-check" : "triangle-alert")}<span>${h ? `Фото скрытых работ: ${h}` : "Нет фото скрытых работ"}</span></div>`; })() : ""}
        ${stageTimers(st).some((x) => !x.over) ? `<div class="is-warn">${ic("hourglass")}<span>Идёт технологическая пауза: ${stageTimers(st).filter((x) => !x.over).map((x) => `${esc(x.tm.title)} до ${dm(x.end)}`).join(", ")}</span></div>` : ""}
        <div class="is-ok">${ic("circle-check")}<span>Расходы с отметкой «Показать заказчику» войдут в отчёт</span></div></div>
      <label class="field">Комментарий<textarea name="comment" rows="3" placeholder="Что сделано и на что обратить внимание"></textarea></label>
      <p class="notice rt-note">${ic("info")}<span>${r.lead === ME ? "Заказчик получит уведомление и сможет принять этап или вернуть его с замечаниями. Принимает главный заказчик." : `${leadNom(r)} проверит вашу часть и сдаст этап заказчику.`}</span></p>
      <div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="rt-submit-save">Сдать этап</button></div></form>`);
  }

  document.addEventListener("click", (e) => { const sc = e.target.closest?.("[data-rt-scroll]"); if (sc) { const to = document.getElementById(sc.dataset.rtScroll); if (to) window.scrollTo({ top: Math.max(0, to.getBoundingClientRect().top + window.scrollY - 90), behavior: "smooth" }); } });
  /* Любое изменение создателя проекта в этапе, который делают другие, уходит исполнителям уведомлением и пишется в журнал. */
  const watchForeign = () => { if (!active()) return; const s = cur(), r = s.view === "stage" ? routeOf(s) : null, st = r && stageOf(s, r); if (!st || !foreign(r, st)) return;
    const names = givenTo(r, st), before = JSON.stringify(st);
    setTimeout(() => { if (JSON.stringify(st) === before) return; logEvt(r, `Изменил этап «${stageById(st.id).name}» · уведомление: ${names.join(", ")}`); say(`${names.map(shortWho).join(", ")} ${names.length > 1 ? "получат" : "получит"} уведомление: вы изменили этап «${stageById(st.id).name}».`); }, 0); };
  ["click", "change", "submit"].forEach((ev) => document.addEventListener(ev, watchForeign, true));
  /* Режим «только просмотр»: внутри чужого этапа срабатывают одни переходы (вкладки, раскрытие подэтапов). Всё остальное останавливается здесь. */
  const VIEW_OK = new Set(["stage-tab", "step-toggle", "more-toggle", "memo-toggle"]);
  const guardView = (e) => { const box = e.target.closest?.("[data-rt-viewonly]"); if (!box) return;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); say("Этап только для просмотра. Менять его можно после включения в настройках проекта."); };
    if (e.type !== "click") return stop();
    const act = e.target.closest("[data-rt-action]");
    if (act && box.contains(act)) return VIEW_OK.has(act.dataset.rtAction.split(":")[0]) ? undefined : stop();
    if (e.target.closest("input, select, textarea, label, button")) stop(); };
  ["click", "change", "submit"].forEach((ev) => document.addEventListener(ev, guardView, true));
  document.addEventListener("click", (e) => {
    document.querySelectorAll("details.rt-more[open]").forEach((x) => { if (!x.contains(e.target) || e.target.closest(".rt-more-menu [data-rt-action]")) x.open = false; });
    const el = e.target.closest("[data-rt-action]");
    if (!el || !active()) return;
    const [name, a, b, c] = el.dataset.rtAction.split(":");
    const rest = el.dataset.rtAction.slice(name.length + 1);
    const s = cur(), r = routeOf(s);
    switch (name) {
      case "dj-in": { const x = transfersOf(s).find((t) => t.id === a); return x ? config.openDialog("Принять заказ в проект", djAcceptDialog(s, x)) : null; }
      case "dj-reject": { const x = transfersOf(s).find((t) => t.id === a); s.transfers = transfersOf(s).filter((t) => t.id !== a); config.closeDialog(); rerender(); return say(`Передача отклонена.${x ? ` ${x.from} получит уведомление, заказ останется у него.` : ""}`); }
      case "dj-exec": { const st = r?.stages.find((x) => x.id === a); return st ? config.openDialog("Кто устанавливает двери", djExecDialog(r, st)) : null; }
      case "dj-remind": return say("Напоминание отправлено исполнителю.");
      case "dj-cancel": { const st = r?.stages.find((x) => x.id === a); if (st) doorOf(st).ex = null; rerender(); return say("Поручение отозвано. Исполнитель получил уведомление."); }
      case "dj-demo": { const st = r?.stages.find((x) => x.id === a), x = st && doorOf(st).ex; if (x) x.state = b === "ok" ? "ok" : "no"; rerender(); return say(b === "ok" ? "Исполнитель принял заказ. Он ведёт его у себя в «Заказах»." : "Исполнитель отклонил заказ. Поручите другому."); }
      case "dj-unlink": { const st = r?.stages.find((x) => x.id === a), L = st && doorOf(st).linked; if (!L) return null;
        return config.openDialog("Отвязать заказ от проекта", `<div class="stack rt-dialog" data-testid="rt-dj-unlink-dialog"><p>Заказ № ${L.no} останется у монтажника, а в проекте блок «Установка дверей» освободится. ${esc(L.from)} получит уведомление.</p><div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button>${btn("Отвязать", `dj-unlink-ok:${st.id}`, "primary", 'data-testid="rt-door-unlink-ok"')}</div></div>`); }
      case "dj-unlink-ok": { const st = r?.stages.find((x) => x.id === a), L = st && doorOf(st).linked; if (L) { doorOf(st).linked = null; r.calcs = r.calcs.filter((x) => !(x.door === "linked" && x.stage === st.id)); } config.closeDialog(); rerender(); return say("Заказ отвязан от проекта. Он остался у монтажника."); }
      case "top": s.top = a; s.view = "list"; s.person = ""; return rerender(true);
      case "person": s.top = "people"; s.person = el.dataset.rtAction.slice(7); return rerender(true);
      case "rights": { const x = s.routes.find((q) => q.id === a); if (!x) return null; s.top = "routes"; s.view = "route"; s.routeId = x.id; s.tab = "team"; rerender(true); return document.querySelector('[data-testid="rt-team-edit"]')?.scrollIntoView({ block: "center" }); }
      case "team-edit": { const x = s.routes.find((q) => q.id === a); if (!x) return null; x.editTeam = !x.editTeam; logEvt(x, x.editTeam ? "Разрешил себе менять этапы исполнителей" : "Вернул этапам исполнителей режим «только просмотр»"); rerender(); return say(x.editTeam ? "Теперь вы можете менять этапы исполнителей. О каждом изменении они получат уведомление." : "Этапы исполнителей снова открываются только для просмотра."); }
      case "filter": s.filter = a; return rerender();
      case "team-view": { const x = s.routes.find((q) => q.id === a); if (!x) return null; x.hideTeam = !x.hideTeam; logEvt(x, x.hideTeam ? "Отключил просмотр работы исполнителей" : "Включил просмотр работы исполнителей"); rerender(); return say(x.hideTeam ? "Просмотр работы исполнителей отключён." : "Вы снова видите работу исполнителей."); }
      case "dl-allow": { const x = s.routes.find((q) => q.id === a); if (!x) return null; x.allowDl = !x.allowDl; logEvt(x, x.allowDl ? "Разрешил исполнителям скачивать проект" : "Запретил исполнителям скачивать проект"); rerender(); return say(x.allowDl ? "Исполнители могут скачивать версию «Для заказчика»." : "Скачивание для исполнителей отключено."); }
      case "export-ask": { const x = s.routes.find((q) => q.id === a); if (!x) return null; s.exp = s.exp || { ver: "client", fmt: "pdf" }; return exportDialog(x, s.exp); }
      case "export-set": { s.exp = s.exp || { ver: "client", fmt: "pdf" }; s.exp[a] = b; return exportDialog(s.routes.find((q) => q.id === c), s.exp); }
      case "export-preview": { const x = s.routes.find((q) => q.id === a); if (!x) return null; return pdfPreview(x, s.exp || { ver: "client", fmt: "pdf" }); }
      case "export-go": { const e2 = s.exp || { ver: "client", fmt: "pdf" }; { const xr = s.routes.find((q) => q.id === a); if (xr) logEvt(xr, `Скачал проект: ${e2.ver === "client" ? "для заказчика" : "полная версия"}, ${e2.fmt === "pdf" ? "PDF" : "ZIP"}`); } config.closeDialog(); return say(`Файл «${esc(s.routes.find((q) => q.id === a)?.name || "Проект")}» (${e2.ver === "client" ? "для заказчика" : "полная версия"}, ${e2.fmt === "pdf" ? "PDF" : "ZIP"}) собран и скачан. Он открывается без сайта и входа. В прототипе файл не создаётся.`); }
      case "sel-mode": s.selMode = !s.selMode; s.sel = []; return rerender();
      case "sel-toggle": { const q = new Set(s.sel || []); q.has(a) ? q.delete(a) : q.add(a); s.sel = [...q]; return rerender(); }
      case "sel-all": { const ids = s.routes.filter((x) => s.filter === "archive" ? x.archived : !x.archived).filter((x) => s.filter === "all" || s.filter === "archive" || (s.filter === "done" ? x.state === "done" : s.filter === "active" ? x.state !== "done" : true)).map((x) => x.id); s.sel = (s.sel || []).length === ids.length ? [] : ids; return rerender(); }
      case "bulk-archive": { const ids = new Set(s.sel || []); if (!ids.size) return null; let k = 0; s.routes.forEach((x) => { if (ids.has(x.id) && x.lead === ME) { x.archived = true; logEvt(x, "Отправил проект в архив"); k++; } }); s.sel = []; s.selMode = false; rerender(); return say(k ? `В архив отправлено проектов: ${k}${k < ids.size ? `. Чужие проекты (${ids.size - k}) остались: архивирует ведущий.` : ""} Вернуть их можно во вкладке «Архив».` : "Эти проекты ведёт не вы: архивирует только ведущий проекта."); }
      case "bulk-restore": { const ids = new Set(s.sel || []); s.routes.forEach((x) => { if (ids.has(x.id)) x.archived = false; }); s.sel = []; rerender(); return say(`Возвращено из архива: ${ids.size}.`); }
      case "bulk-delete-ask": case "del-ask": { if (name === "del-ask") s.sel = [a]; const ids = (s.sel || []); if (!ids.length) return null; const names = ids.map((i) => s.routes.find((x) => x.id === i)?.name).filter(Boolean); return config.openDialog(ids.length > 1 ? `Удалить проекты: ${ids.length}?` : "Удалить проект?", `<div class="stack rt-dialog" data-testid="rt-delete-dialog"><p class="small">Вы точно хотите удалить? Проекты попадут в корзину и через 7 дней будут удалены безвозвратно, вместе с этапами, расчётами, заявками, фото и файлами. Ссылки заказчикам и продавцам перестанут открываться. До этого срока проект можно восстановить из корзины. Чтобы сохранить данные навсегда, сначала скачайте проект.</p><ul class="rt-delist">${names.map((n) => `<li>${esc(n)}</li>`).join("")}</ul><div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Нет, оставить</button><button type="button" class="btn danger" data-rt-action="bulk-delete-yes" data-testid="rt-delete-yes">${ic("trash-2")} Да, удалить</button></div></div>`); }
      case "bulk-delete-yes": { const ids = new Set(s.sel || []); let k = 0; s.routes.forEach((x) => { if (ids.has(x.id) && x.lead === ME) { x.deleted = 7; x.archived = false; logEvt(x, "Перенёс проект в корзину"); k++; } }); s.sel = []; s.selMode = false; if (s.view !== "list") s.view = "list"; config.closeDialog(); rerender(true); return say(k ? `В корзине: ${k}. Проекты удалятся безвозвратно через 7 дней, до этого их можно восстановить.${k < ids.size ? ` Чужие проекты (${ids.size - k}) не тронуты: удаляет ведущий.` : ""}` : "Эти проекты ведёт не вы: удаляет только ведущий проекта."); }
      case "bulk-undelete": { const ids = new Set(s.sel || []); s.routes.forEach((x) => { if (ids.has(x.id)) { delete x.deleted; logEvt(x, "Восстановил проект из корзины"); } }); s.sel = []; rerender(); return say(`Восстановлено проектов: ${ids.size}.`); }
      case "bulk-purge-ask": { const ids = s.sel || []; if (!ids.length) return null; return config.openDialog("Удалить навсегда?", `<div class="stack rt-dialog" data-testid="rt-purge-dialog"><p class="small">Проектов: ${ids.length}. Восстановить их после этого будет нельзя.</p><div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Нет, оставить</button><button type="button" class="btn danger" data-rt-action="bulk-purge-yes" data-testid="rt-purge-yes">Да, удалить навсегда</button></div></div>`); }
      case "bulk-purge-yes": { const ids = new Set(s.sel || []); const left = s.routes.filter((x) => !(ids.has(x.id) && x.deleted)); const gone = s.routes.length - left.length; s.routes.splice(0, s.routes.length, ...left); s.sel = []; config.closeDialog(); rerender(); return say(`Удалено безвозвратно: ${gone}.`); }
      case "copy-ask": { const x = s.routes.find((q) => q.id === a); if (!x) return null; return config.openDialog("Копия проекта", `<div class="stack rt-dialog" data-testid="rt-copy-dialog"><p class="small">Создадим новый проект «${esc(x.name)} (копия)» как черновик. Подходит для повторяющегося ремонта: структура и расчёты уже готовы.</p>${COPY_SCOPE}<div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="button" class="btn primary" data-rt-action="copy-yes:${x.id}" data-testid="rt-copy-yes">${ic("copy")} Создать копию</button></div></div>`); }
      case "copy-yes": { const x = s.routes.find((q) => q.id === a); if (x) { const c = JSON.parse(JSON.stringify(x)); c.id = `${x.id}-c${s.routes.length}`; c.name = `${x.name} (копия)`; c.state = "draft"; c.address = "Адрес не указан"; c.team = []; c.files = []; c.received = 0; c.archived = false; c.deleted = false; c.pendingTransfer = null; c.incoming = null; c.start = "не задано"; c.finish = c.estimate && c.estimate.dmin ? `по расчёту ${durationRange(c.estimate.dmin, c.estimate.dmax)}` : "не задано"; c.events = []; c.customer = null; c.offer = null; c.consent = false; (c.stages || []).forEach((st) => { st.status = "todo"; st.start = ""; st.finish = ""; st.resp = {}; st.photos = []; st.expenses = []; st.extras = []; st.fund = []; st.timers = {}; st.buy = { done: {}, own: [] }; delete st.acceptedAt; delete st.accepted; (st.tasks || []).forEach((t) => { t.done = false; t.who = ""; t.due = ""; }); }); logEvt(c, `Создан как копия проекта «${x.name}»`); logEvt(x, "Создал копию проекта"); s.routes.unshift(c); } config.closeDialog(); s.view = "list"; s.filter = "all"; rerender(true); return say("Копия создана как черновик. Укажите заказчика и адрес."); }
      case "xfer-ask": { const x = s.routes.find((q) => q.id === a); if (!x) return null; s.xferWho = "team"; return xferDialog(x, s.xferWho); }
      case "xfer-set": { const x = s.routes.find((q) => q.id === b); if (!x) return null; s.xferWho = a === "link" ? "link" : "team"; return xferDialog(x, s.xferWho); }
      case "xfer-cancel": { const x = s.routes.find((q) => q.id === a); if (x) { x.pendingTransfer = null; logEvt(x, "Отменил передачу проекта"); } rerender(); return say("Передача отменена. Проект остаётся у вас."); }
      case "xfer-yes": { const x = s.routes.find((q) => q.id === a); if (!x) return null; const link = s.xferWho === "link" || !xferMates(x).length; const who = link ? "специалист по ссылке" : (document.getElementById("rt-xfer-mate")?.value || xferMates(x)[0].name); x.pendingTransfer = { kind: link ? "link" : "team", to: who }; logEvt(x, `Предложил передать проект: ${who}`); rerender(); if (link) { xferLinkDialog(x); return say("Ссылка создана. Проект остаётся у вас, пока его не примут."); } config.closeDialog(); return say(`Передача отправлена: ${who}. Проект остаётся у вас, пока её не примут.`); }
      case "xfer-link": { const x = s.routes.find((q) => q.id === a); return x && x.pendingTransfer ? xferLinkDialog(x) : null; }
      case "xfer-copy": { const v = document.getElementById("rt-xfer-url")?.value || ""; try { navigator.clipboard?.writeText(v)?.catch(() => {}); } catch {} return say("Ссылка скопирована."); }
      case "xfer-in": { const x = s.routes.find((q) => q.id === a); return x && x.incoming ? xferInDialog(x) : null; }
      case "xfer-in-yes": { const x = s.routes.find((q) => q.id === a); if (x && x.incoming) { const from = x.incoming.from; x.incoming = null; x.team = [{ name: from, role: x.leadRole || "Специалист", part: "Свои задачи", access: "В RemCard" }, ...(x.team || [])]; x.lead = ME; x.scope = "whole"; x.role = "Веду весь проект"; logEvt(x, `Принял проект от прежнего ведущего: ${from}`); } config.closeDialog(); rerender(); return say("Проект принят. Теперь вы ведущий."); }
      case "xfer-in-no": { const x = s.routes.find((q) => q.id === a); if (x) x.incoming = null; config.closeDialog(); rerender(); return say("Вы отказались. Проект остался у прежнего ведущего."); }
      case "import-ask": return config.openDialog("Загрузить проект из файла", `<div class="stack rt-dialog" data-testid="rt-import-dialog"><p class="small">Выберите ZIP-архив, скачанный из RemCard через «Скачать проект» в версии «Полная». Из него создадим новый проект-черновик, где вы ведущий.</p><div class="rt-import" data-testid="rt-import-drop"><span class="rt-ico">${ic("file-archive")}</span><div class="rt-import-text"><strong>ZIP-архив проекта</strong><small data-rt-import-name>Версия «Полная», до 50 МБ</small></div><div class="rt-import-acts"><label class="btn rt-btn-sm rt-file">${ic("upload")}<span>Выбрать файл</span><input type="file" accept=".zip,application/zip" data-rt-import-file data-testid="rt-import-file"></label></div></div>${COPY_SCOPE}<div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="button" class="btn primary" data-rt-action="import-yes" data-testid="rt-import-yes" disabled>${ic("upload")} Загрузить</button></div></div>`);
      case "import-yes": { config.closeDialog(); return say("В прототипе файл не читается. В кабинете из ZIP создастся черновик проекта."); }
      case "archive-ask": { const x = s.routes.find((q) => q.id === a); if (!x) return null; return config.openDialog("Архивировать проект?", `<div class="stack rt-dialog" data-testid="rt-archive-dialog"><p class="small">Проект «${esc(x.name)}» уйдёт в архив: исчезнет из списка, задач и покупок. Данные, расчёты и фото сохранятся, ссылки заказчику и продавцам перестанут открываться. Вернуть проект можно в любой момент: «Проекты» → «Архив».</p><div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="button" class="btn primary" data-rt-action="archive-yes:${x.id}" data-testid="rt-archive-yes">${ic("archive")} Архивировать</button></div></div>`); }
      case "archive-yes": { const x = s.routes.find((q) => q.id === a); if (x) { x.archived = true; logEvt(x, "Отправил проект в архив"); } config.closeDialog(); s.view = "list"; s.filter = "all"; rerender(true); return say("Проект в архиве. Вернуть его можно во вкладке «Архив»."); }
      case "archive-restore": { const x = s.routes.find((q) => q.id === a); if (x) { x.archived = false; logEvt(x, "Вернул проект из архива"); } rerender(); return say("Проект возвращён из архива."); }
      case "list": s.view = "list"; s.wizard = null; return rerender("back");
      case "new": s.top = "routes"; s.view = "new"; s.wizard = newWizard(); return rerender(true);
      case "open": s.view = "route"; s.routeId = a; s.tab = "overview"; return rerender(true);
      case "route": s.view = "route"; return rerender("back");
      case "route-calcs": s.view = "route"; s.tab = "calcs"; return rerender(true);
      case "tab": s.view = "route"; s.tab = a; return rerender();
      case "stage": s.view = "stage"; s.stageId = a; s.stageTab = b || "tasks"; return rerender(true);
      case "stage-tab": s.stageTab = a; return rerender();
      case "calc": s.view = "calc"; s.calcId = a; return rerender(true);
      case "goto": s.top = "routes"; s.routeId = a; s.view = "stage"; s.stageId = b; s.stageTab = "tasks"; return rerender(true);
      case "home-all": s.homeAll = !s.homeAll; return rerender();
      case "home-open": s.top = "routes"; s.view = "list"; config.go(); return enter();
      case "home-new": s.top = "routes"; s.view = "new"; s.wizard = { ...newWizard(), client: (cliShown().find((x) => x.name === rest) || cliShown()[0])?.id || "" }; config.go(); return enter();
      case "home-go": { s.top = "routes"; s.routeId = a; s.view = "route"; s.tab = "overview"; const [n2, x, y] = [b, c, el.dataset.rtAction.split(":")[4]];
        if (n2 === "stage") { s.view = "stage"; s.stageId = x; s.stageTab = y || "tasks"; } else if (n2 === "calc") { s.view = "calc"; s.calcId = x; } else if (n2 === "tab") s.tab = x; else if (n2 === "calc-add") s.tab = "calcs";
        config.go(); return enter(); }
      case "demo": return say(rest);
      case "cust-add": { const x = s.routes.find((q) => q.id === a); if (!x || x.customer) return null; s.wizard = { ...newWizard(), addTo: x.id }; s.view = "cust"; return rerender(true); }
      case "cust-cancel": { const id0 = s.wizard?.addTo; s.wizard = null; s.view = "route"; s.routeId = id0 || s.routeId; s.tab = "team"; return rerender("back"); }
      case "cust-save": { const w = s.wizard, x = s.routes.find((q) => q.id === w?.addTo); if (!x) return null; w.error = "";
        if (w.custMode === "later") { s.wizard = null; s.view = "route"; s.tab = "team"; return rerender("back"); }
        if (w.custMode === "existing" && !cliOf(w.client)) { w.error = "Выберите клиента или добавьте нового заказчика."; return rerender(); }
        if (w.custMode === "new" && !w.members.some((m) => m.name.trim()) && !(w.custKind === "org" && w.org.trim())) { w.error = "Укажите имя заказчика или выберите «Добавлю позже»."; return rerender(); }
        x.customer = makeCustomer(w); s.wizard = null; s.view = "route"; s.routeId = x.id; s.tab = "team"; rerender(true);
        return say(`Заказчик добавлен: ${x.customer.title}. ${w.custMode === "new" ? "Отправьте ему ссылку-приглашение." : "Проект появится у него в разделе «Мой ремонт»."}`); }
      case "wiz-cust": s.wizard.custMode = a; return rerender();
      case "cli-rename": { const w = s.wizard, c = cliOf(a); if (!w || !c) return null; w.cliEdit = a; w.cliDraft = c.name; w.cliErr = ""; rerender(); const el = document.querySelector("[data-rt-cli-name]"); el?.focus({ preventScroll: true }); el?.select(); return null; }
      case "cli-rename-save": { const w = s.wizard, c = cliOf(w?.cliEdit); if (!c) return null; const v = (document.querySelector("[data-rt-cli-name]")?.value ?? w.cliDraft ?? "").trim().slice(0, 120);
        if (!v) { w.cliDraft = ""; w.cliErr = "Напишите имя клиента."; rerender(); document.querySelector("[data-rt-cli-name]")?.focus({ preventScroll: true }); return null; }
        cliSrc?.rename(c.id, v); w.cliEdit = ""; w.cliDraft = ""; w.cliErr = ""; rerender(); document.querySelector(`[data-rt-cli-row="${c.id}"] summary`)?.focus({ preventScroll: true }); return say("Имя клиента сохранено."); }
      case "cli-rename-cancel": { const w = s.wizard, cid = w?.cliEdit; if (!w) return null; w.cliEdit = ""; w.cliDraft = ""; w.cliErr = ""; rerender(); document.querySelector(`[data-rt-cli-row="${cid}"] summary`)?.focus({ preventScroll: true }); return null; }
      case "cli-bucket": { const w = s.wizard; if (!w) return null; w.cliBucket = a; w.cliQ = ""; w.cliEdit = ""; w.cliDraft = ""; w.cliErr = ""; rerender(); document.querySelector(`[data-rt-action="cli-bucket:${a}"]`)?.focus({ preventScroll: true }); return null; }
      case "cli-archive": case "cli-delete": case "cli-unarchive": case "cli-restore": { const w = s.wizard; if (!w || !cliOf(a)) return null; const from = ["archive", "trash"].includes(w.cliBucket) ? w.cliBucket : "active";
        if (!cliSrc?.move(a, name.slice(4))) return null; cliFix(w); w.error = ""; rerender();
        return say({ "cli-archive": "Клиент перемещён в архив. Вернуть можно во вкладке «Архив».", "cli-delete": from === "archive" ? "Клиент перемещён в корзину." : "Клиент удалён. Восстановить можно во вкладке «Корзина».", "cli-unarchive": "Клиент возвращён в активные.", "cli-restore": "Клиент восстановлен." }[name]); }
      case "wiz-member-add": s.wizard.members.push({ name: "", main: false }); return rerender();
      case "wiz-member-del": s.wizard.members.splice(+a, 1); if (!s.wizard.members.some((m) => m.main)) s.wizard.members[0].main = true; return rerender();
      case "wq": { const w = s.wizard, i = w.obj; clearTimeout(wqTimer); w.error = ""; let adv = false;
        if (a === "type") { i.objectType = b; w.works = null; adv = true; }
        else if (a === "scope") { i.scope = b; if (b === "full") i.roomType = null; i.rooms = b === "room" ? 1 : i.rooms > 1 ? i.rooms : 2; w.works = null; adv = true; }
        else if (a === "room") { i.roomType = b; w.works = null; adv = true; }
        else if (a === "city") { i.city = b; if (b !== LOC().CUSTOM) { i.localityName = ""; i.localityRegion = ""; adv = true; } }
        else if (a === "area") { i.area = +b; adv = true; }
        else if (a === "rooms") { if (+b === 5 && i.rooms < 5) i.rooms = 5; else { i.rooms = +b; adv = +b < 5; } }
        else if (a === "stage") { i.stage = b; adv = true; }
        else if (a === "segment") { i.segment = b; adv = true; }
        else if (a === "style") { if (i.style === b) i.style = null; else { i.style = b; adv = true; } }
        else if (a === "opt") i.options = i.options.includes(b) ? i.options.filter((o) => o !== b) : [...i.options, b];
        else if (a === "opt-all") { const on = !optAll(i); i.options = on ? EST().options.map((o) => o.id) : []; (i.custom || []).forEach((x) => { x.on = on; }); }
        else if (a === "custom-toggle") { const x = i.custom.find((z) => z.id === b); if (x) x.on = !x.on; }
        else if (a === "custom-del") i.custom = i.custom.filter((z) => z.id !== b);
        else if (a === "custom-add") { customAdd(w); return; }
        else if (a === "custom-mode") { const d = i.customDraft || (i.customDraft = { label: "", sum: "", err: "" }); d.mode = b === "sum" ? "sum" : "m2"; d.err = ""; w.auto = false; rerender(); document.querySelector('[data-rt-custom="sum"]')?.focus({ preventScroll: true }); return; }
        else if (a === "furn") { i.furniture = b; adv = true; }
        else if (a === "appl") { i.appliance = b; adv = true; }
        w.auto = adv; rerender();
        if (adv) { const qid = wqCur(w).id; wqTimer = setTimeout(() => { if (cur().wizard !== w || w.step !== 1 || wqCur(w).id !== qid) return; wqNext(w); }, 220); }
        return; }
      case "wq-prev": { const w = s.wizard; clearTimeout(wqTimer); w.auto = false; if (w.q > 0) w.q -= 1; return rerender("back"); }
      case "sel-start": { const st2 = stageOf(s, r); s.sel = { key: `${st2.id}:${a || ""}`, step: a || "", ids: [] }; return rerender(); }
      case "sel-toggle": { if (!s.sel) return; s.sel.ids = s.sel.ids.includes(a) ? s.sel.ids.filter((x) => x !== a) : [...s.sel.ids, a]; return rerender(); }
      case "sel-cancel": s.sel = null; return rerender();
      case "sel-done": { const st2 = stageOf(s, r), n = s.sel?.ids.length || 0; st2.tasks.forEach((t) => { if (s.sel.ids.includes(t.id)) t.done = true; }); s.sel = null; rerender(); if (st2.tasks.every((t) => t.done)) toNext(); return say(`Отмечено выполненными: ${n}.`); }
      case "sel-skip": { const st2 = stageOf(s, r), n = skipTasks(st2, (t) => s.sel.ids.includes(t.id)); s.sel = null; rerender(); return say(`Убрано из проекта: ${n}. Вернуть можно в списке «Убрано из этого проекта».`); }
      case "step-done": { const st2 = stageOf(s, r); let n = 0; st2.tasks.forEach((t) => { if ((t.step || "") === (a || "") && (!b || t.sub === b) && !t.done) { t.done = true; n++; } }); rerender(); if (st2.tasks.every((t) => t.done)) toNext(); return say(`Подэтап отмечен выполненным: ${n} ${plural(n, "задача", "задачи", "задач")}.`); }
      case "step-skip": { const st2 = stageOf(s, r), n = skipTasks(st2, (t) => (t.step || "") === a); s.sel = null; rerender(); return say(`Подэтап пропущен: ${n} ${plural(n, "задача", "задачи", "задач")} не входят в прогресс. Вернуть можно внизу списка.`); }
      case "task-skip": { const st2 = stageOf(s, r), t = st2.tasks.find((x) => x.id === a); if (!t) return null; skipTasks(st2, (x) => x.id === a); rerender(); return say(`Задача убрана: «${t.title}». Вернуть — в списке «Убрано из этого проекта» под подэтапом.`); }
      case "task-restore": { restoreTasks(stageOf(s, r), (t) => t.id === a); return rerender(); }
      case "step-restore": { const st2 = stageOf(s, r); restoreTasks(st2, (t) => (t.step || "") === (a || "")); s.stepOpen = { ...(s.stepOpen || {}), [a]: true }; rerender(); return say("Подэтап возвращён в проект."); }
      case "step-toggle": e.preventDefault(); s.stepOpen = { ...(s.stepOpen || {}), [a]: b === "1" }; return rerender();
      case "task-edit": return taskDialog(s, a, b, c);
      case "task-del": { const st2 = s.routes.find((x) => x.id === a)?.stages.find((x) => x.id === b); if (st2) st2.tasks = st2.tasks.filter((x) => x.id !== c); config.closeDialog(); rerender(); return say("Задача удалена."); }
      case "wq-next": return wqNext(s.wizard);
      case "wq-skip": { const w = s.wizard, q = wqCur(w); if (q.id === "style") w.obj.style = null; if (q.id === "options") { w.obj.options = []; (w.obj.custom || []).forEach((x) => { x.on = false; }); } if (q.id === "furn") w.obj.furniture = "none"; if (q.id === "appl") w.obj.appliance = "none"; return wqNext(w); }
      case "wq-skip-all": { const w = s.wizard; clearTimeout(wqTimer); w.auto = false; w.step = 2; return rerender(true); }
      case "wiz-edit": { const w = s.wizard; w.step = 1; w.q = 0; w.error = ""; return rerender("back"); }
      case "levels-toggle": s.levelsOpen = !s.levelsOpen; return rerender();
      case "wiz-level": { const w = s.wizard; s.levelsOpen = false; if (w.obj.segment === a) return rerender(); w.obj.segment = a; rerender(); return say(`Уровень «${by(EST().segments, a)?.label || a}»: расчёт и план пересчитаны.`); }
      case "wiz-prev": { const w = s.wizard; w.step -= 1; w.error = ""; if (w.step === 1) w.q = wqVisible(w).length - 1; return rerender("back"); }
      case "wiz-next": { const w = s.wizard; w.error = "";
        if (w.step === 3 && !w.works.size) { w.error = "Отметьте хотя бы одну работу, за которую отвечаете."; return rerender(); }
        w.step += 1;
        return rerender(true); }
      case "cond-form": s.condForm = true; rerender(); document.querySelector('[data-rt-cond-draft="label"]')?.focus({ preventScroll: true }); return null;
      case "excl-open": s.exclOpen = !s.exclOpen; return rerender();
      case "pf-open": s.pfOpen = !s.pfOpen; return rerender();
      case "stage-plan": { const st = r.stages.find((x) => x.id === a); if (!st) return null; const tk = taskSum(st.tasks);
        return config.openDialog("План этапа", `<form class="stack rt-dialog" data-rt-form="stage-plan:${r.id}:${st.id}" data-testid="rt-stage-plan-dialog">
          <div class="rt-taskdlg-head"><strong>${stageById(st.id).name}</strong><small>${esc(workNames(st).join(" · "))}</small></div>
          <div class="rt-form rt-plan2"><label class="field">${COST.m[0]}, ₽<input name="mat" class="rt-num" inputmode="numeric" maxlength="12" value="${st.planOwn ? +st.planMat || "" : ""}" placeholder="Например, 9 000" autocomplete="off" data-testid="rt-stage-plan-mat"></label>
          <label class="field">${COST.w[0]}, ₽<input name="work" class="rt-num" inputmode="numeric" maxlength="12" value="${st.planOwn ? st.planOwn - (+st.planMat || 0) || "" : tk || ""}" placeholder="Например, 15 000" autocomplete="off" data-testid="rt-stage-plan-sum"></label></div>
          <small>Этот этап не посчитан в калькуляторе, поэтому план вносите сами — отдельно товары и услуги: так факт проще сравнить с планом.${tk && !st.planOwn ? ` По задачам этапа у вас запланировано ${rub(tk)} — подставили эту сумму в услуги.` : ""} Заказчик план не видит.</small>
          <div class="rt-dialog-foot">${st.planOwn ? `<button type="button" class="btn" data-rt-action="stage-plan-clear:${st.id}" data-testid="rt-stage-plan-clear">${ic("trash-2")} Убрать план</button>` : "<span></span>"}<div class="row"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="rt-stage-plan-save">Сохранить</button></div></div></form>`); }
      case "node-fact": case "fact-add": { const st = r.stages.find((x) => x.id === a); if (!st) return null; const top = b || "", sb = c || "", p = top ? nodePlan(st, top, sb) : stagePlan(r, st), f = top ? nodeFact(st, top, sb) : stageFact(st);
        return config.openDialog("Внести факт", `<form class="stack rt-dialog rt-factdlg" data-rt-form="fact:${st.id}:${top}:${sb}" data-testid="rt-fact-dialog">
          <div class="rt-taskdlg-head"><strong>${top ? esc(nodeName(sb || top)) : stageById(st.id).name}</strong><small>${top ? `${stageById(st.id).name}${sb ? ` · ${esc(nodeName(top))}` : ""} · ` : ""}План ${p ? rub(p) : "не внесён"} · уже внесено ${rub(f)}</small></div>
          <div class="rt-works rt-kind" role="radiogroup" aria-label="Товар или услуга">${["m", "w"].map((k) => `<label class="rt-work"><input type="radio" name="kind" value="${k}" ${k === "m" ? "checked" : ""} data-testid="rt-fact-kind-${k}"><span>${COST[k][0]}</span></label>`).join("")}</div>
          <label class="field">Что купили или оплатили<input name="title" maxlength="80" placeholder="Например, кабель и автоматы" autocomplete="off" data-coop-autofocus data-testid="rt-fact-title"></label>
          <label class="field">Сумма, ₽<input name="sum" class="rt-num" inputmode="numeric" maxlength="12" placeholder="Например, 12 500" autocomplete="off" data-testid="rt-fact-sum"></label>
          <small>Запись сохранится в расходах этапа. Заказчик её не видит, пока вы не включите «Показать заказчику».</small>
          <div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="rt-fact-save">${ic("plus")} Внести</button></div></form>`); }
      case "node-plan": { const st = r.stages.find((x) => x.id === a); if (!st) return null; const k = c || b, own = st.nodePlan?.[k], tk = taskSum(nodeTasks(st, b, c));
        return config.openDialog("План подэтапа", `<form class="stack rt-dialog" data-rt-form="node-plan:${st.id}:${k}" data-testid="rt-node-plan-dialog">
          <div class="rt-taskdlg-head"><strong>${esc(nodeName(k))}</strong><small>${stageById(st.id).name}${c ? ` · ${esc(nodeName(b))}` : ""}</small></div>
          <div class="rt-form rt-plan2"><label class="field">${COST.m[0]}, ₽<input name="mat" class="rt-num" inputmode="numeric" maxlength="12" value="${own?.m || ""}" placeholder="Например, 9 000" autocomplete="off" data-coop-autofocus data-testid="rt-node-plan-mat"></label>
          <label class="field">${COST.w[0]}, ₽<input name="work" class="rt-num" inputmode="numeric" maxlength="12" value="${own ? own.w || "" : tk || ""}" placeholder="Например, 15 000" autocomplete="off" data-testid="rt-node-plan-sum"></label></div>
          <small>План подэтапа — ваш ориентир: отдельно товары и услуги, чтобы факт было проще сравнить с планом.${tk && !own ? ` По задачам здесь запланировано ${rub(tk)} — подставили эту сумму в услуги.` : ""} Заказчик план не видит.</small>
          <div class="rt-dialog-foot">${own ? `<button type="button" class="btn" data-rt-action="node-plan-clear:${st.id}:${k}" data-testid="rt-node-plan-clear">${ic("trash-2")} Убрать план</button>` : "<span></span>"}<div class="row"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="rt-node-plan-save">Сохранить</button></div></div></form>`); }
      case "node-plan-clear": { const st = r.stages.find((x) => x.id === a); if (st?.nodePlan) delete st.nodePlan[b]; config.closeDialog(); rerender(); return say("План подэтапа убран."); }
      case "sub-rename": { const x = SUBS.get(b); if (!x) return null;
        return config.openDialog("Переименовать подэтап", `<form class="stack rt-dialog" data-rt-form="sub-rename:${b}" data-testid="rt-sub-rename-dialog"><label class="field">Название подэтапа<input name="title" maxlength="60" value="${esc(x.title)}" autocomplete="off" data-coop-autofocus></label><div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="rt-sub-rename-save">Сохранить</button></div></form>`); }
      case "sub-del": { const st = r.stages.find((x) => x.id === a), x = SUBS.get(b); if (!st || !x) return null;
        const mine = st.tasks.filter((t) => (x.parent ? t.sub === b : t.step === b));
        if (!x.parent && mine.length) { const others = stepGroups(st).filter((g) => g.l2 && g.id !== b);
          return config.openDialog("Удалить подэтап", `<form class="stack rt-dialog" data-rt-form="sub-del:${st.id}:${b}" data-testid="rt-sub-del-dialog"><div class="rt-taskdlg-head"><strong>${esc(x.title)}</strong><small>${mine.length} ${plural(mine.length, "задача", "задачи", "задач")}</small></div>
            <label class="field">Что сделать с задачами<select name="to" data-testid="rt-sub-del-to">${others.map((g) => `<option value="${g.id}">Перенести в «${esc(g.l2.title)}»</option>`).join("")}${others.length ? "" : '<option value="">Оставить в списке задач этапа</option>'}<option value="__del">Удалить вместе с подэтапом</option></select></label>
            <div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="rt-sub-del-save">${ic("trash-2")} Удалить</button></div></form>`); }
        subDrop(st, x, x.parent || ""); s.sel = null; rerender();
        return say(`Подэтап «${x.title}» удалён.${mine.length ? ` Его задачи остались в подэтапе «${nodeName(x.parent)}».` : ""}`); }
      case "more-toggle": { const k = `${a}:${b}`; s.more = { ...(s.more || {}), [k]: s.more?.[k] === c ? "" : c }; return rerender(); }
      case "stage-plan-clear": { const st = r.stages.find((x) => x.id === a); if (st) { delete st.planOwn; delete st.planMat; } config.closeDialog(); rerender(); return say("План этапа убран."); }
      case "cond-add": return condAdd(s);
      case "cond-del": { const p = planOf(s); p.condsOwn = p.condsOwn.filter((x) => x.id !== a); return rerender(); }
      case "cond-open": e.preventDefault(); s.condOpen = !(s.condOpen || condSum(r.estimate, r.estimate) !== 0); if (!s.condOpen && condSum(r.estimate, r.estimate)) return say("Условия учтены в стоимости — блок остаётся открытым."); return rerender();
      case "excl-add": return exclAdd(s);
      case "excl-del": { const p = planOf(s); p.exclOwn = p.exclOwn.filter((_, k) => k !== +a); return rerender(); }
      case "est-own": case "plan-reset": { const p = planOf(s); planReset(p, name === "est-own"); s.planOpen = null; rerender(); return say("Возвращён расчёт калькулятора."); }
      case "plan-open": s.planOpen = a || null; s.planDraft = { label: "", sum: "", err: "" }; return rerender();
      case "plan-own-reset": delete planOf(s).own[a]; return rerender();
      case "plan-save": { const d = s.planDraft; if (d && (d.label.trim() || String(d.sum).trim())) { planItemAdd(s, a); if (s.planDraft.err) return null; }
        const e2 = s.view === "new" ? estimate(s.wizard.obj) : routeOf(s)?.estimate, bb = e2?.breakdown.find((x) => x.id === a), v = bb ? planRow(planOf(s), bb) : null;
        s.planOpen = b || null; s.planDraft = { label: "", sum: "", err: "" }; rerender();
        const row = document.querySelector(`[data-testid="rt-planbar"][data-rt-stage="${b || a}"]`); if (row) { const y = row.getBoundingClientRect(); if (y.top < 80 || y.top > window.innerHeight - 160) window.scrollTo({ top: Math.max(0, y.top + window.scrollY - 110), behavior: "smooth" }); }
        return say(v ? `Этап «${stageById(a)?.name || bb.title}» сохранён: ${rub(v.total)}${v.own || v.items.length ? "" : " — как в калькуляторе"}.` : "Сохранено."); }
      case "reco-hide": { const w = s.wizard; w.recoHidden = [...new Set([...(w.recoHidden || []), a])]; w.reco = (w.reco || []).filter((x) => x !== a); rerender(); return say("Пункт убран из списка. Вернуть можно под списком."); }
      case "reco-restore": s.wizard.recoHidden = []; return rerender();
      case "reco-own-add": return recoOwnAdd(s.wizard);
      case "reco-own-del": s.wizard.recoOwn = (s.wizard.recoOwn || []).filter((x) => x.id !== a); return rerender();
      case "plan-item-add": return planItemAdd(s, a);
      case "plan-item-del": { const p = planOf(s); p.items[a] = (p.items[a] || []).filter((x) => x.id !== b); return rerender(); }
      case "est-open": e.preventDefault(); r.estimate.open = !r.estimate.open; return rerender();
      case "wiz-link": { const w = s.wizard, m = w ? wizPeople(s, config.key(), w)[+a] : null; return m && wizHas(w, m.name) ? wizLinkDialog(w, m.name) : null; }
      case "wiz-who": { const w = s.wizard; if (!w) return null; const m = b === "new" ? { name: "__link" } : b ? wizPeople(s, config.key(), w)[+b] : null; return wizWhoDialog(s, w, a, m ? m.name : ""); }
      case "wiz-create": { const w = s.wizard; w.error = "";
        if (w.custMode === "existing" && !cliOf(w.client)) { w.error = "Выберите клиента или добавьте нового заказчика."; return rerender(); }
        if (w.custMode === "new" && !w.members.some((m) => m.name.trim()) && !(w.custKind === "org" && w.org.trim())) { w.error = "Укажите имя заказчика или выберите «Добавлю позже»."; return rerender(); }
        const made = createRoute(s, config.key()); rerender(true); if (made.team.length) return handoutDialog(made); return say(`Проект «${made.name}» создан. ${made.customer ? "Отправьте заказчику ссылку. " : ""}План взят из расчёта, факт вносите в этапах по ходу работ.`); }
      case "offer-continue": { const w = s.wizard; s.draft = w; w.sub = null; w.step = 3; w.error = ""; return rerender(true); }
      case "draft-resume": { if (!s.draft) return null; s.top = "routes"; s.wizard = s.draft; s.view = "new"; return rerender(true); }
      case "draft-del": { const ln = s.draft ? draftLinks(s.draft) : 0; if (!ln) { s.draft = null; return rerender(); }
        return config.openDialog("Удалить черновик?", `<div class="stack rt-dialog" data-testid="rt-draft-del-dialog"><p class="small">Ссылки мастерам (${ln}) перестанут открываться.</p><div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Нет, оставить</button>${btn(`${ic("trash-2")} Да, удалить`, "draft-del-yes", "danger", 'data-testid="rt-draft-del-yes"')}</div></div>`); }
      case "draft-del-yes": { s.draft = null; config.closeDialog(); return rerender(); }
      case "offer-who-close": { s.wizard.sub = null; s.wizard.error = ""; return rerender("back"); }
      case "offer-who-go": { const w = s.wizard; w.error = "";
        if (w.custMode === "existing" && !cliOf(w.client)) { w.error = "Выберите клиента или добавьте нового заказчика."; return rerender(); }
        if (w.custMode === "new" && !w.members.some((m) => m.name.trim()) && !(w.custKind === "org" && w.org.trim())) { w.error = "Укажите имя заказчика или выберите «Добавлю позже»."; return rerender(); }
        w.offerWho = true; s.draft = w; w.sub = "offer"; const c = offerCtx(s, config.key()); if (c) c.o.preview = false; return rerender(true); }
      case "offer-open": { if (s.view === "new" && !s.wizard.offerWho) { s.wizard.sub = "offer-who"; s.wizard.error = ""; return rerender(true); } if (s.view === "new") s.wizard.sub = "offer"; else s.view = "offer"; const c = offerCtx(s, config.key()); if (c) c.o.preview = false; return rerender(true); }
      case "reco-open": s.wizard.sub = "reco"; return rerender(true);
      case "reco-close": s.wizard.sub = null; return rerender("back");
      case "offer-close": { if (s.view === "new") s.wizard.sub = null; else { s.view = "route"; s.tab = "calcs"; } return rerender("back"); }
      case "offer-profile": brandTripKey = config.key(); config.openProfileBrand?.(); return null;
      case "offer-logo-del": s.brandLogo = ""; s.logoErr = ""; rerender(); return say(brandOf().logo ? "Свой логотип убран: на листе снова логотип из профиля." : "Свой логотип убран: на листе снова инициалы.");
      case "contact-add": { const c = offerCtx(s, config.key()); if (!c) return null; const d = s.contactDraft || (s.contactDraft = { kind: "phone", value: "", err: "" }), v = d.value.trim(), all = contactsOf(s, config.key());
        d.err = contactCheck(d.kind, v) || (all.some((x) => x.value.toLowerCase() === v.toLowerCase()) ? "Такой контакт уже есть в списке — отметьте его галочкой." : "");
        if (d.err) { rerender(); document.querySelector('[data-rt-contact-draft="value"]')?.focus({ preventScroll: true }); return null; }
        const id = `c${Date.now()}`; all.push({ id, kind: d.kind, value: v }); c.o.contactIds.push(id); s.contactDraft = { kind: d.kind, value: "", err: "" }; rerender(); return say(`Контакт добавлен на лист и сохранён в профиле: ${v}.`); }
      case "contact-del": { const all = contactsOf(s, config.key()), x = all.find((y) => y.id === a); if (!x || x.base) return null; all.splice(all.indexOf(x), 1); const c = offerCtx(s, config.key()); if (c) c.o.contactIds = c.o.contactIds.filter((y) => y !== a); rerender(); return say(`Контакт убран из профиля: ${x.value}.`); }
      case "staff-add": { const c = offerCtx(s, config.key()), d = s.staffDraft; if (!c || !d) return null; const nm = d.name.trim(), ph = d.phone.trim();
        d.err = !nm ? "Впишите имя сотрудника." : contactCheck("phone", ph).replace("Впишите контакт.", "Впишите телефон: по нему заказчик задаст вопросы.");
        if (d.err) { rerender(); document.querySelector(`[data-rt-staff-draft="${nm ? "phone" : "name"}"]`)?.focus({ preventScroll: true }); return null; }
        const id = `st${Date.now()}`; staffOf(s, config.key()).push({ id, name: nm, role: d.role.trim() || "сотрудник", phone: ph }); c.o.resp = id; s.staffDraft = null; rerender(); return say(`${nm} ответит заказчику. Сотрудник сохранён в профиле.`); }
      case "staff-cancel": s.staffDraft = null; return rerender();
      case "offer-terms": { const c = offerCtx(s, config.key()); if (!c) return null;
        setTimeout(() => { for (let n = document.querySelector('[data-testid="rt-terms"]'); n && n !== document.body; n = n.parentElement) n.scrollTop = 0; }, 60);
        return config.openDialog("Условия коммерческого предложения", `<div class="rt-dialog rt-terms" data-testid="rt-terms"><p class="rt-terms-lead">Условия коммерческого предложения, сформированного в RemCard</p>
          <ol>${OFFER_TERMS.map(([t, d]) => `<li><b>${t}.</b> <span>${d}</span></li>`).join("")}</ol>
          <small>Редакция — черновик от 06.12.2026. Документ связан с Офертой для партнёров и Пользовательским соглашением.</small>
          <p class="notice rt-note">${ic("info")}<span>Заказчик открывает этот текст по ссылке «Подробнее» на листе и на странице специалиста: ${esc(c.partner.page)}.</span></p>
          <div class="rt-dialog-foot"><button type="button" class="btn primary" data-action="close-dialog">Понятно</button></div></div>`); }
      case "offer-preview": { const c = offerCtx(s, config.key()); c.o.preview = a === "on"; return rerender(true); }
      case "offer-send": { const c = offerCtx(s, config.key()), o = c.o;
        if (!s.offerAck) { s.offerAckErr = true; rerender(); const box = document.querySelector('[data-testid="rt-offer-ack"]'); box?.scrollIntoView({ block: "center", behavior: "smooth" }); box?.querySelector("input")?.focus({ preventScroll: true }); return null; }
        if (a === "copy") { try { navigator.clipboard?.writeText(document.getElementById("rt-offer-url")?.value || ""); } catch {} }
        if (o.status === "changes" || offerStale(c)) o.ver += 1;
        o.status = "sent"; o.sentTotal = offerRepair(c); o.ask = "";
        const how = { cabinet: `Отправлено в кабинет RemCard${c.to ? `: ${c.to}` : ""}`, copy: "Ссылка скопирована — отправьте её заказчику", chat: "Отправлено ссылкой в Telegram или MAX", mail: "Отправлено ссылкой на почту" }[a];
        o.log.unshift({ text: `${how}${o.ver > 1 ? ` · версия ${o.ver}` : ""}`, t: `сегодня, ${new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}` });
        rerender();
        return say(a === "copy" ? "Ссылка на предложение скопирована." : `${how}. ${c.w ? "Продолжайте создавать проект — ответ заказчика придёт в уведомлениях и появится в проекте." : "Ответ заказчика придёт в уведомлениях."}`); }
      case "offer-answer": { const c = offerCtx(s, config.key()), o = c.o, t = `сегодня, ${new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}`;
        if (a === "ok") { o.status = "approved"; o.okDate = dateFull(new Date()); o.sentTotal = offerRepair(c); o.log.unshift({ text: `Согласовано заказчиком${c.to ? `: ${c.to}` : ""}`, t }); }
        else { o.ask = (document.getElementById("rt-offer-ask")?.value || "").trim(); o.status = "changes"; o.log.unshift({ text: `Заказчик запросил изменения${o.ask ? `: ${o.ask}` : ""}`, t }); }
        o.preview = false; rerender(true);
        return say(a === "ok" ? "Заказчик согласовал предложение. Вы получили уведомление." : "Заказчик запросил изменения. Вы получили уведомление."); }
      case "offer-pdf": { if (!printSheet('[data-testid="rt-kp-sheet"]')) return null; const c = offerCtx(s, config.key()); c.o.log.unshift({ text: "Скачан PDF-файл", t: nowT() }); return null; }
      case "req-open": { s.view = "request"; s.reqPick = false; s.reqFrom = "stage"; const q = stageOf(s, r)?.req; s.reqView = q && q.status !== "draft" && q.status !== "sent" ? "replies" : "form"; return rerender(true); }
      case "buy-req": { const q = s.routes.find((x) => x.id === a)?.stages.find((x) => x.id === b)?.req; s.top = "routes"; s.routeId = a; s.stageId = b; s.view = "request"; s.reqPick = false; s.reqFrom = c; s.reqView = q && q.status !== "draft" && q.status !== "sent" ? "replies" : "form"; return rerender(true); }
      case "buy-stage": s.top = "routes"; s.routeId = a; s.stageId = b; s.view = "stage"; s.stageTab = "buy"; return rerender(true);
      case "open-buy": s.top = "routes"; s.routeId = a; s.view = "route"; s.tab = "buy"; return rerender(true);
      case "buys-toggle": e.preventDefault(); (s.buyOpen ||= {})[`${a}:${b}`] = c === "1"; return rerender();
      case "buys-show": s.buyShow = a; return rerender();
      case "buys-reset": s.buyRoute = ""; s.buyStage = ""; return rerender();
      case "req-close": if (s.reqFrom === "all") { s.top = "buys"; s.view = "list"; } else if (s.reqFrom === "project") { s.view = "route"; s.tab = "buy"; } else { s.view = "stage"; s.stageTab = "buy"; } return rerender("back");
      case "req-edit": s.view = "stage"; s.stageTab = "buy"; return rerender(true);
      case "req-view": s.reqView = a; return rerender();
      case "req-demo": { const c = reqCtx(s, config.key()); if (!c) return null; if (!c.items.length) return say("В заявке нет позиций."); demoReplies(c.q, c.items, c.sellers); c.q.log.unshift({ text: `Пришли ответы продавцов: ${c.q.replies.length}`, t: nowT() }); s.reqView = "replies"; rerender(); return say("Это пример: в сервисе ответы присылают продавцы."); }
      case "req-choose": { const c = reqCtx(s, config.key()), x = c?.q.replies.find((p) => p.id === a); if (!x) return null; c.q.pick = a; c.q.status = "chosen"; c.q.log.unshift({ text: `Выбран продавец: ${x.name}`, t: nowT() }); rerender(); return say(`Выбран продавец: ${x.name}. Подтвердите заказ у продавца.`); }
      case "req-unpick": { const c = reqCtx(s, config.key()); if (!c || c.q.status === "bought") return null; c.q.pick = ""; c.q.status = "replied"; return rerender(); }
      case "req-bought": { const c = reqCtx(s, config.key()), q = c?.q, x = q?.replies.find((p) => p.id === q.pick); if (!x || q.status === "bought") return null; const t = replyStat(q, x);
        q.rows.forEach((w) => { if (x.lines[w.key] && x.lines[w.key].stock !== "no") c.st.buy.done[w.key] = true; });
        c.st.expenses.push({ id: id("e"), title: `Материалы по заявке № ${q.num} · ${x.name}`, sum: t.total, kind: "m", who: ME, date: today, show: false, bill: false });
        q.status = "bought"; q.log.unshift({ text: `Куплено у продавца ${x.name} · ${rub(t.total)}`, t: nowT() }); rerender(); return say(`Расход ${rub(t.total)} внесён в этап, ${posRu(t.ok)} — в «Куплено».`); }
      case "req-pick": e.preventDefault(); s.reqPick = a === "1"; return rerender();
      case "req-pdf": { const c = reqCtx(s, config.key()); if (!c) return null; if (!c.items.length) return say("В заявке нет позиций. Отметьте их в блоке «Что в заявке»."); if (!printSheet('[data-testid="rt-req-sheet"]')) return null; c.q.log.unshift({ text: "Скачан PDF-файл", t: nowT() }); return null; }
      case "req-send": { const c = reqCtx(s, config.key()); if (!c) return null; const q = c.q;
        if (!c.items.length) return say("В заявке нет позиций. Отметьте их в блоке «Что в заявке».");
        const to = c.sellers.filter((x) => q.sellers.includes(x.id));
        if (a === "sellers" && !to.length) return say("Отметьте продавцов, которым отправить заявку.");
        if (a === "copy") { try { navigator.clipboard?.writeText(document.getElementById("rt-req-url")?.value || ""); } catch {} }
        if (a === "sellers") to.forEach((x) => { q.sent[x.id] = true; }); else q.linkSent = true;
        const how = { sellers: `Отправлено продавцам RemCard: ${to.map((x) => x.name.replace(" · демо", "")).join(", ")}`, copy: "Ссылка скопирована — отправьте её продавцу", chat: "Отправлено ссылкой в Telegram или MAX", mail: "Отправлено ссылкой на почту" }[a];
        if (q.status === "draft") q.status = "sent"; q.log.unshift({ text: `${how} · ${c.items.length} ${plural(c.items.length, "позиция", "позиции", "позиций")}`, t: nowT() });
        rerender();
        return say(a === "copy" ? "Ссылка на заявку скопирована." : `${a === "sellers" ? `Заявка отправлена: ${to.length} ${plural(to.length, "продавцу", "продавцам", "продавцам")}` : how}. Ответ с ценами придёт в уведомлениях.`); }
      case "hint-form": s.hintForm = a ? `${a}:${b || ""}` : null; rerender(); document.querySelector(".rt-hint-form textarea")?.focus({ preventScroll: true }); return null;
      case "exp-toggle": { e.preventDefault(); const k = `${a}:${b || ""}`; s.expOpen = s.expOpen === k ? null : k; return rerender(); }
      case "hint-del": { const st = r.stages.find((x) => x.id === a); st.hints = st.hints.filter((h) => h.id !== b); return rerender(); }
      case "hint-like": { s.hintLikes = s.hintLikes || {}; const k = `${a}:${b}`; if (s.hintLikes[k]) delete s.hintLikes[k]; else s.hintLikes[k] = true; return rerender(); }
      case "hint-take": { const st = r.stages.find((x) => x.id === a), x = (EXP_HINTS[b] || [])[+c]; if (!x) return null; st.hints.push({ id: id("h"), step: b, text: x[0], to: "", by: ME, exp: +c }); rerender(); return say("Подсказка добавлена в проект: её увидят исполнители подэтапа."); }
      case "share": return shareDialog(r);
      case "worker-link": { const m = r.team[+a]; return m ? workerLinkDialog(r, m.name) : null; }
      case "know": return config.openDialog("Подсказки и рекомендации", `<div class="stack rt-dialog">${knowPicker(knowOf(r), "dlg")}<small>Выбор действует для всей команды этого проекта и сохраняется сразу. Его же можно изменить во вкладке «Команда».</small><div class="row"><button type="button" class="btn primary" data-rt-action="know-close">Готово</button></div></div>`);
      case "know-close": config.closeDialog(); return null;
      case "share-copy": { const v = document.getElementById(a || "rt-share-url")?.value || ""; try { navigator.clipboard?.writeText(v)?.catch(() => {}); } catch {} return say("Ссылка скопирована."); }
      case "assign": return assignDialog(s, r, a || s.stageId, b, c);
      case "assign-all": { const box = el.closest(".rt-atasks"), list = [...box.querySelectorAll('input[name="t"]')], on = list.some((x) => !x.checked); list.forEach((x) => { x.checked = on; }); el.textContent = on ? "Снять все" : "Выбрать все"; return null; }
      case "work-add": return workAddDialog(r, r.stages.find((x) => x.id === a), b || "");
      case "sees": return seesDialog(r, +a);
      case "reassign": { const m = r.team[+a]; const st = currentStage(r); return m ? assignDialog(s, r, st.id) : null; }
      case "stage-start": { const st = stageOf(s, r); st.status = "active"; if (r.state !== "active") r.state = "active"; rerender(); return say("Этап начат. Заказчик видит, что работы идут."); }
      case "stage-submit": return submitDialog(r, stageOf(s, r));
      case "stage-submit-at": { s.view = "stage"; s.stageId = a; s.stageTab = "tasks"; rerender(true); return submitDialog(r, stageOf(s, r)); }
      case "stage-accept-demo": { const st2 = stageOf(s, r), all = r.stages.every((x) => x === st2 || x.status === "done"); st2.status = "done"; if (all) r.state = "done"; rerender(true); return say(all ? (leads(r) ? "Последний этап принят: объект сдан." : "Этап принят: ваша часть проекта закрыта.") : `Этап принят. Так это будет выглядеть после ответа ${leads(r) ? "заказчика" : leadGen(r)}.`); }
      case "stage-recall": stageOf(s, r).status = "active"; rerender(); return say("Этап возвращён в работу.");
      case "photo-add": { addPhoto(stageOf(s, r), a, b); rerender(); return say("Фото добавлено (в прототипе — без загрузки файла). Включите «Заказчику», чтобы показать его."); }
      case "timer-start": { const st = stageOf(s, r), tm = (NAVD().timerConfigs || []).find((x) => x.taskId === a); if (!tm) return null; st.timers = { ...(st.timers || {}), [a]: Date.now() }; rerender(); return say(`Таймер запущен: ${tm.title}, до ${dm(Date.now() + tm.durationHours * 3600e3)}. Заказчик видит паузу в своём проекте.`); }
      case "timer-stop": { const st = stageOf(s, r); const next = { ...(st.timers || {}) }; delete next[a]; st.timers = next; rerender(); return say("Таймер сброшен."); }
      case "memo-toggle": e.preventDefault(); s.memoOpen = a === "1"; return rerender();
      case "buy-memo": { const st = stageOf(s, r), m = navMats(st).find((x) => x.id === a); if (!m || st.buy.own.some((o) => o.nav === a)) return null; st.buy.own.push({ id: id("b"), name: m.name, unit: m.unit, qty: "", nav: m.id }); rerender(); return say("Добавлено в список покупок. Укажите количество."); }
      case "buy-del": { const st = buyAt(el, s) || stageOf(s, r); st.buy.own = st.buy.own.filter((o) => o.id !== a); delete st.buy.done[a]; return rerender(); }
      case "calc-add": if (s.view !== "route") { s.view = "route"; s.tab = "calcs"; rerender(true); } return config.openDialog("Добавить расчёт", calcAddDialog(routeOf(cur())));
      case "calc-new": if (config.openCalcHub) { const to = calcWork(a); config.closeDialog(); return config.openCalcHub({ masonry: "brick", roof: "roofing" }[a] || a, { kind: "route", routeId: r.id, stage: to && r.stages.some((x) => x.id === to.stage) ? to.stage : r.stages[0].id, name: r.name, fresh: true }); }
      // eslint-disable-next-line no-fallthrough
      case "calc-new-inline": { const made = mkCalc({ calc: a, inputs: { area: workArea(r), rooms: r.obj?.scope === "room" ? 1 : r.obj?.rooms || 2, level: "std" } }); if (!r.stages.some((x) => x.id === made.stage)) made.stage = r.stages[0].id; r.calcs.push(made); s.view = "calc"; s.calcId = made.id; config.closeDialog(); return rerender(true); }
      case "calc-manual": { const made = mkCalc({ title: workById(b).name, work: b, stage: a, source: "manual", lines: [] }); r.calcs.push(made); s.view = "calc"; s.calcId = made.id; config.closeDialog(); return rerender(true); }
      case "calc-mode": { const cc = calcOf(s, r); cc.source = a; return rerender(); }
      case "line-add": { const was = s.lineAdd; s.lineAdd = a || null; rerender(); document.querySelector(a ? `form[data-rt-form="line:${a}"] [name="name"]` : `[data-rt-action="line-add:${was || "m"}"]`)?.focus({ preventScroll: true }); return null; }
      case "calc-restore": { const cc = calcOf(s, r); cc.source = "calc"; cc.replaced = false; cc.lines = []; rerender(); return say("Вернули расчёт калькулятора."); }
      case "calc-reset": { const cc = calcOf(s, r); cc.over = {}; cc.extra = []; rerender(); return say("Вернули значения калькулятора."); }
      case "calc-replace": { const cc = calcOf(s, r); cc.source = "manual"; cc.title = calcTitle(cc); cc.lines = []; cc.replaced = true; rerender(); return say("Расчёт калькулятора убран. Внесите свои материалы и работы."); }
      case "calc-rates": { const cc = calcOf(s, r); const lines = buildLines(cc); let hit = 0;
        lines.forEach((x, n) => { const q = s.rates.find((z) => z.name.toLowerCase() === x.name.toLowerCase()); if (!q || q.price === x.price) return; hit += 1; if (cc.source === "manual") cc.lines[n].price = q.price; else if (x.n != null) { toOwn(cc); cc.over[x.n] = { ...(cc.over[x.n] || {}), price: q.price }; } else x.price = q.price; });
        rerender(); return say(hit ? `Подставили ваши расценки: ${hit} ${plural(hit, "строка", "строки", "строк")}.` : "Совпадений с «Моими расценками» нет. Добавьте расценки на эти работы."); }
      case "calc-version": { const cc = calcOf(s, r); cc.history.push({ v: cc.version, note: SOURCE[cc.source], date: today }); cc.version += 1; if (cc.status === "accepted") cc.status = "draft"; rerender(); return say(`Сохранена версия ${cc.version - 1}. Сейчас вы работаете с версией ${cc.version}.`); }
      case "calc-send": { const cc = calcOf(s, r); cc.status = "sent"; cc.show = true; cc.comment = ""; rerender(); return say(!leads(r) ? `Расчёт передан ${leadDat(r)}. Он включит его в общую смету.` : r.customer ? "Расчёт отправлен заказчику. Он может согласовать его или попросить правки." : "Расчёт готов к отправке. Добавьте заказчика на вкладке «Команда»."); }
      case "send-estimate": { r.calcs.forEach((cc) => { if (cc.show && cc.status === "draft") cc.status = "sent"; }); if (r.state === "draft") r.state = "waiting"; rerender(); return say(!leads(r) ? `Смета передана ${leadDat(r)}. Передача сохранена как версия.` : r.customer ? "Смета отправлена заказчику. Отправка сохранена как версия." : "Добавьте заказчика, чтобы отправить смету."); }
      case "rate-del": s.rates = s.rates.filter((q) => q.id !== a); return rerender();
      case "door-add": s.doorSet = seedDoorSet(false); rerender(); return say("Набор добавлен. Впишите свои цены.");
      case "door-del": s.doorSet = null; return rerender();
      case "door-from": if (s.doorSet) { s.doorSet.from[a] = !s.doorSet.from[a]; } return rerender();
      case "rate-import-demo": s.rateErr = ""; s.rateImport = { file: "расценки-пример.xlsx", rows: rateAnalyze(s, RATE_DEMO), all: false }; return rerender();
      case "rate-import-all": s.rateImport.all = !s.rateImport.all; return rerender();
      case "rate-import-cancel": s.rateImport = null; return rerender();
      case "rate-import-apply": { const im = s.rateImport, fresh = []; let add = 0, upd = 0;
        im.rows.forEach((x) => { if (x.st === "new") { const q = { id: id("q"), name: x.name, unit: x.unit, price: x.price, work: x.work, workName: x.workName }; s.rates.push(q); fresh.push(q.id); add += 1; } else if (x.st === "upd") { const q = s.rates.find((y) => y.id === x.ex); if (q) { q.price = x.price; fresh.push(q.id); upd += 1; } } });
        s.rateImport = null; s.rateNew = fresh; rerender(); return say(`Расценки загружены: добавлено ${add}, обновлено ${upd}.`); }
      case "rate-export": { const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`, csv = "\uFEFF" + [["Вид работ", "Работа", "Единица", "Цена, ₽"], ...s.rates.map((x) => [workById(x.work)?.name || x.workName || "", x.name, x.unit, x.price])].map((r) => r.map(q).join(";")).join("\r\n");
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })), link = document.createElement("a"); link.href = url; link.download = "RemCard-moi-rascenki.csv"; document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); return say("Файл с расценками выгружен: его можно править в Excel и загрузить обратно."); }
      case "integ": { const sel = INTEG.find((x) => x[0] === a) || INTEG[0];
        return config.openDialog("Заявка на интеграцию", `<form class="stack rt-dialog rt-integdlg" data-rt-form="integ" data-testid="rt-integ-dialog">
          <label class="field"><span>Программа</span><select name="prog">${INTEG.map((x) => `<option ${x === sel ? "selected" : ""}>${x[1]}</option>`).join("")}</select></label>
          <label class="field"><span>Название и версия, если знаете</span><input name="ver" maxlength="80" placeholder="${sel[0] === "1c" ? "Например: 1С:УНФ 3.0" : sel[0] === "other" ? "Например: Битрикс24" : "Необязательно"}" data-coop-autofocus></label>
          <fieldset class="rt-assign-block"><legend>Что передавать в RemCard</legend><label class="rt-check"><input type="checkbox" name="rates" checked><span>Расценки на работы</span></label><label class="rt-check"><input type="checkbox" name="goods"><span>Материалы и цены</span></label></fieldset>
          <label class="field"><span>Как с вами связаться</span><input name="contact" required maxlength="80" placeholder="Телефон или Telegram" data-testid="rt-integ-contact"></label>
          <label class="field"><span>Комментарий</span><textarea name="note" rows="2" maxlength="300" placeholder="Что важно учесть"></textarea></label>
          <small class="muted">Заявка бесплатная. Сроки и способ подключения менеджер RemCard согласует с вами после разбора.</small>
          <div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="rt-integ-save">${ic("send")} Отправить заявку</button></div></form>`); }
      case "integ-cancel": s.integReq = null; rerender(); return say("Заявка на интеграцию отозвана.");
      case "task-filter": s.taskFilter = a; return rerender();
      case "task-more": { const k = el.dataset.rtAction.slice(10); s.taskOpen = { ...(s.taskOpen || {}), [k]: !s.taskOpen?.[k] }; return rerender(); }
      case "task-reset": s.taskRoute = ""; s.taskWho = ""; s.taskDue = ""; return rerender();
      case "task-remind": { const who = el.dataset.rtAction.slice(12); const mm = (routeOf(s)?.team || []).find((x) => x.name === who); if (mm && /^По ссылке/.test(mm.access || "")) { const txt = `${who}, напоминаю: по проекту остались открытые задачи. Отметьте сделанное на вашей странице: https://remcard.ru/w/demo-token`; try { navigator.clipboard?.writeText(txt); } catch (e) {} return say(`У ${who} нет бота RemCard PROF. Текст напоминания со ссылкой скопирован: отправьте его в мессенджере.`); } return say(`Напоминание отправлено в бот RemCard PROF: ${who}.`); }
      default: return null;
    }
  });

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (!active() || !t.closest?.('[data-testid="routes-section"], [data-rt-scope], .rt-dialog')) return;
    if ("rtImportFile" in (t.dataset || {})) { const f = t.files?.[0], d = t.closest(".rt-dialog"); const n = d?.querySelector("[data-rt-import-name]"); if (n) n.textContent = f ? `${f.name} · ${Math.max(1, Math.round(f.size / 1024))} КБ` : "Версия «Полная», до 50 МБ"; const b = d?.querySelector('[data-testid="rt-import-yes"]'); if (b) b.disabled = !f; return; }
    if ("rtAssignWork" in (t.dataset || {})) { t.form?.querySelectorAll("[data-rt-who-works]").forEach((x) => x.classList.toggle("is-cur", x.dataset.rtWhoWorks.split(" ").includes(t.value))); t.form?.querySelectorAll("[data-rt-assign-tasks] [data-step]").forEach((x) => { x.hidden = x.dataset.step !== t.value; }); return; }
    if (t.name === "see" && t.closest(".rt-sees")) { t.form.dataset.seesTouched = "1"; return; }
    if (t.name === "who" && t.closest(".rt-assign")) { t.closest("[data-rt-who-list]")?.classList.remove("is-err"); if (!t.form.dataset.seesTouched) { const on = (t.closest("label")?.dataset.sees || "").split(" "); t.form.querySelectorAll('input[name="see"]').forEach((x) => { x.checked = on.includes(x.value); }); } if (t.value === "__link") t.form.querySelector('[name="linkname"]')?.focus({ preventScroll: true }); if (t.value === "__find") t.form.querySelector('[name="findq"]')?.focus({ preventScroll: true }); return; }
    const s = cur(), r = routeOf(s), w = s.wizard;
    if (t.dataset.rtTf) { s[t.dataset.rtTf] = t.value; return rerender(); }
    if (t.dataset.rtField && w) {
      const f = t.dataset.rtField;
      w[f] = t.type === "checkbox" ? t.checked : t.value;
      w.error = "";
      if (f === "name") w.nameTouched = true;
      if (f === "finish") w.finishTouched = true;
      if (f === "start" && w.start && !w.finishTouched) w.finish = addDays(w.start, estimate(w.obj).dmax);
      if ("rtResetWorks" in t.dataset) w.works = presetWorks(w);
      if ("rtRerender" in t.dataset) rerender();
      return;
    }
    if (t.dataset.rtWork && w) { t.checked ? w.works.add(t.dataset.rtWork) : w.works.delete(t.dataset.rtWork); return rerender(); }
    if (t.dataset.rtMain && w) { w.members.forEach((m, n) => { m.main = n === +t.dataset.rtMain; }); return; }
    if (t.dataset.rtToggle) {
      const [name, a, b] = t.dataset.rtToggle.split(":");
      if (name === "calc-show") r.calcs.find((c) => c.id === a).show = t.checked;
      if (name === "est-show") r.estimate.show = t.checked;
      if (name === "exp-show") r.stages.find((x) => x.id === a).expenses.find((x) => x.id === b).show = t.checked;
      if (name === "file-show") r.files[+a].show = t.checked;
      if (name === "photo-show") stageOf(s, r).photos.find((p) => p.id === a).show = t.checked;
      rerender();
      return say(t.checked ? "Заказчик это увидит." : "Скрыто от заказчика.");
    }
    if (t.dataset.rtReqItem || t.dataset.rtReqSeller || t.dataset.rtReq) { const c = reqCtx(s, config.key()); if (!c) return; const q = c.q;
      if (t.dataset.rtReqItem) { if (t.checked) delete q.off[t.dataset.rtReqItem]; else q.off[t.dataset.rtReqItem] = true; }
      else if (t.dataset.rtReqSeller) q.sellers = t.checked ? [...new Set([...q.sellers, t.dataset.rtReqSeller])] : q.sellers.filter((x) => x !== t.dataset.rtReqSeller);
      else if (t.dataset.rtReq === "note") { q.note = t.value; return; }
      else q[t.dataset.rtReq] = t.value;
      return rerender(); }
    if (t.dataset.rtBuy) { const st = buyAt(t, s) || stageOf(s, r); if (t.checked) st.buy.done[t.dataset.rtBuy] = true; else delete st.buy.done[t.dataset.rtBuy]; return rerender(); }
    if (t.dataset.rtBuyQty) { const o = (buyAt(t, s) || stageOf(s, r)).buy.own.find((x) => x.id === t.dataset.rtBuyQty); if (o) o.qty = t.value.trim(); return; }
    if (t.dataset.rtKnow) { const tgt = s.view === "new" ? s.wizard : r; if (!tgt) return; tgt.know = t.dataset.rtKnow; rerender(); return say(`Команда проекта видит: ${knowRu(tgt.know).toLowerCase()}.`); }
    if ("rtOfferResp" in (t.dataset || {})) { const c = offerCtx(s, config.key()); if (!c) return null; if (t.value === "add") { s.staffDraft = { name: "", role: "", phone: "", err: "" }; rerender(); document.querySelector('[data-rt-staff-draft="name"]')?.focus({ preventScroll: true }); return null; } s.staffDraft = null; c.o.resp = t.value; return rerender(); }
    if (t.dataset?.rtOfferContact) { const c = offerCtx(s, config.key()); if (!c) return null; const id = t.dataset.rtOfferContact, ids = c.o.contactIds;
      if (!t.checked && ids.length === 1 && !c.resp) { t.checked = true; return say("Оставьте хотя бы один контакт: по нему заказчик свяжется с вами."); }
      c.o.contactIds = t.checked ? [...ids, id] : ids.filter((x) => x !== id); return rerender(); }
    if (t.dataset?.rtContactDraft === "kind") { const d = s.contactDraft || (s.contactDraft = { kind: "phone", value: "", err: "" }); d.kind = t.value; d.err = ""; return rerender(); }
    if ("rtOfferAck" in (t.dataset || {})) { s.offerAck = t.checked ? new Date().toISOString() : ""; s.offerAckErr = false; rerender(); return s.offerAck ? say("Отметка сохранена. Больше спрашивать не будем.") : null; }
    if ("rtRateFile" in (t.dataset || {})) { const f = t.files?.[0]; if (!f) return;
      const fail = (m) => { s.rateErr = m; s.rateImport = null; rerender(); };
      if (!/\.(xlsx|csv)$/i.test(f.name)) return fail("Подойдёт файл .xlsx или .csv. Старый формат .xls откройте в Excel и сохраните как .xlsx.");
      if (f.size > 2097152) return fail("Файл больше 2 МБ. Оставьте в таблице только расценки.");
      f.arrayBuffer().then((buf) => (/\.csv$/i.test(f.name) ? readCsv(buf) : readXlsx(buf))).then((table) => { const rows = rateAnalyze(s, table); if (!rows.length) return fail("В файле не нашли строк с расценками. Проверьте, что данные на первом листе, как в шаблоне."); s.rateErr = ""; s.rateImport = { file: f.name, rows, all: false }; rerender(); }).catch(() => fail("Не удалось прочитать файл. Сохраните его как .xlsx или .csv по шаблону и загрузите снова."));
      return; }
    if ("rtLogoFile" in (t.dataset || {})) { const f = t.files?.[0]; if (!f) return;
      s.logoErr = !/^image\/(png|jpeg|webp|svg\+xml)$/.test(f.type) ? "Подойдёт картинка PNG, JPG, WebP или SVG." : f.size > 1048576 ? "Файл больше 1 МБ. Уменьшите картинку и загрузите снова." : "";
      if (s.logoErr) return rerender();
      const fr = new FileReader(); fr.onload = () => { s.brandLogo = String(fr.result); rerender(); say("Свой логотип добавлен: он будет во всех ваших предложениях. Логотип в профиле не изменился."); }; fr.readAsDataURL(f); return; }
    if (t.dataset.rtCond || t.dataset.rtCondVal) { const p = planOf(s), cid = t.dataset.rtCond || t.dataset.rtCondVal, own = p.condsOwn.find((x) => x.id === cid), def = PRICE_CONDS.find((x) => x.id === cid);
      if (own) own.value = Math.min(own.unit === "pct" ? 100 : 99999999, numDec(t.value));
      else if (def) { const c = p.conds[cid] || (p.conds[cid] = { on: false, value: def.value }); if (t.dataset.rtCond) c.on = t.checked; else { c.value = Math.min(def.unit === "pct" ? 100 : 99999999, numDec(t.value)); if (c.value > 0) c.on = true; } }
      rerender(); const row = document.querySelector(`[data-rt-cond-row="${cid}"]`), e2 = s.view === "new" ? estimate(s.wizard.obj) : routeOf(s)?.estimate, cr = e2 ? condRows(p, e2).find((x) => x.id === cid) : null;
      row?.querySelector(t.dataset.rtCond ? "[data-rt-cond]" : "[data-rt-cond-val]")?.focus({ preventScroll: true });
      return cr?.on ? say(`«${cr.label}»: ${signRub(cr.sum)} к стоимости ремонта.`) : null; }
    if (t.dataset.rtExcl) { const p = planOf(s), e2 = s.view === "new" ? estimate(s.wizard.obj) : routeOf(s)?.estimate, text = e2?.exclusions[+t.dataset.rtExcl]; if (!text) return; p.exclOff = t.checked ? p.exclOff.filter((x) => x !== text) : [...new Set([...p.exclOff, text])]; return rerender(); }
    if (t.dataset.rtReco) { const w = s.wizard, set = new Set(w.reco || []); if (t.checked) set.add(t.dataset.rtReco); else set.delete(t.dataset.rtReco); w.reco = [...set]; return rerender(); }
    if (t.dataset.rtSel) { if (!s.sel) return; s.sel.ids = t.checked ? [...new Set([...s.sel.ids, t.dataset.rtSel])] : s.sel.ids.filter((x) => x !== t.dataset.rtSel); return rerender(); }
    if ("rtSelAll" in t.dataset) { if (!s.sel) return; s.sel.ids = t.checked ? stageOf(s, r).tasks.filter((x) => (x.step || "") === s.sel.step).map((x) => x.id) : []; return rerender(); }
    if ("rtSelWho" in t.dataset) { if (!s.sel || !t.value) return; const who = t.value, n = s.sel.ids.length; stageOf(s, r).tasks.forEach((x) => { if (s.sel.ids.includes(x.id)) x.who = who; }); s.sel.ids = []; rerender(); return say(`Поручено: ${n} ${plural(n, "задача", "задачи", "задач")} — ${who === ME ? "вам" : who}.`); }
    if (t.dataset.rtTask) { const st = stageOf(s, r), tk = st.tasks.find((x) => x.id === t.dataset.rtTask); tk.done = t.checked;
      if (t.checked && tk.step && st.tasks.filter((x) => x.step === tk.step).every((x) => x.done)) {
        const gs = stepGroups(st).filter((g) => g.l2), nxt = gs.find((g) => g.tasks.some((x) => !x.done)), allDone = st.tasks.every((x) => x.done);
        s.stepOpen = { ...(s.stepOpen || {}), ...(allDone ? {} : { [tk.step]: false }), ...(nxt ? { [nxt.id]: true } : {}) };
        rerender(); if (allDone) toNext();
        return say(allDone ? `Все задачи этапа выполнены. Дальше — сдать этап ${r.lead === ME ? "заказчику" : leadDat(r)}.` : nxt ? `Подэтап «${l2ById(tk.step).title}» выполнен. Дальше — «${nxt.l2.title}».` : `Подэтап «${l2ById(tk.step).title}» выполнен.`);
      }
      if (t.checked && st.tasks.every((x) => x.done)) { rerender(); toNext(); return say(`Все задачи этапа выполнены. Дальше — сдать этап ${r.lead === ME ? "заказчику" : leadDat(r)}.`); }
      return rerender(); }
    if (t.dataset.rtTaskGlobal) { const [rid, sid, tid] = t.dataset.rtTaskGlobal.split(":"); s.routes.find((x) => x.id === rid).stages.find((x) => x.id === sid).tasks.find((x) => x.id === tid).done = t.checked; return rerender(); }
    if (t.dataset.rtFund) { const [sid, fid, key] = t.dataset.rtFund.split(":"); r.stages.find((x) => x.id === sid).fund.find((x) => x.id === fid)[key] = Math.max(0, +String(t.value).replace(/\s/g, "").replace(",", ".") || 0); return rerender(); }
    /* Сумма этапа сохраняется сразу, а перерисовка — после перехода фокуса: поле, в которое перешли, остаётся в фокусе. */
    if (t.dataset.rtPlanOwn) { if (t.dataset.rtSkip) return; planOwnSet(s, t); setTimeout(() => { const f = document.activeElement, k = f?.dataset?.rtPlanItem, v = k ? f.value : ""; rerender(); if (k) { const n = document.querySelector(`[data-rt-plan-item="${k}"]`); if (n) { n.value = v; n.focus({ preventScroll: true }); } } }, 0); return; }
    if ("rtOfferTo" in t.dataset && w) { const v = t.value; if (v === "new") w.custMode = "new"; else if (v === "none") w.custMode = "later"; else { w.custMode = "existing"; w.client = v.slice(7); } return rerender(); }
    if (t.dataset.rtExec) { const x = execOf(s, config.key()); x[t.dataset.rtExec] = t.value.trim(); if (!x.legal) x.inn = ""; return rerender(); }
    if (t.dataset.rtOffer) { const c = offerCtx(s, config.key()); if (!c) return; const k = t.dataset.rtOffer; if (k === "note") { c.o.note = t.value; return; } c.o[k] = t.type === "checkbox" ? t.checked : +t.value; return rerender(); }
    if (t.dataset.rtDoor && s.doorSet) { const v = String(t.value).replace(/\s/g, "").replace(",", "."); s.doorSet.prices[t.dataset.rtDoor] = v === "" ? "" : Math.max(0, Math.round(+v || 0)); if (v === "") s.doorSet.from[t.dataset.rtDoor] = false; rerender(); return say("Расценка сохранена."); }
    if (t.dataset.rtDoorRule && s.doorSet) { const k = t.dataset.rtDoorRule; if (t.type === "checkbox") s.doorSet[k] = t.checked; else s.doorSet[k] = Math.max(0, +String(t.value).replace(",", ".") || 0); return rerender(); }
    if (t.dataset.rtRate) { s.rates.find((q) => q.id === t.dataset.rtRate).price = Math.max(0, +String(t.value).replace(",", ".") || 0); return say("Расценка сохранена."); }
    if (t.dataset.rtCalcInput) { const c = calcOf(s, r); c.inputs[t.dataset.rtCalcInput] = t.tagName === "SELECT" ? t.value : Math.max(0, +String(t.value).replace(",", ".") || 0); return rerender(); }
    if (t.dataset.rtLine) {
      const c = calcOf(s, r), [idx, key] = t.dataset.rtLine.split(":"), lines = buildLines(c), x = lines[+idx], v = Math.max(0, +String(t.value).replace(",", ".") || 0);
      if (c.source === "manual") c.lines[+idx][key] = v;
      else if (x.n != null) c.over[x.n] = { ...(c.over[x.n] || {}), [key]: v };
      else c.extra[+idx - (lines.length - c.extra.length)][key] = v;
      return rerender();
    }
  });
  /* Сумма этапа сохраняется до нажатия кнопки, чтобы перерисовка не съела само нажатие. */
  document.addEventListener("pointerdown", (e) => { const f = document.activeElement; if (f?.dataset?.rtPlanOwn && f !== e.target && e.target.closest?.("[data-rt-action]") && active()) { planOwnSet(cur(), f); f.dataset.rtSkip = "1"; } }, true);
  document.addEventListener("input", (e) => {
    const t = e.target, s = active() ? cur() : null, w = s?.wizard;
    if ("rtCliQ" in (t.dataset || {}) && w) { w.cliQ = t.value; const q = t.value.trim().toLowerCase(), box = t.closest("[data-rt-cli]"); let n = 0; box.querySelectorAll("[data-rt-cli-list]:not(.rt-cli-list--hidden) [data-find]").forEach((x) => { x.hidden = !!q && !x.dataset.find.includes(q); if (!x.hidden) n += 1; }); const none = box.querySelector("[data-rt-cli-none]"); if (none) none.hidden = n > 0 || !!box.querySelector(".rt-cli-row.is-edit"); return; }
    if ("rtCliName" in (t.dataset || {}) && w) { w.cliDraft = t.value; return; }
    if (t.name === "findq") { const q = t.value.trim().toLowerCase(); t.form.querySelectorAll("[data-find]").forEach((x) => { x.hidden = !!q && !x.dataset.find.includes(q); }); return; }
    if (s && t.dataset?.rtCondDraft) { const d = s.condDraft || (s.condDraft = { label: "", value: "", kind: "add-rub", err: "" }); d[t.dataset.rtCondDraft] = t.value; if (d.err) { d.err = ""; const err = t.closest(".rt-reco-add")?.querySelector(".field-error"); if (err) err.hidden = true; } return; }
    if (s && t.dataset?.rtExclDraft) { const d = s.exclDraft || (s.exclDraft = { text: "", err: "" }); d.text = t.value; if (d.err) { d.err = ""; const err = t.closest(".rt-excl")?.querySelector(".field-error"); if (err) err.hidden = true; } return; }
    if (s && t.dataset?.rtContactDraft === "value") { const d = s.contactDraft || (s.contactDraft = { kind: "phone", value: "", err: "" }); d.value = t.value; if (d.err) { d.err = ""; const err = t.closest(".rt-contact-add")?.querySelector(".field-error"); if (err) err.hidden = true; } return; }
    if (s && t.dataset?.rtStaffDraft && s.staffDraft) { s.staffDraft[t.dataset.rtStaffDraft] = t.value; if (s.staffDraft.err) { s.staffDraft.err = ""; const err = t.closest(".rt-contact-add")?.querySelector(".field-error"); if (err) err.hidden = true; } return; }
    if (s?.wizard && t.dataset?.rtRecoDraft) { const d = s.wizard.recoDraft || (s.wizard.recoDraft = { title: "", step: "", err: "" }); d[t.dataset.rtRecoDraft] = t.value; if (d.err) { d.err = ""; const err = t.closest(".rt-reco-add")?.querySelector(".field-error"); if (err) err.hidden = true; } return; }
    if (s && t.dataset?.rtPlanItem) { const d = s.planDraft || (s.planDraft = { label: "", sum: "", err: "" }); d[t.dataset.rtPlanItem] = t.value; if (d.err) { d.err = ""; const err = t.closest(".rt-planedit")?.querySelector(".field-error"); if (err) err.hidden = true; } return; }
    if (s && t.dataset?.rtReq === "note") { const c = reqCtx(s, config.key()); if (c) c.q.note = t.value; const box = document.querySelector("[data-rt-req-note]"); if (box) { box.hidden = !t.value.trim(); box.querySelector("p").textContent = t.value.trim(); } return; }
    if (s && t.dataset?.rtOffer === "note") { const c = offerCtx(s, config.key()); if (c) c.o.note = t.value; const box = document.querySelector("[data-rt-kp-note]"); if (box) { box.hidden = !t.value.trim(); box.querySelector("p").textContent = t.value.trim(); } return; }
    if (w && "rtOfferName" in (t.dataset || {})) { w.members[0].name = t.value; const box = document.querySelector("[data-rt-kp-to]"); if (box) { box.hidden = !t.value.trim(); box.querySelector("b").textContent = t.value.trim(); } return; }
    if (!w) return;
    if (t.dataset.rtField && t.tagName === "INPUT" && !["checkbox", "radio"].includes(t.type)) { w[t.dataset.rtField] = t.value; if (t.dataset.rtField === "name") w.nameTouched = true; }
    if (t.dataset.rtObj) {
      const k = t.dataset.rtObj, i = w.obj;
      i[k] = k === "area" || k === "rooms" ? Math.max(0, +String(t.value).replace(",", ".") || 0) : t.value;
      const q = wqCur(w), box = t.closest(".rt-q"), next = box?.querySelector('[data-rt-action="wq-next"]'), est = box?.querySelector("[data-rt-wq-est]"), err = box?.querySelector("[data-rt-wq-err]");
      if (next) next.disabled = !q.valid(i);
      if (est) est.innerHTML = wqEst(i);
      if (err) { const L = LOC(), vn = L.validateName(i.localityName), vr = L.validateRegion(i.localityRegion), m = !vn.ok ? vn.msg : !vr.ok ? vr.msg : ""; err.textContent = m; err.hidden = !m; }
    }
    if (t.dataset.rtMember) w.members[+t.dataset.rtMember].name = t.value;
    if (t.dataset.rtCustom) { const d = w.obj.customDraft || (w.obj.customDraft = { label: "", sum: "", err: "" }); d[t.dataset.rtCustom] = t.value; const calc = t.closest(".rt-custom")?.querySelector("[data-rt-custom-calc]"); if (calc) calc.textContent = customCalc(d, w.obj); if (d.err) { d.err = ""; const err = t.closest(".rt-custom")?.querySelector(".field-error"); if (err) err.hidden = true; } }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !active()) return;
    if (e.target.dataset?.rtPlanItem) { e.preventDefault(); return planItemAdd(cur(), e.target.closest("[data-rt-stage]")?.dataset.rtStage); }
    if (e.target.dataset?.rtPlanOwn) { e.preventDefault(); return e.target.blur(); }
    if (e.target.dataset?.rtCondDraft && e.target.tagName === "INPUT") { e.preventDefault(); return condAdd(cur()); }
    if ("rtCliName" in (e.target.dataset || {})) { e.preventDefault(); return document.querySelector('[data-rt-action="cli-rename-save"]')?.click(); }
    if (e.target.dataset?.rtExclDraft) { e.preventDefault(); return exclAdd(cur()); }
    if (e.target.dataset?.rtCondVal) { e.preventDefault(); return e.target.blur(); }
    if (e.target.dataset?.rtContactDraft === "value") { e.preventDefault(); return document.querySelector('[data-rt-action="contact-add"]')?.click(); }
    if (e.target.dataset?.rtStaffDraft) { e.preventDefault(); return document.querySelector('[data-rt-action="staff-add"]')?.click(); }
    if (e.target.dataset?.rtRecoDraft === "title") { const w = cur().wizard; if (w) { e.preventDefault(); recoOwnAdd(w); } return; }
    if (e.target.dataset?.rtCustom) { const w = cur().wizard; if (w && w.step === 1) { e.preventDefault(); customAdd(w); } return; }
    if (!e.target.dataset?.rtObj) return;
    const w = cur().wizard;
    if (w && w.step === 1) { e.preventDefault(); wqNext(w); }
  });
  document.addEventListener("submit", (e) => {
    const f = e.target.closest?.("[data-rt-form]");
    if (!f) return;
    e.preventDefault();
    const s = cur(), r = routeOf(s), st = stageOf(s, r), d = Object.fromEntries(new FormData(f)), kind = f.dataset.rtForm, n = (v) => Math.max(0, +String(v || "").replace(/\s/g, "").replace(",", ".") || 0);
    if (kind.startsWith("dj-accept:")) { const x = transfersOf(s).find((t) => t.id === kind.split(":")[1]), to = s.routes.find((q) => q.id === d.route);
      if (!x || !to) return config.closeDialog();
      let target = to.stages.find((q) => q.id === "L1-10");
      if (!target) { target = mkStage("L1-10", { works: ["doors"] }); to.stages.push(target); to.stages.sort((p, q) => RT_STAGES.findIndex((m) => m.id === p.id) - RT_STAGES.findIndex((m) => m.id === q.id)); }
      else if (!hasDoors(target)) target.works.push("doors");
      const { id: _, routeId: __, ...rest } = x; doorOf(target).linked = rest; doorOf(target).ex = null;
      if (x.pay === "foreman") to.calcs.push(mkCalc({ title: `${x.work} · ${x.from}`, work: "doors", stage: "L1-10", source: "manual", door: "linked", lines: [{ k: "w", name: x.work, unit: "услуга", qty: 1, price: x.svc }] }));
      s.transfers = transfersOf(s).filter((t) => t.id !== x.id); s.view = "stage"; s.routeId = to.id; s.tab = "stages"; s.stageId = "L1-10"; s.stageTab = "tasks";
      config.closeDialog(); rerender(true); return say(`Заказ принят в проект. ${x.from} получил уведомление и продолжает вести заказ у себя.`); }
    if (kind.startsWith("dj-exec:")) { const target = r.stages.find((x) => x.id === kind.split(":")[1]); if (!target) return config.closeDialog();
      const dj = doorOf(target), tasks = djTasks(target);
      if (d.exec === "team") { if (!d.who) return say("В команде проекта пока никого нет.");
        dj.ex = null; if (!tasks.length) target.tasks.push({ ...task("Установка дверей", d.who, 0), work: "doors" }); else tasks.forEach((t) => { if (!t.done) t.who = d.who; }); target.resp.doors = d.who;
        if (n(d.fund)) target.fund.push({ id: id("f"), work: "Установка дверей", who: d.who, sum: Math.round(n(d.fund)), paid: 0 });
        config.closeDialog(); rerender(); return say(`Поручено: ${d.who}. Он увидит задачу в своём кабинете.${n(d.fund) ? " Сумма внесена в фонд оплаты." : ""}`); }
      if (d.exec === "partner") { const link = d.partner === "__link", p = DJ_PARTNERS.find((x) => x.id === d.partner);
        if (link && !d.linkname?.trim()) { f.querySelector('[name="linkname"]')?.focus(); return say("Укажите имя установщика — так он будет подписан в проекте."); }
        if (!link && !p) return say("Выберите исполнителя.");
        const pay = link ? null : p.pay; dj.ex = { id: link ? "" : p.id, link, name: link ? d.linkname.trim() : p.name, state: "wait", pay, sum: djPaySum(dj.calc, pay), payer: d.payer === "inst" ? "inst" : "me", date: d.date || "" };
        tasks.forEach((t) => { if (!t.done) t.who = ME; }); delete target.resp.doors;
        config.closeDialog(); rerender(); return say(link ? "Ссылка для установщика готова. Когда он примет приглашение, заказ появится у него." : `Поручение отправлено: ${p.name}. Он увидит его у себя в заказах.`); }
      dj.ex = null; tasks.forEach((t) => { if (!t.done) t.who = ME; }); delete target.resp.doors; config.closeDialog(); rerender(); return say("Установка дверей остаётся за вами."); }
    if (kind === "task") { if (!d.title?.trim()) return; st.tasks.push({ ...task(d.title.trim(), d.who || ME, 0), ...(d.step ? { step: d.step } : {}), ...(d.sub ? { sub: d.sub } : {}) }); if (d.step) s.stepOpen = { ...(s.stepOpen || {}), [d.step]: true }; rerender(); if (f.dataset.rtStepAdd !== undefined) document.querySelector(`[data-rt-step-add="${f.dataset.rtStepAdd}"] input[name=title]`)?.focus({ preventScroll: true }); return say(`Задача добавлена: «${d.title.trim()}».`); }
    if (kind.startsWith("fact:")) { const [, fsid, ftop, fsub] = kind.split(":"), target = r.stages.find((x) => x.id === fsid);
      if (!d.title?.trim()) { f.querySelector('[name="title"]')?.focus(); return say("Укажите, что купили или оплатили."); }
      if (!n(d.sum)) { f.querySelector('[name="sum"]')?.focus(); return say("Укажите сумму."); }
      target.expenses.push({ id: id("e"), title: d.title.trim(), sum: n(d.sum), kind: d.kind === "w" ? "w" : "m", who: ME, date: today, show: false, bill: false, ...(ftop ? { step: ftop } : {}), ...(fsub ? { sub: fsub } : {}) });
      config.closeDialog(); rerender(); return say(`Факт внесён: ${ftop ? nodeName(fsub || ftop) : stageById(target.id).name} · ${COST[d.kind === "w" ? "w" : "m"][1].toLowerCase()} · ${rub(n(d.sum))}.`); }
    if (kind.startsWith("node-plan:")) { const [, sid, k] = kind.split(":"), target = r.stages.find((x) => x.id === sid), m = Math.round(n(d.mat)), w = Math.round(n(d.work));
      if (!target) return config.closeDialog();
      if (!m && !w) return say("Укажите план подэтапа: товары, услуги или обе суммы.");
      target.nodePlan = { ...(target.nodePlan || {}), [k]: { m, w } }; config.closeDialog(); rerender(); return say(`План подэтапа «${nodeName(k)}» внесён: ${rub(m + w)}.`); }
    if (kind.startsWith("sub-rename:")) { const x = SUBS.get(kind.split(":")[1]); if (!d.title?.trim()) return say("Напишите название подэтапа."); if (x) x.title = d.title.trim(); config.closeDialog(); rerender(); return say("Название подэтапа сохранено."); }
    if (kind.startsWith("stage-plan:")) {
      const [, rid, sid] = kind.split(":"), target = s.routes.find((x) => x.id === rid)?.stages.find((x) => x.id === sid), mat = Math.round(n(d.mat)), v = mat + Math.round(n(d.work));
      if (!target) return config.closeDialog();
      if (!v) return say("Укажите план по этапу: товары, услуги или обе суммы.");
      target.planOwn = v; target.planMat = mat; config.closeDialog(); rerender(); return say(`План этапа «${stageById(sid).name}» внесён: ${rub(v)}.`);
    }
    if (kind.startsWith("task-meta:")) {
      const [, rid, sid, tid] = kind.split(":"), t = s.routes.find((x) => x.id === rid)?.stages.find((x) => x.id === sid)?.tasks.find((x) => x.id === tid);
      if (!t) return config.closeDialog();
      if (d.title !== undefined && d.title.trim()) t.title = d.title.trim();
      t.date = d.date || ""; if (t.date) t.due = "";
      t.sum = Math.round(n(d.sum)); t.note = (d.note || "").trim(); if (d.who) t.who = d.who;
      if (d.place !== undefined) { const [top, sb] = d.place.split("|"); if (top) t.step = top; else delete t.step; if (sb) t.sub = sb; else delete t.sub; }
      config.closeDialog(); rerender(); return say("План по задаче сохранён.");
    }
    if (kind.startsWith("hint:")) {
      const [, sid, step = ""] = kind.split(":"), target = r.stages.find((x) => x.id === sid), text = (d.text || "").trim();
      if (!text) return say("Напишите текст подсказки.");
      target.hints.push({ id: id("h"), step, text, to: d.to || "", by: ME, saved: !!d.save, shared: !!d.share });
      if (d.save && step) s.hintLib.push({ step, text, shared: !!d.share });
      s.hintForm = null; rerender();
      return say(`Подсказка сохранена${d.to ? `: её увидит ${d.to}` : ": её увидят исполнители подэтапа"}.${d.share ? " Коллеги увидят её в «Опыте специалистов»." : ""}`);
    }
    if (kind === "photo") { addPhoto(st, d.step || "", d.cat || "process"); rerender(); return say("Фото добавлено (в прототипе — без загрузки файла). Включите «Заказчику», чтобы показать его."); }
    if (kind === "buy") { if (!d.name?.trim()) return say("Укажите, что нужно купить."); st.buy.own.push({ id: id("b"), name: d.name.trim(), unit: "", qty: (d.qty || "").trim() }); return rerender(); }
    if (kind === "expense") { if (!d.title?.trim() || !n(d.sum)) return say("Укажите, что купили, и сумму."); st.expenses.push({ id: id("e"), title: d.title.trim(), sum: n(d.sum), kind: d.kind === "w" ? "w" : "m", who: ME, date: today, show: false, bill: false }); return rerender(); }
    if (kind === "extra") { if (!d.title?.trim() || !n(d.sum)) return say("Опишите работу и укажите сумму."); st.extras.push({ id: id("x"), title: d.title.trim(), sum: n(d.sum), status: "sent" }); rerender(); return say("Предложение отправлено заказчику."); }
    if (kind === "fund") { if (!d.work?.trim()) return say("Укажите тип работ."); st.fund.push({ id: id("f"), work: d.work.trim(), who: d.who, sum: n(d.sum), paid: 0 }); return rerender(); }
    if (kind === "integ") { if (!d.contact?.trim()) return say("Укажите, как с вами связаться."); s.integReq = { prog: [d.prog, d.ver?.trim()].filter(Boolean).join(" · "), contact: d.contact.trim(), date: dm(Date.now()) }; config.closeDialog(); rerender(); return say("Заявка на интеграцию отправлена."); }
    if (kind === "rate") { if (!d.name?.trim() || !n(d.price)) return say("Укажите работу и цену."); s.rates.push({ id: id("q"), name: d.name.trim(), unit: d.unit?.trim() || "шт", price: n(d.price), work: "" }); return rerender(); }
    if (kind.startsWith("line:")) { const c = calcOf(s, r); if (!d.name?.trim()) return say("Укажите название строки."); const line = { k: kind.split(":")[1], name: d.name.trim(), unit: d.unit?.trim() || "шт", qty: n(d.qty) || 1, price: n(d.price) }; (c.source === "manual" ? c.lines : c.extra).push(line); s.lineAdd = line.k; rerender(); document.querySelector(`form[data-rt-form="line:${line.k}"] [name="name"]`)?.focus({ preventScroll: true }); return say(`Добавлено: ${line.name}.`); }
    if (kind === "submit") { st.status = "review"; config.closeDialog(); rerender(); setTimeout(toNext, 80); return say(r.lead === ME ? "Этап отправлен заказчику на приёмку." : `Этап сдан ${leadDat(r)}.`); }
    if (kind.startsWith("sub-del:")) { const [, sid2, nid] = kind.split(":"), target = r.stages.find((x) => x.id === sid2), x = SUBS.get(nid); if (!target || !x) return config.closeDialog();
      const n2 = target.tasks.filter((t) => t.step === nid).length, to = d.to || "", toName = to && to !== "__del" ? nodeName(to) : "";
      subDrop(target, x, to); s.sel = null; if (toName) s.stepOpen = { ...(s.stepOpen || {}), [to]: true }; config.closeDialog(); rerender();
      return say(`Подэтап «${x.title}» удалён. ${to === "__del" ? `Удалено задач: ${n2}.` : toName ? `Задачи перенесены в «${toName}».` : "Задачи остались в этапе."}`); }
    if (kind.startsWith("work-add:")) {
      const target = r.stages.find((x) => x.id === kind.split(":")[1]), picked = new FormData(f).getAll("w").filter((w) => !target.works.includes(w));
      const ownName = (d.own || "").trim(), parent = kind.split(":")[2] || "";
      if (!picked.length && !ownName) { f.querySelector("input[name=own]")?.focus(); return say(parent ? "Напишите название подэтапа." : "Назовите свой подэтап или отметьте подэтап навигатора."); }
      let added = 0, steps = 0;
      let fresh = null;
      if (ownName) { fresh = subNew(target, ownName, parent); s.stepOpen = { ...(s.stepOpen || {}), ...(parent ? { [parent]: true } : {}), [fresh.id]: true }; }
      picked.forEach((w) => { target.works.push(w); const ts = r.obj?.objectType ? navTasks(r.obj.objectType, target.id, [w]) : []; target.tasks.push(...ts); added += ts.length; steps += new Set(ts.map((t) => t.step)).size; if (!ts.length) target.tasks.push({ ...task(workById(w).name, ME, 0), work: w }); });
      const order = stageById(target.id).works.map((w) => w.id); target.works.sort((x, y) => (order.indexOf(x) < 0 ? 99 : order.indexOf(x)) - (order.indexOf(y) < 0 ? 99 : order.indexOf(y)));
      config.closeDialog(); rerender();
      if (fresh) { const inp = document.querySelector(`[data-rt-step-add="${fresh.id}"] input[name=title]`); inp?.scrollIntoView({ block: "center" }); inp?.focus({ preventScroll: true }); }
      return say(steps ? `Добавлено: ${steps + (ownName ? 1 : 0)} ${plural(steps + (ownName ? 1 : 0), "подэтап", "подэтапа", "подэтапов")} · ${added} ${plural(added, "задача", "задачи", "задач")}.` : ownName ? `Подэтап добавлен: «${ownName}». Добавьте в него задачи.` : `Добавлено задач: ${picked.length}.`);
    }
    if (kind.startsWith("wiz-who")) {
      const w = s.wizard, stId = kind.split(":")[1] || ""; if (!w) return config.closeDialog();
      if (!d.who) { f.querySelector("[data-rt-who-list]")?.classList.add("is-err"); f.querySelector('input[name="who"]')?.focus(); return say("Выберите, кому поручаете."); }
      const fd = new FormData(f), on = new Set([...fd.getAll("wk"), ...fd.getAll("wk2")]), nm = (d.linkname || "").trim();
      if (d.who === "__find") { if (!d["partner-pick"]) return say("Найдите партнёра и выберите его в списке."); d.who = d["partner-pick"]; (w.found = w.found || []).includes(d.who) || w.found.push(d.who); }
      if (d.who === "__link" && !nm) { f.querySelector('[name="linkname"]')?.focus(); return say("Укажите имя мастера — так он будет подписан в проекте."); }
      if (d.who === "__link" && wizPeople(s, config.key(), w).some((m) => m.name.toLowerCase() === nm.toLowerCase())) { f.querySelector('[name="linkname"]')?.focus(); return say("Такой человек уже есть в списке. Выберите его выше или назовите иначе."); }
      if (!on.size && (stId || d.who === "__link")) return say("Отметьте, что поручаете.");
      const who = d.who === "__link" ? nm : d.who; w.who = w.who || {};
      if (who !== ME) (w.sees = w.sees || {})[who] = seesRead(f);
      if (d.who === "__link") (w.ext = w.ext || []).push(nm);
      f.querySelectorAll('input[name="wk"], input[name="wk2"]').forEach((x) => { if (x.checked) { if (who === ME) delete w.who[x.value]; else w.who[x.value] = who; } else if (x.name === "wk" && who !== ME && w.who[x.value] === who) delete w.who[x.value]; });
      w.ext = (w.ext || []).filter((x) => Object.values(w.who).includes(x));
      const parts = wizParts(w, who);
      if (parts.length && (w.ext || []).includes(who)) { s.draft = w; rerender(); wizLinkDialog(w, who, true); return null; }
      config.closeDialog(); rerender();
      return say(who === ME ? "Работы остаются за вами." : parts.length ? `${who}: ${parts.join("; ")}.` : `${who}: поручений нет.`);
    }
    if (kind.startsWith("sees:")) { const m = r.team[+kind.split(":")[1]]; if (!m) return config.closeDialog(); m.sees = seesRead(f); config.closeDialog(); rerender(); return say(`${m.name}: ${seesText(m.sees).toLowerCase()}.`); }
    if (kind.startsWith("assign:")) {
      const target = r.stages.find((x) => x.id === kind.split(":")[1]);
      if (!d.who) { f.querySelector("[data-rt-who-list]")?.classList.add("is-err"); f.querySelector('input[name="who"]')?.focus(); return say("Выберите, кому поручаете."); }
      if (d.who === "__find") { config.closeDialog(); return say("Откроется поиск партнёров RemCard — тот же, что в разделе «Партнёры»."); }
      if (d.who === "__link" && !d.linkname?.trim()) { f.querySelector('[name="linkname"]')?.focus(); return say("Укажите имя мастера — так он будет подписан в проекте."); }
      if (d.who === "__link" && r.team.some((x) => x.name.toLowerCase() === d.linkname.trim().toLowerCase())) { const inp = f.querySelector('[name="linkname"]'); let er = f.querySelector("[data-rt-link-err]"); if (!er) { er = document.createElement("small"); er.className = "rt-err"; er.setAttribute("data-rt-link-err", ""); er.setAttribute("role", "alert"); inp.closest("label").after(er); } er.textContent = "Такой мастер уже в команде. Выберите его в списке выше или назовите иначе."; inp.focus(); return null; }
      const who = d.who === "__link" ? d.linkname.trim() : d.who; d.to = d.who === "__link" ? "link" : "team";
      const whole = !d.work || d.work === "*", what = whole ? "весь этап" : l2ById(d.work).title;
      const openIn = target.tasks.filter((t) => !t.done && (whole || t.step === d.work)), ids = new Set(new FormData(f).getAll("t")), picked = whole ? openIn : openIn.filter((t) => ids.has(t.id));
      if (!picked.length) return say(openIn.length ? "Отметьте хотя бы одну задачу." : "В этом подэтапе нет невыполненных задач.");
      const partly = picked.length < openIn.length;
      picked.forEach((t) => { t.who = who; if (d.due && !t.date) t.date = d.due; });
      target.works.forEach((wk) => { const a = whoSet(workTasks(target, wk)); if (whole || a.length === 1) target.resp[wk] = whole ? who : a[0]; });
      const part = `${stageById(target.id).name} · ${what}${partly ? ", часть задач" : ""}`;
      const m = r.team.find((x) => x.name === who);
      const sees = seesRead(f);
      if (m) { if (!m.part.includes(part)) m.part = `${m.part}; ${part}`; m.sees = sees; } else { const sm = d.to === "link" ? null : staffOf(s, config.key()).find((x) => x.name === who); r.team.push({ name: who, role: sm ? sm.role[0].toUpperCase() + sm.role.slice(1) : "Мастер", part, access: sm ? "В RemCard" : d.to === "link" ? "По ссылке, без регистрации" : "Приглашение отправлено", sees, ...(sm ? { staff: true } : {}) }); }
      if (n(d.sum)) target.fund.push({ id: id("f"), work: whole ? stageById(target.id).name : what, who, sum: n(d.sum), paid: 0 });
      config.closeDialog(); rerender();
      if (d.to === "link") { workerLinkDialog(r, who, true); return null; }
      return say(`Поручено: ${who} — ${whole ? "весь этап" : `подэтап «${what}»`}, ${picked.length} ${plural(picked.length, "задача", "задачи", "задач")}${partly ? ` из ${openIn.length}` : ""}. ${seesText(sees)}.`);
    }
  });
}
