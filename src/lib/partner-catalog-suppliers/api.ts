import { remcardFetch } from "@/lib/api-client";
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
  AddSupplierListingPayload,
  BatchAddSupplierListingsPayload,
  BatchAddSupplierListingsResult,
  PartnerSuppliersListResponse,
  SupplierCatalogResponse,
  SupplierCategoryId,
  SupplierModelDetail,
} from "./types";

const LIST_PATH = "/api/pro/organization/partner-products/suppliers";
const LISTINGS_PATH = "/api/pro/organization/partner-products/supplier-listings";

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
    `${LIST_PATH}/${encodeURIComponent(supplierId)}/models/${encodeURIComponent(modelId)}`,
  );
}

export async function addSupplierListing(
  payload: AddSupplierListingPayload,
): Promise<SupplierModelDetail> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureAddSupplierListing(payload)!;
  }
  return remcardFetch<SupplierModelDetail>(LISTINGS_PATH, {
    method: "POST",
    body: payload,
  });
}

export async function batchAddSupplierListings(
  payload: BatchAddSupplierListingsPayload,
): Promise<BatchAddSupplierListingsResult> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureBatchAddSupplierListings(payload);
  }
  return remcardFetch<BatchAddSupplierListingsResult>(`${LISTINGS_PATH}/batch`, {
    method: "POST",
    body: payload,
  });
}

export async function addSupplierListingsByCategory(
  payload: AddByCategoryPayload,
): Promise<BatchAddSupplierListingsResult> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureAddByCategory(payload);
  }
  return remcardFetch<BatchAddSupplierListingsResult>(`${LISTINGS_PATH}/by-category`, {
    method: "POST",
    body: payload,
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