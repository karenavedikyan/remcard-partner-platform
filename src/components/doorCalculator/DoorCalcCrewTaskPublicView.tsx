"use client";

import { useCallback, useEffect, useState } from "react";
import { RepairProjectPublicChrome } from "@/components/repair-projects/public/RepairProjectPublicChrome";
import { RemcardApiError } from "@/lib/api-client";
import { fetchPublicCalcCrewTask } from "@/lib/organization-calc-crew-tasks/api";
import { buildCalcCrewTaskPublicOfferPayload } from "@/lib/organization-calc-crew-tasks/public-offer";
import { doorOfferPartnerFromCalcCrewTaskPublic } from "@/lib/organization-calc-crew-tasks/public-partner";
import type { PublicCalcCrewTaskGetResponse } from "@/lib/organization-calc-crew-tasks/types";
import { DoorOfferCrewTaskDocument } from "./DoorOfferCrewTaskDocument";
import "@/components/repair-projects/repair-projects.global.css";
import "./door-offer.css";

const FOOT = "Страница открыта по личной ссылке и скрыта от поиска.";

type Props = { token: string };

type ViewState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: PublicCalcCrewTaskGetResponse };

export function DoorCalcCrewTaskPublicView({ token }: Props) {
  const [view, setView] = useState<ViewState>({ kind: "loading" });

  const load = useCallback(async () => {
    setView({ kind: "loading" });
    try {
      const data = await fetchPublicCalcCrewTask(token);
      setView({ kind: "ready", data });
    } catch (caught) {
      setView({
        kind: "error",
        message:
          caught instanceof RemcardApiError && caught.status === 404
            ? "Ссылка недействительна или устарела."
            : "Не удалось загрузить задание.",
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
        <p className="muted" data-testid="dct-public-loading">
          Загрузка…
        </p>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "error") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p role="status" data-testid="dct-public-error">
          {view.message}
        </p>
      </RepairProjectPublicChrome>
    );
  }

  const payload = buildCalcCrewTaskPublicOfferPayload(view.data);
  const partner = doorOfferPartnerFromCalcCrewTaskPublic(view.data.from);

  return (
    <RepairProjectPublicChrome foot={FOOT}>
      <div className="door-offer" data-testid="door-crew-task-public">
        <DoorOfferCrewTaskDocument data={payload} partner={partner} />
      </div>
    </RepairProjectPublicChrome>
  );
}