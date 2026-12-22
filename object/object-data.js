/* Страница объекта для заказчика (С-4, К-4): демонстрационные данные.
   Один источник для страницы объекта и для карточки заказа в кабинете (сводка «Согласовано N из M»).
   Набор design — дизайн-проект квартиры: помещения, чертежи, инженерия, комплектация, файлы.
   Набор docs — заказ с результатом-документом (проектное бюро, согласования): только файлы. */

const A = "assets/";
/* План помещения в метрах: w, h — размеры; door, win — [стена, от, до]; f — мебель [x, y, w, h, подпись]. */
const ROOMS = [
  { id: "living", name: "Кухня-гостиная", area: 26.4, note: "общая зона", sheets: "листы 6–14", cover: A + "living.webp", gallery: [A + "living.webp", A + "living2.webp"],
    plan: { w: 6, h: 4.4, door: ["l", 3, 3.9], win: ["b", 3.2, 5.4], floor: "Инженерная доска, дуб", wet: [[0.6, 0.4]],
      f: [[0.1, 0.1, 3.4, 0.6, "Кухня"], [1.2, 1.4, 1.8, 0.8, "Остров"], [3.5, 2.9, 2.2, 0.9, "Диван"], [4.3, 0.7, 1.2, 1.2, "Стол"], [5.75, 2.2, 0.15, 1.4, ""]] },
    draws: ["furn", "elec", "floor"],
    eng: ["heat", "water", "elec", "vent"], status: "wait", date: "19.12.2026" },
  { id: "bedroom", name: "Спальня", area: 14.2, note: "с гардеробной нишей", sheets: "листы 15–20", cover: A + "bedroom.webp", gallery: [A + "bedroom.webp"],
    plan: { w: 4.2, h: 3.4, door: ["b", 0.3, 1.2], win: ["r", 0.8, 2.6], floor: "Инженерная доска, дуб",
      f: [[1.2, 0.1, 1.8, 2.1, "Кровать"], [0.6, 0.1, 0.5, 0.45, ""], [3.1, 0.1, 0.5, 0.45, ""], [1.5, 2.75, 2.5, 0.55, "Шкаф"]] },
    draws: ["furn", "elec", "floor"],
    eng: ["heat", "elec", "vent"], status: "ok", date: "18.12.2026" },
  { id: "kids", name: "Детская", area: 11.6, note: "одно спальное место", sheets: "листы 21–26", cover: A + "kids.webp", gallery: [A + "kids.webp"],
    plan: { w: 3.6, h: 3.2, door: ["b", 2.4, 3.3], win: ["t", 1.4, 3], floor: "Инженерная доска, дуб",
      f: [[0.1, 0.1, 0.9, 2, "Кровать"], [1.5, 0.1, 1.4, 0.6, "Стол"], [0.1, 2.5, 2, 0.6, "Шкаф"]] },
    draws: ["furn", "elec", "floor"],
    eng: ["heat", "elec", "vent"], status: "note", date: "20.12.2026", remark: "Нужно второе спальное место: двухъярусная кровать или выкатная." },
  { id: "bath", name: "Санузел", area: 5.1, note: "душевая зона", sheets: "листы 27–33", cover: A + "bath.webp", gallery: [A + "bath.webp"],
    plan: { w: 2.6, h: 2, door: ["b", 1.2, 1.9], floor: "Керамогранит 60×120", wet: [[0.5, 0.6], [1.8, 0.3], [2.2, 1.5]],
      f: [[0.1, 0.1, 0.9, 1.2, "Душ"], [1.3, 0.1, 1.2, 0.5, "Тумба"], [1.95, 1.3, 0.55, 0.6, ""]] },
    draws: ["furn", "elec", "floor"],
    eng: ["water", "elec", "vent"], status: "wait", date: "19.12.2026" },
  { id: "hall", name: "Прихожая", area: 6.7, note: "входная зона", sheets: "листы 34–38", cover: A + "hall.webp", gallery: [A + "hall.webp"],
    plan: { w: 3.4, h: 2, door: ["b", 0.3, 1.3], floor: "Керамогранит 60×120",
      f: [[0.1, 0.1, 2.2, 0.6, "Шкаф"], [2.45, 0.1, 0.85, 0.45, "Банкетка"]] },
    draws: ["furn", "elec", "floor"],
    eng: ["elec"], status: "work" },
];

export const ENG = {
  heat: ["Отопление", "радиаторы и разводка"],
  water: ["Вода и канализация", "точки подключения"],
  elec: ["Электрика", "розетки, выводы, свет"],
  vent: ["Вентиляция и кондиционер", "приток, вытяжка, внутренний блок"],
};
export const SHEETS = { furn: ["План мебели", "расстановка и размеры"], elec: ["Электрика и свет", "розетки, выключатели, светильники"], floor: ["Полы", "покрытия и раскладка"] };

/* Комплектация: [раздел, помещение, позиция, количество, единица, цена для клиента (0 — на просчёте)]. */
const SECTIONS = [
  { id: "light", title: "Свет и электрика", status: "wait", date: "19.12.2026" },
  { id: "furn", title: "Мебель и техника", status: "ok", date: "18.12.2026" },
  { id: "finish", title: "Отделка и сантехника", status: "wait", date: "19.12.2026" },
  { id: "eng", title: "Инженерные системы", status: "work" },
];
const ITEMS = [
  ["light", "living", "Подвесной светильник над островом", 3, "шт", 12400], ["light", "living", "Трековая система, 3 м", 2, "компл.", 28600], ["light", "living", "Розетки и выключатели, серия графит", 24, "шт", 1450],
  ["light", "bedroom", "Подвес прикроватный", 2, "шт", 9800], ["light", "bedroom", "Светодиодная подсветка ниши", 6, "м", 2100],
  ["light", "kids", "Потолочный светильник", 2, "шт", 7600], ["light", "bath", "Зеркало с подсветкой, ø 80 см", 1, "шт", 21500], ["light", "bath", "Блок питания подсветки зеркала", 1, "шт", 0], ["light", "hall", "Встраиваемый светильник", 5, "шт", 3200],
  ["furn", "living", "Кухня с островом, фасады дуб", 1, "компл.", 684000], ["furn", "living", "Диван угловой", 1, "шт", 186000], ["furn", "living", "Стол обеденный и 4 стула", 1, "компл.", 124000], ["furn", "living", "Встроенная техника", 1, "компл.", 312000],
  ["furn", "bedroom", "Кровать с мягким изголовьем", 1, "шт", 98000], ["furn", "bedroom", "Шкаф встроенный", 1, "шт", 142000],
  ["furn", "kids", "Кровать детская", 1, "шт", 46000], ["furn", "kids", "Стол рабочий с полкой", 1, "шт", 38500], ["furn", "hall", "Шкаф в прихожую с банкеткой", 1, "шт", 126000],
  ["finish", "living", "Инженерная доска, дуб", 52, "м²", 6900], ["finish", "bath", "Керамогранит 60×120", 24, "м²", 4800], ["finish", "bath", "Душевая система с термостатом", 1, "компл.", 64000], ["finish", "bath", "Тумба с раковиной", 1, "шт", 78500], ["finish", "hall", "Керамогранит 60×120", 7, "м²", 4800],
  ["eng", "living", "Кондиционер, 3,5 кВт", 1, "шт", 96000], ["eng", "bedroom", "Кондиционер, 2,5 кВт", 1, "шт", 74000], ["eng", "bath", "Тёплый пол электрический", 4, "м²", 5200],
];

/* Файлы: [группа, название, пояснение, тип, помещение]. */
const FILES = [
  ["design", "Дизайн-проект: альбом целиком", "48 листов · обновлён 19.12.2026", "PDF"],
  ...ROOMS.map((r) => ["design", `${r.name}: листы помещения`, `${r.sheets} · ${r.status === "work" ? "готовится" : "обновлены 19.12.2026"}`, "PDF", r.id]),
  ["eng", "Отопление: рабочий проект", "8 листов · проектировщик-партнёр", "PDF"], ["eng", "Вода и канализация: рабочий проект", "10 листов · проектировщик-партнёр", "PDF"],
  ["eng", "Электрика: рабочий проект", "12 листов · проектировщик-партнёр", "PDF"], ["eng", "Вентиляция и кондиционирование", "9 листов · проектировщик-партнёр", "PDF"],
  ...SECTIONS.map((s, n) => ["spec", `Альбом ${n + 1}: ${s.title.toLowerCase()}`, "листы A4 с фото и ценами", "PDF"]),
  ["spec", "Сводная смета комплектации", "все позиции, количество и цены", "XLSX"],
];
export const FILE_GROUPS = { design: "Дизайн", eng: "Инженерия", spec: "Комплектация", docs: "Прочее" };

/* Набор «только документы»: результат заказа — документы, каждый согласуется отдельно. */
const DOCS = [
  { id: "d1", name: "Проект перепланировки", meta: "14 листов · обновлён 19.12.2026", status: "wait", date: "19.12.2026" },
  { id: "d2", name: "Техническое заключение", meta: "22 листа · обновлено 15.12.2026", status: "ok", date: "16.12.2026" },
  { id: "d3", name: "Заявление на согласование", meta: "готовится", status: "work" },
];

export const OBJ_SETS = {
  design: { id: "design", order: "Дизайн-проект квартиры 64 м²", title: "Квартира 64 м² · ЖК «Аврора»", addr: "Краснодар, ул. Тургенева, 14, кв. 9", updated: "21.12.2026", stage: 3,
    rooms: ROOMS, sections: SECTIONS, items: ITEMS.map(([s, room, name, qty, unit, price]) => ({ s, room, name, qty, unit, price })), files: FILES.map(([g, name, meta, type, room]) => ({ g, name, meta, type, room })), docs: [] },
  docs: { id: "docs", order: "Проект перепланировки", title: "Перепланировка · ул. Красная, 120, кв. 45", addr: "Краснодар, ул. Красная, 120, кв. 45", updated: "19.12.2026", stage: 2,
    rooms: [], sections: [], items: [], docs: DOCS,
    files: [] },
};
export const OBJ_PATH = ["Задание", "Договор", "Проект", "Сдача"];
export const ROOM_NAMES = ["Кухня-гостиная", "Спальня", "Детская", "Санузел", "Прихожая", "Кабинет"];
export const SECTION_NAMES = SECTIONS.map((s) => ({ id: s.id, title: s.title, status: "work" }));

/* Какой набор показать по названию заказа: дизайн, планировка, визуализация, комплектация, надзор — объект с помещениями. */
export const objSetFor = (title) => (/дизайн|(?<!пере)планиров|визуализ|комплектац|надзор|интерьер|декор|подбор/i.test(String(title || "")) ? "design" : "docs");

/* Документы заказа: задание, договор и акт сдачи согласуются тем же блоком, что помещения и разделы. */
const DEAL = { tz: ["Техническое задание", "состав работ и сроки"], deal: ["Договор", "предмет, сроки и оплата"], act: ["Акт сдачи", "перечень переданных материалов"] };
export const objDealDoc = (id, status = "work", date = "") => ({ id, name: DEAL[id][0], meta: status === "work" ? "готовится" : DEAL[id][1], status, date, deal: true });
const TODAY_DATA = "22.12.2026";
const clone = (x) => JSON.parse(JSON.stringify(x));

/* Объект заказа по шагу пути. Задание: только ТЗ. Договор: ТЗ согласовано, договор готовится или у заказчика.
   Проект: материалы набора (sent — всё уже у заказчика). Сдача: всё согласовано, акт. Закрыт: согласовано всё. */
export function objBuild({ title = "", addr = "", stage = 2, sent = false, closed = false, blank = false, set } = {}) {
  const kind = set || objSetFor(title), src = clone(OBJ_SETS[kind]), last = OBJ_PATH.length - 1;
  const d = { kind, order: title || src.order, title: title || src.title, addr: addr || src.addr, updated: src.updated, stage: closed ? OBJ_PATH.length : stage,
    rooms: [], sections: kind === "design" ? clone(SECTION_NAMES) : [], items: [], files: [], docs: [] };
  if (stage === 0 && !closed) { d.docs = [objDealDoc("tz", sent ? "wait" : "work", sent ? "18.12.2026" : "")]; return d; }
  d.docs = [objDealDoc("tz", "ok", "02.12.2026")];
  if (stage === 1 && !closed) { d.docs.push(objDealDoc("deal", sent ? "wait" : "work", sent ? "18.12.2026" : "")); return d; }
  d.docs.push(objDealDoc("deal", "ok", "04.12.2026"));
  /* Новый заказ: объект пустой, его наполняет исполнитель. */
  if (blank) { if (closed || stage >= last) d.docs.push(objDealDoc("act", closed ? "ok" : "work", closed ? TODAY_DATA : "")); return d; }
  /* Заказ с результатом-документом: главный документ называется как заказ; остальные — только у перепланировки. */
  if (kind === "docs" && title) { src.docs[0].name = title; if (!/переплан/i.test(title)) src.docs.length = 1; }
  const one = /гостин/i.test(title) ? "living" : "";
  d.rooms = src.rooms.filter((r) => !one || r.id === one); d.items = src.items.filter((x) => !one || x.room === one);
  d.sections = src.sections.filter((s) => !one || d.items.some((x) => x.s === s.id)); d.files = src.files.filter((f) => !one || !f.room || f.room === one); d.docs.push(...src.docs);
  const done = closed || stage >= last;
  [...d.rooms, ...d.sections, ...d.docs].forEach((x) => {
    if (done && x.status !== "ok") Object.assign(x, { status: "ok", date: "20.12.2026", remark: "" });
    else if (sent && x.status !== "ok") Object.assign(x, { status: "wait", date: "19.12.2026", remark: "" });
  });
  if (done) d.docs.push(objDealDoc("act", closed ? "ok" : sent ? "wait" : "work", closed ? "21.12.2026" : sent ? "21.12.2026" : ""));
  return d;
}

/* Что согласуется: помещения, разделы комплектации с позициями и документы. ready — есть что показать заказчику. */
export function objApprovables(d) {
  const filled = (r) => !!(r.gallery?.length || r.draws?.length || r.eng?.length || d.files.some((f) => f.room === r.id) || d.items.some((x) => x.room === r.id));
  const row = (key, name, what, o, ready) => ({ key, name, what, status: o.status, date: o.date, remark: o.remark, ready });
  return [...d.rooms.map((r) => row(`room:${r.id}`, r.name, "дизайн помещения", r, filled(r))),
    ...d.sections.filter((s) => d.items.some((x) => x.s === s.id)).map((s) => row(`spec:${s.id}`, s.title, "комплектация", s, true)),
    ...d.docs.map((x) => row(`doc:${x.id}`, x.name, "документ", x, true))];
}
export function objCount(list) {
  const n = (st) => list.filter((x) => x.status === st).length;
  return { total: list.length, ok: n("ok"), wait: n("wait"), note: n("note"), work: n("work"), ready: list.filter((x) => x.status === "work" && x.ready).length };
}
export function objSummaryText(c) {
  return [`Согласовано ${c.ok} из ${c.total}`, c.note ? `замечаний: ${c.note}` : "", c.wait ? `у заказчика: ${c.wait}` : "", c.work ? `не отправлено: ${c.work}` : ""].filter(Boolean).join(" · ");
}
