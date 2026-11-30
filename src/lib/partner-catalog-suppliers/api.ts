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
  AddByCategoryWireResult,
  AddSupplierListingPayload,
  AddSupplierListingWireResponse,
  BatchAddSupplierListingsPayload,
  BatchAddSupplierListingsWireResponse,
  PartnerSuppliersListWireResponse,
  SupplierCatalogModelWire,
  SupplierCatalogWireResponse,
  SupplierPriceMode,
  SupplierStockMode,
  WirePriceMode,
} from "./types";

const LIST_PATH = "/api/pro/organization/partner-products/suppliers";
const LISTINGS_PATH = "/api/pro/organization/partner-products/supplier-listings";

function wirePriceMode(mode: SupplierPriceMode): WirePriceMode {
  return mode === "rrc" ? "SUPPLIER_RRC_FIXED" : "PURCHASE_PLUS_MARKUP";
}

function markupPercent(mode: SupplierPriceMode, markup?: number): number {
  return mode === "pct" ? markup ?? 0 : 0;
}

/** Вкладка «Поставщики» — только при успешном GET suppliers (владелец). */
export async function probePartnerSuppliersTab(): Promise<boolean> {
  if (partnerSuppliersUseFixtures()) return true;
  try {
    await remcardFetch<PartnerSuppliersListWireResponse>(LIST_PATH);
    return true;
  } catch (error) {
    if (error instanceof RemcardApiError && (error.status === 403 || error.status === 404)) {
      return false;
    }
    return false;
  }
}

export async function fetchPartnerSuppliers(): Promise<PartnerSuppliersListWireResponse> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureListSuppliers();
  }
  return remcardFetch<PartnerSuppliersListWireResponse>(LIST_PATH);
}

export async function fetchSupplierCatalog(
  supplierOrganizationId: string,
): Promise<SupplierCatalogWireResponse> {
  if (partnerSuppliersUseFixtures()) {
    const data = fixtureSupplierCatalog(supplierOrganizationId);
    if (!data) throw new Error("SUPPLIER_NOT_VISIBLE");
    return data;
  }
  return remcardFetch<SupplierCatalogWireResponse>(
    `${LIST_PATH}/${encodeURIComponent(supplierOrganizationId)}/catalog`,
  );
}

export async function fetchSupplierModel(
  supplierOrganizationId: string,
  modelId: string,
): Promise<SupplierCatalogModelWire> {
  if (partnerSuppliersUseFixtures()) {
    const row = fixtureSupplierModel(supplierOrganizationId, modelId);
    if (!row) throw new Error("MODEL_NOT_FOUND");
    return row;
  }
  return remcardFetch<SupplierCatalogModelWire>(
    `${LIST_PATH}/${encodeURIComponent(supplierOrganizationId)}/catalog/${encodeURIComponent(modelId)}`,
  );
}

export async function addSupplierListing(
  payload: AddSupplierListingPayload,
): Promise<AddSupplierListingWireResponse> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureAddSupplierListing(payload);
  }
  return remcardFetch<AddSupplierListingWireResponse>(LISTINGS_PATH, {
    method: "POST",
    body: {
      supplierOrganizationId: payload.supplierOrganizationId,
      supplierModelId: payload.supplierModelId,
      priceMode: wirePriceMode(payload.priceMode),
      markupPercent: markupPercent(payload.priceMode, payload.markupPercent),
      stockMode: payload.stockMode,
    },
  });
}

export async function batchAddSupplierListings(
  payload: BatchAddSupplierListingsPayload,
): Promise<BatchAddSupplierListingsWireResponse> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureBatchAddSupplierListings(payload);
  }
  return remcardFetch<BatchAddSupplierListingsWireResponse>(`${LISTINGS_PATH}/batch`, {
    method: "POST",
    body: {
      supplierOrganizationId: payload.supplierOrganizationId,
      supplierModelIds: payload.supplierModelIds,
      priceMode: wirePriceMode(payload.priceMode),
      markupPercent: markupPercent(payload.priceMode, payload.markupPercent),
      stockMode: payload.stockMode,
    },
  });
}

export async function addSupplierListingsByCategory(
  payload: AddByCategoryPayload,
): Promise<AddByCategoryWireResult> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureAddByCategory(payload);
  }
  return remcardFetch<AddByCategoryWireResult>(`${LISTINGS_PATH}/by-category`, {
    method: "POST",
    body: {
      supplierOrganizationId: payload.supplierOrganizationId,
      catalogSection: payload.catalogSection,
      priceMode: wirePriceMode(payload.priceMode),
      markupPercent: markupPercent(payload.priceMode, payload.markupPercent),
      stockMode: payload.stockMode,
    },
  });
}

export async function removeSupplierListing(listingId: string): Promise<void> {
  if (partnerSuppliersUseFixtures()) {
    if (!fixtureRemoveSupplierListing(listingId)) throw new Error("MODEL_NOT_FOUND");
    return;
  }
  await remcardFetch(`${LISTINGS_PATH}/${encodeURIComponent(listingId)}`, {
    method: "DELETE",
  });
}

export type PartnerListingUiPayload = {
  supplierOrganizationId: string;
  modelIds: string[];
  priceMode: SupplierPriceMode;
  markupPercent?: number;
  stockMode: SupplierStockMode;
};

export function uiPayloadFromDialog(
  supplierOrganizationId: string,
  modelIds: string[],
  priceMode: SupplierPriceMode,
  markupPercent: number,
  stockMode: SupplierStockMode,
): PartnerListingUiPayload {
  return { supplierOrganizationId, modelIds, priceMode, markupPercent, stockMode };
}