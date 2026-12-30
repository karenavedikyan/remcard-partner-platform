"use client";

import { useCallback, useEffect, useState } from "react";
import { RepairProjectPublicChrome } from "@/components/repair-projects/public/RepairProjectPublicChrome";
import { DoorOfferPage } from "@/components/doorCalculator/DoorOfferPage";
import { RemcardApiError } from "@/lib/api-client";
import { fetchPublicDoorOffer } from "@/lib/organization-door-offers/api";
import type { DoorOfferPartnerFields } from "@/lib/door-calculator/partner-offer";
import type { PublicDoorOfferGetResponse } from "@/lib/organization-door-offers/types";
import "./door-offer.css";

const FOOT = "Страница открыта по личной ссылке и скрыта от поиска.";

const EMPTY_PARTNER: DoorOfferPartnerFields = {
  company: "",
  manager: "",
  phone: "",
  messenger: "",
  email: "",
  site: "",
  address: "",
  note: "Предложение рассчитано по данным замера. Окончательная стоимость подтверждается при оформлении заказа.",
  logo: "",
};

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

  const partner = view.data.partner ?? EMPTY_PARTNER;

  return (
    <RepairProjectPublicChrome foot={FOOT}>
      <DoorOfferPage
        context="site"
        initialPartner={partner}
        initialData={view.data.offer}
      />
    </RepairProjectPublicChrome>
  );
}