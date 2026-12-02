"use client";

import { useMemo, useState } from "react";
import { PartnerSupplierApplicationForm } from "@/components/partner-1c-catalog/PartnerSupplierApplicationForm";
import { fixtureExampleApplicationForm } from "@/lib/partner-supplier-card/fixtures";
import type { SupplierModerationStatus } from "@/lib/partner-supplier-card/types";

type Scenario = "default" | "error" | "success" | "server-error";

type Props = {
  status?: SupplierModerationStatus;
  scenario?: Scenario;
};

/** Фикстура формы заявки / карточки поставщика (для скринов). */
export function PartnerSuppliersApplyFixture({ status = "DRAFT", scenario = "default" }: Props) {
  const [saveSuccess, setSaveSuccess] = useState(scenario === "success");
  const [error, setError] = useState<string | null>(
    scenario === "server-error" ? "Такое торговое название уже занято" : null,
  );

  const initial = useMemo(() => {
    const base = {
      ...fixtureExampleApplicationForm(),
      supplierConsent: true,
      supplierLogoUrl: "/catalog-fixture/p001-0.webp",
      ...(status === "APPROVED"
        ? { supplierDocReq: false, supplierDocProof: false, supplierConsent: false }
        : {}),
    };
    if (scenario === "error") {
      return {
        ...base,
        supplierDisplayName: "",
        supplierCity: "",
        supplierPhone: "",
      };
    }
    return base;
  }, [status, scenario]);

  return (
    <PartnerSupplierApplicationForm
      initial={initial}
      status={status}
      profileSeed={{
        name: "Оптовик",
        city: "Краснодар",
        phone: "+7 861 000-00-00",
        email: "info@example.ru",
      }}
      error={error}
      saveSuccess={saveSuccess}
      onCancel={() => undefined}
      onSaveDraft={async () => undefined}
      onSubmit={async () => undefined}
      onSaveCard={async () => {
        setError(null);
        setSaveSuccess(true);
      }}
    />
  );
}
