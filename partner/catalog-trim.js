/* Погонаж к дверям (прототип, данные демонстрационные; названия и цены взяты из выгрузки 1С).
   Калькулятор дверей берёт погонаж только из комплекта, привязанного к двери.
   Если в выгрузке 1С у двери заполнено свойство «Комплектующие», комплект берётся оттуда и подтверждать нечего;
   исправления делают в 1С. Остальным дверям (другой учёт, файл, ручной ввод) работает подбор с подтверждением. */
const DOORS = [
  { id: "dek-w", name: "Деканто", color: "Белый ЭВО ПЭТ" },
  { id: "era-w", name: "Эра", color: "Белый ЭВО ПЭТ" },
  { id: "oli-w", name: "Олимп", color: "Белый ЭВО ПЭТ" },
  { id: "529-w", name: "529", color: "Белый ЭВО ПЭТ" },
  { id: "dek-g", name: "Деканто", color: "Серый ЭВО ПЭТ" },
  { id: "par-g", name: "Парма-2", color: "Грейдж" },
  { id: "san-c", name: "Санремо", color: "Крем" },
  { id: "bla-s", name: "Бланко 13", color: "Снежно-белый" },
];
const moulding = (c, extra) => [
  [`Добор ${c} 100*10*2070 МДФ телескоп`, 730], [`Добор ${c} 150*10*2070 МДФ телескоп`, 980], [`Добор ${c} 200*10*2070 МДФ телескоп`, 1350], [`Добор ${c} 250*10*2070 МДФ телескоп`, 1800],
  [`Короб дверной ${c} 32*70*2100 МДФ телескоп`, 1100], [`Наличник прямой ${c} 10*80*2185 МДФ телескоп`, 610], ...extra];
const WHITE = "белый ЭВО ПЭТ", BAR = [`Притворная планка ${WHITE} 30*8*2070`, 550], PLINTH = [`Плинтус плоский МДФ ${WHITE} 80*10*2070`, 1040];
/* Двери, у которых комплект пришёл из 1С: id двери → позиции свойства «Комплектующие». */
const ONEC = {
  "dek-w": moulding(WHITE, [PLINTH, BAR]),
  "era-w": moulding(WHITE, []),
  "oli-w": moulding(WHITE, [BAR]),
  "529-w": moulding(WHITE, []),
  "dek-g": [["Добор 100 МДФ Серый ЭВО ПЭТ телескоп", 730], ["Добор 150 МДФ Серый ЭВО ПЭТ телескоп", 980], ["Добор 200 МДФ Серый ЭВО ПЭТ телескоп", 1350], ["Добор 250 МДФ Серый ЭВО ПЭТ телескоп", 1800],
    ["Короб дверной Серый ЭВО ПЭТ с упл телескоп", 1100], ["Наличник прямой Серый ЭВО ПЭТ телескоп", 610], ["Плинтус плоский МДФ серый ЭВО ПЭТ 80*10*2070", 1040], ["Притворная планка серый ЭВО ПЭТ", 550]],
};
/* Итог проверки выгрузки: цифры настоящего файла. */
const FILE = { positions: 4781, folders: 1167, doors: 1006, linked: 1001, lost: 244, named: 1001 };
const KITS = [
  { id: "k3", title: "Грейдж ТЕЛЕСКОП (45)", from: "1С", path: "Погонаж › Экошпон › Грейдж",
    items: ["Короб", "Наличник", "Добор 100"], doors: ["par-g"], why: "Модели в названии нет. Совпали цвет и код (45)" },
  { id: "k4", title: "Комплект крем", from: "файл", path: "Загружено из файла",
    items: ["Короб", "Наличник", "Добор 150"], doors: ["san-c"], why: "Совпал только цвет" },
];
const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const doorName = (id) => { const d = DOORS.find((x) => x.id === id); return `${d.name}, ${d.color.toLowerCase()}`; };
const n = (v) => Number(v).toLocaleString("ru-RU");
const state = (s) => (s.trim = s.trim || { open: "", links: Object.fromEntries(KITS.map((k) => [k.id, { doors: [...k.doors], ok: !!k.auto, by: k.auto ? "auto" : "" }])) });
const status = (l) => (!l.ok ? ["Проверьте", "accent"] : !l.doors.length ? ["Без дверей", ""] : l.by === "auto" ? ["Найдено точно", "good"] : ["Подтверждено вами", "good"]);
const pill = (l) => { const [t, tone] = status(l); return `<span class="pill ${tone}">${t}</span>`; };

function renderKit(t, icon) {
  const k = KITS.find((x) => x.id === t.open), l = t.links[k.id];
  const order = DOORS.filter((d) => !ONEC[d.id]).sort((a, b) => l.doors.includes(b.id) - l.doors.includes(a.id));
  return `<section class="panel pc-own" data-testid="pc-trim-kit">
    <button type="button" class="linkbtn pc-back" data-pc-action="trim-close">${icon("arrow-left")} Ко всем комплектам</button>
    <h2>${esc(k.title)}</h2>
    <p class="muted">${esc(k.path)}</p>
    <p>${k.items.map(esc).join(" · ")}</p>
    <h3>К каким дверям подходит</h3>
    <p class="muted">${esc(k.why)}.</p>
    <div class="pc-trim-doors">${order.map((d) => `<label><input type="checkbox" data-trim-door="${d.id}" ${l.doors.includes(d.id) ? "checked" : ""}><span>${esc(d.name)}<small>${esc(d.color)}</small></span></label>`).join("")}</div>
    <button type="button" class="btn primary" data-pc-action="trim-save" data-testid="pc-trim-save">Подтвердить</button>
  </section>`;
}

function renderOnecDoor(id, icon) {
  return `<section class="panel pc-own" data-testid="pc-trim-onec-door">
    <button type="button" class="linkbtn pc-back" data-pc-action="trim-close">${icon("arrow-left")} Назад к погонажу</button>
    <h2>${esc(doorName(id))}</h2>
    <p><span class="pill good">Из 1С</span></p>
    <ul class="pc-trim-items">${ONEC[id].map(([name, price]) => `<li><span>${esc(name)}</span><b>${n(price)} ₽</b></li>`).join("")}</ul>
    <p class="muted">Состав берётся из 1С. Чтобы изменить, поправьте «Комплектующие» в 1С и загрузите выгрузку.</p>
  </section>`;
}
function renderOnec(icon) {
  const ids = Object.keys(ONEC);
  return `<section class="panel pc-own pc-trim" data-testid="pc-trim-onec">
    <h2>Погонаж из 1С</h2>
    <p class="muted">Комплект записан в 1С у ${n(FILE.linked)} из ${n(FILE.doors)} дверей. Подтверждать не нужно.</p>
    <details><summary>Посмотреть по дверям</summary><ul class="pc-trim-list">${ids.map((id) => `<li><button type="button" data-pc-action="trim-door:${id}" data-testid="pc-trim-door-${id}"><span><b>${esc(doorName(id))}</b><small>${ONEC[id].length} позиций</small></span><span class="pill good">Из 1С</span></button></li>`).join("")}</ul><p class="muted">В прототипе показаны ${ids.length} дверей.</p></details>
  </section>`;
}
export function renderTrimTab(s, icon) {
  const t = state(s);
  if (t.door) return renderOnecDoor(t.door, icon);
  if (t.open) return renderKit(t, icon);
  const wait = KITS.filter((k) => !t.links[k.id].ok);
  const linked = new Set(KITS.filter((k) => t.links[k.id].ok).flatMap((k) => t.links[k.id].doors));
  const manual = DOORS.filter((d) => !ONEC[d.id]);
  const free = manual.filter((d) => !linked.has(d.id));
  const rows = [...wait, ...KITS.filter((k) => t.links[k.id].ok)].map((k) => {
    const l = t.links[k.id];
    return `<li><button type="button" data-pc-action="trim-open:${k.id}" data-testid="pc-trim-${k.id}">
      <span><b>${esc(k.title)}</b><small>${esc(k.from)} · ${k.items.length} ${k.items.length < 5 ? "позиции" : "позиций"}</small><small>${l.doors.length ? esc(l.doors.map(doorName).join("; ")) : "Двери не выбраны"}</small></span>${pill(l)}</button></li>`;
  }).join("");
  return `${renderOnec(icon)}<section class="panel pc-own pc-trim" data-testid="pc-trim">
    <h2>Двери без комплекта в 1С</h2>
    <p class="muted">${wait.length ? `Проверьте комплекты: ${wait.length}.` : "Все комплекты проверены."} Дверей без погонажа: ${free.length}.</p>
    <ul class="pc-trim-list">${rows}</ul>
    ${free.length ? `<details><summary>Двери без погонажа · ${free.length}</summary><p>${esc(free.map((d) => doorName(d.id)).join("; "))}</p><p class="muted">В расчёте погонаж для них выбирают вручную.</p></details>` : ""}
  </section>`;
}

/* Загрузка выгрузки 1С файлами: вкладка «Обмен с 1С». */
export function renderUpload(s, icon) {
  const step = s.upload || "";
  const head = `<h3>Загрузить выгрузку из 1С</h3>`;
  if (step === "check") {
    const rows = [["Товаров", n(FILE.positions)], ["Папок с названиями", n(FILE.folders)], ["Межкомнатных дверей", n(FILE.doors)], ["Из них с погонажем из 1С", n(FILE.linked)], ["Названия дверей из «Названия для сайта»", n(FILE.named)]];
    return `<section class="panel stack" data-testid="pc-upload">${head}
      <p class="muted">Файл проверен. Каталог пока не изменён.</p>
      <ul class="pc-trim-items">${rows.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join("")}</ul>
      <p class="notice accent">${icon("circle-alert")}<span>${n(FILE.lost)} связи с погонажем ведут на товары, которых нет в выгрузке. Эти позиции в комплекты не попадут.</span></p>
      <div class="row"><button type="button" class="btn primary" data-pc-action="trim-up-apply" data-testid="pc-upload-apply">Загрузить в каталог</button><button type="button" class="btn" data-pc-action="trim-up-cancel">Отмена</button></div></section>`;
  }
  return `<section class="panel stack" data-testid="pc-upload">${head}
    <p class="muted">Архив или четыре файла: products, products_group, price, stock. Фото в этой выгрузке не передаются.</p>
    <div class="row"><button type="button" class="btn" data-pc-action="trim-up-pick" data-testid="pc-upload-pick">${icon("upload")} Выбрать файлы</button></div></section>`;
}

export function handleTrimAction({ s, config, rerender }, kind, id) {
  if (!kind.startsWith("trim-")) return false;
  const t = state(s);
  const top = () => { rerender(); document.querySelector('[data-testid="product-catalog-section"]')?.scrollIntoView(); };
  if (kind === "trim-open") { t.open = id; top(); }
  if (kind === "trim-door") { t.door = id; top(); }
  if (kind === "trim-close") { t.open = ""; t.door = ""; top(); }
  if (kind === "trim-up-pick") { s.upload = "check"; rerender(); }
  if (kind === "trim-up-cancel") { s.upload = ""; rerender(); }
  if (kind === "trim-up-apply") {
    s.upload = "";
    s.log.unshift({ kind: "ok", title: "Выгрузка загружена", when: "Только что", text: `Товаров: ${n(FILE.positions)}. Погонаж из 1С у ${n(FILE.linked)} дверей.` });
    rerender(); config.notify("Выгрузка загружена в каталог.");
  }
  if (kind === "trim-save") {
    const doors = [...document.querySelectorAll("[data-trim-door]:checked")].map((el) => el.dataset.trimDoor);
    t.links[t.open] = { doors, ok: true, by: "you" };
    t.open = ""; top(); config.notify("Сохранено. Следующий обмен эту привязку не изменит.");
  }
  return true;
}
