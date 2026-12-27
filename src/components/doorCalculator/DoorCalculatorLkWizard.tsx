"use client";

import { useSearchParams } from "next/navigation";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";
import { usePartnerDoorCatalogModels } from "./usePartnerDoorCatalogModels";
import { usePartnerDoorAccessories } from "./usePartnerDoorAccessories";
import { usePartnerDoorRates } from "./usePartnerDoorRates";

export function DoorCalculatorLkWizard() {
  const initialQuoteId = useSearchParams()?.get("quote")?.trim() || null;
  const catalogLoad = usePartnerDoorCatalogModels();
  const accessoriesLoad = usePartnerDoorAccessories();
  const ratesLoad = usePartnerDoorRates();

  return (
    <DoorCalculatorWizard
      context="lk"
      initialQuoteId={initialQuoteId}
      catalog={catalogLoad.models}
      doorRates={ratesLoad.items}
      doorRatesLoad={{
        status: ratesLoad.status,
        canEdit: ratesLoad.canEdit,
        errorMessage: ratesLoad.errorMessage,
        onRetry: () => void ratesLoad.reload(),
        onRatesSaved: () => {
          void ratesLoad.reload();
        },
      }}
      catalogLoad={{
        status: catalogLoad.status,
        errorMessage: catalogLoad.errorMessage,
        onRetry: () => void catalogLoad.reload(),
      }}
      accessories={accessoriesLoad.items}
      accessoriesLoad={{
        status: accessoriesLoad.status,
        errorMessage: accessoriesLoad.errorMessage,
        onRetry: () => void accessoriesLoad.reload(),
      }}
    />
  );
}