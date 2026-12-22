import "../work-mode-core.js";
const WM = globalThis.RCWorkMode;
// Explicit fictional catalogue tags for the seven existing demo profiles.
// Production must read these IDs from each partner's published catalogue.
const demoDirections = {
  materials: { products: ["flooring", "doors", "paint", "wallpaper", "construction"], services: [], stages: ["L1-8", "L1-9"] },
  interior: { products: [], services: ["painting", "furniture"], stages: ["L1-9", "L1-10"] },
  light: { products: ["lighting", "electrical"], services: [], stages: ["L1-7", "L1-10"] },
  tile: { products: ["tiles"], services: [], stages: ["L1-9"] },
  repair: { products: [], services: ["renovation"], stages: [] },
  master: { products: [], services: ["doors"], stages: ["L1-9"] },
  recommender: { products: [], services: [], stages: [] },
};
const normalize = (value = "") => String(value).trim().replace(/\s+/g, " ").toLocaleLowerCase("ru").replace(/ё/g, "е");
export function partnerDirections(partner) {
  const demo = demoDirections[partner.id] || {};
  return Object.fromEntries(["products", "services", "stages"].map((group) => [group, Array.isArray(partner[group]) ? partner[group] : demo[group] || []]));
}
/* Профиль хранит выбор партнёра. Для поиска и фильтров «Ремонт под ключ» раскрывается во все ремонтные работы и этапы. */
export function partnerSearchDirections(partner) {
  const own = partnerDirections(partner);
  return { products: own.products, services: WM.services(own.services), stages: WM.stages(own.services, own.stages) };
}
/* Формат работы для карточки и профиля: «Ремонт под ключ · от А до Я» или отдельные виды работ. */
export function partnerWorkMode(partner, dictionary, max = 3) {
  return WM.describe(partnerDirections(partner).services, (id) => dictionary.services.find((entry) => entry.id === id)?.label, max);
}
export const workModeFilterLabel = (mode) => (mode === "turnkey" ? "Ремонт под ключ" : mode === "kinds" ? "Отдельные виды работ" : "");
/* Вид работ найден у партнёра не потому, что он отметил его отдельно, а потому что он входит в ремонт под ключ. */
export function coveredByTurnkey(partner, specialization) {
  const [group, id] = String(specialization || "").split(":");
  const own = partnerDirections(partner).services;
  return group === "services" && WM.isTurnkey(own) && !own.includes(id) && WM.WORKS.includes(id);
}
export function directionLabel(dictionary, value) {
  const [group, id] = String(value).split(":");
  const item = dictionary[group]?.find((entry) => entry.id === id);
  return item ? `${group === "products" ? "Товары" : "Работы и услуги"}: ${item.label}` : "";
}
export function stageLabel(dictionary, id) {
  return dictionary.stages.find((entry) => entry.id === id)?.label || "";
}
export function filterDirectory(partners, state, dictionary) {
  const query = normalize(state.q);
  return partners.filter((partner) => {
    const directions = partnerSearchDirections(partner);
    const own = partnerDirections(partner).services;
    const labels = ["products", "services", "stages"].flatMap((group) => dictionary[group].filter((item) => directions[group].includes(item.id)).map((item) => item.label));
    const [group, id] = String(state.specialization || "").split(":");
    return (!query || normalize([partner.name, partner.id, partner.city, ...(partner.topics || []), ...labels, WM.isTurnkey(own) ? "под ключ от а до я" : ""].join(" ")).includes(query)) &&
      (!state.city || partner.city === state.city) &&
      (!state.type || partner.type === state.type) &&
      (!state.specialization || ["products", "services"].includes(group) && directions[group].includes(id)) &&
      (!state.stage || directions.stages.includes(state.stage)) &&
      (!state.mode || (state.mode === "turnkey" ? WM.isTurnkey(own) : WM.kinds(own).length > 0));
  });
}
export function directoryFacts(partner, state, dictionary, escape) {
  const directions = partnerDirections(partner);
  const matched = [
    state.specialization ? directionLabel(dictionary, state.specialization) : "",
    state.stage ? `Этап: ${stageLabel(dictionary, state.stage)}` : "",
  ].filter(Boolean);
  const stages = directions.stages.map((id) => stageLabel(dictionary, id)).filter(Boolean);
  return matched.length
    ? `<div class="directory-match" aria-label="Почему подходит">${matched.map((text) => `<span>${escape(text)}</span>`).join("")}</div>`
    : stages.length ? `<p class="small directory-stages">Этапы: ${escape(stages.slice(0, 3).join(", "))}${stages.length > 3 ? ` и ещё ${stages.length - 3}` : ""}</p>` : "";
}
export function directoryFullDirections(partner, dictionary, escape) {
  const directions = partnerDirections(partner);
  const labels = ["products", "services"].flatMap((group) => directions[group].map((id) => directionLabel(dictionary, `${group}:${id}`))).filter(Boolean);
  const stages = directions.stages.map((id) => stageLabel(dictionary, id)).filter(Boolean);
  return `<section class="directory-profile-directions"><h3>Специализация и этапы</h3><p class="small">${labels.length ? labels.map(escape).join(" · ") : "Специализация не указана"}</p><p class="small">Этапы: ${stages.length ? stages.map(escape).join(", ") : "не указаны"}</p><small>В прототипе показаны демонстрационные данные каталога.</small></section>`;
}
