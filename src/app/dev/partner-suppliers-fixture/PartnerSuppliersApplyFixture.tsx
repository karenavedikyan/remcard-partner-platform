"use client";

import { PartnerSupplierApplicationForm } from "@/components/partner-1c-catalog/PartnerSupplierApplicationForm";
import { fixtureExampleApplicationForm } from "@/lib/partner-supplier-card/fixtures";

/** Локальный ассет для скринов с загруженным логотипом (не CDN-заглушка). */
const FIXTURE_SUPPLIER_LOGO = "/catalog-fixture/p001-0.webp";

/** Фикстура формы заявки с разделом «Карточка поставщика» (для скринов). */
export function PartnerSuppliersApplyFixture() {
  const initial = {
    ...fixtureExampleApplicationForm(),
    supplierConsent: true,
    supplierLogoUrl: FIXTURE_SUPPLIER_LOGO,
  };
  return (
    <PartnerSupplierApplicationForm
      initial={initial}
      status="DRAFT"
      profileSeed={{
        name: "Оптовик",
        city: "Краснодар",
        phone: "+7 861 000-00-00",
        email: "info@example.ru",
      }}
      onCancel={() => undefined}
      onSaveDraft={async () => undefined}
      onSubmit={async () => undefined}
    />
  );
}
