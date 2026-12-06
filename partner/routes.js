/* Маршруты в кабинете специалиста и ремонтной компании (прототип, данные демонстрационные).
   Маршрут — весь ремонт объекта от старта до финиша. Мои этапы — часть маршрута, за которую отвечает специалист
   (до уровня работы внутри этапа: электрик и сантехник оба в «Инженерии»). Этап — шаг маршрута со своим пулом задач.
   Правила:
   — у маршрута одна сторона заказчика: человек, группа людей или организация; доступ у всех участников стороны;
   — каждый специалист видит только свою часть; при смене ответственного этап видит новый, снятый не видит;
   — заказчик видит только то, что отмечено «Показать заказчику»;
   — фонд оплаты мастерам ведёт старший: суммы вручную по каждому типу работ и каждому ответственному;
   — RemCard деньги не проводит, только учитывает;
   — сертификаты и бонусы по ним к маршрутам не привязываются: это отдельная программа;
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
const DEMO_CLIENTS = [
  { name: "Светлана Крылова", own: "Квартира на Тургенева" }, { name: "Виктор Рябов" }, { name: "Анна Смирнова" }, { name: "Игорь Власов" },
];

/* ───────── Демо-данные ───────── */
let uid = 100;
const id = (p) => `${p}${(uid += 1)}`;
const mkCalc = (o) => ({ id: id("c"), version: 1, status: "draft", show: false, source: "calc", inputs: { area: 64, rooms: 3, level: "std" }, over: {}, extra: [], lines: [], history: [], ...o, ...(o.calc ? calcWork(o.calc) : {}), ...(o.work ? { work: o.work, stage: o.stage } : {}) });
const mkStage = (sid, o = {}) => ({ id: sid, status: "todo", works: stageById(sid).works.map((w) => w.id), resp: {}, tasks: [], photos: [], expenses: [], extras: [], fund: [], timers: {}, buy: { done: {}, own: [] }, start: "", finish: "", ...o });
const task = (title, who, done, due = "") => ({ id: id("t"), title, who, done: !!done, due });

/* Демо-задачи по шагам навигатора: сколько первых задач шага выполнено, кто отвечает, у каких задач есть дата, сумма и заметка. */
function seedNavTasks(objectType, stageId, works, plan, own = []) {
  const idx = {};
  return [...navTasks(objectType, stageId, works, (n) => plan[n.id]?.who || ME).map((t) => { const p = plan[t.step] || {}, k = (idx[t.step] = (idx[t.step] ?? -1) + 1), m = p.plan?.[k]; return { ...t, done: k < (p.done || 0), ...(m ? { date: m[0], ...(m[1] ? { sum: m[1] } : {}), ...(m[2] ? { note: m[2] } : {}) } : {}) }; }), ...own];
}
function seedRoutes() {
  const r1 = {
    id: "r1", name: "Квартира 64 м² · ЖК «Аврора»", type: "flat", area: 64, address: "Краснодар, ул. Зиповская, 12, кв. 84", start: "10.11.2026", finish: "28.02.2027",
    lead: ME, scope: "whole", role: "Веду весь маршрут", state: "active", consent: true,
    customer: { kind: "group", title: "Семён и Ольга Роговы", members: [{ name: "Семён Рогов", main: true, access: "В RemCard" }, { name: "Ольга Рогова", access: "Приглашена по ссылке" }] },
    received: 420000,
    stages: [
      mkStage("L1-0", { status: "done", start: "10.11", finish: "12.11", tasks: [task("Обмеры квартиры", ME, 1), task("Фото исходного состояния", ME, 1)] }),
      mkStage("L1-1", { status: "done", start: "12.11", finish: "20.11", works: ["design", "plan", "estimate"], resp: { design: "Мария Орлова", plan: "Мария Орлова" }, tasks: [task("Планировочное решение", "Мария Орлова", 1), task("Смета и график работ", ME, 1)] }),
      mkStage("L1-4", { status: "done", start: "21.11", finish: "24.11", tasks: [task("Демонтаж перегородки и полов", ME, 1), task("Вывоз мусора, 2 контейнера", ME, 1)] }),
      mkStage("L1-5", { status: "done", start: "25.11", finish: "01.12", works: ["masonry", "drywall"], tasks: [task("Перегородка в спальне", ME, 1), task("Короба из ГКЛ в санузле", ME, 1)] }),
      mkStage("L1-7", {
        status: "active", start: "02.12", finish: "18.12", works: ["electric", "plumbing", "heat"], resp: { electric: "Павел Нестеров" },
        tasks: seedNavTasks("apartment-new", "L1-7", ["electric", "plumbing", "heat"], { "L2-7-1": { who: "Павел Нестеров", done: 8, plan: { 8: ["2026-12-12", 18000], 10: ["2026-12-12", 0, "Протокол замеров приложить к фото"], 11: ["2026-12-13", 0] } }, "L2-7-2": { done: 5, plan: { 5: ["2026-12-09", 4500, "Опрессовка: 6 атм, держать 30 минут"] } }, "L2-7-3": { done: 6 }, "L2-7-4": { plan: { 0: ["2026-12-15", 0] } } },
          [task("Фото скрытых работ до закрытия стен", ME, 0, "10.12"), { ...task("Завезти радиаторы на объект", ME, 0), date: "2026-12-14", sum: 62000 }]),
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
      mkStage("L1-9", { start: "16.01", finish: "12.02", tasks: [task("Плитка в санузле и на кухне", "Бригада «Север»", 0), task("Ламинат и плинтус", ME, 0), task("Покраска стен", ME, 0)], fund: [{ id: id("f"), work: "Плитка", who: "Бригада «Север»", sum: 46000, paid: 0 }] }),
      mkStage("L1-10", { start: "13.02", finish: "22.02", works: ["doors", "light", "fixtures"], tasks: [task("Установка дверей", ME, 0), task("Светильники и розетки", "Павел Нестеров", 0)] }),
      mkStage("L1-11", { start: "23.02", finish: "28.02", tasks: [task("Приёмка с заказчиком", ME, 0), task("Финальная уборка", ME, 0)] }),
    ],
    calcs: [
      mkCalc({ title: "Дизайн-проект и планировка", work: "design", stage: "L1-1", source: "manual", status: "accepted", show: true, lines: [{ k: "w", name: "Планировочное решение", unit: "м²", qty: 64, price: 600 }, { k: "w", name: "Рабочие чертежи", unit: "м²", qty: 64, price: 900 }] }),
      mkCalc({ calc: "debris", status: "accepted", show: true, inputs: { area: 64 } }),
      mkCalc({ calc: "drywall", status: "accepted", show: true, inputs: { area: 46 } }),
      mkCalc({ calc: "electrical", source: "own", version: 2, status: "accepted", show: true, over: { 0: { qty: 200 }, 7: { price: 380 } }, history: [{ v: 1, note: "По калькулятору", date: "22.11" }, { v: 2, note: "Свой расчёт: кабеля больше, штробление дороже", date: "25.11" }] }),
      mkCalc({ title: "Сантехника", work: "plumbing", stage: "L1-7", source: "manual", status: "sent", show: true, lines: [
        { k: "m", name: "Трубы PPR 20–25 мм", unit: "м", qty: 46, price: 190 }, { k: "m", name: "Фитинги и краны", unit: "компл.", qty: 1, price: 15200 }, { k: "m", name: "Коллектор с шкафом", unit: "шт", qty: 1, price: 18600 },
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
    lead: "Андрей Ковалёв", leadRole: "прораб", scope: "part", role: "Моя часть: Электрика", state: "active", consent: true,
    customer: { kind: "org", title: "ООО «Светлый интерьер»", members: [{ name: "ООО «Светлый интерьер»", main: true, access: "В RemCard" }] },
    received: 0, myPay: { sum: 58000, paid: 0 },
    stages: [mkStage("L1-7", { status: "active", start: "08.12", finish: "25.12", works: ["electric"], tasks: [task("Сделать расчёт по электрике", ME, 0, "завтра"), task("Согласовать схему с прорабом", ME, 0, "11.12"), task("Завезти кабель", ME, 0, "14.12")] })],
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
    lead: ME, scope: "whole", role: "Веду весь маршрут", state: "done", consent: true,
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
  return [r1, r2, r3, r4];
}
const seedRates = () => [
  ["Штробление под кабель", "м", 380, "electric"], ["Монтаж точек", "шт", 450, "electric"], ["Сборка щита", "шт", 12000, "electric"],
  ["Разводка воды и канализации", "точка", 6500, "plumbing"], ["Укладка плитки", "м²", 1800, "tile"], ["Штукатурка стен по маякам", "м²", 650, "plaster"],
  ["Укладка ламината", "м²", 450, "floor"], ["Установка двери", "шт", 4500, "doors"],
].map(([name, unit, price, work]) => ({ id: id("q"), name, unit, price, work }));

const stores = new Map();
function ws(key, empty) {
  const k = `${key}:${empty ? "empty" : "demo"}`;
  if (!stores.has(k)) stores.set(k, { top: "routes", view: "list", filter: "all", routeId: null, tab: "overview", stageId: null, stageTab: "tasks", calcId: null, wizard: null, taskFilter: "mine", routes: empty ? [] : seedRoutes(), rates: empty ? [] : seedRates() });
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
function routeActions(r) {
  const out = [];
  if (r.state === "done") return out;
  r.calcs.filter((c) => c.status === "changes").forEach((c) => out.push({ text: `Заказчик просит правки в расчёте «${calcTitle(c)}»`, cta: "Открыть расчёт", act: `calc:${c.id}` }));
  r.stages.forEach((st) => st.extras.filter((x) => x.status === "sent").forEach((x) => out.push({ text: `Доп. работа ждёт ответа заказчика: ${x.title}`, cta: "Открыть этап", act: `stage:${st.id}:extras` })));
  r.stages.filter((st) => st.status === "active").forEach((st) => stageTimers(st).filter((x) => x.over).forEach((x) => out.push({ text: `Пауза выдержана: ${x.tm.title}. Можно продолжать работы`, cta: "Открыть этап", act: `stage:${st.id}:tasks` })));
  const cur = currentStage(r);
  if (cur && cur.status === "active") {
    const mine = cur.tasks.find((t) => !t.done && t.who === ME);
    if (mine) out.push({ text: `Ваша задача${mine.due ? ` (срок: ${mine.due})` : ""}: ${mine.title}`, cta: "Открыть этап", act: `stage:${cur.id}:tasks` });
    r.calcs.filter((c) => c.stage === cur.id && c.status === "draft").forEach((c) => out.push({ text: `Расчёт «${calcTitle(c)}» ещё не ${r.lead === ME ? "отправлен заказчику" : `передан ${leadDat(r)}`}`, cta: "Открыть расчёт", act: `calc:${c.id}` }));
  }
  if (r.state === "waiting") out.push({ text: "Смета у заказчика. После согласования можно начинать этапы", cta: "Открыть смету", act: "tab:calcs" });
  if (!r.customer) out.push({ text: "В маршруте пока нет заказчика", cta: "Добавить заказчика", act: "tab:team" });
  if (!r.calcs.length) out.push({ text: "Сделайте первый расчёт по своим этапам", cta: "Добавить расчёт", act: "calc-add" });
  return out;
}
const STATE = { active: ["В работе", "accent"], waiting: ["Смета у заказчика", ""], done: ["Сдан", "good"], draft: ["Подготовка", ""] };
const custKind = (c) => !c ? "" : c.kind === "group" ? `Группа · ${c.members.length} ${plural(c.members.length, "человек", "человека", "человек")}` : c.kind === "org" ? "Организация" : "Один заказчик";

/* ───────── Общие элементы ───────── */
const btn = (label, act, kind = "", extra = "") => `<button type="button" class="btn ${kind}" data-rt-action="${act}" ${extra}>${label}</button>`;
const pill = (label, tone = "") => `<span class="pill ${tone}">${esc(label)}</span>`;
const bar = (p) => `<div class="rt-bar" role="img" aria-label="Готово ${p}%"><span style="width:${p}%"></span></div>`;
const showToggle = (on, act, label = "Показать заказчику") => `<label class="rt-show"><input type="checkbox" data-rt-toggle="${act}" ${on ? "checked" : ""}><span>${ic(on ? "eye" : "eye-off")}${label}</span></label>`;
const back = (label, act) => `<button type="button" class="rt-back" data-rt-action="${act}">${ic("arrow-left")}<span>${esc(label)}</span></button>`;
const stat = (label, value, note = "") => `<div class="rt-stat"><small>${label}</small><strong>${value}</strong>${note ? `<span>${note}</span>` : ""}</div>`;
const note = (text, icon = "info") => `<p class="notice rt-note">${ic(icon)}<span>${text}</span></p>`;
function topTabs(s) {
  const tasks = allTasks(s).filter((t) => !t.done && t.who === ME).length;
  return `<div class="tabs proc-tabs rt-top" role="tablist">${[["routes", "Маршруты"], ["tasks", `Мои задачи${tasks ? ` · ${tasks}` : ""}`], ["rates", "Мои расценки"]].map(([k, l]) => `<button type="button" role="tab" aria-selected="${s.top === k}" class="${s.top === k ? "selected" : ""}" data-rt-action="top:${k}" data-testid="rt-top-${k}">${l}</button>`).join("")}</div>`;
}
const allTasks = (s) => s.routes.filter((r) => r.state !== "done").flatMap((r) => r.stages.flatMap((st) => st.tasks.filter((t) => !t.nav || st.status !== "todo" || t.date).map((t) => ({ ...t, ref: t, route: r, stage: st }))));

/* ───────── Список маршрутов ───────── */
function routeCard(r) {
  const p = routeProgress(r), cur = currentStage(r), acts = routeActions(r), total = routeTotal(r), [stLabel, stTone] = STATE[r.state] || STATE.draft;
  return `<article class="rt-card" data-testid="rt-card-${r.id}">
    <button type="button" class="rt-card-open" data-rt-action="open:${r.id}" aria-label="Открыть маршрут ${esc(r.name)}"></button>
    <div class="rt-card-head"><div><h3>${esc(r.name)}</h3><small>${ic("map-pin")}${esc(r.address)}</small></div>${pill(stLabel, stTone)}</div>
    <div class="rt-card-meta">
      <span>${ic("user-round")}${r.customer ? `${esc(r.customer.title)} <em>${custKind(r.customer)}</em>` : "Заказчик не добавлен"}</span>
      <span>${ic("hard-hat")}${esc(r.role)}${r.lead !== ME ? ` <em>ведёт ${esc(r.lead)}, ${esc(r.leadRole || "")}</em>` : ""}</span>
    </div>
    <div class="rt-card-progress"><div><strong>${r.state === "done" ? "Все этапы приняты" : `${esc(stageById(cur.id).name)}${r.scope === "part" ? "" : ` · этап ${r.stages.indexOf(cur) + 1} из ${r.stages.length}`}`}</strong><span>${p}%</span></div>${bar(p)}</div>
    <div class="rt-card-foot"><span>${ic("wallet")}${total ? rub(total) : r.estimate && r.scope === "whole" ? `по расчёту ${estLabel(r.estimate)}` : "Расчёта пока нет"}</span><span>${ic("calendar")}${r.state === "done" ? `Сдан ${esc(r.finish)}` : `до ${esc(r.finish)}`}</span>${acts.length ? `<span class="pill accent">${ic("bell")}Нужно действие · ${acts.length}</span>` : ""}</div>
  </article>`;
}
function renderOnboarding() {
  return `<section class="es rt-es" data-testid="rt-empty">
    <div class="es-hero"><div class="es-art" aria-hidden="true"><span class="rt-es-ico">${ic("route")}</span></div><div class="es-hero-text">
      <span class="es-kicker">Маршруты</span><h2 class="es-title">Ведите ремонт объекта от старта до финиша</h2>
      <p class="es-lead">Ответьте на несколько вопросов об объекте — получите расчёт и маршрут по этапам. Заказчик видит смету и ход работ, ваша команда получает задачи.</p>
      <div class="es-actions">${btn("Создать маршрут", "new", "primary", 'data-testid="rt-new"')}</div></div></div>
    <ol class="es-steps">${[["map-pin", "Ответьте на вопросы об объекте", "Как в калькуляторе: расчёт и срок готовы сразу"], ["calculator", "Выберите свои этапы и уточните расчёт", "По калькулятору или свой расчёт"], ["list-checks", "Ведите этапы", "Задачи, фото, расходы и команда"]].map(([i, t, n], k) => `<li class="es-step"><span class="es-num">${k + 1}</span><span class="es-step-ico">${ic(i)}</span><div><strong>${t}</strong><small>${n}</small></div></li>`).join("")}</ol>
    <div class="es-foot"><span>Раздел бесплатный и доступен сразу после регистрации.</span><button type="button" class="linkbtn" data-action="empty:demo" data-testid="es-show-demo">Посмотреть на примере</button></div>
  </section>`;
}
function renderList(s) {
  if (!s.routes.length) return renderOnboarding();
  const counts = { all: s.routes.length, active: s.routes.filter((r) => r.state !== "done").length, action: s.routes.filter((r) => routeActions(r).length).length, done: s.routes.filter((r) => r.state === "done").length };
  const shown = s.routes.filter((r) => s.filter === "all" || (s.filter === "active" && r.state !== "done") || (s.filter === "action" && routeActions(r).length) || (s.filter === "done" && r.state === "done"));
  const live = s.routes.filter((r) => r.state !== "done");
  return `<div class="rt-stats">${stat("В работе", live.length)}${stat("Ждут вашего действия", counts.action)}${stat("По сметам в работе", rub(live.reduce((a, r) => a + routeTotal(r), 0)))}${stat("Сдано объектов", counts.done)}</div>
  <div class="rt-toolbar">${btn(`${ic("plus")} Создать маршрут`, "new", "primary", 'data-testid="rt-new"')}
    <div class="rt-chips" role="group" aria-label="Фильтр маршрутов">${[["all", "Все"], ["active", "В работе"], ["action", "Ждут действия"], ["done", "Сданы"]].map(([k, l]) => `<button type="button" class="rt-chip" aria-pressed="${s.filter === k}" data-rt-action="filter:${k}">${l} <b>${counts[k]}</b></button>`).join("")}</div></div>
  <div class="rt-list">${shown.map(routeCard).join("") || '<p class="muted">В этом фильтре маршрутов нет.</p>'}</div>
  ${note("Вы видите маршруты, которые создали сами, и те, куда вас добавили на свою часть. В чужом маршруте видна только ваша часть.")}`;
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
const freshObj = () => ({ objectType: null, city: "krasnodar", scope: "full", roomType: null, area: 60, rooms: 2, stage: null, segment: null, style: null, options: [], custom: [], customDraft: { label: "", sum: "", err: "" }, furniture: "none", appliance: "none", localityName: "", localityRegion: "" });
/* Свои пункты: то, чего нет в списке опций. Сумма вносится целиком и прибавляется к расчёту без коэффициентов. */
const customOn = (i) => (i.custom || []).filter((c) => c.on);
const customSum = (i) => customOn(i).reduce((a, c) => a + c.sum, 0);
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
    input: { ...i, options: [...i.options], custom: customOn(i).map((c) => ({ ...c })), customDraft: undefined }, total, extra, min: sc(r.total * seg.min) + extra, max: sc(r.total * seg.max) + extra, works: sc(r.base * seg.workShare), materials: sc(r.base * (1 - seg.workShare)), options: sc(r.opts),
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
const estTotal = (e) => (e.own ? e.breakdown.reduce((a, b) => a + (e.own[b.id] != null ? e.own[b.id] : b.total), 0) + (e.extra || 0) : e.total);
const estLabel = (e) => (e.own ? rub(estTotal(e)) : `${moneyShort(e.min)} – ${moneyShort(e.max)}`);

/* Путь навигатора: шаги этапа (L2) с сайта клиента, разложенные по работам. В новом маршруте они становятся задачами этапа. */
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
   В кабинете добавлено: ответственный выбирается из команды маршрута, а плановые суммы складываются по шагу и этапу. */
const l2ById = (l2) => { for (const l1 of NAVD().stagesL1) { const x = (l1.stages || []).find((y) => y.id === l2); if (x) return x; } return null; };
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
function buyTab(s, r, st) {
  const { calc, own, all, bought, sum } = buyItems(r, st), locked = st.status === "done", memo = navMats(st), added = new Set((st.buy?.own || []).map((o) => o.nav).filter(Boolean));
  const open = s.memoOpen != null ? s.memoOpen : !all.length;
  const row = (x) => { const on = !!st.buy?.done[x.key], hint = x.nav ? memo.find((m) => m.id === x.nav)?.hint : "";
    return `<div class="rt-buy ${on ? "is-done" : ""}" data-testid="rt-buy-row"><input type="checkbox" data-rt-buy="${esc(x.key)}" ${on ? "checked" : ""} ${locked ? "disabled" : ""} aria-label="Куплено: ${esc(x.name)}"><span class="rt-buy-main"><strong>${esc(x.name)}</strong><small>${x.own ? esc(hint || (x.nav ? "из памятки навигатора" : "своя позиция")) : `${esc(x.qty)} · ${rub(x.sum)} · расчёт «${esc(x.from)}»`}</small></span>${x.own ? `<span class="rt-buy-tail"><input class="rt-num" data-rt-buy-qty="${esc(x.key)}" value="${esc(x.qty || "")}" placeholder="${x.unit ? `сколько, ${esc(x.unit)}` : "сколько"}" aria-label="Количество: ${esc(x.name)}" ${locked ? "disabled" : ""}>${locked ? "" : `<button type="button" class="btn icon ghost" data-rt-action="buy-del:${x.key}" aria-label="Убрать из списка: ${esc(x.name)}">${ic("x")}</button>`}</span>` : ""}</div>`; };
  return `<div class="rt-tasks-head" data-testid="rt-buy-head"><span>${all.length ? `Куплено ${bought} из ${all.length}` : "Список пока пуст"}</span><span>${sum ? `Материалы по расчётам: <strong>${rub(sum)}</strong>` : ""}</span></div>
    ${calc.length ? `<div class="rt-buy-group" data-testid="rt-buy-calc"><p class="rt-label">Из расчётов этапа · ${calc.length}</p><div class="rt-tasks">${calc.map(row).join("")}</div><small>Количество и цены меняются в расчёте — список обновится сам.</small></div>` : `<p class="notice rt-note">${ic("calculator")}<span>Расчётов с материалами по этому этапу пока нет. Сделайте расчёт — материалы с количеством и суммой попадут сюда сами.</span></p>`}
    ${own.length ? `<div class="rt-buy-group" data-testid="rt-buy-own"><p class="rt-label">Добавлено вручную · ${own.length}</p><div class="rt-tasks">${own.map(row).join("")}</div></div>` : ""}
    ${memo.length ? `<details class="rt-step rt-memo" data-testid="rt-buy-memo" ${open ? "open" : ""}><summary data-rt-action="memo-toggle:${open ? 0 : 1}"><span class="rt-step-n">${ic("lightbulb")}</span><span class="rt-step-title"><strong>Памятка навигатора: что обычно покупают</strong><small>${memo.length} ${plural(memo.length, "позиция", "позиции", "позиций")} · тот же список, что видит клиент на сайте</small></span>${ic("chevron-down")}</summary>
      ${open ? `<div class="rt-step-body"><div class="rt-tasks">${memo.map((m) => `<div class="rt-buy rt-buy--memo"><span class="rt-buy-main"><strong>${esc(m.name)} <em>· ${esc(m.unit)}</em></strong>${m.hint ? `<small>${esc(m.hint)}</small>` : ""}</span>${added.has(m.id) ? `<span class="rt-buy-in">${ic("check")} В списке</span>` : locked ? "" : `<button type="button" class="btn rt-btn-sm" data-rt-action="buy-memo:${m.id}" data-testid="rt-buy-memo-add">${ic("plus")} В список</button>`}</div>`).join("")}</div></div>` : ""}</details>` : ""}
    ${locked ? "" : `<form class="rt-add" data-rt-form="buy"><input name="name" placeholder="Что купить" aria-label="Что купить"><input name="qty" placeholder="Сколько" aria-label="Сколько" class="rt-num"><button class="btn" type="submit">${ic("plus")} Добавить</button></form>`}
    <div class="row">${btn(`${ic("shopping-bag")} Найти товары в каталоге`, `demo:Откроется каталог remcard.ru — товары и магазины партнёров для этапа «${stageById(st.id).name}».`)}</div>
    <small>Список видите вы и исполнители этапа, заказчик его не видит. Что купили — внесите во вкладку «Расходы», чтобы сумма попала в «Деньги».</small>`;
}
function photosTab(st) {
  const l1 = NAVD().stagesL1.find((x) => x.id === st.id), steps = (l1?.stages || []).filter((x) => st.tasks.some((t) => t.step === x.id));
  const groups = [...steps.map((x) => ({ id: x.id, title: x.title, list: st.photos.filter((p) => p.step === x.id) })), { id: "", title: steps.length ? "Без шага" : "", list: st.photos.filter((p) => !steps.some((x) => x.id === p.step)) }].filter((g) => g.list.length);
  const hidden = st.photos.filter((p) => p.cat === "hidden").length, shown = st.photos.filter((p) => p.show).length;
  return `${st.photos.length ? `<div class="rt-tasks-head" data-testid="rt-photos-head"><span>${steps.length ? `Скрытые работы: ${hidden}` : `Всего: ${st.photos.length}`}</span><span>Заказчик видит: <strong>${shown} из ${st.photos.length}</strong></span></div>
      ${groups.map((g) => `<div class="rt-buy-group">${g.title ? `<p class="rt-label">${esc(g.title)} · ${g.list.length}</p>` : ""}<div class="rt-photos">${g.list.map((ph) => photoFig(ph)).join("")}</div></div>`).join("")}` : '<p class="muted">Добавьте фото: до начала, скрытые работы, результат. Они пригодятся при сдаче этапа.</p>'}
    ${st.status !== "done" ? `<form class="rt-add" data-rt-form="photo">${steps.length ? `<select name="step" aria-label="Шаг">${steps.map((x) => `<option value="${x.id}">${esc(x.title)}</option>`).join("")}<option value="">Без шага</option></select>` : ""}<select name="cat" aria-label="Тип фото">${PHOTO_CATS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select><button class="btn" type="submit">${ic("camera")} Добавить фото</button></form>` : ""}
    <small>${steps.length ? "Фото привязаны к шагам навигатора: их можно добавить и прямо в шаге на вкладке «Задачи». " : ""}Фото скрытых работ — ваш аргумент в спорах и для гарантии. Заказчик видит только фото с отметкой «Заказчику».</small>`;
}
/* Группы для вкладки «Задачи»: шаги навигатора по порядку, затем свои задачи без шага. */
function stepGroups(st) {
  const l1 = NAVD().stagesL1.find((x) => x.id === st.id), order = (l1?.stages || []).map((x) => x.id), map = new Map();
  st.tasks.forEach((t) => { const k = t.step && order.includes(t.step) ? t.step : ""; if (!map.has(k)) map.set(k, []); map.get(k).push(t); });
  return [...order.filter((k) => map.has(k)).map((k) => ({ id: k, l2: l2ById(k), tasks: map.get(k) })), ...(map.has("") ? [{ id: "", l2: null, tasks: map.get("") }] : [])];
}
const taskMeta = (t, lead = [], st = null) => { const tm = timerOf(t), x = tm && st ? timerState(st, tm) : null; return [...lead, t.done ? "выполнено" : "", !t.done && t.date ? `до ${dateRu(t.date)}` : !t.done && t.due ? `срок: ${esc(t.due)}` : "", t.sum ? `план ${rub(t.sum)}` : "", tm ? (x?.over ? "пауза выдержана" : x ? `пауза до ${dm(x.end)}` : `пауза ${pauseRu(tm.durationHours)}`) : "", t.note ? "есть заметка" : ""].filter(Boolean).join(" · "); };
/* Одна строка задачи для этапа и для «Моих задач»: галочка отмечает выполнение, название открывает «План по задаче». */
const taskRow = (t, boxAttr, editAct, lead = [], tail = "", st = null) => `<div class="rt-task ${t.done ? "is-done" : ""}" data-testid="rt-task-row"><input type="checkbox" ${boxAttr} ${t.done ? "checked" : ""} aria-label="Выполнено: ${esc(t.title)}"><button type="button" class="rt-task-main" data-rt-action="${editAct}" data-testid="rt-task-open"><strong>${esc(t.title)}</strong><small>${taskMeta(t, lead, st)}</small></button>${tail || `<button type="button" class="btn icon ghost rt-task-more" data-rt-action="${editAct}" aria-label="План по задаче: ${esc(t.title)}">${ic("ellipsis")}</button>`}</div>`;
const whoRu = (w) => (w === ME ? "Вы" : esc(w));
function stageTasks(s, r, st, lead) {
  const groups = stepGroups(st), hasSteps = groups.some((g) => g.l2), plan = taskSum(st.tasks), est = r.estimate?.breakdown.find((b) => b.id === st.id);
  const edit = (t) => `task-edit:${r.id}:${st.id}:${t.id}`;
  const firstOpen = groups.find((g) => g.l2 && g.tasks.some((t) => !t.done))?.id;
  const isOpen = (g) => (s.stepOpen && g.id in s.stepOpen ? s.stepOpen[g.id] : g.id === firstOpen);
  const rows = (g) => g.tasks.map((t) => taskRow(t, `data-rt-task="${t.id}"`, edit(t), [whoRu(t.who)], "", st)).join("");
  const locked = st.status === "done";
  const stepTimers = (g) => g.tasks.map(timerOf).filter(Boolean);
  const stepPhotos = (g) => { const list = st.photos.filter((p) => p.step === g.id);
    return `<div class="rt-step-photos" data-testid="rt-step-photos"><div class="rt-step-sub"><strong>${ic("camera")} Фото шага${list.length ? ` · ${list.length}` : ""}</strong>${locked ? "" : `<div class="rt-chips">${PHOTO_CATS.map(([k, l]) => `<button type="button" class="rt-chip rt-chip--add" data-rt-action="photo-add:${g.id}:${k}" data-testid="rt-step-photo-add">+ ${l}</button>`).join("")}</div>`}</div>
      ${list.length ? `<div class="rt-photos rt-photos--sm">${list.map((ph) => photoFig(ph)).join("")}</div>` : "<small>Снимите скрытые работы до того, как их закроют: это ваш аргумент в спорах и для гарантии.</small>"}</div>`; };
  const group = (g, n) => {
    if (!g.l2) return `<div class="rt-step rt-step--own" data-testid="rt-step-own">${hasSteps ? `<p class="rt-label">Свои задачи · ${g.tasks.filter((t) => t.done).length} из ${g.tasks.length}</p>` : ""}<div class="rt-tasks">${rows(g)}</div></div>`;
    const done = g.tasks.filter((t) => t.done).length, sum = taskSum(g.tasks), open = isOpen(g), qc = qcOf(g.id), l2 = g.l2, tms = stepTimers(g), nPh = st.photos.filter((p) => p.step === g.id).length;
    const pause = tms.map((tm) => timerState(st, tm)).filter((x) => x && !x.over).sort((a, b) => a.end - b.end)[0];
    const tips = [...(l2.sequence ? [["list-ordered", "Когда делать", l2.sequence]] : []), ...(l2.tips || []).map((x) => ["lightbulb", "Совет", x]), ...(l2.warnings || []).map((x) => ["triangle-alert", "Ошибка", x]), ...(l2.lifehacks || []).map((x) => ["sparkles", "Лайфхак", x])];
    return `<details class="rt-step ${done === g.tasks.length ? "is-done" : ""}" data-testid="rt-step" ${open ? "open" : ""}><summary data-rt-action="step-toggle:${g.id}:${open ? 0 : 1}"><span class="rt-step-n">${done === g.tasks.length ? ic("check") : n}</span><span class="rt-step-title"><strong>${esc(l2.title)}</strong><small>${done} из ${g.tasks.length} · ${esc(l2.specialist)} · обычно ${esc(l2.duration)}${sum ? ` · план ${rub(sum)}` : ""}${nPh ? ` · фото ${nPh}` : ""}${pause ? ` · <b class="rt-pause">пауза до ${dm(pause.end)}</b>` : ""}</small></span>${ic("chevron-down")}</summary>
      ${open ? `<div class="rt-step-body">${l2.description ? `<p class="rt-step-desc">${esc(l2.description)}</p>` : ""}${l2.criticalError ? `<p class="rt-step-warn">${ic("triangle-alert")}<span><strong>Важно:</strong> ${esc(l2.criticalError)}</span></p>` : ""}
        <div class="rt-tasks">${rows(g)}</div>
        ${tms.length ? `<div class="rt-timers" data-testid="rt-step-timers">${tms.map((tm) => timerBlock(st, tm)).join("")}</div>` : ""}
        ${stepPhotos(g)}
        ${tips.length ? `<details class="rt-step-more"><summary>${ic("lightbulb")} Советы и частые ошибки · ${tips.length}</summary><ul class="rt-plan-list rt-step-tips">${tips.map(([i2, lab, txt]) => `<li>${ic(i2)}<span><b>${lab}:</b> ${esc(txt)}</span></li>`).join("")}</ul></details>` : ""}
        ${qc ? `<details class="rt-step-more" data-testid="rt-step-qc"><summary>${ic("clipboard-check")} Чек-лист приёмки · ${qc.checks.length} ${plural(qc.checks.length, "проверка", "проверки", "проверок")}</summary><ul class="rt-plan-list rt-step-tips">${qc.checks.map((c) => `<li>${ic(c.critical ? "circle-alert" : "circle-check")}<span><b>${esc(c.text)}</b>${c.tool ? ` — ${esc(c.tool)}` : ""}${c.tolerance ? `: ${esc(c.tolerance)}` : ""}</span></li>`).join("")}</ul></details>` : ""}</div>` : ""}</details>`;
  };
  let n = 0;
  return `${hasSteps ? `<div class="rt-tasks-head" data-testid="rt-tasks-head"><span>${groups.filter((g) => g.l2).length} ${plural(groups.filter((g) => g.l2).length, "шаг", "шага", "шагов")} навигатора · ${st.tasks.filter((t) => t.done).length} из ${st.tasks.length} ${plural(st.tasks.length, "задачи", "задач", "задач")}</span><span>${plan ? `План по задачам: <strong>${rub(plan)}</strong>` : "Плановые суммы не внесены"}${est?.total ? ` · расчёт этапа ≈ ${moneyShort(est.total)}` : ""}</span></div>` : ""}
    <div class="rt-steps-list">${groups.map((g) => group(g, g.l2 ? ++n : 0)).join("") || '<p class="muted">Задач пока нет.</p>'}</div>
    ${st.status !== "done" ? `<form class="rt-add" data-rt-form="task"><input name="title" placeholder="Новая задача" aria-label="Новая задача">${hasSteps ? `<select name="step" aria-label="Шаг">${groups.filter((g) => g.l2).map((g) => `<option value="${g.id}" ${isOpen(g) ? "selected" : ""}>${esc(g.l2.title)}</option>`).join("")}<option value="">Без шага</option></select>` : ""}<select name="who" aria-label="Ответственный"><option>${ME}</option>${lead ? r.team.map((m) => `<option>${esc(m.name)}</option>`).join("") : ""}</select><button class="btn" type="submit">${ic("plus")} Добавить</button></form>` : ""}
    <small>Шаги и задачи — те же, что в навигаторе на сайте. Нажмите на задачу, чтобы указать ответственного, дату, плановую сумму и заметку.${st.tasks.some(timerOf) ? " Запущенную паузу видит и заказчик: понятно, почему работы стоят." : ""}</small>`;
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
    render: (i) => { const all = optAll(i), n = optCount(i), d = i.customDraft || { label: "", sum: "", err: "" };
      return `<div class="rt-optbar"><small data-testid="rt-opt-count">${n ? `Выбрано: ${n}` : "Ничего не выбрано"}</small><button type="button" class="btn rt-btn-sm" data-rt-action="wq:opt-all" data-testid="rt-opt-all" aria-pressed="${all}">${ic(all ? "square" : "check-check")} ${all ? "Снять все" : "Выбрать все"}</button></div>
      <div class="rt-picks rt-picks--2">${EST().options.map((o) => pick(i.options.includes(o.id), `<span class="rt-pick-box">${ic("check")}</span><span class="rt-pick-grow"><b>${o.label}</b><span>+${fmt(o.perM2)} ₽/м²</span></span>`, `opt:${o.id}`, "rt-pick--check")).join("")}
        ${(i.custom || []).map((c) => `<div class="rt-pick rt-pick--check rt-pick--custom ${c.on ? "is-on" : ""}" data-testid="rt-custom-item"><button type="button" class="rt-pick-main" data-rt-action="wq:custom-toggle:${c.id}" aria-pressed="${c.on}"><span class="rt-pick-box">${ic("check")}</span><span class="rt-pick-grow"><b>${esc(c.label)}</b><span>+${rub(c.sum)} · свой пункт</span></span></button><button type="button" class="rt-pick-del" data-rt-action="wq:custom-del:${c.id}" aria-label="Удалить пункт «${esc(c.label)}»">${ic("x")}</button></div>`).join("")}</div>
      <div class="rt-custom" data-testid="rt-custom"><p class="rt-label">Свой пункт</p>
        <div class="rt-custom-form"><label class="field">Что добавить<input type="text" data-rt-custom="label" value="${esc(d.label)}" maxlength="60" placeholder="Например, камин или сауна" autocomplete="off"></label><label class="field">Сумма, ₽<input type="text" data-rt-custom="sum" value="${esc(d.sum)}" inputmode="numeric" maxlength="12" placeholder="150 000" autocomplete="off"></label>${btn(`${ic("plus")} Добавить`, "wq:custom-add", "", 'data-testid="rt-custom-add"')}</div>
        <p class="field-error" role="alert" ${d.err ? "" : "hidden"}>${esc(d.err)}</p><small>Сумма прибавится к расчёту целиком: работы и материалы вместе. Пункт увидите в «Расчёте всего ремонта».</small></div>`; } },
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
    <div class="rt-q-body"><span class="rt-q-eyebrow">${k + 1} из ${v.length}${optional ? " · необязательно" : ""}</span><h3 class="rt-q-title">${fn(q.title, i)}</h3>${q.hint ? `<p class="muted rt-q-hint">${fn(q.hint, i)}</p>` : ""}<div class="rt-q-content">${q.render(i)}</div></div>
    <div class="rt-q-foot"><div class="rt-q-est" data-rt-wq-est>${wqEst(i)}</div><div class="row rt-q-actions">
      ${optional ? `<button type="button" class="linkbtn" data-rt-action="wq-skip-all" data-testid="rt-wq-skip-all">Сразу к расчёту</button>${btn("Пропустить", "wq-skip", "ghost", 'data-testid="rt-wq-skip"')}` : ""}
      ${!fn(q.auto, i) || last || (ok && !w.auto) ? `<button type="button" class="btn primary" data-rt-action="wq-next" data-testid="rt-wq-next" ${ok ? "" : "disabled"}>${last ? "К моим этапам" : "Далее"} ${ic("arrow-right")}</button>` : ""}
    </div></div>
  </div>`;
}

/* ───────── Создание маршрута ───────── */
function newWizard() {
  return { step: 1, q: 0, obj: freshObj(), name: "", nameTouched: false, address: "", start: "", finish: "", finishTouched: false, scope: "whole", kind: "foreman", works: null, custMode: "existing", custKind: "person", client: DEMO_CLIENTS[0].name, members: [{ name: "", main: true }], org: "", join: true, error: "" };
}
const wizardStages = (w) => { const ids = objStageIds(w.obj); return RT_STAGES.filter((st) => ids.has(st.id)); };
function presetWorks(w) {
  const kind = KINDS[w.kind], allowed = new Set(wizardStages(w).flatMap((st) => st.works.map((x) => x.id)));
  if (w.scope === "whole") return allowed;
  return new Set(kind.works.filter((x) => allowed.has(x)));
}
const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
/* Шаг «Расчёт»: то же, что клиент видит на сайте после калькулятора, — стоимость, срок, состав и план по этапам с суммами. */
function planStep(w, e) {
  const i = w.obj, E = EST(), maxB = Math.max(...e.breakdown.map((b) => b.total), 1), mine = e.input.custom || [];
  const row = (label, value, cls = "") => `<div class="${cls}"><span>${label}</span><b>${value}</b></div>`;
  const cur = e.comparison.find((c) => c.id === i.segment);
  const delta = (c) => { if (c.id === cur.id) return "выбран"; const p = Math.round(((c.total - cur.total) / cur.total) * 100); return p === 0 ? "та же стоимость" : p < 0 ? `дешевле на ${Math.abs(p)} %` : `дороже на ${p} %`; };
  return `<div class="rt-plan" data-testid="rt-wiz-plan">
    <div class="rt-plan-head"><div><h3>Расчёт готов — это план ремонта</h3><small>${esc(objSummary(i))}</small></div>${btn(`${ic("pencil")} Изменить ответы`, "wiz-edit", "rt-btn-sm")}</div>
    <div class="rt-stats rt-plan-kpis">
      ${stat("Стоимость ремонта", moneyShort(e.total), `диапазон ${moneyShort(e.min)} – ${moneyShort(e.max)} · ${fmt(e.perM2)} ₽/м²`)}
      ${stat("Срок", durationRange(e.dmin, e.dmax), `${e.dmin}–${e.dmax} дней при непрерывной работе`)}
      ${stat("Под ключ", moneyShort(e.turnkey), e.furniture || e.appliance ? "ремонт + мебель + техника" : "мебель и техника не выбраны")}
    </div>
    <div class="rt-plan-rows" data-testid="rt-plan-rows">
      ${row("Работы", rub(e.works))}${row("Материалы", rub(e.materials))}
      ${e.options ? row(`Дополнительные работы (${i.options.length})`, rub(e.options)) : ""}
      ${e.extra ? row(`Свои пункты (${mine.length})`, rub(e.extra)) : ""}
      ${e.furniture ? row(`Мебель — ${esc(by(E.furniture, i.furniture).label)}`, rub(e.furniture)) : ""}
      ${e.appliance ? row(`Техника — ${esc(by(E.appliances, i.appliance).label)}`, rub(e.appliance)) : ""}
      ${row(`Рекомендуемый резерв ${e.reservePercent} %`, `+ ${rub(e.reserve)}`, "is-reserve")}
    </div>
    <div class="rt-block"><p class="rt-label">План по этапам · ${e.breakdown.length} ${plural(e.breakdown.length, "этап", "этапа", "этапов")}</p>
      <ol class="rt-planbars" data-testid="rt-plan-stages">${e.breakdown.map((b, k) => { const st = stageById(b.id); return `<li class="rt-planbar"><span class="rt-ico">${ic(st?.icon || "circle")}</span><span class="rt-planbar-name"><strong>${k + 1}. ${esc(st?.name || b.title)}</strong><small>${daysRu(b.days)}</small></span><span class="rt-planbar-track" aria-hidden="true"><i style="width:${Math.max(3, (b.total / maxB) * 100)}%"></i></span><span class="rt-planbar-sum"><strong>${moneyShort(b.total)}</strong><small>${b.percent} %</small></span></li>`; }).join("")}${mine.map((c) => `<li class="rt-planbar rt-planbar--custom" data-testid="rt-plan-custom"><span class="rt-ico">${ic("plus")}</span><span class="rt-planbar-name"><strong>${esc(c.label)}</strong><small>свой пункт</small></span><span class="rt-planbar-track" aria-hidden="true"></span><span class="rt-planbar-sum"><strong>${moneyShort(c.sum)}</strong><small>${Math.max(1, Math.round((c.sum / e.total) * 100))} %</small></span></li>`).join("")}</ol>
      <small class="rt-plan-hint">Работы ${Math.round(e.workShare * 100)} % / материалы ${Math.round((1 - e.workShare) * 100)} % внутри каждого этапа. Этапы и суммы — те же, что клиент видит на сайте после калькулятора. В маршруте они станут этапами с задачами из навигатора.</small>
    </div>
    <details class="rt-plan-more"><summary>Сравнить уровни ремонта</summary><div class="rt-plan-table"><table data-testid="rt-plan-compare"><thead><tr><th>Уровень</th><th>₽/м²</th><th>Срок</th><th>Стоимость</th></tr></thead><tbody>${e.comparison.map((c) => `<tr class="${c.id === i.segment ? "is-on" : ""}"><td><b>${esc(c.label)}</b></td><td>${fmt(c.perM2)}</td><td>${duration(c.days)}</td><td><b>${moneyShort(c.total)}</b><small>${delta(c)}</small></td></tr>`).join("")}</tbody></table></div></details>
    <div class="rt-plan-two">
      <div><p class="rt-label">Что повлияло на расчёт</p><ul class="rt-plan-list">${e.factors.map((f) => `<li>${ic("trending-up")}<span>${esc(f)}</span></li>`).join("")}</ul></div>
      <div><p class="rt-label">Не включено</p><ul class="rt-plan-list is-x">${e.exclusions.map((f) => `<li>${ic("minus")}<span>${esc(f)}</span></li>`).join("")}</ul></div>
    </div>
    ${note("Это ориентир по объекту. Точную смету для заказчика вы соберёте в маршруте из расчётов по работам. Дальше отметьте, какие этапы ваши.", "info")}
  </div>`;
}
function renderWizard(s) {
  const w = s.wizard;
  const steps = ["Объект", "Расчёт", "Мои этапы", "Заказчик"];
  const head = `<ol class="rt-steps">${steps.map((t, n) => `<li class="${w.step === n + 1 ? "is-current" : w.step > n + 1 ? "is-done" : ""}"><span>${w.step > n + 1 ? ic("check") : n + 1}</span><b>${t}</b></li>`).join("")}</ol>`;
  const field = (label, name, attrs = "", hint = "", value = w[name]) => `<label class="field">${label}<input data-rt-field="${name}" value="${esc(value)}" ${attrs}>${hint ? `<small>${hint}</small>` : ""}</label>`;
  let body = "";
  if (w.step === 1) body = renderQuestion(w);
  const est = w.step > 1 ? estimate(w.obj) : null;
  if (w.step === 2) body = planStep(w, est);
  if (w.step === 3) {
    if (!w.works) w.works = presetWorks(w);
    const picked = w.works, sums = new Map(est.breakdown.map((b) => [b.id, b]));
    const stages = wizardStages(w), mine = stages.filter((st) => st.works.some((x) => picked.has(x.id)));
    const mineSum = mine.reduce((a, st) => a + (sums.get(st.id)?.total || 0), 0);
    body = `<div class="rt-est" data-testid="rt-wiz-est"><div><small>Расчёт по объекту — как в калькуляторе «Весь ремонт»</small><strong>${moneyShort(est.min)} – ${moneyShort(est.max)}</strong><span>${esc(objSummary(w.obj))} · срок ${durationRange(est.dmin, est.dmax)}</span></div>${btn(`${ic("pencil")} Изменить ответы`, "wiz-edit", "rt-btn-sm")}</div>
    <div class="rt-block"><p class="rt-label" id="rt-scope-label">Что вы берёте на себя</p><div class="rt-choice" role="radiogroup" aria-labelledby="rt-scope-label">
      ${[["whole", "Весь ремонт", "Веду маршрут от старта до финиша и поручаю этапы своей команде."], ["part", "Только свою часть", "Отвечаю за отдельные работы: например, электрику или двери."]].map(([k, t, d]) => `<label class="rt-radio ${w.scope === k ? "is-on" : ""}"><input type="radio" name="rt-scope" value="${k}" data-rt-field="scope" data-rt-rerender data-rt-reset-works ${w.scope === k ? "checked" : ""}><span><strong>${t}</strong><small>${d}</small></span></label>`).join("")}
    </div></div>
    <div class="rt-form rt-form--one"><label class="field">Специализация<select data-rt-field="kind" data-rt-rerender data-rt-reset-works>${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${w.kind === k ? "selected" : ""}>${v.label}${k === "foreman" ? " · из профиля" : ""}</option>`).join("")}</select><small>Подставили этапы по специализации из профиля. Отметьте или снимите работы — список можно менять и после создания.</small></label></div>
    <div class="rt-block"><p class="rt-label">План по этапам — тот же путь, что в навигаторе на сайте</p><div class="rt-stagepick">${stages.map((st) => {
      const on = st.works.filter((x) => picked.has(x.id)).length, sum = sums.get(st.id);
      return `<div class="rt-stagepick-row ${on ? "is-on" : ""}"><div class="rt-stagepick-name"><span class="rt-ico">${ic(st.icon)}</span><div><strong>${st.name}</strong><small>${on ? `Мои работы: ${on} из ${st.works.length}` : "Не моя часть"}</small>${sum ? `<small class="rt-stagepick-plan">${sum.total ? `≈ ${moneyShort(sum.total)} · ` : ""}${daysRu(sum.days)}</small>` : ""}</div></div>
        <div class="rt-works">${st.works.map((x) => `<label class="rt-work ${picked.has(x.id) ? "is-on" : ""}"><input type="checkbox" data-rt-work="${x.id}" ${picked.has(x.id) ? "checked" : ""}><span>${esc(x.name)}${x.calc.length ? `<em title="Есть калькулятор">${ic("calculator")}</em>` : ""}</span></label>`).join("")}</div></div>`;
    }).join("")}</div></div>
    <p class="rt-picked" data-testid="rt-wiz-picked">${ic("sigma")}<span>${w.scope === "whole" && mine.length === stages.length ? `Все ${stages.length} этапов маршрута ваши. По расчёту: <strong>${moneyShort(est.total)}</strong>.` : `Этапов с вашими работами: ${mine.length} из ${stages.length}. По расчёту эти этапы целиком: <strong>≈ ${moneyShort(mineSum)}</strong> из ${moneyShort(est.total)}.`} Суммы по этапам — ориентир; точную сумму дадут калькуляторы работ. Шаги навигатора по вашим работам станут задачами этапов.</span></p>
    ${note(`${ic("calculator")} — для работы есть калькулятор: площадь, комнаты и город подставятся из ваших ответов. Где калькулятора нет, смету можно внести вручную. В любом калькуляторе можно включить «Свой расчёт».`, "info")}`;
  }
  if (w.step === 4) {
    const client = DEMO_CLIENTS.find((c) => c.name === w.client);
    const modes = [["existing", "Из моих клиентов"], ["new", "Новый заказчик"], ["later", "Добавлю позже"]];
    body = `<div class="tabs proc-tabs rt-seg">${modes.map(([k, l]) => `<button type="button" class="${w.custMode === k ? "selected" : ""}" data-rt-action="wiz-cust:${k}">${l}</button>`).join("")}</div>
    ${w.custMode === "existing" ? `<div class="rt-form rt-form--one"><label class="field">Клиент<select data-rt-field="client" data-rt-rerender>${DEMO_CLIENTS.map((c) => `<option ${w.client === c.name ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select><small>Из раздела «Клиенты».</small></label></div>
      ${client?.own ? `<label class="rt-check rt-check--box"><input type="checkbox" data-rt-field="join" data-rt-rerender ${w.join ? "checked" : ""}><span><strong>У заказчика уже есть свой маршрут «${esc(client.own)}» на remcard.ru</strong><small>Добавить мои этапы в него. Этап сохранится и у заказчика, и у вас: вы оба видите одно и то же.</small></span></label>` : ""}` : ""}
    ${w.custMode === "new" ? `<fieldset class="rt-choice rt-choice--3"><legend>Кто заказчик</legend>${[["person", "Один человек", "user-round"], ["group", "Несколько человек", "users-round"], ["org", "Организация", "building-2"]].map(([k, t, i]) => `<label class="rt-radio ${w.custKind === k ? "is-on" : ""}"><input type="radio" name="rt-ck" value="${k}" data-rt-field="custKind" data-rt-rerender ${w.custKind === k ? "checked" : ""}><span>${ic(i)}<strong>${t}</strong></span></label>`).join("")}</fieldset>
      ${w.custKind === "org" ? `<div class="rt-form rt-form--one">${field("Название организации", "org", 'placeholder="ООО «Светлый интерьер»"')}</div>` : ""}
      <div class="rt-members">${w.members.map((m, n) => `<div class="rt-member"><label class="field">${w.custKind === "org" ? "Представитель" : n === 0 ? "Имя заказчика" : `Участник ${n + 1}`}<input data-rt-member="${n}" value="${esc(m.name)}" placeholder="Имя"></label>${w.custKind !== "person" ? `<label class="rt-check"><input type="radio" name="rt-main" data-rt-main="${n}" ${m.main ? "checked" : ""}><span>Главный</span></label>` : ""}${n > 0 ? `<button type="button" class="btn icon ghost" data-rt-action="wiz-member-del:${n}" aria-label="Убрать участника">${ic("x")}</button>` : ""}</div>`).join("")}</div>
      ${w.custKind !== "person" ? `<div>${btn(`${ic("user-plus")} Добавить участника`, "wiz-member-add")}</div>${note("Сторона заказчика одна. Маршрут видят все её участники. Сметы и этапы принимает главный заказчик; он может дать это право другим участникам.")}` : ""}
      ${note("После создания вы получите ссылку-приглашение. Заказчик откроет её и увидит маршрут у себя на remcard.ru в разделе «Мой ремонт». Телефон заказчика вводить не нужно.", "link")}` : ""}
    ${w.custMode === "later" ? note("Маршрут можно создать без заказчика: расчёт по объекту уже готов, этапы выбраны. Заказчика добавите позже на вкладке «Команда».") : ""}
    <div class="rt-block rt-block--line"><p class="rt-label">Адрес и сроки</p><div class="rt-form">
      ${field("Название маршрута", "name", `placeholder="${esc(objName(w.obj))}"`, "Составили из ваших ответов. Так маршрут увидят заказчик и команда.", w.nameTouched ? w.name : objName(w.obj))}
      ${field(`Адрес объекта · ${esc(objCity(w.obj))}`, "address", 'placeholder="Улица, дом, квартира"', "Можно добавить позже. Вы вносите адрес сами. Его увидят заказчик и специалисты, которым вы поручите этапы. Больше никто.")}
      ${field("Начало работ", "start", 'type="date" data-rt-rerender')}${field("Сдача объекта", "finish", 'type="date"', `По расчёту работы займут ${durationRange(est.dmin, est.dmax)}. Дату можно поправить.`)}
    </div></div>`;
  }
  return `${back("Маршруты", "list")}
  <section class="panel stack rt-wizard" data-testid="rt-wizard" data-rt-step="${w.step}"><div class="rt-wizard-head"><h2>Новый маршрут</h2>${head}</div>
    ${body}${w.error ? `<p class="field-error" role="alert">${esc(w.error)}</p>` : ""}
    ${w.step === 1 ? "" : `<div class="rt-wizard-foot">${btn("Назад", "wiz-prev")}${w.step < 4 ? btn(w.step === 2 ? "Дальше: мои этапы" : "Дальше", "wiz-next", "primary", 'data-testid="rt-wiz-next"') : btn("Создать маршрут", "wiz-create", "primary", 'data-testid="rt-wiz-create"')}</div>`}
  </section>`;
}
function createRoute(s) {
  const w = s.wizard, est = estimate(w.obj), city = objCity(w.obj);
  const stages = wizardStages(w).map((st) => ({ st, works: st.works.filter((x) => w.works.has(x.id)).map((x) => x.id) })).filter((x) => x.works.length);
  const dt = (v) => v ? v.split("-").reverse().join(".") : "";
  const kind = KINDS[w.kind];
  let customer = null;
  if (w.custMode === "existing") customer = { kind: "person", title: w.client, members: [{ name: w.client, main: true, access: "В RemCard" }], ownRoute: w.join ? DEMO_CLIENTS.find((c) => c.name === w.client)?.own : "" };
  if (w.custMode === "new") {
    const members = w.members.filter((m) => m.name.trim()).map((m) => ({ name: m.name.trim(), main: m.main, access: "Приглашение по ссылке" }));
    if (members.length && !members.some((m) => m.main)) members[0].main = true;
    const title = w.custKind === "org" ? w.org.trim() || "Организация" : members.map((m) => m.name).join(", ") || "Заказчик";
    customer = { kind: w.custKind === "group" && members.length < 2 ? "person" : w.custKind, title, members: members.length ? members : [{ name: title, main: true, access: "Приглашение по ссылке" }] };
  }
  const addr = w.address.trim();
  const r = {
    id: id("r"), name: (w.nameTouched && w.name.trim()) || objName(w.obj), type: routeType(w.obj), area: +w.obj.area || 0, obj: est.input, estimate: est,
    address: addr ? `${city}, ${addr}` : `${city} · адрес не указан`,
    start: dt(w.start) || "не задано", finish: dt(w.finish) || `по расчёту ${durationRange(est.dmin, est.dmax)}`, lead: ME, scope: w.scope, role: w.scope === "whole" ? "Веду весь маршрут" : `Моя часть: ${kind.label === "Свой вариант" ? "выбранные работы" : stages.flatMap((x) => x.works.map((id2) => workById(id2).name)).slice(0, 2).join(", ")}`,
    state: "draft", customer, received: 0, stages: stages.map((x) => mkStage(x.st.id, { works: x.works, tasks: navTasks(w.obj.objectType, x.st.id, x.works) })), calcs: [], team: [], files: [],
  };
  s.routes.unshift(r);
  s.wizard = null; s.view = "route"; s.routeId = r.id; s.tab = "overview";
  return r;
}
/* Блок «Расчёт всего ремонта» в маршруте: результат калькулятора или свой расчёт по этапам. */
function estPanel(r) {
  const e = r.estimate;
  if (!e || !leads(r) || r.scope !== "whole") return "";
  const own = !!e.own, locked = r.state === "done";
  return `<section class="panel stack rt-estpanel" data-testid="rt-estimate"><div class="row between"><div><h3>Расчёт всего ремонта</h3><small>${esc(objSummary(e.input))}</small></div>${pill(own ? "Свой расчёт" : "По калькулятору", own ? "accent" : "")}</div>
    <div class="rt-totals">${own ? "" : `<div><small>Работы</small><strong>${moneyShort(e.works)}</strong></div><div><small>Материалы</small><strong>${moneyShort(e.materials)}</strong></div>`}<div><small>Срок</small><strong>${durationRange(e.dmin, e.dmax)}</strong></div>${e.extra ? `<div><small>Свои пункты</small><strong>${moneyShort(e.extra)}</strong></div>` : ""}${e.furniture ? `<div><small>Мебель, отдельно</small><strong>${moneyShort(e.furniture)}</strong></div>` : ""}${e.appliance ? `<div><small>Техника, отдельно</small><strong>${moneyShort(e.appliance)}</strong></div>` : ""}<div class="is-main"><small>${own ? "Итого по своему расчёту" : "Ремонт под ключ"}</small><strong>${estLabel(e)}</strong></div></div>
    <details class="rt-estrows" ${own || e.open ? "open" : ""} ><summary data-rt-action="est-open">По этапам</summary>
      ${e.breakdown.map((b) => { const v = own && e.own[b.id] != null ? e.own[b.id] : b.total; return `<div class="rt-estrow ${own && v !== b.total ? "is-changed" : ""}"><span><strong>${esc(stageById(b.id)?.name || b.title)}</strong><small>${daysRu(b.days)}${own && v !== b.total ? ` · по калькулятору ${rub(b.total)}` : ""}</small></span>${own ? `<input class="rt-num" inputmode="numeric" value="${v}" data-rt-est="${b.id}" aria-label="Сумма, ${esc(b.title)}">` : `<strong class="rt-sum">${rub(v)}</strong>`}</div>`; }).join("")}${(e.input.custom || []).map((c) => `<div class="rt-estrow" data-testid="rt-est-custom"><span><strong>${esc(c.label)}</strong><small>свой пункт</small></span><strong class="rt-sum">${rub(c.sum)}</strong></div>`).join("")}</details>
    ${locked ? "" : `<div class="rt-calc-foot"><div class="row">${own ? btn(`${ic("rotate-ccw")} Вернуть расчёт калькулятора`, "est-own:off") : btn(`${ic("pencil")} Свой расчёт`, "est-own:on", "", 'data-testid="rt-est-own"')}${btn(`${ic("sliders-horizontal")} Изменить ответы`, "demo:Откроются те же вопросы об объекте, что при создании маршрута. После изменения расчёт пересчитается.")}</div>${showToggle(e.show, "est-show")}</div>`}
    <small>Это ориентир по объекту${own ? ": суммы по этапам вы поправили сами" : " — считает так же, как калькулятор «Весь ремонт» на сайте"}. Смета для заказчика складывается из расчётов по работам ниже.</small></section>`;
}

/* ───────── Маршрут ───────── */
const routeOf = (s) => s.routes.find((r) => r.id === s.routeId);
const leads = (r) => r.lead === ME;
const leadDat = (r) => (r.leadRole === "прораб" ? "прорабу" : r.leadRole === "дизайнер" ? "дизайнеру" : "ведущему маршрута");
const leadNom = (r) => (r.leadRole === "прораб" ? "Прораб" : r.leadRole === "дизайнер" ? "Дизайнер" : "Ведущий маршрута");
function routeHead(s, r) {
  const p = routeProgress(r), [stLabel, stTone] = STATE[r.state] || STATE.draft;
  const tabs = [["overview", "Обзор"], ["stages", "Мои этапы"], ["calcs", "Расчёты и смета"], ["team", "Команда"], ["money", "Деньги"], ["files", "Файлы"]];
  return `${back("Маршруты", "list")}
  <section class="panel rt-head" data-testid="rt-route">
    <div class="rt-head-top"><div><h2>${esc(r.name)}</h2><small>${ic("map-pin")}${esc(r.address)}</small></div><div class="rt-head-pills">${pill(stLabel, stTone)}${pill(r.role)}</div></div>
    <div class="rt-head-meta"><span>${ic("user-round")}${r.customer ? `${esc(r.customer.title)} <em>${custKind(r.customer)}</em>` : "Заказчик не добавлен"}</span><span>${ic("calendar")}${esc(r.start)} — ${esc(r.finish)}</span>${r.lead !== ME ? `<span>${ic("hard-hat")}Ведёт ${esc(r.lead)}, ${esc(r.leadRole || "")}</span>` : ""}</div>
    <div class="rt-card-progress"><div><strong>Готово по ${r.scope === "part" ? "моей части" : "маршруту"}</strong><span>${p}%</span></div>${bar(p)}</div>
  </section>
  <div class="rt-tabwrap"><div class="tabs proc-tabs rt-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" aria-selected="${s.tab === k}" class="${s.tab === k ? "selected" : ""}" data-rt-action="tab:${k}" data-testid="rt-tab-${k}">${l}</button>`).join("")}</div></div>`;
}
function routeLine(r) {
  const mine = new Map(r.stages.map((st) => [st.id, st]));
  const ids = r.obj ? objStageIds(r.obj) : null;
  const all = RT_STAGES.filter((st) => (ids ? ids.has(st.id) : r.type === "house" || !st.house) || mine.has(st.id));
  return `<ol class="rt-line">${all.map((st) => {
    const m = mine.get(st.id);
    const cls = m ? `is-mine is-${m.status}` : "is-other";
    const inner = `<span class="rt-line-dot">${m ? ic(m.status === "done" ? "check" : st.icon) : ic(r.scope === "part" ? "lock" : "minus")}</span><span class="rt-line-text"><strong>${st.name}</strong><small>${m ? `${STAGE_STATUS[m.status][0]}${m.status === "active" ? ` · ${stageProgress(m)}%${pauseNow(m) ? ` · ${pauseNow(m)}` : ""}` : ""}` : r.scope === "part" ? "Не моя часть" : "Нет в маршруте"}</small></span>`;
    return `<li class="${cls}">${m ? `<button type="button" data-rt-action="stage:${st.id}" data-testid="rt-line-${st.id}">${inner}</button>` : `<div>${inner}</div>`}</li>`;
  }).join("")}</ol>`;
}
function tabOverview(s, r) {
  const acts = routeActions(r), total = routeTotal(r), accepted = r.calcs.filter((c) => c.status === "accepted").reduce((a, c) => a + calcSum(c), 0);
  const done = r.state === "done";
  return `${acts.length ? `<section class="panel stack rt-actions"><h3>Нужно действие</h3>${acts.map((a) => `<div class="rt-action">${ic("bell")}<span>${esc(a.text)}</span>${btn(a.cta, a.act, "rt-btn-sm")}</div>`).join("")}</section>` : ""}
  ${done ? `<section class="panel stack"><h3>Объект сдан</h3><p class="muted">Все этапы приняты заказчиком ${esc(r.finish)}.</p><div class="row">${btn(`${ic("image")} Добавить в портфолио`, "demo:Фото объекта добавятся в портфолио профиля после согласия заказчика.")}${btn(`${ic("message-circle")} Попросить отзыв`, "demo:Заказчик получит просьбу оставить отзыв о работе.")}${btn(`${ic("copy")} Создать копию маршрута`, "demo:Создан новый маршрут с теми же этапами, расчётами и расценками, без заказчика и дат.")}</div></section>` : ""}
  <section class="panel stack"><div class="row between"><h3>Маршрут: от старта до финиша</h3><small>${r.scope === "part" ? "Выделена ваша часть" : `Этапов: ${r.stages.length}`}</small></div>${routeLine(r)}
    ${r.scope === "part" ? note("В этом маршруте вы видите только свою часть. Остальные этапы ведут другие специалисты, их данные вам не показываются.", "lock") : ""}</section>
  <div class="rt-stats">${!leads(r) ? `${stat("Мой расчёт", total ? rub(total) : "—", "по моей части")}${stat("Назначено мне", r.myPay?.sum ? rub(r.myPay.sum) : "—", r.myPay?.sum ? `внёс ${esc(r.lead)}` : "сумму вносит ведущий")}${stat("Мои расходы", rub(routeSpent(r)))}` : `${stat("Смета всего", total ? rub(total) : "—", accepted ? `согласовано ${rub(accepted)}` : !total && r.estimate && r.scope === "whole" ? `ориентир по расчёту: ${estLabel(r.estimate)}` : "ещё не согласована")}${stat("Получено от заказчика", rub(r.received))}${stat("Расходы", rub(routeSpent(r)))}`}${leads(r) && r.scope === "whole" ? stat("Фонд оплаты мастерам", rub(routeFund(r)), `выплачено ${rub(routeFundPaid(r))}`) : ""}</div>
  ${!done ? `<div class="row">${!leads(r) ? "" : r.customer ? btn(`${ic("share-2")} Ссылка для заказчика`, "share") : btn(`${ic("user-plus")} Добавить заказчика`, "tab:team", "primary")}${btn(`${ic("calculator")} Добавить расчёт`, "calc-add")}${leads(r) ? btn(`${ic("user-plus")} Поручить этап`, "assign") : ""}</div>` : ""}
  ${r.customer?.ownRoute ? note(`Ваши этапы добавлены в маршрут заказчика «${esc(r.customer.ownRoute)}» на remcard.ru. Этап сохраняется и у заказчика, и у вас.`, "link") : ""}`;
}
function stageCard(r, st) {
  const meta = stageById(st.id), p = stageProgress(st), [l, tone] = STAGE_STATUS[st.status];
  const who = [...new Set(st.works.map((w) => respOf(r, st, w)))];
  return `<article class="rt-stage" data-testid="rt-stage-${st.id}"><button type="button" class="rt-card-open" data-rt-action="stage:${st.id}" aria-label="Открыть этап ${meta.name}"></button>
    <div class="rt-stage-head"><span class="rt-ico">${ic(meta.icon)}</span><div><h3>${meta.name}</h3><small>${workNames(st).join(" · ")}</small></div>${pill(l, tone)}</div>
    <div class="rt-stage-meta"><span>${ic("list-checks")}${st.tasks.filter((t) => t.done).length} из ${st.tasks.length} ${plural(st.tasks.length, "задачи", "задач", "задач")}</span><span>${ic("users-round")}${who.map(esc).join(", ")}</span>${st.start ? `<span>${ic("calendar")}${esc(st.start)} — ${esc(st.finish)}</span>` : ""}${pauseNow(st) ? `<span>${ic("hourglass")}${pauseNow(st)}</span>` : ""}</div>
    ${st.status === "todo" ? "" : bar(p)}
  </article>`;
}
function tabStages(s, r) {
  return `<div class="rt-toolbar"><p class="muted">Мои этапы — часть маршрута, за которую отвечаете вы. Внутри этапа видно, кто делает каждую работу.</p>${r.state !== "done" ? btn(`${ic("pencil")} Изменить мои этапы`, "demo:Откроется тот же выбор этапов и работ, что при создании маршрута.") : ""}</div>
  <div class="rt-stagelist">${r.stages.map((st) => stageCard(r, st)).join("")}</div>`;
}
function calcRow(c) {
  const [l, tone] = CALC_STATUS[c.status];
  return `<div class="rt-row rt-calcrow" data-testid="rt-calc-${c.id}"><div class="rt-row-main"><button type="button" class="rt-link" data-rt-action="calc:${c.id}">${esc(calcTitle(c))}</button><small>${stageById(c.stage).name} · ${SOURCE[c.source]} · версия ${c.version}</small></div>
    <strong class="rt-sum">${rub(calcSum(c))}</strong>${pill(l, tone)}${showToggle(c.show, `calc-show:${c.id}`)}</div>`;
}
function tabCalcs(s, r) {
  const total = routeTotal(r), mat = r.calcs.reduce((a, c) => a + calcSum(c, "m"), 0);
  const drafts = r.calcs.filter((c) => c.status === "draft" && c.show).length;
  return `${estPanel(r)}<div class="rt-toolbar">${btn(`${ic("plus")} Добавить расчёт`, "calc-add", "primary", 'data-testid="rt-calc-add"')}<p class="muted">${leads(r) ? "Расчёт привязан к этапу. Из расчётов складывается смета для заказчика." : `Расчёт привязан к этапу. ${leadNom(r)} включает ваши расчёты в общую смету.`}</p></div>
  <section class="panel stack">${r.calcs.length ? r.calcs.map(calcRow).join("") : '<p class="muted">Расчётов по работам пока нет. Выберите калькулятор или внесите смету вручную.</p>'}</section>
  ${r.calcs.length ? `<section class="panel stack rt-total"><h3>${leads(r) ? "Смета по маршруту" : "Смета по моей части"}</h3><div class="rt-totals"><div><small>Материалы</small><strong>${rub(mat)}</strong></div><div><small>Работы</small><strong>${rub(total - mat)}</strong></div><div class="is-main"><small>Итого</small><strong>${rub(total)}</strong></div></div>
    <div class="row">${btn(`${ic("send")} ${leads(r) ? "Отправить смету заказчику" : `Передать смету ${leadDat(r)}`}`, "send-estimate", "primary")}${btn(`${ic("file-text")} Скачать PDF`, "demo:Смета сохранится в PDF с вашим именем и контактами из профиля.")}</div>
    <small>${!leads(r) ? `${leadNom(r)} получит ваши расчёты, включит их в общую смету и согласует её с заказчиком. Каждая передача сохраняется как версия.</small></section>` : `Заказчик увидит только расчёты с отметкой «Показать заказчику»${drafts ? `. Черновиков с отметкой: ${drafts} — они отправятся вместе со сметой` : ""}. Он может согласовать смету или попросить правки; каждая отправка сохраняется как версия.</small></section>`}` : ""}
  ${note("Калькулятор даёт ориентир. Если вы считаете иначе, включите в расчёте «Свой расчёт»: поправьте объёмы и цены или замените расчёт целиком.")}`;
}
function tabTeam(s, r) {
  const c = r.customer;
  const cust = c ? `<div class="rt-people">${c.members.map((m) => `<div class="rt-person"><span class="rt-ava">${esc(m.name.replace(/[«»"]/g, "").split(" ").filter((x) => !/^(ООО|ИП)$/.test(x)).map((x) => x[0]).slice(0, 2).join(""))}</span><div><strong>${esc(m.name)}</strong><small>${m.main ? "Главный заказчик: принимает сметы и этапы" : "Участник: видит маршрут"} · ${esc(m.access)}</small></div></div>`).join("")}</div>
    ${leads(r) ? `<div class="row">${btn(`${ic("user-plus")} Добавить участника`, "demo:Участник получит ссылку и увидит маршрут. Принимать сметы и этапы он сможет, если главный заказчик даст такое право.")}${btn(`${ic("share-2")} Ссылка для заказчика`, "share")}</div>` : ""}` : `<p class="muted">Заказчик пока не добавлен.</p><div>${btn(`${ic("user-plus")} Добавить заказчика`, "demo:Откроется тот же шаг «Заказчик», что при создании маршрута.", "primary")}</div>`;
  const execs = leads(r)
    ? [{ name: "Игорь Волков (вы)", role: r.scope === "whole" ? "Прораб" : "Исполнитель", part: r.scope === "whole" ? "Весь маршрут" : r.role.replace("Моя часть: ", ""), access: "Ведёт маршрут", me: true }, ...r.team]
    : [{ name: `${r.lead}`, role: r.leadRole || "", part: "Ведёт маршрут, поручил вам часть", access: "В RemCard" }, { name: "Игорь Волков (вы)", role: "Электрик", part: r.role.replace("Моя часть: ", ""), access: "В RemCard", me: true }];
  return `<section class="panel stack"><div class="row between"><h3>Заказчик</h3>${c ? pill(custKind(c)) : ""}</div>${cust}
    ${c && c.kind !== "person" ? note("Сторона заказчика одна. Доступ к маршруту есть у всех её участников: они видят смету, ход работ и то, что отмечено «Показать заказчику».") : ""}</section>
  <section class="panel stack"><div class="row between"><h3>Исполнители</h3>${leads(r) && r.state !== "done" ? btn(`${ic("user-plus")} Поручить этап`, "assign", "primary rt-btn-sm", 'data-testid="rt-assign"') : ""}</div>
    ${execs.map((m, n) => `<div class="rt-row"><div class="rt-row-main"><strong>${esc(m.name)}</strong><small>${esc(m.role)}${m.role ? " · " : ""}${esc(m.part)}</small></div>${pill(m.access, /В RemCard|Ведёт/.test(m.access) ? "good" : "")}${leads(r) && !m.me ? `<button type="button" class="btn rt-btn-sm" data-rt-action="reassign:${n - 1}">Сменить</button>` : ""}</div>`).join("")}
    ${note(leads(r) ? "Каждый исполнитель видит только свою часть маршрута и адрес объекта. Если сменить ответственного, этап увидит новый исполнитель, а прежний перестанет его видеть. Уже сделанное и начисленное в фонде оплаты остаётся в учёте." : "Вы видите заказчика, адрес и свою часть. Другие исполнители и их суммы вам не показываются.", "lock")}</section>`;
}
function tabMoney(s, r) {
  const total = routeTotal(r), spent = routeSpent(r), fund = routeFund(r), paid = routeFundPaid(r);
  const ops = r.stages.flatMap((st) => st.expenses.map((e) => ({ ...e, st })));
  const funds = r.stages.flatMap((st) => st.fund.map((f) => ({ f, st })));
  const lead = leads(r) && r.scope === "whole";
  if (!leads(r)) { const mp = r.myPay || { sum: 0, paid: 0 }; return `<div class="rt-stats">${stat("Мой расчёт", total ? rub(total) : "—", "по моей части")}${stat("Назначено мне", mp.sum ? rub(mp.sum) : "—", mp.sum ? `внёс ${esc(r.lead)}` : "сумму вносит ведущий")}${stat("Получено мной", rub(mp.paid), mp.sum ? `осталось ${rub(Math.max(0, mp.sum - mp.paid))}` : "")}${stat("Мои расходы", rub(spent))}</div>
  <section class="panel stack"><h3>Моя оплата</h3><div class="rt-row"><div class="rt-row-main"><strong>${stageById(r.stages[0].id).name} · ${esc(workNames(r.stages[0]).join(", "))}</strong><small>Сумму назначил ${esc(r.lead)}${r.leadRole ? `, ${esc(r.leadRole)}` : ""}</small></div><strong class="rt-sum">${mp.sum ? rub(mp.sum) : "—"}</strong>${pill(mp.paid >= mp.sum && mp.sum ? "Выплачено" : mp.paid ? "Выплачено частично" : "Не выплачено", mp.paid ? "good" : "")}</div>
    <small>Вы видите только свою строку фонда оплаты. Суммы других исполнителей, общая смета и оплаты заказчика вам не показываются.</small></section>
  <section class="panel stack"><h3>Мои расходы</h3>${ops.length ? ops.map((e) => `<div class="rt-row"><div class="rt-row-main"><strong>${esc(e.title)}</strong><small>${stageById(e.st.id).name} · ${esc(e.date)}${e.bill ? " · чек приложен" : ""}</small></div><strong class="rt-sum">${rub(e.sum)}</strong></div>`).join("") : '<p class="muted">Расходы вносятся внутри этапа.</p>'}<small>Ваши расходы видит ${esc(r.lead)}. Что показать заказчику, решает он.</small></section>
  ${note("RemCard не принимает и не переводит деньги. Здесь только учёт: что назначено, что выплачено и что потрачено.")}`; }
  return `<div class="rt-stats">${stat("Смета всего", total ? rub(total) : "—")}${stat("Получено от заказчика", rub(r.received), total ? `осталось ${rub(Math.max(0, total - r.received))}` : "")}${stat("Расходы", rub(spent))}${lead ? stat("Фонд оплаты мастерам", rub(fund), `выплачено ${rub(paid)}`) : ""}</div>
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
  return `<section class="panel stack"><div class="row between"><h3>Документы</h3>${r.state !== "done" ? btn(`${ic("plus")} Добавить файл`, "demo:Файл загрузится в маршрут. Заказчик увидит его, если отметить «Показать заказчику».", "rt-btn-sm") : ""}</div>
    ${r.files.length ? r.files.map((f, n) => `<div class="rt-row"><div class="rt-row-main"><strong>${ic("file-text")} ${esc(f.name)}</strong><small>${esc(f.kind)} · ${esc(f.date)}</small></div>${showToggle(f.show, `file-show:${n}`)}</div>`).join("") : '<p class="muted">Файлов пока нет: договор, планировка, акты.</p>'}</section>
  <section class="panel stack"><h3>Фото по этапам</h3>${photos.length ? `<div class="rt-photos">${photos.map((p) => `<figure class="rt-photo"><div>${ic("image")}</div><figcaption>${esc(p.title)}<small>${stageById(p.st.id).name}${p.show ? " · видит заказчик" : ""}</small></figcaption></figure>`).join("")}</div>` : '<p class="muted">Фото добавляются внутри этапа: до, в процессе и после.</p>'}</section>`;
}
function renderRoute(s) {
  const r = routeOf(s);
  if (!r) { s.view = "list"; return renderList(s); }
  const body = { overview: tabOverview, stages: tabStages, calcs: tabCalcs, team: tabTeam, money: tabMoney, files: tabFiles }[s.tab](s, r);
  return `${routeHead(s, r)}<div class="stack rt-tabbody" data-testid="rt-tab-body-${s.tab}">${body}</div>`;
}

/* ───────── Этап ───────── */
function renderStage(s) {
  const r = routeOf(s), st = r?.stages.find((x) => x.id === s.stageId);
  if (!st) { s.view = "route"; return renderRoute(s); }
  const meta = stageById(st.id), p = stageProgress(st), [l, tone] = STAGE_STATUS[st.status], lead = leads(r);
  const left = st.tasks.filter((t) => !t.done).length;
  const tabs = [["tasks", `Задачи · ${st.tasks.length}`], ["photos", `Фото · ${st.photos.length}`], ["buy", `Покупки${buyItems(r, st).all.length ? ` · ${buyItems(r, st).all.length}` : ""}`], ["expenses", `Расходы · ${st.expenses.length}`], ["extras", `Доп. работы · ${st.extras.length}`], ...(lead && r.scope === "whole" ? [["fund", "Фонд оплаты"]] : [])];
  if (!tabs.some(([k]) => k === s.stageTab)) s.stageTab = "tasks";
  const cta = st.status === "todo" ? btn(`${ic("play")} Начать этап`, "stage-start", "primary", 'data-testid="rt-stage-start"')
    : st.status === "active" ? btn(`${ic("flag")} Сдать ${r.lead === ME ? "заказчику" : leadDat(r)}`, "stage-submit", "primary", 'data-testid="rt-stage-submit"')
    : st.status === "review" ? btn("Отозвать со сдачи", "stage-recall") : "";
  let body = "";
  if (s.stageTab === "tasks") body = stageTasks(s, r, st, lead);
  if (s.stageTab === "photos") body = photosTab(st);
  if (s.stageTab === "buy") body = buyTab(s, r, st);
  if (s.stageTab === "expenses") body = `${st.expenses.map((e) => `<div class="rt-row"><div class="rt-row-main"><strong>${esc(e.title)}</strong><small>${esc(e.date)} · внёс: ${esc(e.who === ME ? "вы" : e.who)}${e.bill ? " · чек приложен" : ""}</small></div><strong class="rt-sum">${rub(e.sum)}</strong>${showToggle(e.show, `exp-show:${st.id}:${e.id}`)}</div>`).join("") || '<p class="muted">Расходов пока нет.</p>'}
      ${st.status !== "done" ? `<form class="rt-add" data-rt-form="expense"><input name="title" placeholder="Что купили или оплатили" aria-label="Расход"><input name="sum" inputmode="numeric" placeholder="Сумма, ₽" aria-label="Сумма" class="rt-num"><button class="btn" type="submit">${ic("plus")} Добавить</button></form>` : ""}
      <small>Расход попадает во вкладку «Деньги». Заказчик видит его, только если включить «Показать заказчику».</small>`;
  if (s.stageTab === "extras") body = `${st.extras.map((x) => `<div class="rt-row"><div class="rt-row-main"><strong>${esc(x.title)}</strong><small>Дополнительно к смете</small></div><strong class="rt-sum">${rub(x.sum)}</strong>${pill(x.status === "accepted" ? "Согласовано" : "Ждёт ответа заказчика", x.status === "accepted" ? "good" : "accent")}</div>`).join("") || '<p class="muted">Дополнительных работ нет.</p>'}
      ${st.status !== "done" ? `<form class="rt-add" data-rt-form="extra"><input name="title" placeholder="Что нужно сделать дополнительно" aria-label="Доп. работа"><input name="sum" inputmode="numeric" placeholder="Сумма, ₽" aria-label="Сумма" class="rt-num"><button class="btn" type="submit">${ic("send")} Предложить заказчику</button></form>` : ""}
      <small>Работа вне сметы начинается после согласия заказчика. Согласованная сумма добавляется к смете.</small>`;
  if (s.stageTab === "fund") body = `<p class="muted">Сколько вы платите мастерам за этот этап. Суммы вносите сами: по каждому типу работ и каждому ответственному.</p>
      ${st.fund.length ? `<div class="rt-fund">${fundHead()}${st.fund.map((f) => fundRow(f, st, false)).join("")}</div>` : '<p class="muted">Строк пока нет.</p>'}
      <form class="rt-add rt-add--fund" data-rt-form="fund"><input name="work" placeholder="Тип работ" aria-label="Тип работ"><select name="who" aria-label="Ответственный">${r.team.map((m) => `<option>${esc(m.name)}</option>`).join("") || "<option>Мастер</option>"}</select><input name="sum" inputmode="numeric" placeholder="Сумма, ₽" aria-label="Сумма" class="rt-num"><button class="btn" type="submit">${ic("plus")} Добавить</button></form>
      <small>Заказчик фонд не видит. Мастер видит только свою строку. RemCard деньги не переводит, это ваш учёт.</small>`;
  return `${back(r.name, "route")}
  <section class="panel rt-head" data-testid="rt-stage-page"><div class="rt-head-top"><div class="rt-stage-title"><span class="rt-ico">${ic(meta.icon)}</span><div><h2>${meta.name}</h2><small>${workNames(st).join(" · ")}</small></div></div><div class="rt-head-pills">${pill(l, tone)}</div></div>
    <div class="rt-head-meta">${st.start ? `<span>${ic("calendar")}${esc(st.start)} — ${esc(st.finish)}</span>` : ""}<span>${ic("list-checks")}${left ? `осталось ${left} ${plural(left, "задача", "задачи", "задач")}` : "все задачи выполнены"}</span>${stageTimers(st).filter((x) => !x.over).map((x) => `<span data-testid="rt-stage-pause">${ic("hourglass")}${esc(x.tm.title)}: пауза до ${dm(x.end)}</span>`).join("")}</div>
    ${st.status === "todo" ? "" : `<div class="rt-card-progress"><div><strong>Готово</strong><span>${p}%</span></div>${bar(p)}</div>`}
    <div class="row rt-head-cta">${cta}${lead && st.status !== "done" ? btn(`${ic("user-plus")} Поручить`, `assign:${st.id}`, "", 'data-testid="rt-stage-assign"') : ""}</div>
    ${st.status === "review" ? note("Этап отправлен на приёмку. Заказчик может принять его или вернуть с замечаниями.", "clock") : ""}
  </section>
  <section class="panel stack"><h3>Работы и ответственные</h3>${st.works.map((w) => { const who = respOf(r, st, w); return `<div class="rt-row"><div class="rt-row-main"><strong>${esc(workById(w).name)}</strong><small>${who === ME ? "Делаю сам" : `Поручено: ${esc(who)}`}</small></div>${lead && st.status !== "done" ? `<button type="button" class="btn rt-btn-sm" data-rt-action="assign:${st.id}:${w}">${who === ME ? "Поручить" : "Сменить"}</button>` : ""}</div>`; }).join("")}</section>
  <div class="rt-tabwrap"><div class="tabs proc-tabs rt-tabs" role="tablist">${tabs.map(([k, t]) => `<button type="button" role="tab" aria-selected="${s.stageTab === k}" class="${s.stageTab === k ? "selected" : ""}" data-rt-action="stage-tab:${k}" data-testid="rt-stage-tab-${k}">${t}</button>`).join("")}</div></div>
  <section class="panel stack" data-testid="rt-stage-body-${s.stageTab}">${body}</section>`;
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
    return `<div class="rt-lines"><div class="rt-line-row is-head"><span>${title}</span><span>Кол-во</span><span>Цена, ₽</span><span>Сумма</span></div>
      ${rows.map((x) => {
        const idx = lines.indexOf(x), ch = own && !manual && x.base != null && (x.qty !== x.base || x.price !== x.basePrice);
        const edit = own && !locked;
        return `<div class="rt-line-row ${ch ? "is-changed" : ""}"><span data-l="${title}"><strong>${esc(x.name)}</strong>${ch ? `<small>по калькулятору: ${num(x.base)} ${esc(x.unit)} × ${num(x.basePrice)} ₽</small>` : ""}</span>
          <span data-l="Кол-во">${edit ? `<input class="rt-num" inputmode="decimal" value="${x.qty}" data-rt-line="${idx}:qty" aria-label="Количество, ${esc(x.name)}">` : num(x.qty)} <em>${esc(x.unit)}</em></span>
          <span data-l="Цена, ₽">${edit ? `<input class="rt-num" inputmode="decimal" value="${x.price}" data-rt-line="${idx}:price" aria-label="Цена, ${esc(x.name)}">` : num(x.price)}</span>
          <span data-l="Сумма"><strong>${rub(x.qty * x.price)}</strong></span></div>`;
      }).join("") || `<p class="muted rt-lines-empty">Строк пока нет.</p>`}
      ${own && !locked ? `<form class="rt-add rt-add--line" data-rt-form="line:${k}"><input name="name" placeholder="${k === "m" ? "Материал" : "Работа"}" aria-label="Название"><input name="unit" placeholder="Ед." aria-label="Единица" class="rt-unit"><input name="qty" inputmode="decimal" placeholder="Кол-во" aria-label="Количество" class="rt-num"><input name="price" inputmode="decimal" placeholder="Цена" aria-label="Цена" class="rt-num"><button class="btn" type="submit">${ic("plus")}<span>Добавить</span></button></form>` : ""}</div>`;
  };
  const mat = calcSum(c, "m"), total = calcSum(c);
  return `${back(`${r.name} · Расчёты`, "route-calcs")}
  <section class="panel rt-head" data-testid="rt-calc-page"><div class="rt-head-top"><div><h2>${esc(calcTitle(c))}</h2><small>${stageById(c.stage).name} · версия ${c.version}${manual ? (c.replaced ? " · расчёт заменён своим" : " · калькулятора для этой работы нет") : ""}</small></div><div class="rt-head-pills">${pill(l, tone)}</div></div>
    ${manual ? "" : `<div class="tabs proc-tabs rt-seg" role="group" aria-label="Способ расчёта"><button type="button" class="${!own ? "selected" : ""}" data-rt-action="calc-mode:calc" data-testid="rt-mode-calc" ${locked ? "disabled" : ""}>${ic("calculator")} По калькулятору</button><button type="button" class="${own ? "selected" : ""}" data-rt-action="calc-mode:own" data-testid="rt-mode-own" ${locked ? "disabled" : ""}>${ic("pencil")} Свой расчёт</button></div>`}
    <p class="muted">${locked ? "Расчёт согласован заказчиком. Строки закрыты от правок." : manual ? "Внесите материалы и работы вручную. Цены работ можно взять из «Моих расценок»." : own ? "Меняйте количество и цену в любой строке, добавляйте свои строки или замените расчёт целиком. Изменённые строки подсвечены, рядом видно значение калькулятора." : "Количество и цены посчитал калькулятор по данным ниже. Если считаете иначе, включите «Свой расчёт»."}</p>
    ${c.comment ? note(esc(c.comment), "message-circle") : ""}
  </section>
  ${inputs}
  <section class="panel stack">${group("m", "Материалы")}${group("w", "Работы")}
    ${own && !manual && !locked ? `<div class="row">${btn("Заменить расчёт целиком", "calc-replace")}${btn("Вернуть значения калькулятора", "calc-reset", "ghost")}${btn(`${ic("tags")} Подставить мои расценки`, "calc-rates", "ghost")}</div>` : ""}
    ${manual && !locked ? `<div class="row">${btn(`${ic("tags")} Подставить мои расценки`, "calc-rates", "ghost")}${c.replaced ? btn(`${ic("calculator")} Вернуть калькулятор`, "calc-restore", "ghost") : ""}</div>` : ""}</section>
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
  const list = (s.taskFilter === "mine" ? mine : given);
  const open = list.filter((t) => !t.done), done = list.filter((t) => t.done);
  const row = (t) => taskRow(t, `data-rt-task-global="${t.route.id}:${t.stage.id}:${t.id}"`, `task-edit:${t.route.id}:${t.stage.id}:${t.id}`, [esc(t.route.name), stageById(t.stage.id).name, ...(s.taskFilter === "given" ? [esc(t.who)] : [])], `<button type="button" class="btn icon ghost" data-rt-action="goto:${t.route.id}:${t.stage.id}" aria-label="Открыть этап">${ic("chevron-right")}</button>`, t.stage);
  return `<div class="rt-toolbar"><div class="rt-chips" role="group" aria-label="Чьи задачи">${[["mine", "Мне", mine.filter((t) => !t.done).length], ["given", "Я поручил", given.filter((t) => !t.done).length]].map(([k, l, n]) => `<button type="button" class="rt-chip" aria-pressed="${s.taskFilter === k}" data-rt-action="task-filter:${k}">${l} <b>${n}</b></button>`).join("")}</div></div>
  <section class="panel stack" data-testid="rt-tasks"><h3>${s.taskFilter === "mine" ? "Нужно сделать" : "В работе у команды"}</h3><div class="rt-tasks">${open.map(row).join("") || '<p class="muted">Открытых задач нет.</p>'}</div></section>
  ${done.length ? `<details class="rt-history panel"><summary>Выполнено · ${done.length}</summary><div class="rt-tasks">${done.map(row).join("")}</div></details>` : ""}
  ${note("Здесь собраны задачи со всех маршрутов. Поручения приходят и в бот RemCard PROF: исполнитель может отметить задачу выполненной прямо оттуда.")}`;
}
function renderRates(s) {
  return `<section class="panel stack" data-testid="rt-rates"><div class="row between"><h3>Мои расценки</h3><small>${s.rates.length} ${plural(s.rates.length, "позиция", "позиции", "позиций")}</small></div>
    <p class="muted">Ваши цены на работы. Они подставляются в расчёты вместо цен калькулятора. Заказчик видит только цены в смете, которую вы ему отправили.</p>
    <div class="rt-lines"><div class="rt-line-row is-head rt-rate-row"><span>Работа</span><span>Ед.</span><span>Цена, ₽</span><span></span></div>
      ${s.rates.map((q) => `<div class="rt-line-row rt-rate-row"><span data-l="Работа"><strong>${esc(q.name)}</strong><small>${esc(workById(q.work)?.name || "Свой вид работ")}</small></span><span data-l="Ед.">${esc(q.unit)}</span><span data-l="Цена, ₽"><input class="rt-num" inputmode="decimal" value="${q.price}" data-rt-rate="${q.id}" aria-label="Цена, ${esc(q.name)}"></span><span><button type="button" class="btn icon ghost" data-rt-action="rate-del:${q.id}" aria-label="Удалить расценку">${ic("trash-2")}</button></span></div>`).join("") || '<p class="muted rt-lines-empty">Расценок пока нет. Добавьте первую — и она появится в расчётах.</p>'}
      <form class="rt-add rt-add--line" data-rt-form="rate"><input name="name" placeholder="Работа" aria-label="Работа"><input name="unit" placeholder="Ед." aria-label="Единица" class="rt-unit"><input name="price" inputmode="decimal" placeholder="Цена" aria-label="Цена" class="rt-num"><button class="btn" type="submit">${ic("plus")}<span>Добавить</span></button></form></div>
  </section>`;
}

/* ───────── Вход ───────── */
export function renderRoutes(config) {
  ic = config.icon || ic;
  const s = ws(config.key, config.empty);
  let body;
  if (s.top === "tasks") body = renderTasks(s);
  else if (s.top === "rates") body = renderRates(s);
  else body = s.view === "new" && s.wizard ? renderWizard(s) : s.view === "route" ? renderRoute(s) : s.view === "stage" ? renderStage(s) : s.view === "calc" ? renderCalc(s) : renderList(s);
  const deep = s.top === "routes" && s.view !== "list";
  return `<div class="stack rt-section" data-testid="routes-section" data-rt-view="${s.top === "routes" ? s.view : s.top}" data-rt-page="${s.top !== "routes" ? s.top : s.view === "route" ? s.tab : s.view}">${deep ? "" : topTabs(s)}${body}</div>`;
}

/* Блок «Сегодня» на главной кабинета. */
export function routesHomeToday(config) {
  ic = config.icon || ic;
  if (config.empty) return "";
  const s = ws(config.key, false);
  const items = s.routes.filter((r) => r.state !== "done").flatMap((r) => routeActions(r).slice(0, 2).map((a) => ({ r, a }))).slice(0, 4);
  if (!items.length) return "";
  return `<section class="panel stack rt-today" data-testid="rt-today"><div class="row between"><h2>Сегодня по маршрутам</h2><button type="button" class="linkbtn" data-rt-action="home-open">Все маршруты</button></div>
    ${items.map(({ r, a }) => `<div class="rt-action">${ic("route")}<span><strong>${esc(r.name)}</strong><small>${esc(a.text)}</small></span>${btn("Открыть", `home-go:${r.id}:${a.act}`, "rt-btn-sm")}</div>`).join("")}</section>`;
}
/* Блок «Маршруты клиента» в карточке клиента. */
export function routesClientBlock(config, clientName) {
  ic = config.icon || ic;
  const s = ws(config.key, false);
  const list = s.routes.filter((r) => r.customer?.members.some((m) => m.name === clientName));
  return `<section class="panel stack rt-client" data-testid="rt-client-block"><div class="row between"><h3>Маршруты клиента</h3>${btn(`${ic("plus")} Создать маршрут`, `home-new:${esc(clientName)}`, "rt-btn-sm")}</div>
    ${list.map((r) => `<div class="rt-row"><div class="rt-row-main"><button type="button" class="rt-link" data-rt-action="home-go:${r.id}:tab:overview">${esc(r.name)}</button><small>${esc(r.role)} · ${STATE[r.state][0]} · ${routeProgress(r)}%</small></div><strong class="rt-sum">${routeTotal(r) ? rub(routeTotal(r)) : ""}</strong></div>`).join("") || '<p class="muted">Маршрутов с этим клиентом пока нет. Создайте маршрут, чтобы сделать расчёт и вести ремонт по этапам.</p>'}</section>`;
}
export function primeRoutesView(key, view) {
  const s = ws(key, false);
  s.top = "routes"; s.view = "list"; s.wizard = null;
  const r1 = s.routes.find((r) => r.id === "r1") || s.routes[0];
  if (!r1) return;
  const open = (tab) => { s.view = "route"; s.routeId = r1.id; s.tab = tab; };
  if (view === "new") { s.view = "new"; s.wizard = newWizard(); }
  else if (["overview", "stages", "calcs", "team", "money", "files"].includes(view)) open(view);
  else if (view === "stage") { open("stages"); s.view = "stage"; s.stageId = "L1-7"; s.stageTab = "tasks"; }
  else if (view === "calc") { open("calcs"); s.view = "calc"; s.calcId = (r1.calcs.find((c) => c.calc === "tile") || r1.calcs[0])?.id; }
  else if (view === "tasks" || view === "rates") s.top = view;
}

let bound = false;
export function hydrateRoutes(config) {
  if (bound) return;
  bound = true;
  const cur = () => ws(config.key(), config.empty());
  const active = () => !!document.querySelector('[data-testid="routes-section"], [data-testid="rt-today"], [data-testid="rt-client-block"], dialog[open] .rt-dialog');
  const rerender = (top) => { config.refresh(); if (top) window.scrollTo(0, 0); };
  const say = (m) => config.notify(m);
  const stageOf = (s, r) => r?.stages.find((x) => x.id === s.stageId);
  const addPhoto = (st, step, cat) => { const n = st.photos.filter((p) => (p.step || "") === (step || "")).length + 1; st.photos.push({ id: id("p"), title: step ? `${catRu(cat) || "Фото"} ${n}` : `Фото ${st.photos.length + 1}`, show: false, date: today, ...(step ? { step } : {}), ...(cat ? { cat } : {}) }); };
  const calcOf = (s, r) => r?.calcs.find((x) => x.id === s.calcId);
  const toOwn = (c) => { if (c.source === "calc") { c.source = "own"; } };
  const today = "сегодня";
  let wqTimer = null;
  const customAdd = (w) => {
    const i = w.obj, d = i.customDraft || (i.customDraft = { label: "", sum: "", err: "" }), label = d.label.trim(), sum = Math.round(+String(d.sum).replace(/[\s₽]/g, "").replace(",", ".") || 0);
    d.err = !label ? "Напишите, что добавить." : sum <= 0 ? "Укажите сумму в рублях." : i.custom.length >= 10 ? "Можно добавить до 10 своих пунктов." : i.custom.some((x) => x.label.toLowerCase() === label.toLowerCase()) ? "Такой пункт уже есть." : "";
    if (!d.err) { i.custom.push({ id: id("o"), label, sum, on: true }); d.label = ""; d.sum = ""; }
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
    config.openDialog("План по задаче", `<form class="stack rt-dialog rt-taskdlg" data-rt-form="task-meta:${rid}:${sid}:${tid}" data-testid="rt-task-dialog">
      <div class="rt-taskdlg-head"><strong>${esc(t.title)}</strong><small>${esc(stageById(sid).name)}${l2 ? ` · ${esc(l2.title)}` : " · своя задача"}</small></div>
      ${tm ? `<p class="notice rt-note">${ic("hourglass")}<span><strong>${esc(tm.title)}: ${(() => { const x = timerState(st, tm); return x?.over ? `пауза выдержана ${dm(x.end)}` : x ? `идёт, до ${dm(x.end)}` : pauseRu(tm.durationHours); })()}.</strong> ${esc(tm.warningText || tm.description || "")}</span></p>` : ""}
      ${t.nav ? "" : `<label class="field">Название задачи<input name="title" value="${esc(t.title)}" ${locked ? "disabled" : ""}></label>`}
      <div class="rt-form"><label class="field">Плановая дата<input type="date" name="date" value="${esc(t.date || "")}" ${locked ? "disabled" : ""}></label>
      <label class="field">Плановая сумма, ₽<input name="sum" inputmode="numeric" value="${t.sum || ""}" placeholder="по желанию" ${locked ? "disabled" : ""}></label></div>
      <label class="field">Ответственный<select name="who" ${lead && !locked ? "" : "disabled"}>${people.map((n) => `<option value="${esc(n)}" ${n === t.who ? "selected" : ""}>${n === ME ? "Я" : esc(n)}</option>`).join("")}</select><small>${lead ? "Список — команда маршрута. Нового человека добавьте кнопкой «Поручить» на этапе или во вкладке «Команда». Задача появится у ответственного в «Моих задачах»." : `Ответственного меняет ${leadNom(r).toLowerCase()}.`}</small></label>
      <label class="field">Заметка<textarea name="note" rows="2" placeholder="Что важно не забыть" ${locked ? "disabled" : ""}>${esc(t.note || "")}</textarea></label>
      <small>Плановые поля необязательны. Сумма — ваш ориентир: в смету заказчика и в расходы она не попадает. Заказчик заметки и суммы по задачам не видит.</small>
      <div class="rt-dialog-foot">${!t.nav && !locked ? `<button type="button" class="btn" data-rt-action="task-del:${rid}:${sid}:${tid}" data-testid="rt-task-del">${ic("trash-2")} Удалить</button>` : "<span></span>"}<div class="row"><button type="button" class="btn" data-action="close-dialog">Отмена</button>${locked ? "" : '<button type="submit" class="btn primary" data-testid="rt-task-save">Сохранить</button>'}</div></div>
    </form>`);
  }
  function assignDialog(s, r, stId, workId) {
    const st = r.stages.find((x) => x.id === stId) || currentStage(r);
    const works = st.works.map(workById);
    config.openDialog("Поручить", `<form class="stack rt-dialog" data-rt-form="assign:${st.id}">
      <div class="rt-form"><label class="field">Этап<select name="stage" disabled><option>${stageById(st.id).name}</option></select></label>
      <label class="field">Что поручаете<select name="work">${works.map((w) => `<option value="${w.id}" ${w.id === workId ? "selected" : ""}>${esc(w.name)}</option>`).join("")}<option value="*">Весь этап</option></select></label></div>
      <fieldset class="rt-choice"><legend>Кому</legend>
        <label class="rt-radio is-on"><input type="radio" name="to" value="team" checked><span><strong>Из моей команды и партнёров RemCard</strong><small><select name="who" aria-label="Исполнитель">${[...r.team.map((m) => m.name), "Найти партнёра в RemCard…"].map((n) => `<option>${esc(n)}</option>`).join("")}</select></small></span></label>
        <label class="rt-radio"><input type="radio" name="to" value="link"><span><strong>По ссылке, без регистрации</strong><small>Мастер откроет ссылку и увидит задачу. <input name="linkname" placeholder="Имя мастера" aria-label="Имя мастера"></small></span></label>
      </fieldset>
      <div class="rt-form"><label class="field">Срок<input type="date" name="due"></label>
      ${leads(r) && r.scope === "whole" ? `<label class="field">Сумма в фонд оплаты, ₽<input name="sum" inputmode="numeric" placeholder="Можно внести позже"><small>Сумму видит только этот исполнитель. Заказчик её не видит.</small></label>` : ""}</div>
      <p class="notice rt-note">${ic("lock")}<span>Исполнитель увидит только эту часть маршрута, адрес объекта и заказчика. Если здесь уже был ответственный, он перестанет видеть этап.</span></p>
      <div class="rt-dialog-foot"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="rt-assign-save">Поручить</button></div>
    </form>`);
  }
  function shareDialog(r) {
    const url = `https://remcard.ru/route/${r.id.toUpperCase()}-DEMO`;
    config.openDialog("Ссылка для заказчика", `<div class="stack rt-dialog"><p class="small">Заказчик откроет ссылку и увидит маршрут у себя на remcard.ru в разделе «Мой ремонт»: этапы, смету и всё, что вы отметили «Показать заказчику».</p>
      <label class="field">Ссылка<input readonly value="${esc(url)}" id="rt-share-url"></label>
      <div class="row">${btn(`${ic("copy")} Скопировать ссылку`, "share-copy", "primary")}${btn(`${ic("send")} Отправить в Telegram или MAX`, "demo:Ссылка уйдёт заказчику через бота RemCard.")}</div>
      <small>Приглашение и копирование работают так же, как ссылки-приглашения в разделе «Партнёры»: это один общий компонент.</small></div>`);
  }
  function submitDialog(r, st) {
    const left = st.tasks.filter((t) => !t.done).length, shown = st.photos.filter((p) => p.show).length;
    const to = r.lead === ME ? "заказчику" : "прорабу";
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

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-rt-action]");
    if (!el || !active()) return;
    const [name, a, b, c] = el.dataset.rtAction.split(":");
    const rest = el.dataset.rtAction.slice(name.length + 1);
    const s = cur(), r = routeOf(s);
    switch (name) {
      case "top": s.top = a; s.view = "list"; return rerender(true);
      case "filter": s.filter = a; return rerender();
      case "list": s.view = "list"; s.wizard = null; return rerender(true);
      case "new": s.top = "routes"; s.view = "new"; s.wizard = newWizard(); return rerender(true);
      case "open": s.view = "route"; s.routeId = a; s.tab = "overview"; return rerender(true);
      case "route": s.view = "route"; return rerender(true);
      case "route-calcs": s.view = "route"; s.tab = "calcs"; return rerender(true);
      case "tab": s.view = "route"; s.tab = a; return rerender();
      case "stage": s.view = "stage"; s.stageId = a; s.stageTab = b || "tasks"; return rerender(true);
      case "stage-tab": s.stageTab = a; return rerender();
      case "calc": s.view = "calc"; s.calcId = a; return rerender(true);
      case "goto": s.top = "routes"; s.routeId = a; s.view = "stage"; s.stageId = b; s.stageTab = "tasks"; return rerender(true);
      case "home-open": s.top = "routes"; s.view = "list"; return config.go();
      case "home-new": s.top = "routes"; s.view = "new"; s.wizard = { ...newWizard(), client: DEMO_CLIENTS.some((x) => x.name === rest) ? rest : DEMO_CLIENTS[0].name }; return config.go();
      case "home-go": { s.top = "routes"; s.routeId = a; s.view = "route"; s.tab = "overview"; const [n2, x, y] = [b, c, el.dataset.rtAction.split(":")[4]];
        if (n2 === "stage") { s.view = "stage"; s.stageId = x; s.stageTab = y || "tasks"; } else if (n2 === "calc") { s.view = "calc"; s.calcId = x; } else if (n2 === "tab") s.tab = x; else if (n2 === "calc-add") s.tab = "calcs";
        return config.go(); }
      case "demo": return say(rest);
      case "wiz-cust": s.wizard.custMode = a; return rerender();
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
        else if (a === "furn") { i.furniture = b; adv = true; }
        else if (a === "appl") { i.appliance = b; adv = true; }
        w.auto = adv; rerender();
        if (adv) { const qid = wqCur(w).id; wqTimer = setTimeout(() => { if (cur().wizard !== w || w.step !== 1 || wqCur(w).id !== qid) return; wqNext(w); }, 220); }
        return; }
      case "wq-prev": { const w = s.wizard; clearTimeout(wqTimer); w.auto = false; if (w.q > 0) w.q -= 1; return rerender(true); }
      case "step-toggle": e.preventDefault(); s.stepOpen = { ...(s.stepOpen || {}), [a]: b === "1" }; return rerender();
      case "task-edit": return taskDialog(s, a, b, c);
      case "task-del": { const st2 = s.routes.find((x) => x.id === a)?.stages.find((x) => x.id === b); if (st2) st2.tasks = st2.tasks.filter((x) => x.id !== c); config.closeDialog(); rerender(); return say("Задача удалена."); }
      case "wq-next": return wqNext(s.wizard);
      case "wq-skip": { const w = s.wizard, q = wqCur(w); if (q.id === "style") w.obj.style = null; if (q.id === "options") { w.obj.options = []; (w.obj.custom || []).forEach((x) => { x.on = false; }); } if (q.id === "furn") w.obj.furniture = "none"; if (q.id === "appl") w.obj.appliance = "none"; return wqNext(w); }
      case "wq-skip-all": { const w = s.wizard; clearTimeout(wqTimer); w.auto = false; w.step = 2; return rerender(true); }
      case "wiz-edit": { const w = s.wizard; w.step = 1; w.q = 0; w.error = ""; return rerender(true); }
      case "wiz-prev": { const w = s.wizard; w.step -= 1; w.error = ""; if (w.step === 1) w.q = wqVisible(w).length - 1; return rerender(true); }
      case "wiz-next": { const w = s.wizard; w.error = "";
        if (w.step === 3 && !w.works.size) w.error = "Отметьте хотя бы одну работу, за которую отвечаете.";
        else w.step += 1;
        return rerender(true); }
      case "est-own": r.estimate.own = a === "on" ? {} : null; rerender(); return say(a === "on" ? "Свой расчёт: поправьте суммы по этапам. Расчёт калькулятора сохранён." : "Возвращён расчёт калькулятора.");
      case "est-open": e.preventDefault(); r.estimate.open = !r.estimate.open; return rerender();
      case "wiz-create": { const w = s.wizard; w.error = "";
        if (w.custMode === "new" && !w.members.some((m) => m.name.trim()) && !(w.custKind === "org" && w.org.trim())) { w.error = "Укажите имя заказчика или выберите «Добавлю позже»."; return rerender(); }
        const made = createRoute(s); rerender(true); return say(`Маршрут «${made.name}» создан. ${made.customer ? "Отправьте заказчику ссылку и сделайте первый расчёт." : "Сделайте первый расчёт."}`); }
      case "share": return shareDialog(r);
      case "share-copy": { const v = document.getElementById("rt-share-url")?.value || ""; try { navigator.clipboard?.writeText(v); } catch {} return say("Ссылка скопирована."); }
      case "assign": return assignDialog(s, r, a || s.stageId, b);
      case "reassign": { const m = r.team[+a]; const st = currentStage(r); return m ? assignDialog(s, r, st.id) : null; }
      case "stage-start": { const st = stageOf(s, r); st.status = "active"; if (r.state !== "active") r.state = "active"; rerender(); return say("Этап начат. Заказчик видит, что работы идут."); }
      case "stage-submit": return submitDialog(r, stageOf(s, r));
      case "stage-recall": stageOf(s, r).status = "active"; rerender(); return say("Этап возвращён в работу.");
      case "photo-add": { addPhoto(stageOf(s, r), a, b); rerender(); return say("Фото добавлено (в прототипе — без загрузки файла). Включите «Заказчику», чтобы показать его."); }
      case "timer-start": { const st = stageOf(s, r), tm = (NAVD().timerConfigs || []).find((x) => x.taskId === a); if (!tm) return null; st.timers = { ...(st.timers || {}), [a]: Date.now() }; rerender(); return say(`Таймер запущен: ${tm.title}, до ${dm(Date.now() + tm.durationHours * 3600e3)}. Заказчик видит паузу в своём маршруте.`); }
      case "timer-stop": { const st = stageOf(s, r); const next = { ...(st.timers || {}) }; delete next[a]; st.timers = next; rerender(); return say("Таймер сброшен."); }
      case "memo-toggle": e.preventDefault(); s.memoOpen = a === "1"; return rerender();
      case "buy-memo": { const st = stageOf(s, r), m = navMats(st).find((x) => x.id === a); if (!m || st.buy.own.some((o) => o.nav === a)) return null; st.buy.own.push({ id: id("b"), name: m.name, unit: m.unit, qty: "", nav: m.id }); rerender(); return say("Добавлено в список покупок. Укажите количество."); }
      case "buy-del": { const st = stageOf(s, r); st.buy.own = st.buy.own.filter((o) => o.id !== a); delete st.buy.done[a]; return rerender(); }
      case "calc-add": if (s.view !== "route") { s.view = "route"; s.tab = "calcs"; rerender(true); } return config.openDialog("Добавить расчёт", calcAddDialog(routeOf(cur())));
      case "calc-new": { const made = mkCalc({ calc: a, inputs: { area: workArea(r), rooms: r.obj?.scope === "room" ? 1 : r.obj?.rooms || 2, level: "std" } }); if (!r.stages.some((x) => x.id === made.stage)) made.stage = r.stages[0].id; r.calcs.push(made); s.view = "calc"; s.calcId = made.id; config.closeDialog(); return rerender(true); }
      case "calc-manual": { const made = mkCalc({ title: workById(b).name, work: b, stage: a, source: "manual", lines: [] }); r.calcs.push(made); s.view = "calc"; s.calcId = made.id; config.closeDialog(); return rerender(true); }
      case "calc-mode": { const cc = calcOf(s, r); cc.source = a; return rerender(); }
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
      case "task-filter": s.taskFilter = a; return rerender();
      default: return null;
    }
  });

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (!active() || !t.closest?.('[data-testid="routes-section"], .rt-dialog')) return;
    const s = cur(), r = routeOf(s), w = s.wizard;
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
    if (t.dataset.rtBuy) { const st = stageOf(s, r); if (t.checked) st.buy.done[t.dataset.rtBuy] = true; else delete st.buy.done[t.dataset.rtBuy]; return rerender(); }
    if (t.dataset.rtBuyQty) { const o = stageOf(s, r).buy.own.find((x) => x.id === t.dataset.rtBuyQty); if (o) o.qty = t.value.trim(); return; }
    if (t.dataset.rtTask) { const st = stageOf(s, r); st.tasks.find((x) => x.id === t.dataset.rtTask).done = t.checked; return rerender(); }
    if (t.dataset.rtTaskGlobal) { const [rid, sid, tid] = t.dataset.rtTaskGlobal.split(":"); s.routes.find((x) => x.id === rid).stages.find((x) => x.id === sid).tasks.find((x) => x.id === tid).done = t.checked; return rerender(); }
    if (t.dataset.rtFund) { const [sid, fid, key] = t.dataset.rtFund.split(":"); r.stages.find((x) => x.id === sid).fund.find((x) => x.id === fid)[key] = Math.max(0, +String(t.value).replace(/\s/g, "").replace(",", ".") || 0); return rerender(); }
    if (t.dataset.rtEst) { r.estimate.own = { ...(r.estimate.own || {}), [t.dataset.rtEst]: Math.max(0, +String(t.value).replace(/\s/g, "").replace(",", ".") || 0) }; return rerender(); }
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
  document.addEventListener("input", (e) => {
    const t = e.target, s = active() ? cur() : null, w = s?.wizard;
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
    if (t.dataset.rtCustom) { const d = w.obj.customDraft || (w.obj.customDraft = { label: "", sum: "", err: "" }); d[t.dataset.rtCustom] = t.value; if (d.err) { d.err = ""; const err = t.closest(".rt-custom")?.querySelector(".field-error"); if (err) err.hidden = true; } }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !active()) return;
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
    if (kind === "task") { if (!d.title?.trim()) return; st.tasks.push({ ...task(d.title.trim(), d.who || ME, 0), ...(d.step ? { step: d.step } : {}) }); if (d.step) s.stepOpen = { ...(s.stepOpen || {}), [d.step]: true }; return rerender(); }
    if (kind.startsWith("task-meta:")) {
      const [, rid, sid, tid] = kind.split(":"), t = s.routes.find((x) => x.id === rid)?.stages.find((x) => x.id === sid)?.tasks.find((x) => x.id === tid);
      if (!t) return config.closeDialog();
      if (d.title !== undefined && d.title.trim()) t.title = d.title.trim();
      t.date = d.date || ""; if (t.date) t.due = "";
      t.sum = Math.round(n(d.sum)); t.note = (d.note || "").trim(); if (d.who) t.who = d.who;
      config.closeDialog(); rerender(); return say("План по задаче сохранён.");
    }
    if (kind === "photo") { addPhoto(st, d.step || "", d.cat || "process"); rerender(); return say("Фото добавлено (в прототипе — без загрузки файла). Включите «Заказчику», чтобы показать его."); }
    if (kind === "buy") { if (!d.name?.trim()) return say("Укажите, что нужно купить."); st.buy.own.push({ id: id("b"), name: d.name.trim(), unit: "", qty: (d.qty || "").trim() }); return rerender(); }
    if (kind === "expense") { if (!d.title?.trim() || !n(d.sum)) return say("Укажите, что купили, и сумму."); st.expenses.push({ id: id("e"), title: d.title.trim(), sum: n(d.sum), who: ME, date: today, show: false, bill: false }); return rerender(); }
    if (kind === "extra") { if (!d.title?.trim() || !n(d.sum)) return say("Опишите работу и укажите сумму."); st.extras.push({ id: id("x"), title: d.title.trim(), sum: n(d.sum), status: "sent" }); rerender(); return say("Предложение отправлено заказчику."); }
    if (kind === "fund") { if (!d.work?.trim()) return say("Укажите тип работ."); st.fund.push({ id: id("f"), work: d.work.trim(), who: d.who, sum: n(d.sum), paid: 0 }); return rerender(); }
    if (kind === "rate") { if (!d.name?.trim() || !n(d.price)) return say("Укажите работу и цену."); s.rates.push({ id: id("q"), name: d.name.trim(), unit: d.unit?.trim() || "шт", price: n(d.price), work: "" }); return rerender(); }
    if (kind.startsWith("line:")) { const c = calcOf(s, r); if (!d.name?.trim()) return say("Укажите название строки."); const line = { k: kind.split(":")[1], name: d.name.trim(), unit: d.unit?.trim() || "шт", qty: n(d.qty) || 1, price: n(d.price) }; (c.source === "manual" ? c.lines : c.extra).push(line); return rerender(); }
    if (kind === "submit") { st.status = "review"; config.closeDialog(); rerender(); return say(r.lead === ME ? "Этап отправлен заказчику на приёмку." : `Этап сдан ${leadDat(r)}.`); }
    if (kind.startsWith("assign:")) {
      const target = r.stages.find((x) => x.id === kind.split(":")[1]);
      const who = d.to === "link" ? (d.linkname?.trim() || "Мастер по ссылке") : d.who;
      if (/Найти партнёра/.test(who)) { config.closeDialog(); return say("Откроется поиск партнёров RemCard — тот же, что в разделе «Партнёры»."); }
      const worksTo = d.work === "*" ? target.works : [d.work];
      worksTo.forEach((wk) => { target.resp[wk] = who; });
      target.tasks.forEach((t) => { if (!t.done && t.step && worksTo.includes(stepWork(t.step))) { t.who = who; if (d.due && !t.date) t.date = d.due; } });
      const part = `${stageById(target.id).name} · ${d.work === "*" ? "весь этап" : workById(d.work).name}`;
      const m = r.team.find((x) => x.name === who);
      if (m) { if (!m.part.includes(part)) m.part = `${m.part}; ${part}`; } else r.team.push({ name: who, role: "Мастер", part, access: d.to === "link" ? "По ссылке, без регистрации" : "Приглашение отправлено" });
      if (n(d.sum)) target.fund.push({ id: id("f"), work: d.work === "*" ? stageById(target.id).name : workById(d.work).name, who, sum: n(d.sum), paid: 0 });
      config.closeDialog(); rerender();
      return say(`Поручено: ${who}. Исполнитель видит только эту часть маршрута.`);
    }
  });
}
