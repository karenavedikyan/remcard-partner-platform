import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import { partnerSuppliersUseFixtures } from "./constants";
import {
  fixtureAddByCategory,
  fixtureAddSupplierListing,
  fixtureBatchAddSupplierListings,
  fixtureListSuppliers,
  fixtureRemoveSupplierListing,
  fixtureSupplierCatalog,
  fixtureSupplierModel,
} from "./fixtures";
import type {
  AddByCategoryPayload,
  AddByCategoryResult,
  AddSupplierListingBody,
  BatchAddSupplierListingsPayload,
  BatchAddSupplierListingsResult,
  PartnerSuppliersListResponse,
  SupplierCatalogResponse,
  SupplierCategoryId,
  SupplierModelDetail,
  SupplierPriceMode,
  SupplierStockMode,
  WirePriceMode,
} from "./types";

const LIST_PATH = "/api/pro/organization/partner-products/suppliers";
const LISTINGS_PATH = "/api/pro/organization/partner-products/supplier-listings";

function wirePriceMode(mode: SupplierPriceMode): WirePriceMode {
  return mode === "rrc" ? "SUPPLIER_RRC_FIXED" : "PURCHASE_PLUS_MARKUP";
}

function wireListingPayload(
  body: AddSupplierListingBody | (BatchAddSupplierListingsPayload & { stockMode: SupplierStockMode }),
  batch = false,
) {
  const base = {
    supplierOrganizationId: body.supplierId,
    priceMode: wirePriceMode(body.priceMode),
    markupPercent: body.priceMode === "pct" ? body.markupPct ?? 0 : 0,
    stockMode: body.stockMode,
  };
  if (batch && "modelIds" in body) {
    return { ...base, supplierModelIds: body.modelIds };
  }
  if ("modelId" in body) {
    return { ...base, supplierModelId: body.modelId };
  }
  return base;
}

/** Вкладка «Поставщики» — только при успешном GET suppliers (владелец). */
export async function probePartnerSuppliersTab(): Promise<boolean> {
  if (partnerSuppliersUseFixtures()) return true;
  try {
    await remcardFetch(LIST_PATH);
    return true;
  } catch (error) {
    if (error instanceof RemcardApiError && (error.status === 403 || error.status === 404)) {
      return false;
    }
    return false;
  }
}

export async function fetchPartnerSuppliers(
  category?: SupplierCategoryId | "",
): Promise<PartnerSuppliersListResponse> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureListSuppliers(category || undefined);
  }
  const qs = category ? `?category=${encodeURIComponent(category)}` : "";
  return remcardFetch<PartnerSuppliersListResponse>(`${LIST_PATH}${qs}`);
}

export async function fetchSupplierCatalog(
  supplierId: string,
  opts: { section?: string; freshOnly?: boolean } = {},
): Promise<SupplierCatalogResponse> {
  if (partnerSuppliersUseFixtures()) {
    const data = fixtureSupplierCatalog(supplierId, opts);
    if (!data) throw new Error("not_found");
    return data;
  }
  const params = new URLSearchParams();
  if (opts.section) params.set("section", opts.section);
  if (opts.freshOnly) params.set("freshOnly", "1");
  const qs = params.toString() ? `?${params}` : "";
  return remcardFetch<SupplierCatalogResponse>(
    `${LIST_PATH}/${encodeURIComponent(supplierId)}/catalog${qs}`,
  );
}

export async function fetchSupplierModel(
  supplierId: string,
  modelId: string,
): Promise<SupplierModelDetail> {
  if (partnerSuppliersUseFixtures()) {
    const row = fixtureSupplierModel(supplierId, modelId);
    if (!row) throw new Error("not_found");
    return row;
  }
  return remcardFetch<SupplierModelDetail>(
    `${LIST_PATH}/${encodeURIComponent(supplierId)}/catalog/${encodeURIComponent(modelId)}`,
  );
}

export async function addSupplierListing(
  payload: AddSupplierListingBody,
): Promise<SupplierModelDetail> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureAddSupplierListing(payload)!;
  }
  const raw = await remcardFetch<{ listing: SupplierModelDetail }>(LISTINGS_PATH, {
    method: "POST",
    body: wireListingPayload(payload),
  });
  return raw.listing;
}

export async function batchAddSupplierListings(
  payload: BatchAddSupplierListingsPayload & { stockMode: SupplierStockMode },
): Promise<BatchAddSupplierListingsResult> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureBatchAddSupplierListings(payload);
  }
  return remcardFetch<BatchAddSupplierListingsResult>(`${LISTINGS_PATH}/batch`, {
    method: "POST",
    body: wireListingPayload(payload, true),
  });
}

export async function addSupplierListingsByCategory(
  payload: AddByCategoryPayload & { stockMode: SupplierStockMode },
): Promise<AddByCategoryResult> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureAddByCategory(payload);
  }
  return remcardFetch<AddByCategoryResult>(`${LISTINGS_PATH}/by-category`, {
    method: "POST",
    body: {
      supplierOrganizationId: payload.supplierId,
      catalogSection: payload.section ?? "",
      priceMode: wirePriceMode(payload.priceMode),
      markupPercent: payload.priceMode === "pct" ? payload.markupPct ?? 0 : 0,
      stockMode: payload.stockMode,
    },
  });
}

export async function removeSupplierListing(listingId: string): Promise<void> {
  if (partnerSuppliersUseFixtures()) {
    if (!fixtureRemoveSupplierListing(listingId)) throw new Error("listing_not_found");
    return;
  }
  await remcardFetch(`${LISTINGS_PATH}/${encodeURIComponent(listingId)}`, {
    method: "DELETE",
  });
}