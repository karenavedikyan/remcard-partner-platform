/** Контракт partner suppliers API (wire = как отдаёт бэкенд). */

export type SupplierListingAddState = "free" | "added" | "own";

export type SupplierPriceMode = "rrc" | "pct";

export type SupplierStockMode = "SUPPLIER" | "OWN";

export type WirePriceMode = "SUPPLIER_RRC_FIXED" | "PURCHASE_PLUS_MARKUP";

export type SupplierConditionsWire = {
  geography?: string | null;
  delivery?: string | null;
  payment?: string | null;
  minimumOrder?: string | null;
};

export type PartnerSupplierListItemWire = {
  organizationId: string;
  name: string;
  supplierRoleLabel: string;
  approvedCategories: string[];
  description?: string | null;
  logoUrl?: string | null;
  city?: string | null;
  /** Карточка поставщика (публичные поля; без реквизитов). */
  address?: string | null;
  hours?: string | null;
  contactName?: string | null;
  phone?: string | null;
  email?: string | null;
  site?: string | null;
  conditions?: SupplierConditionsWire | null;
  catalogModelsCount: number;
  alreadyYoursCount: number;
  addedCount: number;
};

export type PartnerSuppliersListWireResponse = {
  suppliers: PartnerSupplierListItemWire[];
};

export type SupplierCatalogModelWire = {
  modelId: string;
  name: string;
  section: string;
  stockAtSupplier: string;
  addState: SupplierListingAddState;
  addStateLabel: string;
  representativeRrc: number;
  partnerPurchase?: number | null;
  unitProfit?: number | null;
  photoUrl?: string | null;
  variantLabel?: string | null;
  unit?: string | null;
  variantsCount?: number | null;
  listingId?: string | null;
};

export type SupplierCatalogWireResponse = {
  supplier: PartnerSupplierListItemWire | null;
  models: SupplierCatalogModelWire[];
};

export type PartnerSupplierListingWire = {
  id: string;
  supplierOrganizationId?: string;
  supplierModelId?: string;
};

export type AddSupplierListingWireResponse = {
  listing: PartnerSupplierListingWire;
};

export type BatchAddSupplierListingsWireResponse = {
  listings: PartnerSupplierListingWire[];
};

export type AddByCategoryWireResult = {
  created: number;
  remaining: number;
};

export type AddSupplierListingPayload = {
  supplierOrganizationId: string;
  supplierModelId: string;
  priceMode: SupplierPriceMode;
  markupPercent?: number;
  stockMode: SupplierStockMode;
};

export type BatchAddSupplierListingsPayload = {
  supplierOrganizationId: string;
  supplierModelIds: string[];
  priceMode: SupplierPriceMode;
  markupPercent?: number;
  stockMode: SupplierStockMode;
};

export type AddByCategoryPayload = {
  supplierOrganizationId: string;
  catalogSection: string;
  priceMode: SupplierPriceMode;
  markupPercent?: number;
  stockMode: SupplierStockMode;
};

export type SupplierCatalogSection = {
  id: string;
  label: string;
  count: number;
};