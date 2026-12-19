"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RepairProjectOfferSheetView } from "@/components/repair-projects/offer/RepairProjectOfferSheet";
import { RepairProjectOfferTermsDialog } from "@/components/repair-projects/offer/RepairProjectOfferTermsDialog";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectPublicChrome } from "@/components/repair-projects/public/RepairProjectPublicChrome";
import { RemcardApiError } from "@/lib/api-client";
import {
  isRepairProjectUnavailableError,
  repairProjectUnavailablePublicMessage,
} from "@/lib/repair-projects/lifecycle-logic";
import {
  fetchPublicRepairOffer,
  postPublicRepairOfferAnswer,
} from "@/lib/repair-projects/offer-public-api";
import type { PublicRepairOfferSheet } from "@/lib/repair-projects/offer-public-types";
import { formatIsoDateRu } from "@/lib/repair-projects/format";
import "@/components/repair-projects/repair-projects.global.css";
import { useOfferPdfDownload } from "@/lib/repair-projects/useOfferPdfDownload";

type Props = { token: string };

const FOOT =
  "Страница предложения открыта по личной ссылке и скрыта от поиска. RemCard — сервис для расчёта и обмена предложениями, не исполнитель и не сторона договора.";

type ViewState =
  | { kind: "loading" }
  | { kind: "revoked" }
  | { kind: "error"; message: string }
  | { kind: "ready"; sheet: PublicRepairOfferSheet };

function canAnswer(
  status: PublicRepairOfferSheet["status"],
  editingChanges: boolean,
): boolean {
  return (status === "sent" || editingChanges) && status !== "changes";
}

function partnerDisplayName(sheet: PublicRepairOfferSheet): string {
  return sheet.responsible.split(",")[0]?.trim() || sheet.responsible;
}

function offerValidUntilIso(documentDate: string, validDays: number): string {
  const d = new Date(`${documentDate}T12:00:00`);
  d.setDate(d.getDate() + validDays);
  return d.toISOString().slice(0, 10);
}

function isExpired(sheet: PublicRepairOfferSheet): boolean {
  return offerValidUntilIso(sheet.documentDate, sheet.validDays) < new Date().toISOString().slice(0, 10);
}

export function RepairProjectOfferPublicView({ token }: Props) {
  const [view, setView] = useState<ViewState>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [changesText, setChangesText] = useState("");
  const [submitErr, setSubmitErr] = useState("");
  const [termsOpen, setTermsOpen] = useState(false);
  const [editingChanges, setEditingChanges] = useState(false);
  const sheetHostRef = useRef<HTMLDivElement | null>(null);
  const { pdfLoading, pdfError, downloadOfferPdf } = useOfferPdfDownload();

  const load = useCallback(async () => {
    setView({ kind: "loading" });
    try {
      const res = await fetchPublicRepairOffer(token);
      setView({ kind: "ready", sheet: res.sheet });
      setChangesText(res.sheet.changesText ?? "");
    } catch (caught) {
      if (
        caught instanceof RemcardApiError &&
        (caught.status === 410 || caught.body?.errorCode === "repair_offer_revoked")
      ) {
        setView({ kind: "revoked" });
        return;
      }
      if (isRepairProjectUnavailableError(caught)) {
        setView({ kind: "error", message: repairProjectUnavailablePublicMessage() });
        return;
      }
      const message =
        caught instanceof RemcardApiError && caught.status === 404
          ? "Ссылка недействительна или устарела."
          : "Не удалось загрузить предложение. Проверьте соединение.";
      setView({ kind: "error", message });
    }
  }, [token]);

  useEffect(() => {
    void load();
    window.scrollTo(0, 0);
  }, [load]);

  const reload = async () => {
    const res = await fetchPublicRepairOffer(token);
    setView({ kind: "ready", sheet: res.sheet });
    setChangesText(res.sheet.changesText ?? "");
    window.scrollTo(0, 0);
  };

  if (view.kind === "loading") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p className="muted" data-testid="kp-loading">
          Загрузка…
        </p>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "revoked") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <section className="kp-gone" data-testid="kp-revoked">
          <h1>Ссылка больше не работает</h1>
          <p className="muted">
            Исполнитель отозвал эту ссылку. Если вы ждали предложение, свяжитесь с ним напрямую и
            попросите прислать новую ссылку.
          </p>
        </section>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "error") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p className="notice" role="alert" data-testid="kp-error">
          {view.message}
        </p>
      </RepairProjectPublicChrome>
    );
  }

  const sheet = view.sheet;
  const partner = partnerDisplayName(sheet);
  const untilIso = offerValidUntilIso(sheet.documentDate, sheet.validDays);
  const untilRu = formatIsoDateRu(untilIso);

  if (isExpired(sheet) && sheet.status === "sent") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <section className="kp-gone" data-testid="kp-expired">
          <h1>Срок действия предложения истёк</h1>
          <p className="muted">
            Предложение действовало до {untilRu ?? untilIso}. Цены и сроки за это время могли
            измениться. Попросите исполнителя прислать новое.
          </p>
          <p>
            <strong>{partner}</strong>
          </p>
        </section>
      </RepairProjectPublicChrome>
    );
  }

  if (sheet.offerStale && sheet.status === "sent") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <div className="rt-kp-public-head">
          <h1>Коммерческое предложение</h1>
          <p>
            Исполнитель <strong>{partner}</strong> обновил предложение. Эта версия устарела,
            ответить на неё нельзя.
          </p>
        </div>
        <MotionNote />
        <div className="rt-kp-public-sheet is-old" data-testid="kp-old">
          <RepairProjectOfferSheetView
            sheet={sheet}
            partnerName={partner}
            projectName={sheet.projectTitle}
            objectSummary={sheet.objectSummary}
            address=""
            partnerPageLabel={sheet.executorSubtitle}
            onOpenTerms={() => setTermsOpen(true)}
          />
        </div>
        <RepairProjectOfferTermsDialog
          open={termsOpen}
          sheet={sheet}
          partnerPageLabel={sheet.executorSubtitle}
          onClose={() => setTermsOpen(false)}
        />
      </RepairProjectPublicChrome>
    );
  }

  const showStamp = sheet.status === "approved";
  const approvedRu = sheet.approvedAt
    ? formatIsoDateRu(sheet.approvedAt.slice(0, 10))
    : null;

  return (
    <RepairProjectPublicChrome foot={FOOT}>
      <div className="rt-kp-public" data-testid="kp-public">
        <div className="rt-kp-public-head">
          <h1>Коммерческое предложение</h1>
          <p>
            Вам прислал предложение исполнитель <strong>{partner}</strong>. Регистрация не нужна:
            ответить можно прямо здесь.
          </p>
        </div>

        <div className="rt-kp-public-tools">
          <RtButton
            type="button"
            className="rt-btn-sm"
            data-testid="kp-print"
            disabled={pdfLoading}
            onClick={() =>
              void downloadOfferPdf({
                source: sheetHostRef.current,
                sheetNumber: sheet.number,
              })
            }
          >
            <RtIconByName name="download" />
            {pdfLoading ? "Загрузка PDF…" : "Скачать PDF"}
          </RtButton>
          {pdfError ? (
            <p className="small" role="alert" data-testid="kp-pdf-error">
              {pdfError}
            </p>
          ) : null}
        </div>

        <div className="rt-kp-public-sheet" data-testid="rt-kp-sheet" ref={sheetHostRef}>
          {showStamp && approvedRu ? (
            <p className="rt-kp-stamp" data-testid="kp-stamp">
              Согласовано {approvedRu}
            </p>
          ) : null}
          <RepairProjectOfferSheetView
            sheet={sheet}
            partnerName={partner}
            projectName={sheet.projectTitle}
            objectSummary={sheet.objectSummary}
            address=""
            partnerPageLabel={sheet.executorSubtitle}
            onOpenTerms={() => setTermsOpen(true)}
          />
        </div>

        <section className="kp-answer stack rt-kp-answer" data-testid="kp-answer">
          <h2>Ваш ответ</h2>
          <p className="small muted">
            Ответ увидит исполнитель. Договор и оплата — напрямую с ним, RemCard в расчётах не
            участвует.
          </p>

          {sheet.status === "approved" ? (
            <div className="pj-note is-ok">
              <RtIconByName name="circle-check" />
              <span>
                <strong>Вы согласовали предложение{approvedRu ? ` ${approvedRu}` : ""}.</strong>{" "}
                Исполнитель получил ответ и свяжется с вами. «Согласовать» значит только, что вас в
                целом устраивает предложение; договор заключается отдельно.
              </span>
            </div>
          ) : null}

          {sheet.status === "changes" && sheet.changesText ? (
            <div className="pj-note">
              <RtIconByName name="message-square" />
              <span>
                <strong>Вы попросили изменить предложение:</strong> «{sheet.changesText}» Исполнитель
                получил запрос и пришлёт обновлённую ссылку.
              </span>
            </div>
          ) : null}

          {canAnswer(sheet.status, editingChanges) ? (
            <>
              {sheet.status === "sent" && !editingChanges ? (
                <div className="pj-actions">
                  <RtButton
                    type="button"
                    variant="primary"
                    disabled={busy}
                    data-testid="kp-ok"
                    onClick={() => {
                      void (async () => {
                        setBusy(true);
                        try {
                          await postPublicRepairOfferAnswer(token, { answer: "approve" });
                          await reload();
                        } catch (caught) {
                          if (
                            caught instanceof RemcardApiError &&
                            caught.body?.errorCode === "repair_offer_revoked"
                          ) {
                            setView({ kind: "revoked" });
                          }
                        } finally {
                          setBusy(false);
                        }
                      })();
                    }}
                  >
                    <RtIconByName name="circle-check" />
                    Согласовать
                  </RtButton>
                </div>
              ) : null}
              {sheet.status === "sent" && !editingChanges ? (
                <small className="rt-offer-legal">
                  Это не заключение договора — исполнитель свяжется для осмотра и договора.
                </small>
              ) : null}
              {canAnswer(sheet.status, editingChanges) ? (
                <>
                  <label className="field">
                    Что изменить
                    <textarea
                      maxLength={300}
                      placeholder="Например: уложиться в 2,5 млн ₽"
                      value={changesText}
                      disabled={busy}
                      onChange={(e) => setChangesText(e.target.value)}
                    />
                  </label>
                  {submitErr ? (
                    <p className="kp-err" role="alert">
                      {submitErr}
                    </p>
                  ) : null}
                  <VsButton
                    busy={busy}
                    label={editingChanges ? "Отправить запрос" : "Запросить изменения"}
                    onClick={() => {
                      const text = changesText.trim();
                      if (!text) {
                        setSubmitErr("Напишите, что изменить: до 300 знаков.");
                        return;
                      }
                      setSubmitErr("");
                      void (async () => {
                        setBusy(true);
                        try {
                          await postPublicRepairOfferAnswer(token, {
                            answer: "changes",
                            changesText: text,
                          });
                          setEditingChanges(false);
                          await reload();
                        } catch (caught) {
                          if (
                            caught instanceof RemcardApiError &&
                            caught.body?.errorCode === "repair_offer_revoked"
                          ) {
                            setView({ kind: "revoked" });
                          }
                        } finally {
                          setBusy(false);
                        }
                      })();
                    }}
                  />
                </>
              ) : null}
            </>
          ) : null}

          {sheet.status === "approved" && !editingChanges ? (
            <RtButton type="button" variant="ghost" onClick={() => setEditingChanges(true)}>
              Передумали? Запросить изменения
            </RtButton>
          ) : null}

          {sheet.status === "changes" ? (
            <div className="pj-actions">
              <RtButton
                type="button"
                variant="primary"
                disabled={busy}
                onClick={() => {
                  void (async () => {
                    setBusy(true);
                    try {
                      await postPublicRepairOfferAnswer(token, { answer: "approve" });
                      await reload();
                    } finally {
                      setBusy(false);
                    }
                  })();
                }}
              >
                <RtIconByName name="circle-check" />
                Всё же согласовать
              </RtButton>
            </div>
          ) : null}
        </section>
      </div>

      <RepairProjectOfferTermsDialog
        open={termsOpen}
        sheet={sheet}
        partnerPageLabel={sheet.executorSubtitle}
        onClose={() => setTermsOpen(false)}
      />
    </RepairProjectPublicChrome>
  );
}

function VsButton({
  busy,
  label,
  onClick,
}: {
  busy: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <div className="pj-actions">
      <RtButton type="button" disabled={busy} data-testid="kp-ask" onClick={onClick}>
        {label}
      </RtButton>
    </div>
  );
}

function MotionNote() {
  return (
    <div className="pj-note" data-testid="kp-old">
      <RtIconByName name="triangle-alert" />
      <span>
        <strong>Исполнитель обновил предложение.</strong> Эта версия устарела, ответить на неё нельзя.
        Откройте ссылку из нового сообщения или попросите исполнителя прислать её ещё раз.
      </span>
    </div>
  );
}