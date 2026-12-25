"use client";

import { useCallback, useEffect, useState } from "react";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import { fetchPartnerDoorModels } from "@/lib/doorCalculator/partner-door-models";
import { RemcardApiError } from "@/lib/api-client";

export type PartnerDoorCatalogStatus = "loading" | "ready" | "error";

export function usePartnerDoorCatalogModels() {
  const [models, setModels] = useState<DoorCatalogModel[]>([]);
  const [status, setStatus] = useState<PartnerDoorCatalogStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  const reload = useCallback(async () => {
    setStatus("loading");
    setErrorMessage(undefined);
    try {
      const next = await fetchPartnerDoorModels();
      setModels(next);
      setStatus("ready");
    } catch (e) {
      const message =
        e instanceof RemcardApiError
          ? e.message
          : e instanceof Error
            ? e.message
            : "Не удалось загрузить модели";
      setErrorMessage(message);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { models, status, errorMessage, reload };
}