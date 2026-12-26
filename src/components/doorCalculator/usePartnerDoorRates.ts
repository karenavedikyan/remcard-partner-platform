"use client";

import { useCallback, useEffect, useState } from "react";
import type { DoorRateItem } from "@/lib/doorCalculator/partner-door-rates";
import { fetchPartnerDoorRates } from "@/lib/doorCalculator/partner-door-rates";
import { RemcardApiError } from "@/lib/api-client";

export type PartnerDoorRatesStatus = "loading" | "ready" | "error";

export function usePartnerDoorRates() {
  const [items, setItems] = useState<DoorRateItem[]>([]);
  const [canEdit, setCanEdit] = useState(false);
  const [status, setStatus] = useState<PartnerDoorRatesStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  const reload = useCallback(async () => {
    setStatus("loading");
    setErrorMessage(undefined);
    try {
      const next = await fetchPartnerDoorRates();
      setItems(next.items);
      setCanEdit(next.canEdit);
      setStatus("ready");
      return next;
    } catch (e) {
      const message =
        e instanceof RemcardApiError
          ? e.message
          : e instanceof Error
            ? e.message
            : "Не удалось загрузить расценки";
      setErrorMessage(message);
      setStatus("error");
      return null;
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { items, canEdit, status, errorMessage, reload };
}