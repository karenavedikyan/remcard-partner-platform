/** Как `CALC_OF` в partner/calc-hub.js (родительный падеж направления). */
const CALC_DIRECTION_GENITIVE: Partial<Record<string, string>> = {
  doors: "дверей",
  tile: "плитки",
  laminate: "ламината",
  wallpaper: "обоев",
  paint: "краски",
  plaster: "штукатурки",
  screed: "стяжки",
  ceiling: "потолков",
};

const HUB_BY_STORE_CATEGORY: Record<string, string> = {
  doors: "doors",
  tiles: "tile",
  flooring: "laminate",
  wallpaper: "wallpaper",
  paint: "paint",
  ceilings: "ceiling",
};

/** Идентификаторы калькуляторов по категориям товаров профиля (как calcHubDefaults / calcByProfile). */
export function doorCalculatorHubCalcIdsFromStoreCategories(
  storeCategories: readonly string[],
): string[] {
  const ids = storeCategories
    .map((key) => HUB_BY_STORE_CATEGORY[key])
    .filter((id): id is string => Boolean(id));
  return [...new Set(ids)];
}

/** Название раздела в меню, крошках и шапке кабинета (как calcSectionTitle в прототипе). */
export function doorCalculatorCabinetSectionTitle(storeCategories: readonly string[]): string {
  const own = doorCalculatorHubCalcIdsFromStoreCategories(storeCategories);
  if (own.length === 1) {
    const genitive = CALC_DIRECTION_GENITIVE[own[0]!];
    if (genitive) return `Калькулятор ${genitive}`;
  }
  return "Калькулятор ремонта";
}