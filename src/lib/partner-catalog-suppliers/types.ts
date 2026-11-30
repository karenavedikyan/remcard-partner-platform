export type SupplierCategoryId = "doors" | "hardware" | "trim" | "services";

export type SupplierConnectionStatus = "none" | "pending" | "active";

export type SupplierListingAddState = "own" | "added" | "free";

export type SupplierPriceMode = "rrc" | "pct";

export type PartnerSupplierFact = { key: string; value: string };

export type PartnerSupplierSummary = {
  id: string;
  name: string;
  kind: string;
  icon: string;
  city: string;
  categories: SupplierCategoryId[];
  catalogAvailable: boolean;
  about: string;
  facts: PartnerSupplierFact[];
  connectionStatus: SupplierConnectionStatus;
  deliveryDays: string;
  catalogStats?: {
    totalModels: number;
    ownModels: number;
    availableToAdd: number;
    addedByPartner: number;
  };
};

export type SupplierCatalogModel = {
  id: string;
  name: string;
  variant: string;
  section: string;
  categoryId: SupplierCategoryId;
  imageUrl: string | null;
  rrc: number;
  dealer: number | null;
  stock: number;
  skuCount: number;
  unit: string;
  addState: SupplierListingAddState;
  listingId: string | null;
  priceMode?: SupplierPriceMode;
  markupPct?: number;
  clientPrice?: number;
};

export type SupplierCatalogSection = {
  id: string;
  label: string;
  count: number;
};

export type PartnerSuppliersListResponse = {
  suppliers: PartnerSupplierSummary[];
  categoryCounts: { id: SupplierCategoryId | ""; label: string; count: number }[];
};

export type SupplierCatalogResponse = {
  supplier: PartnerSupplierSummary;
  models: SupplierCatalogModel[];
  sections: SupplierCatalogSection[];
  connectionStatus: SupplierConnectionStatus;
};

export type SupplierModelDetail = SupplierCatalogModel & {
  description?: string;
};

export type AddSupplierListingPayload = {
  supplierId: string;
  modelId: string;
  priceMode: SupplierPriceMode;
  markupPct?: number;
};

export type BatchAddSupplierListingsPayload = {
  supplierId: string;
  modelIds: string[];
  priceMode: SupplierPriceMode;
  markupPct?: number;
};

export type AddByCategoryPayload = {
  supplierId: string;
  categoryId: SupplierCategoryId;
  section?: string;
  priceMode: SupplierPriceMode;
  markupPct?: number;
};

export type SupplierListingResult = {
  listingId: string;
  modelId: string;
  clientPrice: number;
};

export type BatchAddSupplierListingsResult = {
  added: SupplierListingResult[];
  skipped: { modelId: string; reason: string }[];
};