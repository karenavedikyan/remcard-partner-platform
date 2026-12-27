function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** «сегодня, 10:40», «вчера», иначе ДД.ММ (по календарному дню в локальной зоне). */
export function formatDoorQuoteMineJournalDate(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const ymd = (x: Date) =>
    `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`;
  const today = ymd(now);
  const day = ymd(d);
  if (day === today) {
    return `сегодня, ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (day === ymd(yesterday)) return "вчера";
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}`;
}