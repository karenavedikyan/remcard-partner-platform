// Профиль партнёра: что видит другой партнёр, открыв карточку из поиска. Демонстрационные данные.
import { partnerDirections, stageLabel } from "./partner-directory.js";

const IMG = "../client/assets/places/";
const DEMO = {
  default: {
    since: "март 2026", verified: true, rating: 4.8, reviews: 23, recommendedBy: 7,
    experience: "8 лет", team: "5 человек", reply: "в течение 2 часов",
    area: "до 50 км от города", hours: "Пн–Сб, 9:00–19:00",
    works: [["c1.webp", "Бригада на объекте"], ["c3.webp", "Монтаж и отделка"], ["c4.webp", "Проект и подбор материалов"], ["s2.webp", "Шоурум"], ["s3.webp", "Ассортимент"], ["c2.webp", "Строительный этап"], ["s1.webp", "Склад материалов"], ["s9.webp", "Образцы покрытий"], ["s10.webp", "Подбор в салоне"], ["c5.webp", "Подготовка основания"]],
    worksCount: 34,
    terms: [["Начало работ", "через 5–7 дней после согласования"], ["Выезд на замер", "бесплатно по городу"], ["Гарантия", "12 месяцев на работы"], ["Оплата", "по этапам, наличными или переводом"]],
    legal: "ИП · ИНН проверен",
    quotes: [["Сергей, Краснодар", "Сделали быстро и аккуратно, всё по смете."], ["Ольга, Новороссийск", "Хорошо объяснили, что и зачем. Рекомендую."]],
  },
  master: { rating: 4.9, reviews: 41, recommendedBy: 12, experience: "11 лет", team: "Работаю один", area: "Анапа", legal: "Самозанятый · ИНН проверен", works: [["c3.webp", "Монтаж двери"], ["c1.webp", "Бригада на объекте"], ["c4.webp", "Замер и подбор"], ["s2.webp", "Готовая работа"], ["s11.webp", "Подбор в шоуруме"], ["s3.webp", "Материалы"], ["c2.webp", "Подготовка проёма"], ["s9.webp", "Образцы"], ["s10.webp", "Салон"], ["c5.webp", "Объект"]], worksCount: 56, terms: [["Начало работ", "в течение 3 дней"], ["Выезд на замер", "бесплатно"], ["Гарантия", "24 месяца на монтаж"], ["Оплата", "после установки"]] },
};

const initials = (name) => String(name || "").split(/\s+/).slice(0, 2).map((s) => s[0] || "").join("").toUpperCase();
const stars = (n) => `<span class="pp-stars" aria-hidden="true">★</span>`;

export function partnerProfileHtml({ partner, dictionary, typeLabel, policy, actions, escape: esc }) {
  const d = { ...DEMO.default, ...(DEMO[partner.id] || {}) };
  const g = partnerDirections(partner);
  const names = (group) => g[group].map((id) => dictionary[group].find((x) => x.id === id)?.label).filter(Boolean);
  const products = names("products"), services = names("services");
  const stages = g.stages.map((id) => stageLabel(dictionary, id)).filter(Boolean);
  const isAgent = partner.type === "agent", isStore = partner.type === "store";
  const chips = (list) => `<div class="pp-chips">${list.map((v) => `<span>${esc(v)}</span>`).join("")}</div>`;
  const about = partner.about || (services.length
    ? `${partner.type === "specialist" ? "Выполняю" : "Выполняем"} работы: ${services.slice(0, 4).join(", ").toLowerCase()}${services.length > 4 ? " и другие" : ""}. Работаю по городу ${partner.city || ""}`.trim()
    : products.length ? `Предлагаем: ${products.slice(0, 4).join(", ").toLowerCase()}.` : "");
  const rates = partner.generalTerms || [];
  const cover = d.works[0]?.[0] || "c1.webp";
  const facts = [
    ["Опыт", d.experience], ["Команда", d.team], ["Отвечает", d.reply], ["На RemCard с", d.since],
  ];
  return `<div class="pp-profile" data-testid="partner-profile">
    <header class="pp-hero" style="--pp-cover:url('${IMG}${cover}')">
      <div class="pp-hero-bg" aria-hidden="true"></div>
      <div class="pp-hero-body">
        <span class="pp-avatar" aria-hidden="true">${esc(initials(partner.name))}</span>
        <div class="pp-hero-text">
          <span class="pp-kicker">${esc(typeLabel)}</span>
          <h3>${esc(partner.name)}</h3>
          <p class="pp-city">${esc(partner.city || "Город не указан")} · выезд: ${esc(d.area)}</p>
          <div class="pp-badges">
            ${d.rating ? `<span class="pp-badge pp-rating">${stars()} ${String(d.rating).replace(".", ",")} <small>${d.reviews} отзывов</small></span>` : ""}
            ${d.verified ? `<span class="pp-badge pp-ok">Проверен RemCard</span>` : ""}
            <span class="pp-badge">${esc(d.legal)}</span>
          </div>
        </div>
      </div>
    </header>

    <div class="pp-facts4">${facts.map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join("")}</div>

    ${about ? `<section><h4>О партнёре</h4><p>${esc(about)}</p></section>` : ""}

    <section><h4>Чем занимается</h4>
      ${services.length ? `<p class="pp-label">Работы и услуги</p>${chips(services)}` : ""}
      ${products.length ? `<p class="pp-label">Товары</p>${chips(products)}` : ""}
      ${stages.length ? `<p class="pp-label">На каких этапах ремонта</p>${chips(stages)}` : ""}
      ${!services.length && !products.length ? '<p class="pp-muted">Направления не указаны</p>' : ""}
    </section>

    ${isAgent ? "" : `<section><div class="pp-sec-head"><h4>${isStore ? "Фото и ассортимент" : "Портфолио"}</h4><span class="pp-muted">${d.worksCount} ${isStore ? "фото" : "работ"}</span></div>
      <div class="pp-gallery" data-pp-gallery='${esc(JSON.stringify(d.works.map(([f, t]) => [IMG + f, t])))}'>${d.works.slice(0, 6).map(([f, t], i) => `<figure><button type="button" class="pp-photo" data-pp-photo="${i}" aria-label="Открыть фото: ${esc(t)}"><img src="${IMG}${f}" alt="${esc(t)}" loading="lazy"><figcaption>${esc(t)}</figcaption></button></figure>`).join("")}</div>
      <button type="button" class="btn ghost pp-more" data-pp-photo="0">Смотреть все фото (${d.works.length} из ${d.worksCount} · демо)</button></section>`}

    <section><div class="pp-sec-head"><h4>Отзывы и рекомендации</h4></div>
      <div class="pp-social"><div><b>${d.recommendedBy}</b><span>партнёров RemCard рекомендуют</span></div><div><b>${d.reviews}</b><span>отзывов клиентов</span></div></div>
      ${d.quotes.map(([a, t]) => `<blockquote><p>${esc(t)}</p><cite>${esc(a)}</cite></blockquote>`).join("")}
    </section>

    ${isAgent ? "" : `<section><h4>Как работает</h4>
      <dl class="pp-terms">${d.terms.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}${isStore ? `<div><dt>Часы работы</dt><dd>${esc(d.hours)}</dd></div>` : ""}</dl></section>

    <section><h4>Условия приёма сертификата</h4>
      <div class="pp-facts"><div><span>Срок скидки</span><b>${esc(policy.days)} дней</b></div><div><span>Покупок</span><b>${esc(policy.operations)}</b></div></div>
      ${rates.length ? `<dl class="dp-category-rates">${rates.map((r) => `<div><dt>${esc(r.name)}</dt><dd><strong>${esc(r.limit)}%</strong></dd></div>`).join("")}</dl><p class="pp-muted">Скидка клиенту + бонус рекомендателю</p>` : '<p class="pp-muted">Проценты согласуются при запросе условий.</p>'}
    </section>`}

    <section class="pp-contacts"><h4>Контакты</h4>
      <p class="pp-lock">Телефон, мессенджеры и адрес откроются после согласования условий. Пока можно написать запрос через RemCard.</p></section>

    <div class="pp-actions pp-sticky">${actions}</div>
    <p class="pp-muted pp-demo">Прототип · демонстрационные данные</p>
  </div>`;
}

export function cardMeta(partner) {
  const d = { ...DEMO.default, ...(DEMO[partner.id] || {}) };
  const agent = partner.type === "agent";
  return { rating: agent ? null : d.rating, reviews: d.reviews, verified: d.verified, portfolio: agent ? 0 : d.worksCount, store: partner.type === "store" };
}

// Просмотр фото: на весь экран, стрелки, свайп, клавиатура.
let viewer = null;
function closeViewer() {
  if (!viewer) return;
  document.removeEventListener("keydown", viewer.key, true);
  viewer.el.remove(); viewer.back?.focus?.(); viewer = null;
}
function openViewer(list, start, back) {
  closeViewer();
  let i = start;
  const el = document.createElement("div");
  el.className = "pp-viewer"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Просмотр фото");
  el.innerHTML = `<button type="button" class="pp-v-close" aria-label="Закрыть просмотр">×</button>
    <button type="button" class="pp-v-nav pp-v-prev" aria-label="Предыдущее фото">‹</button>
    <figure><img alt=""><figcaption></figcaption></figure>
    <button type="button" class="pp-v-nav pp-v-next" aria-label="Следующее фото">›</button>
    <div class="pp-v-count" aria-live="polite"></div>
    <div class="pp-v-thumbs">${list.map(([u, t], k) => `<button type="button" data-k="${k}" aria-label="Фото ${k + 1}: ${t.replace(/"/g, "")}"><img src="${u}" alt=""></button>`).join("")}</div>`;
  const show = (n) => {
    i = (n + list.length) % list.length;
    const img = el.querySelector("figure img"); img.src = list[i][0]; img.alt = list[i][1];
    el.querySelector("figcaption").textContent = list[i][1];
    el.querySelector(".pp-v-count").textContent = `${i + 1} из ${list.length}`;
    el.querySelectorAll(".pp-v-thumbs button").forEach((b, k) => b.classList.toggle("is-on", k === i));
  };
  const key = (e) => {
    if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); closeViewer(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); show(i + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); show(i - 1); }
  };
  el.addEventListener("click", (e) => {
    if (e.target.closest(".pp-v-close") || e.target === el) closeViewer();
    else if (e.target.closest(".pp-v-prev")) show(i - 1);
    else if (e.target.closest(".pp-v-next")) show(i + 1);
    else { const t = e.target.closest(".pp-v-thumbs button"); if (t) show(Number(t.dataset.k)); }
  });
  let x0 = null;
  el.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  el.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1)); x0 = null; }, { passive: true });
  (back?.closest("dialog") || document.body).append(el);
  document.addEventListener("keydown", key, true);
  viewer = { el, key, back };
  show(i);
  el.querySelector(".pp-v-close").focus();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-pp-photo]");
  if (!b) return;
  const g = b.closest(".pp-profile")?.querySelector("[data-pp-gallery]");
  if (!g) return;
  e.preventDefault(); e.stopPropagation();
  openViewer(JSON.parse(g.dataset.ppGallery), Number(b.dataset.ppPhoto), b);
}, true);
