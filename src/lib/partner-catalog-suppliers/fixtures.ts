import { optovikFixtureProducts } from "@/lib/partner-1c-catalog/fixtures";
import type { CatalogProductRaw } from "@/lib/partner-1c-catalog/types";
import { BATCH_LIMIT } from "./constants";
import { clientPriceFromMode } from "./markup";
import { dealerFromRrc } from "./pricing";
import type {
  AddByCategoryPayload,
  AddByCategoryWireResult,
  AddSupplierListingPayload,
  AddSupplierListingWireResponse,
  BatchAddSupplierListingsPayload,
  BatchAddSupplierListingsWireResponse,
  PartnerSupplierListingWire,
  PartnerSupplierListItemWire,
  PartnerSuppliersListWireResponse,
  SupplierCatalogModelWire,
  SupplierCatalogWireResponse,
  SupplierPriceMode,
} from "./types";

type ListingRow = {
  listingId: string;
  supplierOrganizationId: string;
  supplierModelId: string;
};

const OWN_MODEL_IDS = new Set(["p001", "p002", "p003", "p004", "p005"]);

const TANDOOR_SUPPLIER: PartnerSupplierListItemWire = {
  organizationId: "tandoor",
  name: "Тандор",
  supplierRoleLabel: "Производитель",
  approvedCategories: ["Двери", "Фурнитура", "Погонаж"],
  description:
    "Межкомнатные и входные двери, фурнитура и погонаж.",
  city: "Краснодар",
  address: "ул. Северная, 12, склад 3",
  hours: "Пн–Пт 9:00–18:00",
  contactName: "Отдел продаж",
  phone: "+7 861 000-00-00",
  email: "opt@example.ru",
  site: "https://tandoor.example.ru",
  conditions: {
    geography: "Юг России",
    delivery: "3–5 дней",
    payment: "по счёту поставщика",
    minimumOrder: "нет",
  },
  catalogModelsCount: 0,
  alreadyYoursCount: 0,
  addedCount: 0,
};

const OTHER_SUPPLIERS: PartnerSupplierListItemWire[] = [
  {
    organizationId: "dubrava",
    name: "Фабрика дверей «Дубрава»",
    supplierRoleLabel: "Производитель",
    approvedCategories: ["Двери"],
    description: "Собственное производство межкомнатных и входных дверей.",
    city: "Усть-Лабинск",
    catalogModelsCount: 0,
    alreadyYoursCount: 0,
    addedCount: 0,
  },
];

const fixtureState = {
  listings: new Map<string, ListingRow>(),
  listingSeq: 1000,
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

function addStateFor(modelId: string): SupplierCatalogModelWire["addState"] {
  if (OWN_MODEL_IDS.has(modelId)) return "own";
  const listing = [...fixtureState.listings.values()].find((l) => l.supplierModelId === modelId);
  if (listing) return "added";
  return "free";
}

function addStateLabel(state: SupplierCatalogModelWire["addState"]): string {
  if (state === "own") return "Уже в вашем каталоге";
  if (state === "added") return "В вашем каталоге";
  return "Можно добавить";
}

function buildModelWire(p: CatalogProductRaw): SupplierCatalogModelWire {
  const rrc = p.price ?? 0;
  const purchase = dealerFromRrc(rrc, p.id);
  const addState = addStateFor(p.id);
  const listing = [...fixtureState.listings.values()].find((l) => l.supplierModelId === p.id);
  const variantsCount = Math.max(1, (p.sizes?.length ?? 1) * Math.max(1, p.colors?.length ?? 1));
  return {
    modelId: p.id,
    name: p.name,
    section: sectionOfProduct(p),
    stockAtSupplier: "Более 20",
    addState,
    addStateLabel: addStateLabel(addState),
    representativeRrc: rrc,
    partnerPurchase: purchase,
    unitProfit: Math.max(0, rrc - purchase),
    photoUrl: p.imgs?.[0] ?? null,
    variantLabel: p.variant || null,
    unit: p.unit || "шт",
    variantsCount,
    listingId: listing?.listingId ?? null,
  };
}

function recountSupplierHeader(models: SupplierCatalogModelWire[]): PartnerSupplierListItemWire {
  const alreadyYoursCount = models.filter((m) => m.addState === "own").length;
  const addedCount = models.filter((m) => m.addState === "added").length;
  return {
    ...TANDOOR_SUPPLIER,
    catalogModelsCount: models.length,
    alreadyYoursCount,
    addedCount,
  };
}

export function resetPartnerSupplierFixtures(): void {
  fixtureState.listings.clear();
  fixtureState.listingSeq = 1000;
}

export function fixtureListSuppliers(): PartnerSuppliersListWireResponse {
  const catalog = fixtureSupplierCatalog("tandoor");
  const tandoor = catalog?.supplier ?? TANDOOR_SUPPLIER;
  return { suppliers: [tandoor, ...OTHER_SUPPLIERS] };
}

export function fixtureSupplierCatalog(
  supplierOrganizationId: string,
): SupplierCatalogWireResponse | null {
  if (supplierOrganizationId !== "tandoor") return null;
  const models = tandoorProducts().map(buildModelWire);
  return {
    supplier: recountSupplierHeader(models),
    models,
  };
}

export function fixtureSupplierModel(
  supplierOrganizationId: string,
  modelId: string,
): SupplierCatalogModelWire | null {
  const catalog = fixtureSupplierCatalog(supplierOrganizationId);
  return catalog?.models.find((m) => m.modelId === modelId) ?? null;
}

function nextListingId(): string {
  fixtureState.listingSeq += 1;
  return `sl-${fixtureState.listingSeq}`;
}

function addOneListing(
  supplierOrganizationId: string,
  supplierModelId: string,
): { ok: true; listing: PartnerSupplierListingWire } | { ok: false; reason: string } {
  if (OWN_MODEL_IDS.has(supplierModelId)) return { ok: false, reason: "OWN_CATALOG" };
  if ([...fixtureState.listings.values()].some((l) => l.supplierModelId === supplierModelId)) {
    return { ok: false, reason: "DUPLICATE" };
  }
  const product = tandoorProducts().find((p) => p.id === supplierModelId);
  if (!product) return { ok: false, reason: "MODEL_NOT_FOUND" };
  const listingId = nextListingId();
  fixtureState.listings.set(listingId, {
    listingId,
    supplierOrganizationId,
    supplierModelId,
  });
  return {
    ok: true,
    listing: {
      id: listingId,
      supplierOrganizationId,
      supplierModelId,
    },
  };
}

export function fixtureAddSupplierListing(
  payload: AddSupplierListingPayload,
): AddSupplierListingWireResponse {
  const result = addOneListing(payload.supplierOrganizationId, payload.supplierModelId);
  if (!result.ok) throw new Error(result.reason);
  return { listing: result.listing };
}

export function fixtureBatchAddSupplierListings(
  payload: BatchAddSupplierListingsPayload,
): BatchAddSupplierListingsWireResponse {
  if (payload.supplierModelIds.length > BATCH_LIMIT) {
    throw new Error("BATCH_TOO_LARGE");
  }
  const listings: PartnerSupplierListingWire[] = [];
  for (const modelId of payload.supplierModelIds) {
    const result = addOneListing(payload.supplierOrganizationId, modelId);
    if (result.ok) listings.push(result.listing);
  }
  return { listings };
}

export function fixtureAddByCategory(payload: AddByCategoryPayload): AddByCategoryWireResult {
  const catalog = fixtureSupplierCatalog(payload.supplierOrganizationId);
  if (!catalog) return { created: 0, remaining: 0 };
  const freeIds = catalog.models
    .filter((m) => m.addState === "free")
    .filter((m) => !payload.catalogSection || m.section === payload.catalogSection)
    .map((m) => m.modelId);
  const batchIds = freeIds.slice(0, BATCH_LIMIT);
  const created = fixtureBatchAddSupplierListings({
    ...payload,
    supplierModelIds: batchIds,
  }).listings.length;
  return { created, remaining: Math.max(0, freeIds.length - created) };
}

export function fixtureRemoveSupplierListing(listingId: string): boolean {
  return fixtureState.listings.delete(listingId);
}