"use client";

import { useCallback, useEffect, useState } from "react";
import { RepairProjectPublicChrome } from "@/components/repair-projects/public/RepairProjectPublicChrome";
import { DoorOfferPage } from "@/components/doorCalculator/DoorOfferPage";
import { RemcardApiError } from "@/lib/api-client";
import { fetchPublicDoorOffer } from "@/lib/organization-door-offers/api";
import type { PublicDoorOfferGetResponse } from "@/lib/organization-door-offers/types";
import "@/components/repair-projects/repair-projects.global.css";
import "./door-offer.css";

const FOOT = "Страница открыта по личной ссылке и скрыта от поиска.";

type Props = { token: string };

type ViewState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: PublicDoorOfferGetResponse };

export function DoorOfferPublicView({ token }: Props) {
  const [view, setView] = useState<ViewState>({ kind: "loading" });

  const load = useCallback(async () => {
    setView({ kind: "loading" });
    try {
      const data = await fetchPublicDoorOffer(token);
      setView({ kind: "ready", data });
    } catch (caught) {
      setView({
        kind: "error",
        message:
          caught instanceof RemcardApiError && caught.status === 404
            ? "Ссылка недействительна или устарела."
            : "Не удалось загрузить предложение.",
      });
    }
  }, [token]);

  useEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    void load();
  }, [load]);

  if (view.kind === "loading") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p className="muted" data-testid="door-offer-public-loading">
          Загрузка…
        </p>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "error") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p role="status" data-testid="door-offer-public-error">
          {view.message}
        </p>
      </RepairProjectPublicChrome>
    );
  }

  return (
    <RepairProjectPublicChrome foot={FOOT}>
      <DoorOfferPage context="public" initialData={view.data.offer} />
    </RepairProjectPublicChrome>
  );
}