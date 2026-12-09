import { describe, expect, it } from "vitest";
import {
  analyzeRateImportTable,
  buildRatesExportCsv,
  parseRatePrice,
  rateImportApplyCount,
  sortRateImportPreviewRows,
} from "@/lib/repair-projects/rates-logic";

describe("rates-logic", () => {
  it("parses price strings", () => {
    expect(parseRatePrice("1 950 ₽")).toBe(1950);
    expect(parseRatePrice("420,5")).toBe(420.5);
    expect(parseRatePrice("по договорённости")).toBeNull();
  });

  it("analyzes import rows like the prototype", () => {
    const table = [
      ["Вид работ", "Работа", "Единица", "Цена, ₽"],
      ["Плитка", "Укладка плитки", "м²", "1950"],
      ["Плитка", "Затирка швов", "м²", ""],
      ["", "Вынос мусора", "", "150"],
    ];
    const existing = [{ id: "q1", name: "Укладка плитки", unit: "м²", price: 1800, workId: null, workName: null }];
    const works = [{ id: "w1", name: "Плитка" }];
    const rows = analyzeRateImportTable(table, existing, works);
    expect(rows[0]?.status).toBe("upd");
    expect(rows[0]?.workId).toBe("w1");
    expect(rows[1]?.status).toBe("err");
    expect(rows[2]?.status).toBe("new");
    expect(rows[2]?.message).toContain("шт");
  });

  it("sorts preview and counts applicable rows", () => {
    const rows = sortRateImportPreviewRows([
      {
        name: "a",
        unit: "шт",
        price: 1,
        workId: null,
        workName: null,
        status: "same",
        message: "",
        existingId: null,
      },
      {
        name: "b",
        unit: "шт",
        price: 2,
        workId: null,
        workName: null,
        status: "err",
        message: "",
        existingId: null,
      },
      {
        name: "c",
        unit: "шт",
        price: 3,
        workId: null,
        workName: null,
        status: "new",
        message: "",
        existingId: null,
      },
    ]);
    expect(rows.map((x) => x.status)).toEqual(["err", "new", "same"]);
    expect(rateImportApplyCount(rows)).toBe(1);
  });

  it("builds export csv with bom", () => {
    const csv = buildRatesExportCsv(
      [{ id: "1", name: 'Работа "А"', unit: "м²", price: 100, workId: null, workName: "Свой" }],
      [],
    );
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"Работа ""А"""');
  });
});