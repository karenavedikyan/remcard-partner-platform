// Профиль партнёра и данные для карточки в поиске: что видит другой партнёр. Демонстрационные данные.
import { partnerDirections, stageLabel, partnerWorkMode } from "./partner-directory.js?v=wm1";
import "../work-mode-core.js";

const IMG = "../client/assets/places/";
// Поля профиля. Заполняет партнёр: tagline, about, logo, experience, team, area, segment, brands, hours, terms, works.
// Считает RemCard: since, verified, legal, rating, reviews, recommendedBy, recommenders, mutual, reply.
const BASE = {
  tagline: "", about: "", logo: "", since: "", verified: false, legal: "",
  rating: null, reviews: 0, recommendedBy: 0, recommenders: [], mutual: 0,
  experience: "", team: "", reply: "", area: "", segment: "", brands: [], hours: "",
  works: [], worksCount: 0, terms: [], quotes: [],
};
const DEMO = {
  tile: {
    tagline: "Плитка и керамогранит со склада в Анапе",
    about: "Салон плитки и керамогранита. Держим на складе ходовые коллекции, помогаем с раскладкой и считаем количество по плану помещения. Работаем с частными клиентами, дизайнерами и бригадами.",
    logo: "s1.webp", since: "март 2026", verified: true, legal: "ИП · ИНН проверен",
    rating: 4.8, reviews: 23, recommendedBy: 7, recommenders: ["Дом материалов", "Мастерская интерьера"], mutual: 2,
    experience: "8 лет", team: "5 человек", reply: "~2 часа", area: "по Анапе и району", segment: "Средний и премиум",
    brands: ["Kerama Marazzi", "Italon", "Cersanit"], hours: "Пн–Сб, 9:00–19:00",
    works: [["s1.webp", "Шоурум керамогранита"], ["s10.webp", "Тротуарная плитка на площадке"], ["s4.webp", "Склад: клей и смеси"], ["s5.webp", "Подбор цвета затирки"], ["s2.webp", "Зал напольных покрытий"]],
    worksCount: 34,
    terms: [["Наличие", "ходовые коллекции со склада"], ["Доставка", "по Анапе на следующий день"], ["Возврат", "целые коробки в течение 14 дней"], ["Оплата", "наличные, карта, счёт для юрлиц"]],
    quotes: [["Сергей", "Анапа", "октябрь 2026", "Керамогранит для ванной", 5, "Посчитали раскладку по плану, плитки хватило без остатков."], ["Ольга", "Новороссийск", "сентябрь 2026", "Плитка для кухни", 5, "Привезли на следующий день и подняли на этаж."]],
  },
  light: {
    tagline: "Светильники и расчёт освещения под интерьер",
    about: "Подбираем свет под планировку: считаем количество точек, подбираем светильники и лампы по сценариям. Шоурум в Краснодаре.",
    since: "ноябрь 2026", legal: "ООО · ИНН указан",
    experience: "3 года", team: "2 человека", area: "по Краснодару", segment: "Средний", hours: "Ежедневно, 10:00–20:00",
    works: [["s3.webp", "Шоурум освещения"]], worksCount: 1,
    terms: [["Наличие", "под заказ, 5–10 дней"], ["Оплата", "карта, счёт для юрлиц"]],
  },
  repair: {
    tagline: "Ремонт квартир под ключ с фиксированной сметой",
    about: "Делаем ремонт под ключ в новостройках и вторичке. Смета фиксируется в договоре, этапы сдаём по акту. Закупку материалов берём на себя или работаем с магазином клиента.",
    since: "январь 2026", verified: true, legal: "ООО · ИНН проверен",
    rating: 4.7, reviews: 15, recommendedBy: 4, recommenders: ["Дом материалов"], mutual: 1,
    experience: "6 лет", team: "14 человек", reply: "~4 часа", area: "Краснодар и пригород до 30 км", segment: "Средний",
    works: [["c1.webp", "Приёмка этапа на объекте"], ["c3.webp", "Монтаж кондиционера"], ["c4.webp", "Согласование проекта"], ["c2.webp", "Кладка стен, частный дом"]],
    worksCount: 18,
    terms: [["Начало работ", "через 5–7 дней после договора"], ["Выезд на замер", "бесплатно по городу"], ["Гарантия", "12 месяцев на работы"], ["Оплата", "по этапам, по договору"]],
    quotes: [["Андрей", "Краснодар", "ноябрь 2026", "Ремонт двухкомнатной квартиры", 5, "Сдали в срок, смета не выросла."], ["Марина", "Краснодар", "август 2026", "Ремонт санузла", 4, "Аккуратно, на связи каждый день. Задержали на три дня из-за плитки."]],
  },
  master: {
    tagline: "Установка межкомнатных и входных дверей",
    about: "Ставлю межкомнатные и входные двери, делаю доборы, наличники и скрытые короба. Работаю по Новороссийску, выезжаю в Анапу и Геленджик.",
    since: "февраль 2026", verified: true, legal: "Самозанятый · ИНН проверен",
    rating: 4.9, reviews: 41, recommendedBy: 12, recommenders: ["Дом материалов", "Керамика Юг"], mutual: 1,
    experience: "11 лет", team: "Работаю один", reply: "~1 час", area: "Новороссийск, Анапа, Геленджик", segment: "Любой",
    works: [["s6.webp", "Модели дверей, которые ставлю чаще всего"], ["c1.webp", "Замер проёмов на объекте"], ["s2.webp", "Подбор двери под напольное покрытие"]],
    worksCount: 56,
    terms: [["Начало работ", "в течение 3 дней"], ["Выезд на замер", "бесплатно"], ["Гарантия", "24 месяца на монтаж"], ["Оплата", "после установки"]],
    quotes: [["Игорь", "Новороссийск", "ноябрь 2026", "Установка 6 дверей", 5, "Приехал вовремя, за день поставил все двери, убрал за собой."], ["Елена", "Анапа", "октябрь 2026", "Входная дверь", 5, "Объяснил, какой добор нужен, и не взял лишнего."]],
  },
  recommender: {
    tagline: "Рекомендую клиентам проверенных мастеров и магазины",
    about: "Веду клиентов после покупки квартиры: помогаю собрать команду на ремонт и подобрать магазины.",
    since: "апрель 2026", verified: true, legal: "Самозанятый · ИНН проверен", reply: "~3 часа", area: "Краснодар",
  },
  materials: {
    tagline: "Строительные и отделочные материалы со своего склада",
    about: "Склад и магазин материалов: смеси, кирпич, кровля, краски, напольные покрытия и двери. Доставка своим транспортом.",
    logo: "s4.webp", since: "январь 2026", verified: true, legal: "ООО · ИНН проверен",
    rating: 4.6, reviews: 58, recommendedBy: 19, recommenders: ["Мастерская интерьера", "Ремонт и комфорт"], mutual: 1,
    experience: "12 лет", team: "30 человек", reply: "~1 час", area: "по Краснодару и краю", segment: "Эконом и средний", hours: "Ежедневно, 8:00–20:00",
    works: [["s4.webp", "Склад сухих смесей"], ["s7.webp", "Кирпич на площадке"], ["s9.webp", "Образцы кровли и фасада"], ["s5.webp", "Отдел красок"], ["s8.webp", "Отгрузка щебня"]],
    worksCount: 27,
    terms: [["Наличие", "со склада"], ["Доставка", "в день заказа по городу"], ["Возврат", "по чеку в течение 14 дней"], ["Оплата", "наличные, карта, счёт для юрлиц"]],
    quotes: [["Виктор", "Краснодар", "ноябрь 2026", "Смеси и кирпич", 5, "Привезли в тот же день, разгрузили манипулятором."]],
  },
  interior: {
    tagline: "Дизайн-проект и комплектация интерьера",
    about: "Делаем дизайн-проект, подбираем отделку и мебель, ведём авторский надзор.",
    since: "февраль 2026", verified: true, legal: "ИП · ИНН проверен",
    rating: 4.9, reviews: 12, recommendedBy: 6, recommenders: ["Дом материалов"], mutual: 1,
    experience: "9 лет", team: "4 человека", reply: "~2 часа", area: "Краснодар, удалённо по России", segment: "Средний и премиум",
    works: [["c4.webp", "Работа над проектом"], ["c1.webp", "Авторский надзор"], ["s2.webp", "Подбор отделки"], ["c3.webp", "Монтаж по проекту"]],
    worksCount: 21,
    terms: [["Начало работ", "через 3–5 дней после договора"], ["Выезд на замер", "бесплатно по городу"], ["Оплата", "по этапам, по договору"]],
    quotes: [["Наталья", "Краснодар", "октябрь 2026", "Дизайн-проект квартиры", 5, "Проект уложился в бюджет, на объекте бывали каждую неделю."]],
  },
};

const data = (partner) => ({ ...BASE, ...(DEMO[partner.id] || {}) });
const initials = (name) => String(name || "").replace(/[«»"]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase();
const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; };
const num = (v) => String(v).replace(".", ",");
const sinceGen = (s) => s.replace(/^(\S+)/, (m) => ({ январь: "января", февраль: "февраля", март: "марта", апрель: "апреля", май: "мая", июнь: "июня", июль: "июля", август: "августа", сентябрь: "сентября", октябрь: "октября", ноябрь: "ноября", декабрь: "декабря" }[m] || m));
const ICON = {
  star: '<svg class="pp-i pp-i-star" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>',
  check: '<svg class="pp-i pp-i-check" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8l2.6 1.9 3.2-.1 1 3.1 2.6 1.9-1 3 1 3.1-2.6 1.9-1 3-3.2-.1L12 22.2l-2.6-1.9-3.2.1-1-3-2.6-1.9 1-3.1-1-3 2.6-1.9 1-3.1 3.2.1z"/><path fill="none" stroke="var(--surface)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M8.3 12.2l2.5 2.5 4.9-5"/></svg>',
  photo: '<svg class="pp-i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="8.5" cy="10" r="1.6" fill="currentColor"/><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  arrow: '<svg class="pp-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  back: '<svg class="pp-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
export const profileIcon = ICON;

export function partnerLogo(partner, esc, size = "") {
  const d = data(partner);
  const tone = { store: "store", company: "company", specialist: "specialist", agent: "agent" }[partner.type] || "company";
  return d.logo
    ? `<span class="pr-logo pr-logo-photo ${size}"><img src="${IMG}${d.logo}" alt="" loading="lazy"></span>`
    : `<span class="pr-logo pr-logo-${tone} ${size}" aria-hidden="true">${esc(initials(partner.name) || "?")}</span>`;
}

// Данные для карточки в общем списке.
export function cardMeta(partner) {
  const d = data(partner);
  const agent = partner.type === "agent";
  return {
    tagline: d.tagline, verified: d.verified, since: d.since, reply: d.reply,
    rating: agent ? null : d.rating, reviews: agent ? 0 : d.reviews, recommendedBy: d.recommendedBy,
    portfolio: agent ? 0 : d.worksCount, store: partner.type === "store",
  };
}
// Строка доверия для карточки: рейтинг, отзывы, рекомендации, наличие портфолио.
export function trustLineHtml(partner) {
  const m = cardMeta(partner);
  const parts = [];
  if (m.rating) parts.push(`<span class="pc-rate">${ICON.star}<b>${num(m.rating)}</b></span><span>${m.reviews} ${plural(m.reviews, "отзыв", "отзыва", "отзывов")}</span>`);
  else if (partner.type === "agent") { if (m.since) parts.push(`<span>На RemCard с ${sinceGen(m.since)}</span>`); }
  else parts.push(`<span>Пока без отзывов${m.since ? ` · на RemCard с ${sinceGen(m.since)}` : ""}</span>`);
  if (m.recommendedBy) parts.push(`<span>${plural(m.recommendedBy, "Рекомендует", "Рекомендуют", "Рекомендуют")} ${m.recommendedBy} ${plural(m.recommendedBy, "партнёр", "партнёра", "партнёров")}</span>`);
  if (m.portfolio) parts.push(`<span class="pc-photos">${ICON.photo}${m.portfolio} фото</span>`);
  return `<p class="pc-trust">${parts.map((x) => `<span class="pc-trust-item">${x}</span>`).join("")}</p>`;
}

export function partnerProfileHtml({ partner, dictionary, typeLabel, policy, actions, status = "", escape: esc }) {
  const d = data(partner);
  const g = partnerDirections(partner);
  const names = (group) => g[group].map((id) => dictionary[group].find((x) => x.id === id)?.label).filter(Boolean);
  const wm = partnerWorkMode(partner, dictionary, 99);
  const products = names("products"), services = wm.kinds;
  const stages = g.stages.map((id) => stageLabel(dictionary, id)).filter(Boolean);
  const tkWorks = globalThis.RCWorkMode.WORKS.map((id) => dictionary.services.find((x) => x.id === id)?.label).filter(Boolean);
  const isAgent = partner.type === "agent", isStore = partner.type === "store";
  const chips = (list) => `<div class="pp-chips">${list.map((v) => `<span>${esc(v)}</span>`).join("")}</div>`;
  const rates = partner.generalTerms || [];
  const percents = rates.map((r) => Number(r.limit)).filter(Number.isFinite);
  const pool = !percents.length ? "" : Math.min(...percents) === Math.max(...percents) ? `${percents[0]}%` : `${Math.min(...percents)}–${Math.max(...percents)}%`;
  const works = isAgent ? [] : d.works;
  const facts = [["Опыт", d.experience], ["Команда", d.team], ["Отвечает", d.reply], ["Ценовой сегмент", isAgent ? "" : d.segment]].filter(([, v]) => v);
  const trust = [
    d.rating && !isAgent ? `<li class="pp-rate">${ICON.star}<b>${num(d.rating)}</b><span>${d.reviews} ${plural(d.reviews, "отзыв", "отзыва", "отзывов")}</span></li>` : "",
    d.verified ? `<li class="pp-ok">${ICON.check}Проверен RemCard</li>` : "",
    d.legal ? `<li>${esc(d.legal)}</li>` : "",
    d.since ? `<li>На RemCard с ${esc(sinceGen(d.since))}</li>` : "",
  ].filter(Boolean).join("");
  const mosaic = works.length ? `<section class="pp-portfolio" aria-label="${isStore ? "Фото и ассортимент" : "Портфолио"}">
      <div class="pp-sec-head"><h4>${isStore ? "Фото и ассортимент" : "Портфолио"}</h4><span class="pp-muted">${d.worksCount} фото</span></div>
      <div class="pp-mosaic pp-n${Math.min(works.length, 5)}" data-pp-gallery='${esc(JSON.stringify(works.map(([f, t]) => [IMG + f, t])))}'>
        ${works.slice(0, 5).map(([f, t], i) => `<button type="button" class="pp-photo" data-pp-photo="${i}" aria-label="Открыть фото: ${esc(t)}"><img src="${IMG}${f}" alt="${esc(t)}" loading="lazy"></button>`).join("")}
        ${works.length > 1 ? `<button type="button" class="pp-all" data-pp-photo="0">${ICON.photo}Все фото · ${d.worksCount}</button>` : ""}
      </div></section>` : "";
  const rows = [
    wm.turnkey ? ["Как работает", `<div class="pp-format" data-testid="pp-format"><b>Ремонт под ключ · от А до Я</b><p class="pp-muted">Ведёт объект целиком, на всех этапах ремонта. Входит: ${esc(tkWorks.join(", ").toLowerCase())}.</p></div>`] : null,
    services.length ? [wm.turnkey ? "Также отдельно" : "Отдельные виды работ", chips(services)] : null,
    products.length ? ["Товары", chips(products)] : null,
    wm.turnkey ? null : stages.length ? ["Этапы ремонта", chips(stages)] : null,
    isStore && d.brands.length ? ["Бренды", `<p>${esc(d.brands.join(", "))}</p>`] : null,
    d.area ? [isStore ? "Доставка" : "Где работает", `<p>${esc(d.area)}</p>`] : null,
  ].filter(Boolean);
  const recNames = d.recommenders.slice(0, 2);
  const recRest = d.recommendedBy - recNames.length;
  const social = `<div class="pp-social">
      ${d.rating && !isAgent ? `<div class="pp-score"><b>${num(d.rating)}</b><div><span class="pp-stars" role="img" aria-label="Оценка ${num(d.rating)} из 5">${ICON.star.repeat(5)}</span><span class="pp-muted">${d.reviews} ${plural(d.reviews, "отзыв", "отзыва", "отзывов")} клиентов</span></div></div>` : ""}
      ${d.recommendedBy ? `<div class="pp-recs"><div class="pp-rec-stack" aria-hidden="true">${recNames.map((n) => `<span>${esc(initials(n))}</span>`).join("")}${recRest > 0 ? `<span>+${recRest}</span>` : ""}</div><div><b>${plural(d.recommendedBy, "Рекомендует", "Рекомендуют", "Рекомендуют")} ${d.recommendedBy} ${plural(d.recommendedBy, "партнёр", "партнёра", "партнёров")} RemCard</b><span class="pp-muted">${esc(recNames.join(", "))}${recRest > 0 ? ` и ещё ${recRest}` : ""}</span>${d.mutual ? `<span class="pp-mutual">${d.mutual} ${plural(d.mutual, "из них ваш партнёр", "из них ваши партнёры", "из них ваши партнёры")}</span>` : ""}</div></div>` : ""}
    </div>`;
  const reviews = d.quotes.length
    ? `<ul class="pp-reviews">${d.quotes.map(([a, city, date, work, rate, text]) => `<li><div class="pp-review-head"><b>${esc(a)}</b><span class="pp-rate-s">${ICON.star}${rate}</span></div><p>${esc(text)}</p><span class="pp-muted">${esc(work)} · ${esc(city)} · ${esc(date)}</span></li>`).join("")}</ul>`
    : `<p class="pp-empty">${isAgent ? "Отзывы клиентов собираются только у магазинов, компаний и мастеров." : `Отзывов пока нет${d.since ? `: партнёр на RemCard с ${esc(sinceGen(d.since))}` : ""}. Оценка появится после первых покупок по сертификатам.`}</p>`;
  const deal = `<div class="pp-deal">
      <h4>${isAgent ? "Сотрудничество" : "Условия для рекомендателя"}</h4>
      ${isAgent ? '<p class="pp-muted">Агент рекомендует партнёров своим клиентам и не принимает сертификаты. Условия согласуются по запросу.</p>' : `
      <div class="pp-pool"><b>${pool || "По запросу"}</b><span>${pool ? `${rates.length === 1 && rates[0].name ? `${esc(rates[0].name)}. ` : ""}Скидка клиенту + бонус рекомендателю` : "Общие условия пока не опубликованы. Можно запросить персональное предложение."}</span></div>
      ${rates.length > 1 ? `<dl class="pp-rates">${rates.map((r) => `<div><dt>${esc(r.name)}</dt><dd>${esc(r.limit)}%</dd></div>`).join("")}</dl>` : ""}
      <dl class="pp-rates pp-cert"><div><dt>Срок скидки по сертификату</dt><dd>${esc(policy.days)} дней</dd></div><div><dt>Покупок по сертификату</dt><dd>${esc(policy.operations)}</dd></div></dl>`}
      ${status}
      <div class="pp-actions">${actions}</div>
      <p class="pp-lock">Телефон, мессенджеры и адрес откроются после согласования условий.</p>
    </div>`;
  return `<div class="pp-profile" data-testid="partner-profile">
    <button type="button" class="pp-back" data-action="partner-hub">${ICON.back}К списку партнёров</button>
    <header class="pp-head">
      ${partnerLogo(partner, esc, "pp-logo")}
      <div class="pp-head-text">
        <h3>${esc(partner.name)}</h3>
        <p class="pp-sub">${esc(typeLabel)} · ${esc(partner.city || "Город не указан")}</p>
        ${d.tagline ? `<p class="pp-tagline">${esc(d.tagline)}</p>` : ""}
        ${trust ? `<ul class="pp-trust">${trust}</ul>` : ""}
      </div>
    </header>
    ${mosaic}
    <div class="pp-cols">
      <div class="pp-main">
        ${facts.length ? `<dl class="pp-factrow pp-f${facts.length}">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}
        ${d.about ? `<section><h4>О партнёре</h4><p class="pp-about">${esc(d.about)}</p></section>` : ""}
        <section><h4>Чем занимается</h4>
          ${rows.length ? `<dl class="pp-rows">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>` : '<p class="pp-empty">Направления не указаны</p>'}
        </section>
        <section><h4>Отзывы и рекомендации</h4>${d.rating || d.recommendedBy ? social : ""}${reviews}</section>
        ${isAgent || !(d.terms.length || d.hours) ? "" : `<section><h4>Как работает</h4>
          <dl class="pp-terms">${d.terms.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}${d.hours ? `<div><dt>Часы работы</dt><dd>${esc(d.hours)}</dd></div>` : ""}</dl></section>`}
      </div>
      <aside class="pp-side" aria-label="Условия сотрудничества">${deal}</aside>
    </div>
    <div class="pp-sticky"><div class="pp-sticky-info">${isAgent ? "<b>Агент</b><span>условия по запросу</span>" : `<b>${pool || "По запросу"}</b><span>${pool ? "скидка + бонус" : "условия партнёра"}</span>`}</div><div class="pp-actions">${actions}</div></div>
    <p class="pp-muted pp-demo">Прототип · демонстрационные данные</p>
  </div>`;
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
