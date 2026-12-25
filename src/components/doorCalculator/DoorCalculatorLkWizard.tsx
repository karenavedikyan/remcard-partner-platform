"use client";

import { DoorCalculatorWizard } from "./DoorCalculatorWizard";
import { usePartnerDoorCatalogModels } from "./usePartnerDoorCatalogModels";
import { usePartnerDoorAccessories } from "./usePartnerDoorAccessories";

export function DoorCalculatorLkWizard() {
  const catalogLoad = usePartnerDoorCatalogModels();
  const accessoriesLoad = usePartnerDoorAccessories();

  return (
    <DoorCalculatorWizard
      context="lk"
      catalog={catalogLoad.models}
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