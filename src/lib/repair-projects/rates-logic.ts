import { formatRub } from "@/lib/repair-projects/format";
import type {
  RateImportPreviewRow,
  RateImportPreviewStatus,
  RepairProjectRateDto,
  RepairProjectRatesWorkRef,
} from "@/lib/repair-projects/rates-types";

export const RATES_MAX_IMPORT_ROWS = 500;
export const RATES_MAX_FILE_BYTES = 2 * 1024 * 1024;

export const RATE_IMPORT_STATUS_LABEL: Record<RateImportPreviewStatus, string> = {
  new: "Добавится",
  upd: "Обновится цена",
  same: "Без изменений",
  err: "Ошибка",
};

export const RATES_INTEGRATION_OPTIONS = [
  { id: "1c" as const, label: "1С", short: "1С" },
  { id: "moysklad" as const, label: "МойСклад", short: "МойСклад" },
  { id: "other" as const, label: "Другая программа", short: "Другая" },
];

export function parseRatePrice(raw: string): number | null {
  const cleaned = raw
    .replace(/\s|₽|руб\.?|р\.?$/gi, "")
    .replace(",", ".")
    .trim();
  if (!cleaned) return null;
  const price = Number(cleaned);
  return price > 0 && Number.isFinite(price) ? price : null;
}

type AnalyzeCols = { work: number; name: number; unit: number; price: number };

function detectImportColumns(rows: string[][]): { headerIndex: number; col: AnalyzeCols } {
  let col: AnalyzeCols = { work: 0, name: 1, unit: 2, price: 3 };
  const hi = rows.slice(0, 5).findIndex(
    (r) =>
      r.some((x) => /цена|стоим|расцен/i.test(x)) &&
      r.some((x) => /работа|наимен|услуг/i.test(x)),
  );
  if (hi >= 0) {
    const h = rows[hi];
    const find = (re: RegExp) => h.findIndex((x) => re.test(x));
    col = {
      work: find(/^вид|раздел|категор/i),
      name: h.findIndex((x) => /работа|наимен|услуг/i.test(x) && !/^вид/i.test(x)),
      unit: find(/^ед|единиц/i),
      price: find(/цена|стоим|расцен/i),
    };
  } else if ((rows[0] || []).length === 3) {
    col = { work: -1, name: 0, unit: 1, price: 2 };
  }
  return { headerIndex: hi, col };
}

function matchWork(
  workName: string,
  works: RepairProjectRatesWorkRef[],
): RepairProjectRatesWorkRef | null {
  if (!workName) return null;
  const lower = workName.toLowerCase();
  return (
    works.find((x) => x.name.toLowerCase() === lower) ||
    works.find((x) => x.name.toLowerCase().includes(lower)) ||
    null
  );
}

export function analyzeRateImportTable(
  table: string[][],
  existing: RepairProjectRateDto[],
  works: RepairProjectRatesWorkRef[],
): RateImportPreviewRow[] {
  const rows = table.filter((r) => r.some((x) => x));
  const { headerIndex: hi, col } = detectImportColumns(rows);
  const seen = new Set<string>();

  return rows.slice(hi + 1, hi + 1 + RATES_MAX_IMPORT_ROWS).map((r) => {
    const g = (k: keyof AnalyzeCols) => (col[k] >= 0 ? r[col[k]] || "" : "");
    const name = g("name").trim();
    const unitRaw = g("unit").trim();
    const unit = unitRaw || "шт";
    const wn = g("work").trim();
    const raw = g("price").trim();
    const price = parseRatePrice(raw);
    const work = matchWork(wn, works);
    const key = `${name.toLowerCase()}|${unit.toLowerCase()}`;
    const base: RateImportPreviewRow = {
      name,
      unit,
      price: price ?? 0,
      workId: work?.id ?? null,
      workName: work?.name ?? (wn || null),
      status: "new",
      message: unitRaw ? "" : "единица не указана — поставим «шт»",
      existingId: null,
    };

    if (!name) return { ...base, status: "err", message: "нет названия работы", existingId: null };
    if (!raw) return { ...base, status: "err", message: "нет цены", existingId: null };
    if (price == null) {
      return { ...base, price: 0, status: "err", message: `цена не число: «${raw}»`, existingId: null };
    }
    if (seen.has(key)) return { ...base, status: "err", message: "повтор в файле", existingId: null };
    seen.add(key);

    const ex = existing.find(
      (q) => q.name.toLowerCase() === name.toLowerCase() && q.unit.toLowerCase() === unit.toLowerCase(),
    );
    if (!ex) return { ...base, existingId: null };
    return {
      ...base,
      existingId: ex.id,
      status: ex.price === price ? "same" : "upd",
      message: ex.price === price ? "" : `было ${formatRub(ex.price)}`,
    };
  });
}

export function countRateImportByStatus(
  rows: RateImportPreviewRow[],
  status: RateImportPreviewStatus,
): number {
  return rows.filter((x) => x.status === status).length;
}

export function rateImportApplyCount(rows: RateImportPreviewRow[]): number {
  return countRateImportByStatus(rows, "new") + countRateImportByStatus(rows, "upd");
}

export function sortRateImportPreviewRows(rows: RateImportPreviewRow[]): RateImportPreviewRow[] {
  const order: RateImportPreviewStatus[] = ["err", "upd", "new", "same"];
  return [...rows].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
}

export function buildRatesExportCsv(
  rates: RepairProjectRateDto[],
  works: RepairProjectRatesWorkRef[],
): string {
  const workName = (rate: RepairProjectRateDto) => {
    if (rate.workId) {
      const w = works.find((x) => x.id === rate.workId);
      if (w) return w.name;
    }
    return rate.workName || "";
  };
  const q = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const body = [
    ["Вид работ", "Работа", "Единица", "Цена, ₽"],
    ...rates.map((x) => [workName(x), x.name, x.unit, x.price]),
  ]
    .map((r) => r.map(q).join(";"))
    .join("\r\n");
  return `\uFEFF${body}`;
}

export function downloadTextFile(filename: string, text: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function validateRatesSpreadsheetFile(file: File): string | null {
  if (!/\.(xlsx|csv)$/i.test(file.name)) {
    return "Подойдёт файл .xlsx или .csv. Старый формат .xls откройте в Excel и сохраните как .xlsx.";
  }
  if (file.size > RATES_MAX_FILE_BYTES) {
    return "Файл больше 2 МБ. Оставьте в таблице только расценки.";
  }
  return null;
}