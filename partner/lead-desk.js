/* Общий кабинет магазина и компании (22.12.2026): главная с плитками разделов и вкладки раздела «Клиенты».
   Модуль только размечает: цифры и списки приходят из разделов-владельцев (обращения, каталог, калькулятор, проекты).
   Порядок разделов один для меню, нижней панели телефона и плиток главной: сначала главные, затем остальные. */
export const LEAD_NAV_MAIN = ["home", "install", "routes", "clients", "calc", "goods", "wallet"];
export const LEAD_NAV_MORE = ["scanner", "recommendations", "partners", "team", "procurement", "care", "profile"];

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const plural = (n, one, few, many) => { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many; };

/* Раздел «Клиенты» (29.12.2026): вкладки «Обращения» и «У партнёров». Просчёты, заказы, закупки и задания — в «Калькуляторе».
   "requests" — открыта карточка заявки с сайта или от мастера (её открывают из обращения), "" — список обращений. */
const tabs = new Map();
export const deskTab = (key) => tabs.get(key) || "";
export const setDeskTab = (key, tab) => { tabs.set(key, tab === "requests" ? tab : ""); };

/* Главная: крупные плитки главных разделов (цифра и входы внутрь раздела) и ряд остальных разделов.
   tiles: [{ key, icon, title, note, value, unit, chips: [{ id, label, count, hot }] }]; rest: [{ key, icon, title, count }]. */
export function leadHomeHtml({ icon, tiles, rest }) {
  const chip = (c) => `<button type="button" class="ld-chip${c.hot ? " is-hot" : ""}" data-ld-action="tab:${esc(c.id)}" data-testid="ld-chip-${esc(c.id)}">${esc(c.label)}${c.count != null ? `<em>${esc(c.count)}</em>` : ""}</button>`;
  const tile = (t, n) => `<article class="ld-tile${tiles.length % 2 && n === 0 ? " ld-tile--wide" : ""}" data-testid="ld-tile-${esc(t.key)}">
      <button type="button" class="ld-tile-main" data-action="nav:${esc(t.key)}">
        <span class="ld-ico">${icon(t.icon)}</span>
        <span class="ld-tile-text"><strong>${esc(t.title)}</strong><small>${esc(t.note)}</small></span>
        ${t.value != null ? `<span class="ld-num"><b>${esc(t.value)}</b><small>${esc(t.unit || "")}</small></span>` : ""}
        <span class="ld-go" aria-hidden="true">${icon("arrow-right")}</span>
      </button>
      ${t.chips?.length ? `<div class="ld-chips">${t.chips.map(chip).join("")}</div>` : ""}
    </article>`;
  const mini = (m) => `<button type="button" class="ld-mini" data-action="nav:${esc(m.key)}" data-testid="ld-mini-${esc(m.key)}">${icon(m.icon)}<span>${esc(m.title)}</span>${m.count ? `<em>${esc(m.count)}</em>` : ""}</button>`;
  return `<section class="ld-home" data-testid="ld-home" aria-label="Разделы кабинета">
    <div class="ld-grid">${tiles.map(tile).join("")}</div>
    ${rest.length ? `<div class="ld-rest" style="--ld-cols:${rest.length <= 5 ? rest.length : Math.ceil(rest.length / 2)}">${rest.map(mini).join("")}</div>` : ""}
  </section>`;
}

/* Кнопка «Калькулятор» — одна для «Клиентов» и «Каталога». Открывает список калькуляторов партнёра
   (по товарам и услугам из профиля, закреплённые и недавние) и «Все калькуляторы». calcs: [{ id, title }]. */
export function calcPickerHtml({ icon, calcs = [], accent = false, tid = "ld-calc", label = "Калькулятор", fresh = false, client = "", src = "" }) {
  /* client — расчёт из обращения: клиент и источник обращения переходят в расчёт. */
  const cls = `btn${accent ? " primary" : ""} ld-calc`, ico = icon(fresh ? "plus" : "calculator"), mod = fresh ? ":new" : "", who = client ? ` data-ld-client="${esc(client)}" data-ld-src="${esc(src)}"` : "";
  if (!calcs.length) return `<button type="button" class="${cls}" data-ld-action="calc:index"${who} data-testid="${tid}">${ico}<span>${esc(label)}</span></button>`;
  /* «Новый расчёт»: когда калькулятор у партнёра один, кнопка открывает его сразу, без списка. */
  if (fresh && calcs.length === 1) return `<button type="button" class="${cls}" data-ld-action="calc:${esc(calcs[0].id)}${mod}"${who} data-testid="${tid}">${ico}<span>${esc(label)}</span></button>`;
  return `<details class="ld-pick" data-testid="${tid}-pick">
    <summary class="${cls}" data-testid="${tid}">${ico}<span>${esc(label)}</span><span class="ld-pick-arrow">${icon("chevron-down")}</span></summary>
    <div class="ld-pick-menu" role="menu" aria-label="Выберите калькулятор">
      ${calcs.map((c) => `<button type="button" role="menuitem" data-ld-action="calc:${esc(c.id)}${mod}"${who} data-testid="${tid}-${esc(c.id)}">${esc(c.title)}</button>`).join("")}
      <button type="button" role="menuitem" class="ld-pick-all" data-ld-action="calc:index"${who} data-testid="${tid}-index">${icon("layout-grid")}<span>Все калькуляторы</span></button>
    </div>
  </details>`;
}

/* Раздел «Клиенты»: один ряд вкладок и кнопка калькулятора. items: [{ id, label, count }]. */
export function leadClientsHtml({ icon, items, active, body, list, calcs }) {
  const head = list
    ? `<div class="ld-tabrow"><div class="or-tabs ld-tabs" role="tablist" aria-label="Клиенты">${items.map((t) => `<button type="button" class="or-tab ${t.id === active ? "is-on" : ""}" role="tab" aria-selected="${t.id === active}" data-ld-action="tab:${esc(t.id)}" data-testid="ld-tab-${esc(t.id)}">${esc(t.label)}${t.count ? `<em class="ld-tab-n">${esc(t.count)}</em>` : ""}</button>`).join("")}</div>
        ${calcPickerHtml({ icon, calcs })}</div>`
    : "";
  return `<div class="ld-clients" data-ld-tab="${esc(active)}" data-testid="ld-clients">${head}${body}</div>`;
}

let bound = false;
export function hydrateLeadDesk(config) {
  if (bound) return;
  bound = true;
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") document.querySelectorAll(".ld-pick[open]").forEach((d) => { d.removeAttribute("open"); d.querySelector("summary")?.focus(); }); });
  /* Открытый список целиком виден над нижним меню телефона. */
  document.addEventListener("toggle", (e) => { if (e.target.matches?.(".ld-pick[open]")) e.target.querySelector(".ld-pick-menu")?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, true);
  document.addEventListener("click", (e) => {
    /* Список калькуляторов закрывается по клику мимо него. */
    document.querySelectorAll(".ld-pick[open]").forEach((d) => { if (!d.contains(e.target)) d.removeAttribute("open"); });
    const el = e.target.closest?.("[data-ld-action]");
    if (!el) return;
    const [act, arg, mod] = el.dataset.ldAction.split(":");
    if (act === "tab") config.tab(arg);
    if (act === "calc") { el.closest(".ld-pick")?.removeAttribute("open"); config.calc(arg || "", mod === "new", el.dataset.ldClient ? { client: el.dataset.ldClient, src: el.dataset.ldSrc || "" } : null); }
  });
}
