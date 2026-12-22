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

const WEEKDAY_VISIT = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"] as const;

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

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function dayOffset(visit: Date, reference: Date): number {
  const ref = startOfLocalDay(reference).getTime();
  const day = startOfLocalDay(visit).getTime();
  return Math.round((day - ref) / 86_400_000);
}

/** Подпись даты визита как в прототипе: «сегодня, 10:00», «завтра, 09:00», «чт, 24 декабря, 09:00». */
export function formatPartnerOrderVisitAt(
  iso: string | null | undefined,
  reference = new Date(),
): string | null {
  if (!iso) return null;
  const visit = new Date(iso);
  if (Number.isNaN(visit.getTime())) return null;

  const time = visit.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  const off = dayOffset(visit, reference);

  let dayPart: string;
  if (off === 0) dayPart = "сегодня";
  else if (off === 1) dayPart = "завтра";
  else if (off === -1) dayPart = "вчера";
  else {
    const wd = WEEKDAY_VISIT[visit.getDay()] ?? "";
    const dm = visit.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
    dayPart = `${wd}, ${dm}`;
  }

  return `${dayPart}, ${time}`;
}