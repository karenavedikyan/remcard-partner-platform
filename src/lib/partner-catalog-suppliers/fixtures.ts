import { optovikFixtureProducts } from "@/lib/partner-1c-catalog/fixtures";
import type { CatalogProductRaw } from "@/lib/partner-1c-catalog/types";
import {
  BATCH_LIMIT,
  SECTION_TO_CATEGORY,
  SUPPLIER_CATEGORY_LABELS,
  SUPPLIER_SECTION_ORDER,
} from "./constants";
import { clientPriceFromMode } from "./markup";
import { dealerFromRrc, hashSeed } from "./pricing";
import type {
  AddByCategoryPayload,
  AddByCategoryResult,
  AddSupplierListingPayload,
  BatchAddSupplierListingsPayload,
  BatchAddSupplierListingsResult,
  PartnerSupplierSummary,
  PartnerSuppliersListResponse,
  SupplierCatalogModel,
  SupplierCatalogResponse,
  SupplierCategoryId,
  SupplierConnectionStatus,
  SupplierListingAddState,
  SupplierModelDetail,
  SupplierPriceMode,
} from "./types";

type ListingRow = {
  listingId: string;
  supplierId: string;
  modelId: string;
  priceMode: SupplierPriceMode;
  markupPct: number;
  clientPrice: number;
};

const OWN_MODEL_IDS = new Set(["p001", "p002", "p003", "p004", "p005"]);

const BASE_SUPPLIERS: Omit<PartnerSupplierSummary, "connectionStatus" | "catalogStats">[] = [
  {
    id: "tandoor",
    name: "Тандор",
    kind: "Производитель",
    icon: "factory",
    city: "Краснодар",
    categories: ["doors", "hardware", "trim"],
    catalogAvailable: true,
    about:
      "Межкомнатные и входные двери, фурнитура и погонаж. Ассортимент выгружается из 1С производителя и обновляется каждый день.",
    facts: [
      { key: "Дилерская цена", value: "на весь ассортимент, после подтверждения сотрудничества" },
      { key: "Поставка", value: "3–5 дней со склада в Краснодаре" },
      { key: "Оплата", value: "по счёту поставщика" },
    ],
    deliveryDays: "3–5 дней",
  },
  {
    id: "dubrava",
    name: "Фабрика дверей «Дубрава»",
    kind: "Производитель",
    icon: "factory",
    city: "Усть-Лабинск",
    categories: ["doors"],
    catalogAvailable: false,
    about: "Собственное производство межкомнатных и входных дверей. Нестандартные размеры под заказ.",
    facts: [
      { key: "Каталог", value: "ещё не выгружен в RemCard" },
      { key: "Минимальный заказ", value: "от 5 полотен" },
    ],
    deliveryDays: "5–7 дней",
  },
  {
    id: "install",
    name: "Павел Нечаев",
    kind: "Услуги для ваших клиентов",
    icon: "hammer",
    city: "Краснодар",
    categories: ["doors", "hardware"],
    catalogAvailable: false,
    about:
      "Установка межкомнатных и входных дверей: сборка коробки, врезка замка и петель, наличники и доборы.",
    facts: [
      { key: "Стоимость", value: "от 3 500 ₽ за дверь" },
      { key: "Формат", value: "выезжает к вашим клиентам после покупки" },
    ],
    deliveryDays: "по договорённости",
  },
];

const fixtureState = {
  connections: new Map<string, SupplierConnectionStatus>([["tandoor", "active"]]),
  listings: new Map<string, ListingRow>(),
  listingSeq: 1000,
  asked: new Set<string>(),
};

function sectionOfProduct(p: CatalogProductRaw): string {
  if (p.cat === "doors") return p.name.startsWith("ВХ") ? "Входные двери" : "Межкомнатные двери";
  if (p.cat === "hardware") return "Фурнитура";
  return "Погонаж и плинтус";
}

function tandoorProducts(): CatalogProductRaw[] {
  return optovikFixtureProducts()
    .filter((p) => typeof p.price === "number")
    .slice(0, 48);
}

function addStateFor(modelId: string): SupplierListingAddState {
  if (OWN_MODEL_IDS.has(modelId)) return "own";
  const listing = [...fixtureState.listings.values()].find((l) => l.modelId === modelId);
  if (listing) return "added";
  return "free";
}

function buildCatalogModel(p: CatalogProductRaw, connection: SupplierConnectionStatus): SupplierCatalogModel {
  const section = sectionOfProduct(p);
  const categoryId = SECTION_TO_CATEGORY[section] ?? "doors";
  const rrc = p.price ?? 0;
  const listing = [...fixtureState.listings.values()].find((l) => l.modelId === p.id);
  const addState = addStateFor(p.id);
  const purchase = dealerFromRrc(rrc, p.id);
  const addStateLabel =
    addState === "own"
      ? "Уже в вашем каталоге"
      : addState === "added"
        ? "В вашем каталоге"
        : "Можно добавить";
  const variantsCount = Math.max(1, (p.sizes?.length ?? 1) * Math.max(1, p.colors?.length ?? 1));
  const photo = p.imgs?.[0] ?? null;
  return {
    id: p.id,
    name: p.name,
    variant: p.variant || "",
    section,
    categoryId,
    imageUrl: photo,
    photoUrl: photo,
    rrc,
    representativeRrc: rrc,
    dealer: purchase,
    partnerPurchase: purchase,
    unitProfit: purchase != null ? Math.max(0, rrc - purchase) : null,
    stockAtSupplier: "Более 20",
    skuCount: variantsCount,
    variantsCount,
    unit: p.unit || "шт",
    addState,
    addStateLabel,
    listingId: listing?.listingId ?? null,
    priceMode: listing?.priceMode,
    markupPct: listing?.markupPct,
    clientPrice: listing?.clientPrice,
  };
}

function withStats(supplier: PartnerSupplierSummary, models?: SupplierCatalogModel[]): PartnerSupplierSummary {
  if (!models) return supplier;
  const own = models.filter((m) => m.addState === "own").length;
  const added = models.filter((m) => m.addState === "added").length;
  const free = models.filter((m) => m.addState === "free").length;
  return {
    ...supplier,
    catalogStats: {
      totalModels: models.length,
      ownModels: own,
      availableToAdd: free,
      addedByPartner: added,
    },
  };
}

function supplierBase(id: string): PartnerSupplierSummary | null {
  const raw = BASE_SUPPLIERS.find((s) => s.id === id);
  if (!raw) return null;
  const connectionStatus = fixtureState.connections.get(id) ?? "none";
  return { ...raw, connectionStatus };
}

export function resetPartnerSupplierFixtures(): void {
  fixtureState.connections.clear();
  fixtureState.connections.set("tandoor", "active");
  fixtureState.listings.clear();
  fixtureState.listingSeq = 1000;
  fixtureState.asked.clear();
}

export function fixtureListSuppliers(category?: SupplierCategoryId | ""): PartnerSuppliersListResponse {
  const suppliers = BASE_SUPPLIERS.map((s) => {
    const connectionStatus = fixtureState.connections.get(s.id) ?? "none";
    const base: PartnerSupplierSummary = { ...s, connectionStatus };
    if (s.id === "tandoor") {
      const models = tandoorProducts().map((p) => buildCatalogModel(p, connectionStatus));
      return withStats(base, models);
    }
    return base;
  }).filter((s) => !category || s.categories.includes(category));

  const all = BASE_SUPPLIERS;
  const categoryCounts = [
    { id: "" as const, label: "Все", count: all.length },
    ...(["doors", "hardware", "trim"] as SupplierCategoryId[]).map((id) => ({
      id,
      label: SUPPLIER_CATEGORY_LABELS[id],
      count: all.filter((s) => s.categories.includes(id)).length,
    })),
  ];

  return { suppliers, categoryCounts };
}

export function fixtureSupplierCatalog(
  supplierId: string,
  opts: { section?: string; freshOnly?: boolean } = {},
): SupplierCatalogResponse | null {
  const supplier = supplierBase(supplierId);
  if (!supplier || !supplier.catalogAvailable) return null;
  const connection = fixtureState.connections.get(supplierId) ?? "none";
  let models = tandoorProducts().map((p) => buildCatalogModel(p, connection));
  if (opts.section) {
    models = models.filter((m) => m.section === opts.section);
  }
  if (opts.freshOnly) {
    models = models.filter((m) => !OWN_MODEL_IDS.has(m.id));
  }
  const sections = SUPPLIER_SECTION_ORDER.filter((label) =>
    tandoorProducts().some((p) => sectionOfProduct(p) === label),
  ).map((label) => ({
    id: label,
    label,
    count: tandoorProducts().filter((p) => sectionOfProduct(p) === label).length,
  }));
  return {
    supplier: withStats(supplier, tandoorProducts().map((p) => buildCatalogModel(p, connection))),
    models,
    sections,
    connectionStatus: connection,
  };
}

export function fixtureSupplierModel(
  supplierId: string,
  modelId: string,
): SupplierModelDetail | null {
  const catalog = fixtureSupplierCatalog(supplierId);
  if (!catalog) return null;
  const row = catalog.models.find((m) => m.id === modelId) ?? buildCatalogModel(
    tandoorProducts().find((p) => p.id === modelId)!,
    catalog.connectionStatus,
  );
  if (!row) return null;
  const product = tandoorProducts().find((p) => p.id === modelId);
  return { ...row, description: product?.desc };
}

function nextListingId(): string {
  fixtureState.listingSeq += 1;
  return `sl-${fixtureState.listingSeq}`;
}

function addOneListing(
  supplierId: string,
  modelId: string,
  priceMode: SupplierPriceMode,
  markupPct: number,
): { ok: true; listingId: string; clientPrice: number } | { ok: false; reason: string } {
  if (OWN_MODEL_IDS.has(modelId)) return { ok: false, reason: "own_catalog" };
  if ([...fixtureState.listings.values()].some((l) => l.modelId === modelId)) {
    return { ok: false, reason: "already_added" };
  }
  const product = tandoorProducts().find((p) => p.id === modelId);
  if (!product || typeof product.price !== "number") return { ok: false, reason: "not_found" };
  const dealer = dealerFromRrc(product.price, modelId);
  const clientPrice = clientPriceFromMode(dealer, product.price, priceMode, markupPct);
  const listingId = nextListingId();
  fixtureState.listings.set(listingId, {
    listingId,
    supplierId,
    modelId,
    priceMode,
    markupPct,
    clientPrice,
  });
  return { ok: true, listingId, clientPrice };
}

export function fixtureAddSupplierListing(payload: AddSupplierListingPayload): SupplierCatalogModel | null {
  const result = addOneListing(
    payload.supplierId,
    payload.modelId,
    payload.priceMode,
    payload.markupPct ?? 35,
  );
  if (!result.ok) throw new Error(result.reason);
  return fixtureSupplierModel(payload.supplierId, payload.modelId);
}

export function fixtureBatchAddSupplierListings(
  payload: BatchAddSupplierListingsPayload,
): BatchAddSupplierListingsResult {
  if (payload.modelIds.length > BATCH_LIMIT) {
    throw new Error("batch_limit");
  }
  const added: BatchAddSupplierListingsResult["added"] = [];
  const skipped: BatchAddSupplierListingsResult["skipped"] = [];
  for (const modelId of payload.modelIds) {
    const result = addOneListing(
      payload.supplierId,
      modelId,
      payload.priceMode,
      payload.markupPct ?? 35,
    );
    if (result.ok) {
      added.push({ listingId: result.listingId, modelId, clientPrice: result.clientPrice });
    } else {
      skipped.push({ modelId, reason: result.reason });
    }
  }
  return { added, skipped };
}

export function fixtureAddByCategory(payload: AddByCategoryPayload): AddByCategoryResult {
  const catalog = fixtureSupplierCatalog(payload.supplierId, { section: payload.section });
  if (!catalog) return { created: 0, remaining: 0 };
  const freeIds = catalog.models
    .filter((m) => m.addState === "free")
    .filter((m) => (payload.section ? true : m.categoryId === payload.categoryId))
    .map((m) => m.id);
  const batchIds = freeIds.slice(0, BATCH_LIMIT);
  const batch = fixtureBatchAddSupplierListings({
    supplierId: payload.supplierId,
    modelIds: batchIds,
    priceMode: payload.priceMode,
    markupPct: payload.markupPct,
  });
  return { created: batch.added.length, remaining: Math.max(0, freeIds.length - batch.added.length) };
}

export function fixtureRemoveSupplierListing(listingId: string): boolean {
  return fixtureState.listings.delete(listingId);
}