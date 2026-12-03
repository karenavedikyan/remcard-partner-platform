// Профиль партнёра: что видит другой партнёр, открыв карточку из поиска. Демонстрационные данные.
import { partnerDirections, stageLabel } from "./partner-directory.js";


const initials = (name) => String(name || "").split(/\s+/).slice(0, 2).map((s) => s[0] || "").join("").toUpperCase();

export function partnerProfileHtml({ partner, dictionary, typeLabel, policy, actions, escape: esc }) {
  const g = partnerDirections(partner);
  const names = (group) => g[group].map((id) => dictionary[group].find((x) => x.id === id)?.label).filter(Boolean);
  const products = names("products"), services = names("services");
  const stages = g.stages.map((id) => stageLabel(dictionary, id)).filter(Boolean);
  const chips = (list) => list.length ? `<div class="pp-chips">${list.map((v) => `<span>${esc(v)}</span>`).join("")}</div>` : "";
  const about = partner.about || (services.length
    ? `${partner.type === "specialist" ? "Выполняю" : "Выполняем"} работы: ${services.slice(0, 4).join(", ").toLowerCase()}${services.length > 4 ? " и другие" : ""}. Работаю по городу ${partner.city || ""}`.trim()
    : products.length ? `Предлагаем: ${products.slice(0, 4).join(", ").toLowerCase()}.` : "");
  const rates = partner.generalTerms || [];
  return `<div class="pp-profile" data-testid="partner-profile">
    <header class="pp-head"><span class="pp-avatar" aria-hidden="true">${esc(initials(partner.name))}</span>
      <div><span class="pp-kicker">${esc(typeLabel)}</span><h3>${esc(partner.name)}</h3><p>${esc(partner.city || "Город не указан")}</p></div></header>
    ${about ? `<section><h4>О партнёре</h4><p>${esc(about)}</p></section>` : ""}
    <section><h4>Чем занимается</h4>
      ${services.length ? `<p class="pp-label">Работы и услуги</p>${chips(services)}` : ""}
      ${products.length ? `<p class="pp-label">Товары</p>${chips(products)}` : ""}
      ${stages.length ? `<p class="pp-label">На каких этапах ремонта</p>${chips(stages)}` : ""}
      ${!services.length && !products.length ? '<p class="pp-muted">Направления не указаны</p>' : ""}
    </section>
    ${partner.type === "agent" ? "" : `<section><h4>Условия приёма сертификата</h4>
      <div class="pp-facts"><div><span>Срок скидки</span><b>${esc(policy.days)} дней</b></div><div><span>Покупок</span><b>${esc(policy.operations)}</b></div></div>
      ${rates.length ? `<dl class="dp-category-rates">${rates.map((r) => `<div><dt>${esc(r.name)}</dt><dd><strong>${esc(r.limit)}%</strong></dd></div>`).join("")}</dl>` : '<p class="pp-muted">Проценты согласуются при запросе условий.</p>'}
    </section>`}
    <div class="pp-actions">${actions}</div>
    <p class="pp-muted">Прототип · демонстрационные данные</p>
  </div>`;
}
