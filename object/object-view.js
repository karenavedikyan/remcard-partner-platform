/* Объект заказа (С-4, К-4): общий компонент.
   Один и тот же экран работает в двух местах: на странице для заказчика (object/index.html) и в кабинете исполнителя (раздел «Заказы»).
   Вид «заказчик»: смотрит и согласует. Вид «студия»: создаёт помещения, прикладывает материалы и отправляет заказчику.
   Согласование — общий блок approve(): помещение, раздел комплектации и документ согласуются одинаково.
   objCreate(o) — состояние объекта (только в памяти страницы); objHtml(x) — разметка; нажатия ловит один обработчик на документе. */
import { OBJ_PATH, ENG, SHEETS, FILE_GROUPS, ROOM_NAMES, objApprovables, objCount, objSummaryText } from "./object-data.js?v=ob3";

const $ = (s, r = document) => r.querySelector(s);
const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const svg = (d, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  ok: svg('<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'), msg: svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>'),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'), home: svg('<path d="M4 11 12 4l8 7v9H4z"/>'), rooms: svg('<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>'),
  spec: svg('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'), file: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>'),
  back: svg('<path d="M19 12H5m0 0 6-6m-6 6 6 6"/>', 18), zoom: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/>', 18), down: svg('<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>', 18),
  plus: svg('<path d="M12 5v14M5 12h14"/>', 18), eye: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>', 18), send: svg('<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>', 18), right: svg('<path d="m9 6 6 6-6 6"/>', 18),
  heat: svg('<path d="M6 4v16M10 4v16M14 4v16M18 4v16M4 8h16M4 16h16"/>'), water: svg('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>'), elec: svg('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'), vent: svg('<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/>'),
};
I.pic = svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>', 18);
I.draw = svg('<path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2m1-5 2 2m1-5 2 2"/>', 18);
const rub = (n) => new Intl.NumberFormat("ru-RU").format(n).replace(/\u00a0/g, " ") + " ₽";
const num = (n) => String(n).replace(".", ",");
const TODAY = "22.12.2026";
const TABS = { overview: ["Обзор", I.home], rooms: ["Помещения", I.rooms], spec: ["Комплектация", I.spec], files: ["Файлы", I.file] };

/* ───────── Состояние: по одному на объект, только в памяти страницы ───────── */
const reg = new Map();
let S = null; /* объект, который сейчас рисуется или в котором нажали */
let cur = null; /* объект открытого окна */
export function objCreate(o) {
  const x = { id: String(o.id), d: o.data, view: o.view === "studio" ? "studio" : "client", tab: TABS[o.tab] ? o.tab : "overview", room: o.room || "", asking: "", err: "", q: "", group: "all", open: o.section || "",
    host: o.host || "page", base: o.base || "", who: { studio: "", lead: "", phone: "", ...o.who }, change: o.change || (() => {}), notify: o.notify || toast };
  reg.set(x.id, x); bind();
  return x;
}
const data = () => S.d;
const studio = () => S.view === "studio";
const inCab = () => S.host === "cab";
const src = (p) => (/^(blob:|data:|https?:)/.test(p) ? p : S.base + p);
const tabsOf = (d) => Object.keys(TABS).filter((t) => (t === "rooms" ? d.rooms.length || (studio() && d.kind === "design" && d.stage >= (d.roomsFrom || 2)) : t === "spec" ? d.items.length || (studio() && d.rooms.length) : true));
const find = (key) => { const [kind, id] = key.split(":"), d = data(); return (kind === "room" ? d.rooms : kind === "spec" ? d.sections : d.docs).find((x) => x.id === id); };
const approvables = () => objApprovables(data());
/* Что не отправлено на согласование (статус «готовится»), заказчик не видит: только название и пометку. */
const seen = (o) => studio() || o.status !== "work";
const seenItems = (d) => d.items.filter((x) => seen(d.sections.find((s) => s.id === x.s)));
const seenFiles = (d) => d.files.filter((f) => !f.room || seen(d.rooms.find((r) => r.id === f.room) || {}));
const total = (items) => items.reduce((s, x) => s + x.qty * x.price, 0);
const plural = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };

function toast(text) { ensure(); const t = $("#ob-toast"); t.textContent = text; t.classList.add("is-on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("is-on"), 2600); }

/* ───────── Статус и согласование: один блок для помещения, раздела комплектации и документа ───────── */
const ST = {
  ok: ["is-ok", () => "Согласовано"], wait: ["is-wait", () => (studio() ? "У заказчика" : "Ждёт вашего ответа")],
  note: ["is-note", () => "Есть замечание"], work: ["is-work", () => (studio() ? "Не отправлено" : "Готовится")],
};
const chip = (o) => `<span class="ob-chip ${ST[o.status][0]}" data-testid="ob-chip">${ST[o.status][1]()}</span>`;
function approve(key, name) {
  const o = find(key), q = `«${esc(name)}»`;
  const acts = (html) => `<div class="pj-actions">${html}</div>`;
  const btn = (act, text, primary, icon = "") => `<button type="button" class="pj-btn ${primary ? "primary" : ""}" data-ob="${act}:${key}" data-testid="ob-${act}">${icon}${text}</button>`;
  let body;
  if (studio()) {
    const ready = approvables().find((a) => a.key === key)?.ready;
    body = o.status === "work" ? (ready ? `<div class="pj-note">${I.clock}<span><strong>Заказчик пока видит только название и пометку «Готовится».</strong> Отправьте, когда материалы готовы.</span></div>${acts(btn("send", "Отправить заказчику", true, I.send))}`
        : `<div class="pj-note">${I.clock}<span><strong>Пока пусто.</strong> Приложите визуализацию, чертёж, файл или позицию комплектации — и отправьте заказчику.</span></div>`)
      : o.status === "wait" ? `<div class="pj-note">${I.clock}<span><strong>Отправлено заказчику ${esc(o.date)}.</strong> Ждём ответ: согласование или замечание.</span></div>`
      : o.status === "ok" ? `<div class="pj-note is-ok">${I.ok}<span><strong>Заказчик согласовал ${q} ${esc(o.date)}.</strong></span></div>${data().changes ? acts(btn("change", "Нужно изменить: согласовать заново")) : ""}`
      : `<div class="pj-note is-warn">${I.msg}<span><strong>Замечание заказчика, ${esc(o.date)}:</strong> «${esc(o.remark)}»</span></div>${acts(btn("resend", "Исправлено, отправить заново", true, I.send))}`;
  } else if (S.asking === key && o.status !== "work") {
    body = `<label class="pj-field">Что нужно исправить<textarea id="ob-ask" maxlength="300" placeholder="Например: шкаф сделать глубже, розетку перенести к столу"></textarea></label><p class="ob-err" role="alert" ${S.err ? "" : "hidden"}>${esc(S.err)}</p>${acts(btn("send-note", "Отправить замечания", true) + btn("cancel", "Отмена"))}`;
  } else if (o.status === "work") {
    body = `<div class="pj-note">${I.clock}<span><strong>Материалы ещё готовятся.</strong> Когда исполнитель их отправит, они появятся здесь.</span></div>`;
  } else if (o.status === "ok") {
    body = `<div class="pj-note is-ok">${I.ok}<span><strong>Вы согласовали ${q} ${esc(o.date)}.</strong> Исполнитель получил ответ.</span></div>${acts(btn("ask", "Передумали? Написать замечание"))}`;
  } else if (o.status === "note") {
    body = `<div class="pj-note is-warn">${I.msg}<span><strong>Ваше замечание, ${esc(o.date)}:</strong> «${esc(o.remark)}»<br>Исполнитель исправит и пришлёт снова.</span></div>${acts(btn("ok", "Всё же согласовать", true, I.ok))}`;
  } else {
    body = `<p class="ob-ask">Посмотрите материалы и ответьте: согласовать или написать замечание.</p>${acts(btn("ok", "Согласовать", true, I.ok) + btn("ask", "Написать замечание", false, I.msg))}`;
  }
  return `<section class="ob-approve ${o.status === "wait" && !studio() ? "is-ask" : ""}" data-testid="ob-approve" data-key="${key}">${body}</section>`;
}

/* ───────── Чертёж: схема помещения, один рисунок для всех видов листов ───────── */
function sheetSvg(r, kind) {
  const p = r.plan, W = 420, H = 300, k = Math.min(340 / p.w, 200 / p.h), ox = (W - p.w * k) / 2, oy = 22 + (210 - p.h * k) / 2;
  const X = (x) => +(ox + x * k).toFixed(1), Y = (y) => +(oy + y * k).toFixed(1);
  const wall = (side, t) => (side === "l" ? [0, t] : side === "r" ? [p.w, t] : side === "t" ? [t, 0] : [t, p.h]);
  const inward = { l: [1, 0], r: [-1, 0], t: [0, 1], b: [0, -1] };
  const seg = (side, a, b, cls) => { const [x1, y1] = wall(side, a), [x2, y2] = wall(side, b); return `<line class="${cls}" x1="${X(x1)}" y1="${Y(y1)}" x2="${X(x2)}" y2="${Y(y2)}"/>`; };
  let out = `<rect class="s-room" x="${X(0)}" y="${Y(0)}" width="${(p.w * k).toFixed(1)}" height="${(p.h * k).toFixed(1)}"/>`;
  if (kind === "floor") out += `<rect x="${X(0)}" y="${Y(0)}" width="${(p.w * k).toFixed(1)}" height="${(p.h * k).toFixed(1)}" fill="url(#ob-hatch-${/Керам/.test(p.floor) ? "tile" : "wood"})"/>`;
  out += `<rect class="s-wall" x="${X(0)}" y="${Y(0)}" width="${(p.w * k).toFixed(1)}" height="${(p.h * k).toFixed(1)}"/>`;
  if (p.win) out += seg(p.win[0], p.win[1], p.win[2], "s-gap") + seg(p.win[0], p.win[1], p.win[2], "s-win");
  if (p.door) {
    const [side, a, b] = p.door, [x1, y1] = wall(side, a), [x2, y2] = wall(side, b), n = inward[side], len = b - a;
    out += seg(side, a, b, "s-gap") + `<path class="s-door" d="M${X(x1)} ${Y(y1)} L${X(x1 + n[0] * len)} ${Y(y1 + n[1] * len)} A${(len * k).toFixed(1)} ${(len * k).toFixed(1)} 0 0 ${side === "b" || side === "l" ? 1 : 0} ${X(x2)} ${Y(y2)}"/>`;
  }
  out += p.f.map(([x, y, w, h, label]) => `<rect class="s-f ${kind === "furn" ? "" : "is-dim"}" x="${X(x)}" y="${Y(y)}" width="${(w * k).toFixed(1)}" height="${(h * k).toFixed(1)}" rx="2"/>${kind === "furn" && label && w * k > 34 ? `<text class="s-t" x="${X(x + w / 2)}" y="${Y(y + h / 2) + 3}" text-anchor="middle">${esc(label)}</text>` : ""}`).join("");
  const riser = [p.w - 0.15, 0.15];
  if (kind === "elec") {
    const nx = p.w > 4 ? 3 : 2, ny = p.h > 3 ? 2 : 1;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const cx = X((p.w * (i + 0.5)) / nx), cy = Y((p.h * (j + 0.5)) / ny); out += `<circle class="s-lamp" cx="${cx}" cy="${cy}" r="6"/><path class="s-lamp" d="M${cx - 4} ${cy - 4}l8 8m0-8-8 8"/>`; }
    [["t", 0.25], ["t", 0.75], ["b", 0.5], ["l", 0.3], ["r", 0.7]].forEach(([side, t]) => { const [x, y] = wall(side, t * (side === "t" || side === "b" ? p.w : p.h)), n = inward[side]; out += `<rect class="s-sock" x="${X(x + n[0] * 0.12) - 4}" y="${Y(y + n[1] * 0.12) - 4}" width="8" height="8" rx="1.5"/>`; });
  }
  if (kind === "heat" && p.win) { const [side, a, b] = p.win, n = inward[side], [x1, y1] = wall(side, a + 0.2), [x2, y2] = wall(side, b - 0.2); out += `<line class="s-hot is-thick" x1="${X(x1 + n[0] * 0.14)}" y1="${Y(y1 + n[1] * 0.14)}" x2="${X(x2 + n[0] * 0.14)}" y2="${Y(y2 + n[1] * 0.14)}"/><path class="s-hot" d="M${X(riser[0])} ${Y(riser[1])} L${X(riser[0])} ${Y(y2 + n[1] * 0.3)} L${X(x2 + n[0] * 0.3)} ${Y(y2 + n[1] * 0.3)}"/>`; }
  if (kind === "water") (p.wet || []).forEach(([x, y]) => { out += `<path class="s-cold" d="M${X(riser[0])} ${Y(riser[1])} L${X(x)} ${Y(riser[1])} L${X(x)} ${Y(y)}"/><circle class="s-cold is-dot" cx="${X(x)}" cy="${Y(y)}" r="4"/><circle class="s-hot is-dot" cx="${X(x) + 9}" cy="${Y(y)}" r="4"/>`; });
  if (kind === "vent") { const y = p.h * 0.5; out += `<line class="s-vent" x1="${X(0.3)}" y1="${Y(y)}" x2="${X(p.w - 0.3)}" y2="${Y(y)}"/>` + [0.25, 0.75].map((t) => `<rect class="s-vent is-box" x="${X(p.w * t) - 7}" y="${Y(y) - 7}" width="14" height="14"/>`).join("") + `<rect class="s-cold is-box" x="${X(p.w * 0.5) - 16}" y="${Y(0.12)}" width="32" height="9" rx="2"/>`; }
  if (["heat", "water"].includes(kind)) out += `<circle class="s-riser" cx="${X(riser[0])}" cy="${Y(riser[1])}" r="5"/>`;
  const title = SHEETS[kind]?.[0] || ENG[kind][0];
  const lg = { elec: [["s-lg-a", "■ розетка"], ["s-lg-y", "⊗ светильник"]], water: [["s-lg-b", "● холодная"], ["s-lg-r", "● горячая"]], heat: [["s-lg-r", "▬ радиатор"]], vent: [["s-lg-g", "■ решётка"], ["s-lg-b", "▬ кондиционер"]] }[kind];
  return `<svg class="ob-sheet" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}: ${esc(r.name)}"><defs><pattern id="ob-hatch-wood" width="14" height="6" patternUnits="userSpaceOnUse"><path class="s-hatch" d="M0 6h14M7 0v6"/></pattern><pattern id="ob-hatch-tile" width="22" height="12" patternUnits="userSpaceOnUse"><path class="s-hatch" d="M0 12h22M22 0v12"/></pattern></defs>
    <rect class="s-paper" width="${W}" height="${H}"/><text class="s-dim" x="${W / 2}" y="${oy - 8}" text-anchor="middle">${Math.round(p.w * 1000)}</text><text class="s-dim" x="${ox - 8}" y="${oy + (p.h * k) / 2}" text-anchor="middle" transform="rotate(-90 ${ox - 8} ${oy + (p.h * k) / 2})">${Math.round(p.h * 1000)}</text>
    ${out}${kind === "floor" ? `<text class="s-t is-b" x="${W / 2}" y="${oy + (p.h * k) / 2 + 4}" text-anchor="middle" paint-order="stroke">${esc(p.floor)}</text>` : ""}
    <line class="s-frame" x1="0" y1="258" x2="${W}" y2="258"/><text class="s-t is-b" x="14" y="276">${esc(title)}</text><text class="s-dim" x="14" y="290">${esc(r.name)} · ${num(r.area)} м² · М 1:50</text><text class="s-dim" x="${W - 14}" y="${lg ? 290 : 283}" text-anchor="end">${esc(S.who.studio)}</text>${lg ? `<text class="s-dim" x="${W - 14}" y="276" text-anchor="end">${lg.map(([c, t]) => `<tspan class="${c}">${t[0]}</tspan>${t.slice(1)}`).join("   ")}</text>` : ""}</svg>`;
}
const drawing = (r, kind, title, sub) => `<article class="ob-draw" data-testid="ob-draw"><button type="button" class="ob-draw-pic" data-ob="sheet:${r.id}:${kind}" aria-label="Увеличить: ${esc(title)}">${sheetSvg(r, kind)}</button><div class="ob-draw-t"><b>${esc(title)}</b><small>${esc(sub)}</small></div><div class="ob-draw-a"><button type="button" class="pj-btn sm" data-ob="sheet:${r.id}:${kind}">${I.zoom} Увеличить</button><button type="button" class="pj-btn sm" data-ob="file">${I.down} PDF</button></div></article>`;

/* ───────── Экраны ───────── */
/* Шапка объекта — для заказчика. В кабинете исполнителя её заменяет шапка заказа. */
function head(d, full) {
  if (inCab() && studio()) return "";
  const steps = (d.path || OBJ_PATH).map((p, n) => `<li class="${n < d.stage ? "is-done" : n === d.stage ? "is-now" : ""}"><span>${n < d.stage ? "✓" : n + 1}</span>${p}</li>`).join("");
  const first = d.rooms.find((r) => r.cover && seen(r)), cover = first?.cover, w = S.who;
  return `<header class="ob-head ${full && cover ? "is-full" : ""}" data-testid="ob-head"><div class="ob-head-t"><p class="ob-eye">Страница объекта · обновлено ${esc(d.updated)}</p><h1>${esc(d.title)}</h1><p class="ob-sub">${d.order && d.order !== d.title ? `${esc(d.order)} · ` : ""}${esc(d.addr)}</p>
    ${full ? `<p class="ob-who"><span class="ob-ava" aria-hidden="true">${esc(w.lead.split(/[ ,]+/).slice(0, 2).map((x) => x[0]).join(""))}</span><span><b>${esc(w.lead)}</b><small>${!w.studio || w.studio === w.lead ? "" : `${esc(w.studio)} · `}<a href="tel:${w.phone.replace(/[^+\d]/g, "")}">${w.phone}</a></small></span></p><ol class="ob-path" aria-label="Шаги заказа">${steps}</ol>` : ""}</div>
    ${full && cover ? `<img class="ob-head-pic" src="${src(cover)}" alt="${esc(first.name)}" width="1280" height="960">` : ""}</header>`;
}
const tabs = (d) => `<nav class="ob-tabs" aria-label="Разделы объекта" data-testid="ob-tabs">${tabsOf(d).map((t) => `<button type="button" data-ob-tab="${t}" ${S.tab === t ? 'aria-current="page"' : ""} data-testid="ob-tab-${t}">${TABS[t][1]}<span>${TABS[t][0]}</span></button>`).join("")}</nav>`;
const addBtn = (kind, label, room, primary) => `<button type="button" class="pj-btn sm ${primary ? "primary" : ""}" data-ob="add:${kind}${room ? `:${room}` : ""}" data-testid="ob-add-${kind}">${I.plus} ${label}</button>`;

/* В кабинете: посмотреть этот же экран глазами заказчика. */
const asBtn = () => (inCab() ? `<button type="button" class="pj-btn sm ob-as-btn" data-ob-view="client" data-testid="ob-as-client">${I.eye} Как видит заказчик</button>` : "");

function overview(d) {
  const list = approvables(), c = objCount(list), order = studio() ? { note: 0, work: 1, wait: 2, ok: 3 } : { wait: 0, note: 1, work: 2, ok: 3 };
  const rows = [...list].sort((a, b) => order[a.status] - order[b.status]).map((a) => `<button type="button" class="ob-row" data-ob="goto:${a.key}" data-testid="ob-todo"><span><b>${esc(a.name)}</b><small>${esc(a.what)}${a.status === "note" ? ` · «${esc(a.remark)}»` : a.status === "work" && studio() && !a.ready ? " · пока пусто" : a.date ? ` · ${esc(a.date)}` : ""}</small></span>${chip(a)}${I.right}</button>`).join("");
  const sum = total(seenItems(d));
  const kpis = [d.rooms.length ? [`${num(+d.rooms.reduce((s, r) => s + r.area, 0).toFixed(1))} м²`, "площадь"] : 0, d.rooms.length ? [d.rooms.length, plural(d.rooms.length, "помещение", "помещения", "помещений")] : 0, ((n) => [n, plural(n, "файл", "файла", "файлов")])(seenFiles(d).length + d.docs.filter(seen).length), sum ? [rub(sum), "комплектация"] : 0, [`${c.ok} из ${c.total}`, "согласовано"]].filter(Boolean);
  const title = studio() ? objSummaryText(c) : c.wait ? `Ждёт вашего решения: ${c.wait}` : c.total === c.ok ? "Всё согласовано" : "Сейчас от вас ничего не нужно";
  const start = studio() && d.kind === "design" && !d.rooms.length && d.stage >= (d.roomsFrom || 2) ? `<section class="pj-card ob-start" data-testid="ob-start"><h2>Помещений пока нет</h2><p>Добавьте помещения объекта. В каждое приложите визуализации, чертежи, файлы и комплектацию — и отправьте заказчику на согласование.</p><div class="pj-actions">${addBtn("room", "Добавить помещение", "", true)}</div></section>` : "";
  return `${head(d, true)}${tabs(d)}${start}
    <div class="ob-kpis" data-testid="ob-kpis">${kpis.map(([v, l]) => `<div><strong>${v}</strong><small>${l}</small></div>`).join("")}</div>
    <section class="pj-card" data-testid="ob-todos"><div class="ob-sec-h"><h2>${title}</h2>${studio() && c.ready ? `<button type="button" class="pj-btn sm primary" data-ob="send-all" data-testid="ob-send-all">${I.send} Отправить заказчику всё готовое: ${c.ready}</button>` : ""}</div><div class="ob-rows">${rows}</div></section>`;
}
function roomCard(r) {
  const d = data(), n = (r.gallery?.length || 0) + (r.draws?.length || 0) + (r.eng?.length || 0) + d.files.filter((f) => f.room === r.id).length;
  const meta = r.sheets && seen(r) ? r.sheets : studio() ? (n ? `материалов: ${n}` : "пока пусто") : "";
  return `<button type="button" class="ob-room" data-ob="room:${r.id}" data-testid="ob-room">${!seen(r) ? `<span class="ob-room-plan is-wait">${I.clock}</span>` : r.cover ? `<img src="${src(r.cover)}" alt="" loading="lazy" width="1280" height="960">` : `<span class="ob-room-plan">${sheetSvg(r, "furn")}</span>`}<span class="ob-room-t"><b>${esc(r.name)}</b><small>${num(r.area)} м²${meta ? ` · ${esc(meta)}` : ""}</small>${chip(r)}</span></button>`;
}
function rooms(d) {
  if (S.room && d.rooms.some((r) => r.id === S.room)) return roomPage(d, d.rooms.find((r) => r.id === S.room));
  return `${head(d)}${tabs(d)}<div class="ob-grid" data-testid="ob-rooms">${d.rooms.map(roomCard).join("")}${studio() ? `<button type="button" class="ob-add" data-ob="add:room" data-testid="ob-add-room">${I.plus} Добавить помещение</button>` : ""}</div>`;
}
const specRows = (items, withRoom) => items.map((x) => `<div class="pj-row"><div><b>${esc(x.name)}</b><small>${withRoom ? `${esc(data().rooms.find((r) => r.id === x.room)?.name || "Общее")} · ` : ""}${num(x.qty)} ${esc(x.unit)}${x.price ? ` × ${rub(x.price)}` : ""}</small></div><span class="pj-sum ${x.price ? "" : "is-none"}">${x.price ? rub(x.qty * x.price) : "на просчёте"}</span></div>`).join("");
function specSection(d, s, items, opt = {}) {
  const sum = total(items);
  if (!seen(s)) return `<div class="ob-spec is-off" data-testid="ob-spec-${s.id}"><div class="ob-spec-off"><span><b>${esc(s.title)}</b><small>исполнитель ещё готовит раздел</small></span>${chip(s)}</div></div>`;
  return `<details class="ob-spec" data-testid="ob-spec-${s.id}" ${opt.open ? "open" : ""}><summary><span><b>${esc(s.title)}</b><small>${items.length} ${plural(items.length, "позиция", "позиции", "позиций")}</small></span>${opt.approve ? chip(s) : ""}<strong>${rub(sum)}</strong></summary><div class="ob-spec-b"><div class="pj-list">${specRows(items, opt.withRoom)}</div>${opt.approve ? approve(`spec:${s.id}`, s.title) : ""}</div></details>`;
}
function roomPage(d, r) {
  const st = studio(), pics = r.gallery || [], draws = r.draws || [], eng = r.eng || [];
  const files = d.files.filter((f) => f.room === r.id);
  const items = seenItems(d).filter((x) => x.room === r.id), sum = total(items);
  const none = (text) => `<p class="ob-empty">${text}</p>`;
  const top = `<a class="ob-back" href="#" data-ob="rooms" data-testid="ob-back">${I.back} Все помещения</a>
    <header class="ob-head" data-testid="ob-room-head"><div class="ob-head-t"><p class="ob-eye">${esc((seen(r) && r.sheets) || "помещение")}</p><h1>${esc(r.name)}</h1><p class="ob-sub">${num(r.area)} м²${r.note ? ` · ${esc(r.note)}` : ""}</p></div>${chip(r)}</header>
    ${tabs(d)}${approve(`room:${r.id}`, r.name)}`;
  if (!seen(r)) return top;
  const bar = st ? `<div class="ob-addbar" data-testid="ob-addbar"><b>Приложить</b>${addBtn("pic", "Визуализацию", r.id)}${addBtn("draw", "Чертёж", r.id)}${addBtn("file", "Файл", r.id)}${addBtn("item", "Позицию", r.id)}${asBtn()}</div>` : "";
  const gallery = pics.length ? `<div class="ob-gal ${pics.length > 1 ? "is-many" : ""}" data-testid="ob-gallery">${pics.map((p, n) => `<button type="button" data-ob="img:${esc(src(p))}" aria-label="Увеличить визуализацию ${n + 1}"><img src="${esc(src(p))}" alt="${esc(r.name)}, визуализация ${n + 1}" loading="lazy" width="1280" height="960"></button>`).join("")}</div>` : none(st ? "Визуализаций пока нет." : "Для этого помещения показаны рабочие листы.");
  return `${top}${bar}
    <section class="ob-sec"><h2>Визуализации</h2>${gallery}</section>
    ${draws.length || files.length || st ? `<section class="ob-sec"><h2>Чертежи и файлы</h2>
      ${draws.length ? `<div class="ob-draws">${draws.map((k) => drawing(r, k, SHEETS[k][0], SHEETS[k][1])).join("")}</div>` : ""}
      ${files.length ? `<div class="ob-files">${files.map(fileRow).join("")}</div>` : ""}${draws.length || files.length ? "" : none("Чертежей и файлов пока нет.")}</section>` : ""}
    ${eng.length ? `<section class="ob-sec"><h2>Инженерия</h2><div class="ob-eng">${eng.map((k) => `<button type="button" class="ob-row" data-ob="sheet:${r.id}:${k}"><span class="ob-ico">${I[k]}</span><span><b>${ENG[k][0]}</b><small>${ENG[k][1]}</small></span>${I.right}</button>`).join("")}</div></section>` : ""}
    ${items.length ? `<section class="ob-sec"><div class="ob-sec-h"><h2>Комплектация помещения</h2><strong class="ob-sum">${rub(sum)}</strong></div>${d.sections.map((s) => { const it = items.filter((x) => x.s === s.id); return it.length ? specSection(d, s, it) : ""; }).join("")}
      <button type="button" class="pj-btn sm" data-ob-tab="spec">Вся комплектация и смета</button></section>` : st ? `<section class="ob-sec"><h2>Комплектация помещения</h2>${none("Позиций пока нет.")}</section>` : ""}`;
}
function spec(d) {
  const its = seenItems(d), sum = total(its), wait = its.filter((x) => !x.price).length, used = d.sections.filter((s) => d.items.some((x) => x.s === s.id)), off = used.filter((s) => !seen(s));
  return `${head(d)}${tabs(d)}<section class="ob-total" data-testid="ob-total"><p class="ob-eye">Стоимость комплектации · цены для заказчика</p><strong>${rub(sum)}</strong>
      <div class="ob-total-l">${used.map((s) => `<div><span>${esc(s.title)}</span><b>${seen(s) ? rub(total(d.items.filter((x) => x.s === s.id))) : "готовится"}</b></div>`).join("")}</div>
      ${wait || off.length ? `<p class="ob-total-n">${[wait ? `На просчёте: ${wait}` : "", off.length ? `готовится: ${off.map((s) => `«${esc(s.title)}»`).join(", ")}` : ""].filter(Boolean).join("; ").replace(/^г/, "Г")}. В итог не входит.</p>` : ""}
      <div class="pj-actions"><button type="button" class="pj-btn sm" data-ob="file">${I.down} Смета PDF</button><button type="button" class="pj-btn sm" data-ob="file">${I.down} Смета Excel</button>${studio() ? addBtn("item", "Добавить позицию", "", true) + asBtn() : ""}</div></section>
    <section class="ob-sec" data-testid="ob-spec"><h2>Разделы</h2>${used.map((s) => specSection(d, s, d.items.filter((x) => x.s === s.id), { approve: true, withRoom: true, open: S.open === s.id })).join("") || `<p class="ob-empty">Позиций пока нет. Раздел появится с первой позицией.</p>`}</section>`;
}
const fileRow = (f) => `<button type="button" class="ob-row ob-file" data-ob="file" data-name="${esc((f.name + " " + f.meta).toLowerCase())}" data-testid="ob-file"><span class="ob-type">${esc(f.type)}</span><span><b>${esc(f.name)}</b><small>${esc(f.meta)}</small></span>${I.down}</button>`;
function files(d) {
  const all = seenFiles(d), groups = [...new Set(all.map((f) => f.g))], q = S.q.toLowerCase(), st = studio();
  const list = all.filter((f) => (S.group === "all" || f.g === S.group) && (!q || (f.name + " " + f.meta).toLowerCase().includes(q)));
  const docs = d.docs.map((x) => `<section class="pj-card ob-doc" data-testid="ob-doc"><div class="ob-sec-h"><div><h2>${esc(x.name)}</h2><p>${esc(x.meta)}</p></div>${chip(x)}</div>${x.status === "work" && !st ? "" : `<div class="pj-actions"><button type="button" class="pj-btn sm" data-ob="file">${I.eye} Открыть</button><button type="button" class="pj-btn sm" data-ob="file">${I.down} PDF</button></div>`}${approve(`doc:${x.id}`, x.name)}</section>`).join("");
  return `${head(d)}${tabs(d)}
    ${st ? `<div class="ob-addbar" data-testid="ob-addbar"><b>Приложить</b>${addBtn("doc", "Документ на согласование")}${addBtn("file", "Файл")}${asBtn()}</div>` : ""}${docs}
    ${all.length || st ? `<section class="ob-sec" data-testid="ob-files"><h2>${d.docs.length ? "Остальные файлы" : "Все файлы объекта"}</h2>
      ${all.length > 6 ? `<input class="ob-search" type="search" placeholder="Найти файл" value="${esc(S.q)}" aria-label="Найти файл" data-testid="ob-search"><div class="ob-chips">${["all", ...groups].map((g) => `<button type="button" data-ob-group="${g}" aria-pressed="${S.group === g}">${g === "all" ? "Все" : FILE_GROUPS[g]}</button>`).join("")}</div>` : ""}
      <div class="ob-files" data-ob-list>${list.map(fileRow).join("") || `<p class="ob-empty">${all.length ? "Ничего не найдено." : "Файлов пока нет."}</p>`}</div></section>` : ""}`;
}

/* Разметка объекта. В кабинете вид заказчика открывается на месте: плашка сверху возвращает к работе. */
export function objHtml(x) {
  S = x;
  const d = data();
  if (!tabsOf(d).includes(S.tab)) S.tab = "overview";
  if (S.tab !== "rooms") S.room = "";
  const as = inCab() && !studio() ? `<div class="ob-as" data-testid="ob-as"><span>${I.eye}<span><b>Так объект видит заказчик.</b> В макете можно ответить за него: согласовать или написать замечание.</span></span><button type="button" class="pj-btn sm" data-ob-view="studio" data-testid="ob-as-back">Вернуться к работе</button></div>` : "";
  const html = `<div class="ob-root ${inCab() ? "ob-embed" : ""}" data-ob-root="${esc(S.id)}" data-ob-mode="${S.view}" data-testid="ob-root">${as}${{ overview, rooms, spec, files }[S.tab](d)}</div>`;
  /* Проект дизайнера говорит «клиент» вместо «заказчик»: склонения совпадают. */
  return d.word ? objWord(html) : html;
}
export const objWord = (text) => String(text).replace(/Заказчик/g, "Клиент").replace(/заказчик/g, "клиент");

/* ───────── Окна: просмотр листа и общая форма «приложить» ───────── */
function ensure() {
  if ($("#ob-zoom")) return;
  document.body.insertAdjacentHTML("beforeend", `<dialog id="ob-zoom" class="ob-zoom ob-scope" aria-labelledby="ob-zoom-t"><div class="ob-zoom-h"><b id="ob-zoom-t"></b><button type="button" class="pj-btn sm" data-ob="close" data-testid="ob-zoom-close">Закрыть</button></div><div id="ob-zoom-b" class="ob-zoom-b"></div></dialog><dialog id="ob-dlg" class="ob-dlg ob-scope"></dialog><div id="ob-toast" class="ob-toast ob-scope" role="status" aria-live="polite"></div>`);
  $("#ob-dlg").addEventListener("submit", submit);
}
function openZoom(title, body) { ensure(); cur = S; $("#ob-zoom-t").textContent = title; $("#ob-zoom-b").innerHTML = body; $("#ob-zoom").showModal(); }
const field = (label, input) => `<label class="pj-field">${label}${input}</label>`;
const select = (name, opts, val) => `<select name="${name}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${v === val ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
const SAMPLE = [[/кух|гостин|столов/i, "living2"], [/спальн/i, "bedroom"], [/детск/i, "kids"], [/сануз|ванн|душ/i, "bath"], [/прихож|коридор|холл/i, "hall"]];
function openForm(kind, roomId) {
  ensure();
  const d = data(), roomsOpt = d.rooms.map((r) => [r.id, r.name]), r = d.rooms.find((x) => x.id === roomId);
  const kinds = r ? [...Object.keys(SHEETS).filter((k) => !(r.draws || []).includes(k)).map((k) => [`s:${k}`, SHEETS[k][0]]), ...Object.keys(ENG).filter((k) => !(r.eng || []).includes(k)).map((k) => [`e:${k}`, `Инженерия: ${ENG[k][0].toLowerCase()}`])] : [];
  if (kind === "draw" && !kinds.length) return S.notify("Все виды листов в это помещение уже добавлены.");
  const forms = {
    room: ["Новое помещение", `<div class="ob-chips" data-testid="ob-room-names">${ROOM_NAMES.filter((n) => !d.rooms.some((x) => x.name === n)).map((n) => `<button type="button" data-ob="pick:${esc(n)}">${esc(n)}</button>`).join("")}</div>` + field("Название", '<input name="name" maxlength="40" placeholder="Например: Кабинет" required>') + field("Площадь, м²", '<input name="area" inputmode="decimal" placeholder="12,5">') + `<p class="ob-hint">Помещение создаётся пустым. Заказчик увидит его после отправки.</p>`],
    pic: [`Визуализация · ${r?.name || ""}`, `<label class="ob-pick"><input name="pic" type="file" accept="image/*" data-testid="ob-f-pic" onchange="this.parentNode.querySelector('i').textContent=this.files[0]?this.files[0].name:'файл не выбран'"><span class="pj-btn">Выбрать картинку</span><i>файл не выбран</i></label>` + `<p class="ob-hint">JPG, PNG или WebP. Если файл не выбран, в макете подставится образец.</p>`],
    draw: [`Чертёж · ${r?.name || ""}`, field("Вид листа", select("kind", kinds, kinds[0]?.[0])) + `<p class="ob-hint">В макете лист строится схемой. В кабинете сюда загружается PDF или DWG.</p>`],
    file: ["Новый файл", field("Название", '<input name="name" maxlength="60" placeholder="Например: Развёртки стен" required>') + field("Куда", select("room", [["", "Все файлы объекта"], ...roomsOpt], roomId || "")) + `<p class="ob-hint">Файл: PDF, JPG или Excel. В макете файл не загружается.</p>`],
    item: ["Новая позиция", field("Позиция", '<input name="name" maxlength="80" placeholder="Например: Бра настенное" required>') + `<div class="ob-two">${field("Помещение", select("room", roomsOpt, roomId || roomsOpt[0]?.[0]))}${field("Раздел", select("s", d.sections.map((s) => [s.id, s.title]), d.sections[0]?.id))}</div><div class="ob-two">${field("Количество", '<input name="qty" inputmode="decimal" value="1" required>')}${field("Цена для заказчика, ₽", '<input name="price" inputmode="numeric" placeholder="0 — на просчёте">')}</div>`],
    doc: ["Документ на согласование", field("Название", '<input name="name" maxlength="60" placeholder="Например: Планировочное решение" required>') + `<p class="ob-hint">Заказчик увидит документ после отправки и ответит: согласовать или написать замечание.</p>`],
  };
  const [title, body] = forms[kind];
  cur = S;
  const dlg = $("#ob-dlg");
  dlg.innerHTML = `<form method="dialog" class="ob-form" data-form="${kind}" data-room="${esc(roomId || "")}" data-testid="ob-form"><h2>${esc(title)}</h2>${body}<div class="pj-actions"><button type="submit" class="pj-btn primary" data-testid="ob-form-save">Сохранить</button><button type="button" class="pj-btn" data-ob="close">Отмена</button></div></form>`;
  dlg.showModal();
}
function submit(e) {
  e.preventDefault();
  if (!cur) return;
  S = cur;
  const form = e.target, f = new FormData(form), d = data(), kind = form.dataset.form, name = String(f.get("name") || "").trim(), r = d.rooms.find((x) => x.id === form.dataset.room);
  const n = (v) => Number(String(v || "0").replace(",", ".").replace(/[^\d.]/g, "")) || 0;
  let text = "";
  if (kind === "room") {
    const area = n(f.get("area")) || 10, w = +Math.sqrt(area * 1.3).toFixed(1), id = `r${d.rooms.length + 1}-${Date.now() % 1000}`;
    d.rooms.push({ id, name, area, note: "", sheets: "", gallery: [], draws: [], plan: { w, h: +(area / w).toFixed(1), door: ["b", 0.3, 1.2], floor: "Покрытие уточняется", f: [] }, eng: [], status: "work" });
    S.tab = "rooms"; S.room = id; text = `Помещение «${name}» создано. Приложите материалы и отправьте заказчику.`;
  }
  if (kind === "pic" && r) {
    const file = form.querySelector('[name="pic"]').files?.[0], used = r.gallery.length;
    const sample = `assets/${(SAMPLE.find(([re]) => re.test(r.name)) || [0, ["living", "bedroom", "kids", "hall"][d.rooms.indexOf(r) % 4]])[1]}.webp`;
    const pic = file ? URL.createObjectURL(file) : used ? ["assets/living.webp", "assets/living2.webp", "assets/bedroom.webp"][used % 3] : sample;
    r.gallery.push(pic); r.cover ||= pic; text = file ? `Визуализация «${file.name}» приложена.` : "Приложен образец визуализации.";
  }
  if (kind === "draw" && r) { const [g, k] = String(f.get("kind")).split(":"); (g === "s" ? (r.draws ||= []) : (r.eng ||= [])).push(k); text = `Лист «${(g === "s" ? SHEETS : ENG)[k][0]}» приложен.`; }
  if (kind === "file") { d.files.unshift({ g: f.get("room") ? "design" : "docs", name, meta: `добавлен ${TODAY}`, type: "PDF", room: f.get("room") || undefined }); text = `Файл «${name}» приложен.`; }
  if (kind === "item") { d.items.push({ s: f.get("s"), room: f.get("room"), name, qty: n(f.get("qty")) || 1, unit: "шт", price: n(f.get("price")) }); text = `Позиция «${name}» добавлена в комплектацию.`; }
  if (kind === "doc") { d.docs.push({ id: `x${d.docs.length + 1}-${Date.now() % 1000}`, name, meta: `добавлен ${TODAY}`, status: "work" }); text = `Документ «${name}» добавлен. Отправьте его заказчику.`; }
  if (!text) return;
  d.updated = TODAY;
  $("#ob-dlg").close();
  const x = S; x.change(kind === "room"); S = x; x.notify(text);
}

let bound = false;
function bind() {
  if (bound || typeof document === "undefined") return;
  bound = true;
  const of = (el) => { const host = el.closest("[data-ob-root],[data-ob-for]"); return host ? reg.get(host.dataset.obRoot || host.dataset.obFor) : cur; };
  document.addEventListener("input", (e) => {
    if (!e.target.matches?.(".ob-search")) return;
    const x = of(e.target); if (!x) return;
    x.q = e.target.value; const q = x.q.toLowerCase();
    e.target.closest("[data-ob-root]").querySelectorAll("[data-ob-list] .ob-file").forEach((el) => { el.hidden = !!q && !el.dataset.name.includes(q); });
  });
  document.addEventListener("click", (e) => {
    const el = e.target.closest?.("[data-ob],[data-ob-tab],[data-ob-view],[data-ob-group]");
    if (!el) return;
    const x = of(el);
    if (!x) return;
    S = x;
    const done = (top) => { x.change(top); S = x; };
    if (el.tagName === "A") e.preventDefault();
    if (el.dataset.obView) { x.view = el.dataset.obView === "studio" ? "studio" : "client"; x.asking = ""; return done(true); }
    if (el.dataset.obTab) { x.tab = el.dataset.obTab; x.room = ""; x.asking = ""; x.open = ""; return done(true); }
    if (el.dataset.obGroup) { x.group = el.dataset.obGroup; return done(); }
    const [act, ...rest] = el.dataset.ob.split(":"), arg = rest.join(":"), d = data();
    if (act === "close") return ($("#ob-dlg").open ? $("#ob-dlg") : $("#ob-zoom")).close();
    if (act === "pick") { const input = $('#ob-dlg [name="name"]'); if (input) { input.value = arg; input.focus(); } return; }
    if (act === "rooms") { x.room = ""; return done(true); }
    if (act === "room") { x.tab = "rooms"; x.room = arg; x.asking = ""; return done(true); }
    if (act === "goto") { const [kind, id] = rest; x.asking = ""; if (kind === "room") { x.tab = "rooms"; x.room = id; } else if (kind === "spec") { x.tab = "spec"; x.open = id; } else x.tab = "files"; done(true); if (kind !== "room") document.querySelector(`[data-ob-root="${x.id}"] ${kind === "spec" ? `[data-testid="ob-spec-${id}"]` : `[data-key="${arg}"]`}`)?.scrollIntoView({ block: "center" }); return; }
    if (act === "img") return openZoom("Визуализация", `<img src="${esc(arg)}" alt="">`);
    if (act === "sheet") { const r = d.rooms.find((y) => y.id === rest[0]), k = rest[1]; return openZoom(`${(SHEETS[k] || ENG[k])[0]} · ${r.name}`, sheetSvg(r, k)); }
    if (act === "file") return x.notify("В макете файл не открывается. В кабинете откроется PDF или Excel.");
    if (act === "add") return openForm(rest[0], rest[1]);
    if (act === "send-all") { const list = approvables().filter((a) => a.status === "work" && a.ready); list.forEach((a) => Object.assign(find(a.key), { status: "wait", date: TODAY, remark: "" })); d.updated = TODAY; done(); return x.notify(`Отправлено заказчику на согласование: ${list.length}.`); }
    const o = find(arg);
    if (!o) return;
    if (act === "ask") { x.asking = arg; x.err = ""; done(); return $("#ob-ask")?.focus(); }
    if (act === "cancel") { x.asking = ""; x.err = ""; return done(); }
    if (act === "send-note") { const t = $("#ob-ask").value.trim(); if (!t) { x.err = "Напишите, что исправить: до 300 знаков."; done(); return $("#ob-ask").focus(); } Object.assign(o, { status: "note", remark: t, date: TODAY }); x.asking = ""; done(); return x.notify("Замечание отправлено исполнителю."); }
    if (act === "ok") { Object.assign(o, { status: "ok", date: TODAY }); x.asking = ""; done(); return x.notify("Согласовано. Исполнитель получил ответ."); }
    if (act === "change") { Object.assign(o, { status: "work", date: "", remark: "" }); d.updated = TODAY; done(); return x.notify("Согласование снято. Внесите изменения и отправьте заново."); }
    if (act === "send" || act === "resend") { Object.assign(o, { status: "wait", date: TODAY, remark: "" }); d.updated = TODAY; done(); return x.notify("Отправлено заказчику на согласование."); }
  });
}
