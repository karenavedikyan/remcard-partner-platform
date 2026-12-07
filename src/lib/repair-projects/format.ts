export function formatRub(n: number): string {
  return `${Math.round(n).toLocaleString("ru-RU")} ₽`;
}

/** Как в прототипе routes.js (`moneyShort`). */
export function moneyShort(n: number): string {
  if (n >= 1e6) {
    return `${(Math.round(n / 1e5) / 10).toLocaleString("ru-RU")} млн ₽`;
  }
  if (n >= 1e3) {
    return `${Math.round(n / 1e3).toLocaleString("ru-RU")} тыс. ₽`;
  }
  return `${Math.round(n).toLocaleString("ru-RU")} ₽`;
}

export function formatIsoDateRu(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (m) {
    return `${m[3]}.${m[2]}.${m[1]}`;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}