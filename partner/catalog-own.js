/* Каталог без 1С: партнёр добавляет товары вручную или загружает файлом (прототип, данные демонстрационные).
   Поля «цвет» и «покрытие» нужны калькулятору дверей: по ним погонаж подбирается к двери, так же как позиции из 1С. */
const KINDS = ["Дверь межкомнатная", "Дверь входная", "Коробка", "Наличник", "Добор 100 мм", "Добор 150 мм", "Добор 200 мм", "Стыковочная планка", "Фурнитура", "Другой товар"];
const SAMPLE = [
  { kind: "Коробка", name: "Коробка МДФ телескоп белая ПЭТ 2070", price: 420, color: "белый", coat: "ПЭТ" },
  { kind: "Наличник", name: "Наличник прямой белый ПЭТ 80×2185", price: 580, color: "белый", coat: "ПЭТ" },
  { kind: "Добор 150 мм", name: "Добор 150 мм белый ПЭТ 2070", price: 610, color: "белый", coat: "ПЭТ" },
  { kind: "Добор 200 мм", name: "Добор 200 мм белый ПЭТ 2070", price: null, color: "белый", coat: "ПЭТ" },
];
const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const money = (v) => v == null ? "нет цены" : `${v.toLocaleString("ru-RU")} ₽`;
const list = (rows) => `<ul class="pc-own-list">${rows.map((r) => `<li><span><b>${esc(r.name)}</b><small>${esc([r.kind, r.color, r.coat].filter(Boolean).join(" · "))}</small></span><span class="pc-own-price">${money(r.price)}</span></li>`).join("")}</ul>`;

export function ownButtons(icon) {
  return `<button type="button" class="btn" data-pc-action="own-file" data-testid="pc-own-file">${icon("upload")} Загрузить из файла</button><button type="button" class="btn" data-pc-action="own-manual" data-testid="pc-own-manual">${icon("plus")} Добавить вручную</button>`;
}

/* Открытая форма или файл занимают весь раздел: новый экран открывается сверху. */
export function renderOwnAdd(s) {
  const back = `<button type="button" class="linkbtn" data-pc-action="own-close">Назад</button>`;
  if (s.add === "manual") {
    return `<div class="stack pc-section" data-testid="product-catalog-section"><section class="panel pc-own">${back}<h2>Новый товар</h2>
      <label class="field">Что это<select data-own="kind">${KINDS.map((k) => `<option>${k}</option>`).join("")}</select></label>
      <label class="field">Название<input data-own="name" type="text" autocomplete="off"></label>
      <label class="field">Цена, ₽<input data-own="price" type="number" inputmode="numeric" min="1"></label>
      <label class="field">Цвет<input data-own="color" type="text" autocomplete="off" placeholder="белый"></label>
      <label class="field">Покрытие<input data-own="coat" type="text" autocomplete="off" placeholder="ПЭТ, эмаль, ПВХ"></label>
      <p class="pc-own-error" data-own-error hidden>Заполните название и цену.</p>
      <button type="button" class="btn primary" data-pc-action="own-save">Добавить в каталог</button></section></div>`;
  }
  const rows = s.filePreview;
  const ready = rows ? rows.filter((r) => r.price != null) : [];
  return `<div class="stack pc-section" data-testid="product-catalog-section"><section class="panel pc-own">${back}<h2>Загрузить из файла</h2>
    <p class="muted">Таблица Excel: что это, название, цена, цвет, покрытие.</p>
    <div class="row"><button type="button" class="btn" data-pc-action="own-template">Скачать шаблон</button><button type="button" class="btn ${rows ? "" : "primary"}" data-pc-action="own-pick">Выбрать файл</button></div>
    ${rows ? `${list(rows)}<p class="muted">Не добавятся: ${rows.length - ready.length}.</p><button type="button" class="btn primary" data-pc-action="own-import">Добавить ${ready.length} позиции</button>` : ""}</section></div>`;
}

/* Добавленные товары в виде позиций каталога: фото нет, поэтому на сайт они не выходят, пока партнёр его не добавит. */
const cache = new WeakMap();
export function ownProducts(rows) {
  return (rows || []).map((r, i) => {
    if (!cache.has(r)) cache.set(r, { id: `own${i + 1}`, cat: r.kind.startsWith("Дверь") ? "doors" : "hardware", name: r.name, variant: r.color || "", price: r.price, unit: "шт", imgs: [], colors: r.color ? [r.color] : [], specs: r.coat ? { Покрытие: r.coat } : {}, avail: "in" });
    return cache.get(r);
  });
}

export function handleOwnAction({ s, config, rerender }, kind) {
  if (!kind.startsWith("own-")) return false;
  const top = () => { rerender(); document.querySelector('[data-testid="product-catalog-section"]')?.scrollIntoView(); };
  s.own = s.own || [];
  if (kind === "own-manual" || kind === "own-file") { s.add = kind.slice(4); s.filePreview = null; top(); }
  if (kind === "own-close") { s.add = ""; top(); }
  if (kind === "own-save") {
    const val = (k) => document.querySelector(`[data-own="${k}"]`).value.trim();
    const price = Number(val("price"));
    if (!val("name") || !(price > 0)) { document.querySelector("[data-own-error]").hidden = false; return true; }
    s.own.push({ kind: val("kind"), name: val("name"), price, color: val("color"), coat: val("coat") });
    s.add = ""; top(); config.notify("Товар добавлен (демо).");
  }
  if (kind === "own-template") config.notify("Демо: шаблон скачивается в готовом продукте.");
  if (kind === "own-pick") { s.filePreview = SAMPLE; rerender(); }
  if (kind === "own-import") {
    const rows = s.filePreview.filter((r) => r.price != null);
    s.own.push(...rows); s.add = ""; s.filePreview = null; top(); config.notify(`Добавлено позиций: ${rows.length} (демо).`);
  }
  return true;
}
