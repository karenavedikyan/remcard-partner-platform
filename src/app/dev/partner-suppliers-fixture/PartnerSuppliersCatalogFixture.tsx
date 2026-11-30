"use client";

import { Partner1cSupplierCatalog } from "@/components/partner-1c-catalog/Partner1cSupplierCatalog";

export function PartnerSuppliersCatalogFixture() {
  return <Partner1cSupplierCatalog supplierOrganizationId="tandoor" onBack={() => undefined} />;
}