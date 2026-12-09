import calcRef from "../../../scripts/fixtures/repair-projects-calculator-stub.json";

const CITY_LABEL_BY_ID = new Map(
  (calcRef.cities as Array<{ id: string; label: string }>).map((c) => [c.id, c.label]),
);

/** Латинский slug из API — не показываем как есть заказчику. */
const CITY_SLUG_RE = /^[a-z][a-z0-9_-]*$/;

/**
 * Подпись города на публичных страницах (/p, /m): русское имя из справочника кабинета
 * или localityName; сырой slug скрываем.
 */
export function repairProjectPublicCityLabel(
  cityId: string,
  localityName?: string | null,
  labelById?: Readonly<Record<string, string>>,
): string | null {
  const id = cityId?.trim();
  if (!id) return null;
  const fromLookup = labelById?.[id]?.trim();
  if (fromLookup) return fromLookup;
  const fromCatalog = CITY_LABEL_BY_ID.get(id);
  if (fromCatalog) return fromCatalog;
  const custom = localityName?.trim();
  if (custom) return custom;
  if (CITY_SLUG_RE.test(id)) return null;
  return id;
}