"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { RepairProjectPublicChrome } from "@/components/repair-projects/public/RepairProjectPublicChrome";
import { DoorOfferPage } from "@/components/doorCalculator/DoorOfferPage";
import { doorColleaguePublicOfferPayload } from "@/lib/doorCalculator/door-colleague-public-offer";
import { RemcardApiError } from "@/lib/api-client";
import {
  fetchPublicDoorColleague,
  postOrganizationDoorColleagueAccept,
} from "@/lib/organization-door-colleagues/api";
import type { PublicDoorColleagueGetResponse } from "@/lib/organization-door-colleagues/types";
import {
  DOOR_COLLEAGUE_ACCEPT_FLASH_MESSAGE,
} from "@/lib/organization-door-colleagues/copy-toast";
import { formatDoorQuoteRub } from "@/lib/organization-door-quotes/copy";
import { writeDoorQuoteClientsFlash } from "@/lib/organization-door-quotes/copy";
import "./door-offer.css";
import "./door-colleague-public.css";

const FOOT = "Страница открыта по личной ссылке и скрыта от поиска.";

type Props = { token: string };

type ViewState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: PublicDoorColleagueGetResponse };

export function DoorColleaguePublicView({ token }: Props) {
  const router = useRouter();
  const [view, setView] = useState<ViewState>({ kind: "loading" });
  const [acceptBusy, setAcceptBusy] = useState(false);
  const [acceptSay, setAcceptSay] = useState<string | null>(null);

  const load = useCallback(async () => {
    setView({ kind: "loading" });
    try {
      const data = await fetchPublicDoorColleague(token);
      setView({ kind: "ready", data });
    } catch (caught) {
      setView({
        kind: "error",
        message:
          caught instanceof RemcardApiError && caught.status === 404
            ? "Ссылка недействительна или устарела."
            : "Не удалось загрузить расчёт коллеги.",
      });
    }
  }, [token]);

  useEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    void load();
  }, [load]);

  const offer = useMemo(() => {
    if (view.kind !== "ready") return null;
    return doorColleaguePublicOfferPayload(view.data, []);
  }, [view]);

  const onAccept = async () => {
    setAcceptBusy(true);
    setAcceptSay(null);
    try {
      const res = await postOrganizationDoorColleagueAccept({ token });
      void res;
      writeDoorQuoteClientsFlash({
        tab: "quotes",
        message: DOOR_COLLEAGUE_ACCEPT_FLASH_MESSAGE,
      });
      router.push("/clients?tab=quotes");
    } catch (caught) {
      if (caught instanceof RemcardApiError && caught.status === 401) {
        const returnTo = `/colleague/${encodeURIComponent(token)}`;
        router.push(`/login?returnTo=${encodeURIComponent(returnTo)}`);
        return;
      }
      setAcceptSay(
        caught instanceof RemcardApiError
          ? caught.message
          : "Не удалось принять расчёт. Повторите.",
      );
    } finally {
      setAcceptBusy(false);
    }
  };

  if (view.kind === "loading") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p className="muted" data-testid="door-colleague-public-loading">
          Загрузка…
        </p>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "error") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p role="status" data-testid="door-colleague-public-error">
          {view.message}
        </p>
      </RepairProjectPublicChrome>
    );
  }

  const { data } = view;

  return (
    <RepairProjectPublicChrome foot={FOOT}>
      <div className="door-colleague-public" data-testid="door-colleague-public-page">
        <header className="door-colleague-public__head">
          <p className="door-colleague-public__from" data-testid="door-colleague-public-from">
            Расчёт от <strong>{data.from.name}</strong>
          </p>
          <h1 data-testid="door-colleague-public-title">{data.title}</h1>
          <p className="door-colleague-public__meta" data-testid="door-colleague-public-meta">
            {data.meta}
            {data.showPrices && data.total != null ? ` · ${formatDoorQuoteRub(data.total)}` : ""}
          </p>
          <div className="door-colleague-public__actions">
            <button
              type="button"
              className="btn btn--primary"
              data-testid="door-colleague-accept"
              disabled={acceptBusy}
              onClick={() => void onAccept()}
            >
              Принять в кабинет
            </button>
          </div>
          {acceptSay ? (
            <p className="door-colleague-public__say" role="alert">
              {acceptSay}
            </p>
          ) : null}
        </header>
        {offer ? (
          <DoorOfferPage context="public" initialData={offer} />
        ) : (
          <p className="muted" data-testid="door-colleague-public-offer-missing">
            Не удалось показать детали расчёта.
          </p>
        )}
      </div>
    </RepairProjectPublicChrome>
  );
}