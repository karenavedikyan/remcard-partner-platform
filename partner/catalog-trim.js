/* Погонаж к дверям (прототип, данные демонстрационные).
   Калькулятор дверей берёт погонаж только из комплекта, привязанного к двери. Привязка хранится в RemCard
   и не зависит от того, как партнёр назвал папки: 1С, файл или ручной ввод дают лишь подсказки.
   «Найдено точно» — модель двери названа в папке или названии и совпал цвет; остальное подтверждает партнёр. */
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
const KITS = [
  { id: "k1", title: "БЕЛЫЙ ЭВО ПЭТ (529, Эра, Олимп, Деканто)", from: "1С", path: "Межкомнатные двери погонаж › Складской погонаж › Комфорт погонаж › ПЭТ › Белый ЭВО ПЭТ (529, Эра, Олимп, Деканто) › Стандарт",
    items: ["Короб", "Наличник", "Добор 100", "Добор 150", "Добор 200"], doors: ["529-w", "era-w", "oli-w", "dek-w"], why: "Модели названы в папке, цвет совпал", auto: true },
  { id: "k2", title: "СЕРЫЙ ЭВО ПЭТ (Деканто)", from: "1С", path: "Межкомнатные двери погонаж › Складской погонаж › Комфорт погонаж › ПЭТ › Серый ЭВО ПЭТ (Деканто) › Стандарт",
    items: ["Короб", "Наличник", "Добор 100", "Добор 150", "Добор 200"], doors: ["dek-g"], why: "Модель названа в папке, цвет совпал", auto: true },
  { id: "k3", title: "Грейдж ТЕЛЕСКОП (45)", from: "1С", path: "Погонаж › Экошпон › Грейдж",
    items: ["Короб", "Наличник", "Добор 100"], doors: ["par-g"], why: "Модели в названии нет. Совпали цвет и код (45)" },
  { id: "k4", title: "Комплект крем", from: "файл", path: "Загружено из файла",
    items: ["Короб", "Наличник", "Добор 150"], doors: ["san-c"], why: "Совпал только цвет" },
];
const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const doorName = (id) => { const d = DOORS.find((x) => x.id === id); return `${d.name}, ${d.color.toLowerCase()}`; };
const state = (s) => (s.trim = s.trim || { open: "", links: Object.fromEntries(KITS.map((k) => [k.id, { doors: [...k.doors], ok: !!k.auto, by: k.auto ? "auto" : "" }])) });
const status = (l) => (!l.ok ? ["Проверьте", "accent"] : !l.doors.length ? ["Без дверей", ""] : l.by === "auto" ? ["Найдено точно", "good"] : ["Подтверждено вами", "good"]);
const pill = (l) => { const [t, tone] = status(l); return `<span class="pill ${tone}">${t}</span>`; };

function renderKit(t, icon) {
  const k = KITS.find((x) => x.id === t.open), l = t.links[k.id];
  const order = [...DOORS].sort((a, b) => l.doors.includes(b.id) - l.doors.includes(a.id));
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

export function renderTrimTab(s, icon) {
  const t = state(s);
  if (t.open) return renderKit(t, icon);
  const wait = KITS.filter((k) => !t.links[k.id].ok);
  const linked = new Set(KITS.filter((k) => t.links[k.id].ok).flatMap((k) => t.links[k.id].doors));
  const free = DOORS.filter((d) => !linked.has(d.id));
  const rows = [...wait, ...KITS.filter((k) => t.links[k.id].ok)].map((k) => {
    const l = t.links[k.id];
    return `<li><button type="button" data-pc-action="trim-open:${k.id}" data-testid="pc-trim-${k.id}">
      <span><b>${esc(k.title)}</b><small>${esc(k.from)} · ${k.items.length} ${k.items.length < 5 ? "позиции" : "позиций"}</small><small>${l.doors.length ? esc(l.doors.map(doorName).join("; ")) : "Двери не выбраны"}</small></span>${pill(l)}</button></li>`;
  }).join("");
  return `<section class="panel pc-own pc-trim" data-testid="pc-trim">
    <h2>Погонаж к дверям</h2>
    <p class="muted">${wait.length ? `Проверьте комплекты: ${wait.length}.` : "Все комплекты проверены."} Дверей без погонажа: ${free.length}.</p>
    <ul class="pc-trim-list">${rows}</ul>
    ${free.length ? `<details><summary>Двери без погонажа · ${free.length}</summary><p>${esc(free.map((d) => doorName(d.id)).join("; "))}</p><p class="muted">В расчёте погонаж для них выбирают вручную.</p></details>` : ""}
  </section>`;
}

export function handleTrimAction({ s, config, rerender }, kind, id) {
  if (!kind.startsWith("trim-")) return false;
  const t = state(s);
  const top = () => { rerender(); document.querySelector('[data-testid="product-catalog-section"]')?.scrollIntoView(); };
  if (kind === "trim-open") { t.open = id; top(); }
  if (kind === "trim-close") { t.open = ""; top(); }
  if (kind === "trim-save") {
    const doors = [...document.querySelectorAll("[data-trim-door]:checked")].map((el) => el.dataset.trimDoor);
    t.links[t.open] = { doors, ok: true, by: "you" };
    t.open = ""; top(); config.notify("Сохранено. Следующий обмен эту привязку не изменит.");
  }
  return true;
}
