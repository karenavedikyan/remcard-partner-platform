/* RemCard — собственные фильтры продавца (п. 15, прототип): вкладка «Каталог → Фильтры» в кабинете партнёра.
   Продавец сам создаёт фильтры для своего каталога: название, тип (список значений, диапазон, да/нет) и значения у товаров.
   Клиент видит их на remcard.ru только когда выбрал этого продавца в фильтре «Продавец» общего каталога и на странице
   каталога продавца; они идут после свойств из 1С. Лимиты: до 10 фильтров на продавца, до 30 значений в фильтре-списке.
   Отдельной модерации нет: названия и значения проверяются теми же правилами, что и описания товаров.
   Вкладка доступна только владельцу кабинета; права сотрудников не меняются. Данные демонстрационные, хранятся в памяти вкладки. */
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (t) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[t]);
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const plural = (n, one, few, many) => { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many; };
const norm = (v) => String(v ?? "").normalize("NFKC").toLocaleLowerCase("ru").replace(/ё/g, "е").replace(/\s+/g, " ").trim();

export const OF_LIMITS = { filters: 10, values: 30, name: 40, value: 40 };
export const OF_TYPES = [["list", "Список значений"], ["range", "Диапазон чисел"], ["bool", "Да / нет"]];
const typeLabel = (t) => (OF_TYPES.find((x) => x[0] === t) || OF_TYPES[0])[1];
/* Свойства из 1С этого продавца: название собственного фильтра не должно с ними совпадать. */
const FROM_1C = ["Цвет", "Цветовая гамма", "Покрытие", "Покрытие двери", "Материал", "Дизайн", "Вид двери", "Размер, мм", "Сторона открывания", "Тип товара"];

export const OF = {
  seq: 3, seeded: false, edit: null, assign: "", q: "", bulk: "", err: "",
  filters: [
    { id: "f1", name: "Серия", type: "list", values: ["Классика", "Модерн", "Скандинавия", "Лофт"], unit: "" },
    { id: "f2", name: "Для влажных помещений", type: "bool", values: [], unit: "" },
    { id: "f3", name: "Гарантия", type: "range", values: [], unit: "лет" },
  ],
  vals: new Map(), /* id модели → { id фильтра: значение } */
};
const valuesOf = (f) => (f.type === "bool" ? ["Да", "Нет"] : f.values);
function seed(models) {
  if (OF.seeded) return;
  OF.seeded = true;
  models.forEach((m) => {
    const row = {};
    /* Часть моделей без значений: так видно состояние «не заполнено». */
    if (hash(`of1:${m.id}`) % 5) row.f1 = OF.filters[0].values[hash(`Серия:${m.id}`) % 4];
    if (hash(`of2:${m.id}`) % 4) row.f2 = ["Да", "Нет"][hash(`Для влажных помещений:${m.id}`) % 2];
    if (hash(`of3:${m.id}`) % 3) row.f3 = String(1 + (hash(`Гарантия:${m.id}`) % 5));
    OF.vals.set(m.id, row);
  });
}
const filled = (f, models) => models.filter((m) => { const v = (OF.vals.get(m.id) || {})[f.id]; return v != null && v !== ""; }).length;
const countOf = (f, v, models) => models.filter((m) => (OF.vals.get(m.id) || {})[f.id] === v).length;
const rangeOf = (f, models) => { const xs = models.map((m) => (OF.vals.get(m.id) || {})[f.id]).filter((v) => v != null && v !== "").map(Number).filter(Number.isFinite); return xs.length ? [Math.min(...xs), Math.max(...xs)] : null; };

function validate(d) {
  const name = String(d.name).trim();
  if (!name) return "Укажите название фильтра.";
  if (OF.filters.some((f) => f.id !== d.id && norm(f.name) === norm(name))) return "Фильтр с таким названием у вас уже есть.";
  if (FROM_1C.some((k) => norm(k) === norm(name))) return `Свойство «${name}» уже приходит из 1С и показывается клиенту. Выберите другое название.`;
  if (d.type === "list") {
    const vals = String(d.values).split("\n").map((x) => x.trim()).filter(Boolean);
    if (vals.length < 2) return "В списке нужно хотя бы два значения, каждое с новой строки.";
    if (vals.length > OF_LIMITS.values) return `В фильтре-списке не больше ${OF_LIMITS.values} значений. Сейчас: ${vals.length}.`;
    if (vals.some((v) => v.length > OF_LIMITS.value)) return `Значение не длиннее ${OF_LIMITS.value} символов.`;
    if (new Set(vals.map(norm)).size !== vals.length) return "Значения в списке повторяются.";
  }
  return "";
}

function editor(icon) {
  const d = OF.edit;
  const isNew = !d.id;
  const n = String(d.values).split("\n").map((x) => x.trim()).filter(Boolean).length;
  return `<section class="panel of-editor" data-testid="of-editor" aria-label="${isNew ? "Новый фильтр" : "Изменить фильтр"}">
    <h3>${isNew ? "Новый фильтр" : `Изменить фильтр «${esc(d.orig)}»`}</h3>
    <div class="of-form">
      <label class="field"><span>Название, до ${OF_LIMITS.name} символов</span><input type="text" maxlength="${OF_LIMITS.name}" value="${esc(d.name)}" placeholder="Например: Серия" data-pc-of="name" data-testid="of-name" autocomplete="off"></label>
      <label class="field"><span>Тип</span><select data-pc-of="type" data-testid="of-type" ${isNew ? "" : "disabled"}>${OF_TYPES.map(([v, l]) => `<option value="${v}" ${d.type === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      ${d.type === "list" ? `<label class="field of-form-wide"><span>Значения, каждое с новой строки · <span data-of-count>${n}</span> из ${OF_LIMITS.values}</span><textarea rows="6" data-pc-of="values" data-testid="of-values" placeholder="Классика&#10;Модерн">${esc(d.values)}</textarea></label>` : ""}
      ${d.type === "range" ? `<label class="field"><span>Единица измерения (необязательно)</span><input type="text" maxlength="12" value="${esc(d.unit)}" placeholder="лет, мм, кг" data-pc-of="unit" data-testid="of-unit" autocomplete="off"></label><p class="muted of-form-wide">Клиент задаёт границы «от» и «до». У товара вы указываете одно число.</p>` : ""}
      ${d.type === "bool" ? `<p class="muted of-form-wide">Клиент выбирает «Да» или «Нет». У товара без значения фильтр не применяется.</p>` : ""}
    </div>
    ${!isNew ? `<p class="muted">Тип существующего фильтра не меняется: значения у товаров уже заполнены под него. Если убрать значение из списка, оно снимется у товаров.</p>` : ""}
    ${OF.err ? `<p class="notice accent" role="alert" data-testid="of-error">${icon("circle-alert")}<span>${esc(OF.err)}</span></p>` : ""}
    <div class="row"><button type="button" class="btn primary" data-pc-action="of-save" data-testid="of-save">${icon("check")} Сохранить</button><button type="button" class="btn" data-pc-action="of-cancel" data-testid="of-cancel">Отмена</button></div>
  </section>`;
}

function assignPage(f, models, icon) {
  const q = norm(OF.q);
  const list = models.filter((m) => !q || q.split(" ").every((w) => norm(`${m.name} ${m.variant} ${m.section}`).includes(w)));
  const shown = list.slice(0, 20);
  const opts = valuesOf(f);
  const control = (m) => {
    const v = (OF.vals.get(m.id) || {})[f.id] ?? "";
    return f.type === "range"
      ? `<input type="text" inputmode="decimal" maxlength="9" value="${esc(v)}" placeholder="нет" data-pc-ofv="${esc(m.id)}" data-testid="of-val-${esc(m.id)}" aria-label="${esc(f.name)}: ${esc(m.name)}">`
      : `<select data-pc-ofv="${esc(m.id)}" data-testid="of-val-${esc(m.id)}" aria-label="${esc(f.name)}: ${esc(m.name)}"><option value="">Не задано</option>${opts.map((o) => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
  };
  const bulk = f.type === "range"
    ? `<input type="text" inputmode="decimal" maxlength="9" value="${esc(OF.bulk)}" placeholder="число" data-pc-of="bulk" data-testid="of-bulk-value" aria-label="Значение для показанных товаров">`
    : `<select data-pc-of="bulk" data-testid="of-bulk-value" aria-label="Значение для показанных товаров"><option value="">Выберите значение</option>${opts.map((o) => `<option ${o === OF.bulk ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
  return `<div class="stack of-assign" data-testid="of-assign">
    <button type="button" class="linkbtn pc-back" data-pc-action="of-assign-back" data-testid="of-assign-back">${icon("arrow-left")} Ко всем фильтрам</button>
    <section class="panel of-assign-head"><h3>«${esc(f.name)}»: значения у товаров</h3>
      <p class="muted">${typeLabel(f.type)}${f.unit ? `, ${esc(f.unit)}` : ""}. Заполнено у <strong data-testid="of-filled">${filled(f, models)}</strong> из ${models.length} ${plural(models.length, "модели", "моделей", "моделей")}. Товар без значения остаётся в каталоге, но не попадает в выборку, когда клиент включил этот фильтр.</p>
      <div class="of-assign-tools"><label class="field"><span>Поиск по названию</span><input type="search" value="${esc(OF.q)}" placeholder="Модель или раздел" data-pc-of="q" data-testid="of-q" autocomplete="off"></label>
        <div class="of-bulk"><label class="field"><span>Задать показанным (${shown.length})</span>${bulk}</label><button type="button" class="btn" data-pc-action="of-apply" data-testid="of-bulk-apply">Применить</button></div></div>
    </section>
    <section class="panel of-rows" data-testid="of-rows">${shown.map((m) => `<div class="of-row"><div class="of-row-main">${m.imgs[0] ? `<img src="${esc(m.imgs[0])}" alt="" loading="lazy">` : `<span class="of-noimg">${icon("image")}</span>`}<span><strong>${esc(m.name)}</strong><small>${esc(m.variant)}</small></span></div>${control(m)}</div>`).join("") || `<p class="muted">Ничего не найдено.</p>`}</section>
    ${list.length > shown.length ? `<p class="muted">Показаны первые ${shown.length} из ${list.length}. Уточните поиск, чтобы увидеть остальные. В продукте значения можно будет загрузить файлом и из 1С.</p>` : ""}
  </div>`;
}

export function renderOwnFilters(s, icon, models) {
  seed(models);
  const assignF = OF.filters.find((f) => f.id === OF.assign);
  if (assignF) return assignPage(assignF, models, icon);
  const full = OF.filters.length >= OF_LIMITS.filters;
  const card = (f, i) => {
    const r = f.type === "range" ? rangeOf(f, models) : null;
    const vals = f.type === "range" ? (r ? `<span class="of-val">от ${r[0]} до ${r[1]}${f.unit ? ` ${esc(f.unit)}` : ""}</span>` : `<span class="muted">Значения у товаров ещё не заданы</span>`) : valuesOf(f).map((v) => `<span class="of-val">${esc(v)} <em>${countOf(f, v, models)}</em></span>`).join("");
    const n = filled(f, models);
    return `<article class="panel of-card" data-testid="of-card-${f.id}">
      <div class="of-card-h"><div><strong>${esc(f.name)}</strong><small>${typeLabel(f.type)}${f.type === "list" ? ` · ${f.values.length} из ${OF_LIMITS.values} значений` : ""}</small></div>
        <div class="of-move"><button type="button" class="btn pc-btn-sm" data-pc-action="of-up:${f.id}" data-testid="of-up-${f.id}" aria-label="Выше: ${esc(f.name)}" ${i ? "" : "disabled"}>${icon("arrow-up")}</button><button type="button" class="btn pc-btn-sm" data-pc-action="of-down:${f.id}" data-testid="of-down-${f.id}" aria-label="Ниже: ${esc(f.name)}" ${i < OF.filters.length - 1 ? "" : "disabled"}>${icon("arrow-down")}</button></div></div>
      <div class="of-vals">${vals}</div>
      <p class="of-fill ${n < models.length ? "is-part" : ""}">Заполнено у ${n} из ${models.length} ${plural(models.length, "модели", "моделей", "моделей")}</p>
      <div class="row"><button type="button" class="btn primary pc-btn-sm" data-pc-action="of-assign:${f.id}" data-testid="of-assign-${f.id}">Значения у товаров</button><button type="button" class="btn pc-btn-sm" data-pc-action="of-edit:${f.id}" data-testid="of-edit-${f.id}">Изменить</button><button type="button" class="btn pc-btn-sm" data-pc-action="of-del:${f.id}" data-testid="of-del-${f.id}">Удалить</button></div>
    </article>`;
  };
  const preview = `<section class="panel of-preview" data-testid="of-preview"><h3>Как это видит клиент</h3>
    <p class="muted">В общем каталоге remcard.ru клиент выбирает вас в фильтре «Продавец», и ниже появляется блок «Фильтры продавца». На странице вашего каталога блок показан сразу.</p>
    <ol class="of-order"><li><span>Общие фильтры каталога</span><small>наличие, продавец, категория, цена, цвет, бренд</small></li><li><span>Свойства из 1С</span><small>${FROM_1C.slice(0, 4).join(", ")} и другие</small></li><li class="is-own"><span>Собственные фильтры продавца</span><small data-testid="of-preview-own">${OF.filters.map((f) => esc(f.name)).join(", ") || "пока нет"}</small></li></ol>
    <a class="btn pc-btn-sm" href="../client/index.html?v=sa12#/catalog?sec=goods&f=${encodeURIComponent("Продавец~Оптовик")}" target="_blank" rel="noopener" data-testid="of-open-site">${icon("external-link")} Открыть на сайте</a>
  </section>`;
  return `<div class="stack of" data-testid="of-tab">
    <section class="panel of-head"><div><h3>Собственные фильтры · <span data-testid="of-count">${OF.filters.length}</span> из ${OF_LIMITS.filters}</h3>
      <p class="muted">Фильтры, которых нет в общем каталоге, но они нужны вашим клиентам: серия, коллекция, назначение. Клиент видит их только в вашем каталоге и когда выбрал вас как продавца. Отдельной проверки администратором нет; действуют те же правила текста, что и для описаний товаров.</p></div>
      <button type="button" class="btn primary" data-pc-action="of-add" data-testid="of-add" ${full || OF.edit ? "disabled" : ""}>${icon("plus")} Добавить фильтр</button>
      ${full ? `<p class="notice" data-testid="of-limit">${icon("info")}<span>Достигнут предел: ${OF_LIMITS.filters} фильтров. Чтобы добавить новый, удалите один из существующих.</span></p>` : ""}
    </section>
    ${OF.edit ? editor(icon) : ""}
    ${OF.filters.length ? `<div class="of-grid">${OF.filters.map(card).join("")}</div>` : `<div class="panel empty" data-testid="of-empty"><h3>Собственных фильтров пока нет</h3><p class="muted">Клиент видит общие фильтры каталога и свойства из 1С. Добавьте свой фильтр, если их недостаточно.</p></div>`}
    ${preview}
  </div>`;
}

export function handleOwnFilterAction({ s, config, rerender, models }, kind, id) {
  if (!kind.startsWith("of-")) return false;
  if (!s.manage) return true;
  const f = OF.filters.find((x) => x.id === id);
  const i = OF.filters.indexOf(f);
  if (kind === "of-add") { if (OF.filters.length < OF_LIMITS.filters) { OF.edit = { id: "", orig: "", name: "", type: "list", values: "", unit: "" }; OF.err = ""; } rerender("of-name"); return true; }
  if (kind === "of-edit" && f) { OF.edit = { id: f.id, orig: f.name, name: f.name, type: f.type, values: f.values.join("\n"), unit: f.unit }; OF.err = ""; rerender("of-name"); return true; }
  if (kind === "of-cancel") { OF.edit = null; OF.err = ""; rerender("of-add"); return true; }
  if (kind === "of-save" && OF.edit) {
    const d = OF.edit;
    OF.err = validate(d);
    if (OF.err) { rerender("of-name"); return true; }
    const values = d.type === "list" ? String(d.values).split("\n").map((x) => x.trim()).filter(Boolean) : [];
    if (d.id) {
      const cur = OF.filters.find((x) => x.id === d.id);
      cur.name = String(d.name).trim(); cur.unit = String(d.unit).trim();
      if (cur.type === "list") { cur.values = values; OF.vals.forEach((row) => { if (row[cur.id] != null && !values.includes(row[cur.id])) delete row[cur.id]; }); }
      config.notify(`Фильтр «${cur.name}» сохранён (демо).`);
    } else {
      OF.seq += 1;
      OF.filters.push({ id: `f${OF.seq}`, name: String(d.name).trim(), type: d.type, values, unit: String(d.unit).trim() });
      config.notify(`Фильтр «${String(d.name).trim()}» добавлен. Теперь задайте значения у товаров (демо).`);
    }
    OF.edit = null; rerender("of-add"); return true;
  }
  if (kind === "of-del" && f) {
    config.openDialog(`Удалить фильтр «${f.name}»?`, `<div class="stack"><p class="muted">Фильтр исчезнет у клиентов, значения у товаров будут удалены. Сами товары и их цены не меняются.</p><div class="row"><button type="button" class="btn primary" data-pc-action="of-del-ok:${f.id}" data-testid="of-del-ok">Удалить</button><button type="button" class="btn" data-pc-action="of-dialog-close">Отмена</button></div></div>`);
    return true;
  }
  if (kind === "of-del-ok" && f) { OF.filters.splice(i, 1); OF.vals.forEach((row) => { delete row[f.id]; }); if (OF.edit && OF.edit.id === f.id) OF.edit = null; config.closeDialog?.(); config.notify(`Фильтр «${f.name}» удалён (демо).`); rerender("of-add"); return true; }
  if (kind === "of-dialog-close") { config.closeDialog?.(); return true; }
  if ((kind === "of-up" || kind === "of-down") && f) {
    const j = kind === "of-up" ? i - 1 : i + 1;
    if (j >= 0 && j < OF.filters.length) { OF.filters.splice(i, 1); OF.filters.splice(j, 0, f); }
    rerender(`${kind}-${f.id}`); return true;
  }
  if (kind === "of-assign" && f) { OF.assign = f.id; OF.q = ""; OF.bulk = ""; OF.edit = null; rerender("of-assign-back"); return true; }
  if (kind === "of-assign-back") { OF.assign = ""; rerender(); return true; }
  if (kind === "of-apply") {
    const af = OF.filters.find((x) => x.id === OF.assign);
    if (!af) return true;
    const v = af.type === "range" ? cleanNum(OF.bulk) : OF.bulk;
    if (v === "") { config.notify("Сначала выберите значение.", "info"); return true; }
    const q = norm(OF.q);
    const shown = models().filter((m) => !q || q.split(" ").every((w) => norm(`${m.name} ${m.variant} ${m.section}`).includes(w))).slice(0, 20);
    shown.forEach((m) => { OF.vals.set(m.id, { ...(OF.vals.get(m.id) || {}), [af.id]: v }); });
    config.notify(`Значение «${v}» задано у ${shown.length} ${plural(shown.length, "модели", "моделей", "моделей")} (демо).`);
    rerender("of-bulk-apply"); return true;
  }
  return true;
}
const cleanNum = (v) => { const x = String(v).replace(",", ".").replace(/[^\d.]/g, ""); const n = parseFloat(x); return Number.isFinite(n) ? String(n) : ""; };

export function handleOwnFilterInput(e, { rerender }) {
  const el = e.target.closest?.("[data-pc-of],[data-pc-ofv]");
  if (!el) return false;
  if (el.dataset.pcOfv != null) {
    if (e.type !== "change") return true;
    const f = OF.filters.find((x) => x.id === OF.assign);
    if (!f) return true;
    const row = { ...(OF.vals.get(el.dataset.pcOfv) || {}) };
    const v = f.type === "range" ? cleanNum(el.value) : el.value;
    if (v === "") delete row[f.id]; else row[f.id] = v;
    OF.vals.set(el.dataset.pcOfv, row);
    rerender(el.dataset.testid);
    return true;
  }
  const k = el.dataset.pcOf;
  if (k === "q") { if (e.type !== "input") return true; OF.q = el.value; rerender(); const n = document.querySelector('[data-pc-of="q"]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } return true; }
  if (k === "bulk") { OF.bulk = el.value; return true; }
  if (!OF.edit) return true;
  if (k === "type") { if (e.type === "change") { OF.edit.type = el.value; OF.err = ""; rerender("of-type"); } return true; }
  OF.edit[k] = el.value;
  if (k === "values") { const c = document.querySelector("[data-of-count]"); if (c) c.textContent = String(el.value.split("\n").map((x) => x.trim()).filter(Boolean).length); }
  return true;
}
