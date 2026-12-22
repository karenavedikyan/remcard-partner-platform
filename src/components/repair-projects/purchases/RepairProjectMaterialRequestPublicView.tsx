"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { MaterialRequestSheetHeader } from "@/components/repair-projects/purchases/MaterialRequestSheetHeader";
import { MaterialRequestReplyForm } from "@/components/repair-projects/purchases/MaterialRequestReplyForm";
import { MaterialRequestPublicPositionsTable } from "@/components/repair-projects/purchases/MaterialRequestPublicPositionsTable";
import { RepairProjectPublicChrome } from "@/components/repair-projects/public/RepairProjectPublicChrome";
import { RemcardApiError } from "@/lib/api-client";
import {
  isRepairProjectUnavailableError,
  repairProjectUnavailablePublicMessage,
} from "@/lib/repair-projects/lifecycle-logic";
import {
  buildPublicMaterialReplyBody,
  type PublicReplyLineDraft,
} from "@/lib/repair-projects/material-reply-logic";
import { fetchPublicMaterialRequest, postPublicMaterialRequestReply } from "@/lib/repair-projects/api";
import { formatIsoDateRu } from "@/lib/repair-projects/format";
import type { MaterialRequestPublicSheet } from "@/lib/repair-projects/purchase-types";
import "@/components/repair-projects/repair-projects.global.css";

type Props = { token: string };

const FOOT =
  "Страница открыта по личной ссылке и скрыта от поиска. Заявка — запрос цен и наличия, не заказ: специалист сравнит ответы и оформит заказ с вами напрямую.";

type ViewState =
  | { kind: "loading" }
  | { kind: "revoked" }
  | { kind: "error"; message: string }
  | { kind: "ready"; sheet: MaterialRequestPublicSheet }
  | { kind: "sent" };

export function RepairProjectMaterialRequestPublicView({ token }: Props) {
  const [view, setView] = useState<ViewState>({ kind: "loading" });
  const [sellerName, setSellerName] = useState("");
  const [lines, setLines] = useState<PublicReplyLineDraft[]>([]);
  const [delivery, setDelivery] = useState("");
  const [days, setDays] = useState("2");
  const [note, setNote] = useState("");
  const [declineMode, setDeclineMode] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState<string | null>(null);

  const load = useCallback(async () => {
    setView({ kind: "loading" });
    try {
      const res = await fetchPublicMaterialRequest(token);
      setView({ kind: "ready", sheet: res.sheet });
      setLines(
        res.sheet.positions.map((p) => ({
          key: p.key?.trim() ?? "",
          price: "",
          stock: "yes" as const,
          sub: "",
        })),
      );
    } catch (caught) {
      if (
        caught instanceof RemcardApiError &&
        (caught.status === 410 || caught.body?.errorCode === "repair_material_request_revoked")
      ) {
        setView({ kind: "revoked" });
        return;
      }
      if (isRepairProjectUnavailableError(caught)) {
        setView({ kind: "error", message: repairProjectUnavailablePublicMessage() });
        return;
      }
      setView({
        kind: "error",
        message:
          caught instanceof RemcardApiError && caught.status === 404
            ? "Ссылка недействительна или устарела."
            : "Не удалось загрузить заявку.",
      });
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const keysOk = useMemo(() => {
    if (view.kind !== "ready") return false;
    return view.sheet.positions.every((p, i) => Boolean(p.key?.trim() && lines[i]?.key === p.key));
  }, [view, lines]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (view.kind !== "ready") return;
    if (!keysOk) {
      setSay("Не удалось сопоставить позиции заявки. Обновите страницу или запросите новую ссылку.");
      return;
    }
    setBusy(true);
    setSay(null);
    try {
      const body = buildPublicMaterialReplyBody({
        sellerName,
        via: "link",
        decline: declineMode,
        declineReason,
        lines,
        delivery,
        days,
        note,
        fulfillment: view.sheet.fulfillment,
      });
      await postPublicMaterialRequestReply(token, body);
      setView({ kind: "sent" });
    } catch (caught) {
      setSay(
        caught instanceof RemcardApiError
          ? caught.body?.error?.trim() || caught.message
          : "Не удалось отправить ответ",
      );
    } finally {
      setBusy(false);
    }
  };

  if (view.kind === "loading") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p className="muted" data-testid="rt-mr-public-loading">
          Загрузка…
        </p>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "revoked") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <div className="stack" data-testid="rt-mr-public-revoked">
          <h1>Ссылка отозвана</h1>
          <p className="muted">
            Специалист отозвал эту ссылку. Запросите новую, если заявка ещё актуальна.
          </p>
        </div>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "error") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p className="notice" role="alert" data-testid="rt-mr-public-error">
          {view.message}
        </p>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "sent") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <div className="stack" data-testid="rt-mr-public-sent">
          <h1>Ответ отправлен</h1>
          <p>
            Ответ отправлен. Специалист увидит его в заявке и в боте RemCard PROF (демо).
          </p>
        </div>
      </RepairProjectPublicChrome>
    );
  }

  const { sheet } = view;

  return (
    <RepairProjectPublicChrome foot={FOOT}>
      <div className="stack rt-mr-public" data-testid="rt-mr-public">
        <header className="panel stack rt-mr-public-head">
          <h1>
            Заявка на материалы №{"\u00a0"}
            {sheet.number}
          </h1>
          <small>
            {sheet.projectName} · {sheet.stageName} · {formatIsoDateRu(sheet.date) ?? sheet.date}
          </small>
          <p className="muted">{sheet.disclaimer}</p>
        </header>

        <div className="rt-mr-public-grid">
          <section className="panel stack rt-mr-sheet" data-testid="rt-mr-sheet">
            <MaterialRequestSheetHeader
              sender={sheet.sender}
              number={sheet.number}
              documentDate={sheet.date}
              projectName={sheet.projectName}
              stageName={sheet.stageName}
              fulfillment={sheet.fulfillment}
              needDate={sheet.needDate}
            />
            <MaterialRequestPublicPositionsTable positions={sheet.positions} />
            <dl className="pc-dl rt-mr-dl">
              <div>
                <dt>Специалист</dt>
                <dd>
                  {sheet.specialistName}
                  {sheet.specialistPhone ? ` · ${sheet.specialistPhone}` : ""}
                </dd>
              </div>
              <div>
                <dt>Нужно к</dt>
                <dd>{formatIsoDateRu(sheet.needDate) ?? sheet.needDate ?? "—"}</dd>
              </div>
              <div>
                <dt>Получение</dt>
                <dd>{sheet.fulfillment === "delivery" ? "Доставка на объект" : "Самовывоз"}</dd>
              </div>
              {sheet.fulfillment === "delivery" && sheet.deliveryAddress ? (
                <div>
                  <dt>Адрес</dt>
                  <dd>{sheet.deliveryAddress}</dd>
                </div>
              ) : null}
              {sheet.comment ? (
                <div>
                  <dt>Комментарий</dt>
                  <dd>{sheet.comment}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          <MaterialRequestReplyForm
            positions={sheet.positions}
            fulfillment={sheet.fulfillment}
            sellerName={sellerName}
            onSellerNameChange={setSellerName}
            lines={lines}
            onLinesChange={setLines}
            delivery={delivery}
            onDeliveryChange={setDelivery}
            days={days}
            onDaysChange={setDays}
            note={note}
            onNoteChange={setNote}
            declineMode={declineMode}
            onDeclineModeChange={setDeclineMode}
            declineReason={declineReason}
            onDeclineReasonChange={setDeclineReason}
            busy={busy}
            error={say}
            onSubmit={(e) => void onSubmit(e)}
          />
        </div>
      </div>
    </RepairProjectPublicChrome>
  );
}