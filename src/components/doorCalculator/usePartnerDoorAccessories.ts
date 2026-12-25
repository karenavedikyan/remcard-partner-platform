"use client";

import { useCallback, useEffect, useState } from "react";
import type { DoorAccessoryCatalogItem } from "@/lib/doorCalculator";
import { fetchPartnerDoorAccessories } from "@/lib/doorCalculator/partner-door-accessories";
import { RemcardApiError } from "@/lib/api-client";

export type PartnerDoorAccessoriesStatus = "loading" | "ready" | "error";

export function usePartnerDoorAccessories() {
  const [items, setItems] = useState<DoorAccessoryCatalogItem[]>([]);
  const [status, setStatus] = useState<PartnerDoorAccessoriesStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  const reload = useCallback(async () => {
    setStatus("loading");
    setErrorMessage(undefined);
    try {
      const next = await fetchPartnerDoorAccessories();
      setItems(next);
      setStatus("ready");
    } catch (e) {
      const message =
        e instanceof RemcardApiError
          ? e.message
          : e instanceof Error
            ? e.message
            : "Не удалось загрузить комплектующие";
      setErrorMessage(message);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { items, status, errorMessage, reload };
}