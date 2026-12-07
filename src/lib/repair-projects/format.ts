export function fmt(n: number): string {
  return Math.round(n).toLocaleString("ru-RU");
}

export function formatRub(n: number): string {
  return `${fmt(n)} ₽`;
}

export function signRub(n: number): string {
  return `${n < 0 ? "−" : "+"} ${formatRub(Math.abs(n))}`;
}

export function pluralRu(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b > 1 && b < 5) return few;
  return many;
}

export function daysRu(d: number): string {
  const rounded = Math.round(d);
  return `${fmt(rounded)} ${pluralRu(rounded, "день", "дня", "дней")}`;
}

export function duration(d: number): string {
  if (d < 14) return daysRu(d);
  if (d < 60) {
    const w = Math.round(d / 7);
    return `${w} ${pluralRu(w, "неделя", "недели", "недель")}`;
  }
  const m = Math.round((d / 30) * 2) / 2;
  return `${m.toLocaleString("ru-RU")} ${pluralRu(Math.round(m), "месяц", "месяца", "месяцев")}`;
}

export function durationRange(a: number, b: number): string {
  if (duration(a) === duration(b)) return duration(b);
  if (b < 14) return `${a}–${daysRu(b)}`;
  if (b < 60) {
    const w1 = Math.round(a / 7);
    const w2 = Math.round(b / 7);
    return `${w1}–${w2} ${pluralRu(w2, "неделя", "недели", "недель")}`;
  }
  const m1 = Math.round((a / 30) * 2) / 2;
  const m2 = Math.round((b / 30) * 2) / 2;
  return `${m1.toLocaleString("ru-RU")}–${m2.toLocaleString("ru-RU")} ${pluralRu(Math.round(m2), "месяц", "месяца", "месяцев")}`;
}

/** Cost/time multiplier label — allowed client-side % delta (prototype pctRu). */
export function pctRu(v: number): string {
  return `${v > 1 ? "+" : "−"}${Math.abs(Math.round((v - 1) * 100))} %`;
}

/** Compare estimate level rows — only permitted client-side percentage math. */
export function levelDeltaLabel(currentTotal: number, otherTotal: number, isSelected: boolean): string {
  if (isSelected) return "выбран";
  const pct = Math.round(((otherTotal - currentTotal) / currentTotal) * 100);
  if (pct === 0) return "та же стоимость";
  if (pct < 0) return `дешевле на ${Math.abs(pct)} %`;
  return `дороже на ${pct} %`;
}

/** Как в прототипе routes.js (`moneyShort`). */
export function pluralLevels(n: number): string {
  return pluralRu(n, "уровень", "уровня", "уровней");
}

export function pluralCustomItems(n: number): string {
  return pluralRu(n, "свой пункт", "своих пункта", "своих пунктов");
}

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