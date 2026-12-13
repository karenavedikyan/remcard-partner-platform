/** Locale-aware normalize for repair-path search (proto role-map.js). */
export function normRepairPathSearch(s: string): string {
  return String(s || "")
    .toLocaleLowerCase("ru")
    .replace(/ё/g, "е")
    .trim();
}

/** Word-start match: «плит» matches плиточник but not «утеплитель». */
export function repairPathSearchHit(text: string, q: string): boolean {
  const query = normRepairPathSearch(q);
  if (!query) return false;
  const t = ` ${normRepairPathSearch(text).replace(/[^a-zа-я0-9]+/g, " ")}`;
  return query
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => t.indexOf(` ${w}`) >= 0);
}

export function repairPathNameHit(name: string, q: string): boolean {
  return repairPathSearchHit(name, q);
}