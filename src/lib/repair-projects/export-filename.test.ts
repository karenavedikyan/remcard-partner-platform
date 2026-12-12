// @vitest-environment node
import { describe, expect, it } from "vitest";
import { repairProjectExportFallbackFilename } from "@/lib/repair-projects/export-filename";

describe("repairProjectExportFallbackFilename", () => {
  it("distinguishes customer and full PDF names", () => {
    expect(repairProjectExportFallbackFilename("Квартира", "customer", "pdf")).toBe(
      "Квартира — отчёт для заказчика.pdf",
    );
    expect(repairProjectExportFallbackFilename("Квартира", "full", "pdf")).toBe(
      "Квартира — полный отчёт.pdf",
    );
  });

  it("uses archive labels for ZIP names", () => {
    expect(repairProjectExportFallbackFilename("Квартира", "customer", "zip")).toBe(
      "Квартира — архив для заказчика.zip",
    );
    expect(repairProjectExportFallbackFilename("Квартира", "full", "zip")).toBe(
      "Квартира — полный архив.zip",
    );
  });
});