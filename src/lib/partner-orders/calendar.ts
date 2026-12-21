/** Ключ дня для query `day=YYYY-MM-DD` (календарная дата в локальной TZ). */
export function formatVisitDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseVisitDayKey(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const date = new Date(year, month, day);
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) {
    return null;
  }
  return date;
}

export function startOfWeekMonday(reference: Date): Date {
  const d = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function weekVisitDays(reference: Date): Date[] {
  const start = startOfWeekMonday(reference);
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(start);
    x.setDate(start.getDate() + i);
    return x;
  });
}

const WEEKDAY_SHORT = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"] as const;

export function weekdayShortRu(date: Date): string {
  const js = date.getDay();
  const idx = js === 0 ? 6 : js - 1;
  return WEEKDAY_SHORT[idx] ?? "";
}

export function formatVisitChip(date: Date): string {
  return `${date.getDate()} ${weekdayShortRu(date)}`;
}

export function isSameVisitDay(a: Date, b: Date): boolean {
  return formatVisitDayKey(a) === formatVisitDayKey(b);
}