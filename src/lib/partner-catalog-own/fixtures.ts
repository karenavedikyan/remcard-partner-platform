import { buildPartnerModels } from "@/lib/partner-1c-catalog/models";
import type { CatalogProductRaw } from "@/lib/partner-1c-catalog/types";
import type { PartnerOwnCatalogKind } from "./constants";
import type {
  PartnerOwnCatalogManualPayload,
  PartnerOwnCatalogManualResponse,
  PartnerOwnCatalogUploadMode,
  PartnerOwnCatalogUploadResponse,
  PartnerOwnCatalogUploadRow,
} from "./types";

let fixtureIdSeq = 1;
const fixtureProducts: CatalogProductRaw[] = [];

export function resetPartnerOwnCatalogFixtures(): void {
  fixtureIdSeq = 1;
  fixtureProducts.length = 0;
}

export function partnerOwnCatalogFixtureProducts(): CatalogProductRaw[] {
  return [...fixtureProducts];
}

function productFromManual(payload: PartnerOwnCatalogManualPayload, id: string): CatalogProductRaw {
  return {
    id,
    cat: payload.kind.includes("двер") ? "doors" : "hardware",
    name: payload.name,
    variant: payload.color.trim() || "",
    price: payload.price,
    unit: "шт",
    imgs: [],
    seller: "optovik",
    avail: "in",
    specs: {
      ...(payload.color.trim() ? { Цвет: payload.color.trim() } : {}),
      ...(payload.coating.trim() ? { Покрытие: payload.coating.trim() } : {}),
    },
    catalogSource: "manual",
    cabinetStatus: "nophoto",
    showWithoutPhoto: true,
  };
}

export function fixturePartnerOwnCatalogManual(
  payload: PartnerOwnCatalogManualPayload,
): PartnerOwnCatalogManualResponse {
  const id = `own-fix-${fixtureIdSeq++}`;
  fixtureProducts.push(productFromManual(payload, id));
  return { ok: true, created: { id } };
}

const E2E_FILE_ROWS: PartnerOwnCatalogUploadRow[] = [
  {
    row: 2,
    kind: "Коробка",
    name: "Коробка телескоп 70×2070",
    price: 2100,
    color: "Белый",
    coating: "ЭМАЛЬ",
    ok: true,
    message: "",
  },
  {
    row: 3,
    kind: "Дверь межкомнатная",
    name: "Модель из файла",
    price: 9800,
    color: "Венге",
    coating: "",
    ok: true,
    message: "",
  },
  {
    row: 4,
    kind: "",
    name: "Без вида",
    price: null,
    color: "",
    coating: "",
    ok: false,
    message: "Укажите вид товара",
  },
];

export function fixturePartnerOwnCatalogUpload(
  mode: PartnerOwnCatalogUploadMode,
): PartnerOwnCatalogUploadResponse {
  if (mode === "check") {
    return { rows: E2E_FILE_ROWS.map((r) => ({ ...r })) };
  }
  const applied = E2E_FILE_ROWS.filter((r) => r.ok);
  for (const row of applied) {
    fixturePartnerOwnCatalogManual({
      kind: row.kind as PartnerOwnCatalogKind,
      name: row.name,
      price: row.price ?? 0,
      color: row.color,
      coating: row.coating,
    });
  }
  const skipped = E2E_FILE_ROWS.length - applied.length;
  return {
    report: {
      added: applied.length,
      updated: 0,
      skipped,
      rows: E2E_FILE_ROWS.map((r) => ({ ...r })),
    },
  };
}

export function partnerOwnCatalogFixtureModels() {
  return buildPartnerModels(partnerOwnCatalogFixtureProducts());
}