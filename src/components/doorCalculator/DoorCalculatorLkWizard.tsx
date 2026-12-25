"use client";

import { DoorCalculatorWizard } from "./DoorCalculatorWizard";
import { usePartnerDoorCatalogModels } from "./usePartnerDoorCatalogModels";

export function DoorCalculatorLkWizard() {
  const catalogLoad = usePartnerDoorCatalogModels();

  return (
    <DoorCalculatorWizard
      context="lk"
      catalog={catalogLoad.models}
      catalogLoad={{
        status: catalogLoad.status,
        errorMessage: catalogLoad.errorMessage,
        onRetry: () => void catalogLoad.reload(),
      }}
    />
  );
}