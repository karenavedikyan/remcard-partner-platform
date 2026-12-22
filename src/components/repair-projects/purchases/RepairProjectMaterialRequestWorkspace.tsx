"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RepairProjectMaterialRequestRemcardSellers } from "@/components/repair-projects/purchases/RepairProjectMaterialRequestRemcardSellers";
import { RepairProjectMaterialRequestSheet } from "@/components/repair-projects/purchases/RepairProjectMaterialRequestSheet";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
import { CopyButton } from "@/components/ui/CopyButton";
import { remcardFetchBlob } from "@/lib/api-client";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import { RepairProjectMaterialRequestReplies } from "@/components/repair-projects/purchases/RepairProjectMaterialRequestReplies";
import { materialRequestRepliesTabLabel } from "@/lib/repair-projects/material-reply-logic";
import {
  canEditMaterialRequest,
  MATERIAL_REQUEST_STATUS,
  materialRequestPickSummary,
  materialRequestPublicUrl,
  materialRequestPublicUrlFromApiPath,
  purchaseApiMessage,
  purchaseRowSubtitle,
} from "@/lib/repair-projects/purchase-logic";
import type { MaterialRequestSellersLoadState } from "@/lib/repair-projects/material-request-sellers-ui";
import type {
  MaterialRequestDto,
  MaterialRequestSellerOption,
  PurchaseRow,
} from "@/lib/repair-projects/purchase-types";
import {
  fetchRepairProjectMaterialRequest,
  fetchRepairProjectMaterialRequestSellers,
  patchRepairProjectMaterialRequest,
  postRepairProjectMaterialRequestBought,
  postRepairProjectMaterialRequestChoose,
  postRepairProjectMaterialRequestRevoke,
  postRepairProjectMaterialRequestSend,
  repairProjectMaterialRequestPdfPath,
} from "@/lib/repair-projects/api";
import {
  repairProjectStagePath,
} from "@/lib/repair-projects/routes";
import { useRepairProjectsSectionScroll } from "@/lib/repair-projects/useRepairProjectsSectionScroll";

type Props = {
  projectId: string;
  stageL1Id: string;
  detail: RepairProjectDetailResponse;
  backLabel: string;
  backHref: string;
  initialView?: "form" | "replies";
};

export function RepairProjectMaterialRequestWorkspace({
  projectId,
  stageL1Id,
  detail,
  backLabel,
  backHref,
  initialView = "form",
}: Props) {
  const router = useRouter();
  useRepairProjectsSectionScroll(projectId, stageL1Id);
  const stage = detail.r.stages.find((s) => s.stageL1Id === stageL1Id) ?? null;
  const viewer = detail.viewer;
  const canEdit = canEditMaterialRequest(viewer);
  const locked = stage?.status === "done";

  const [request, setRequest] = useState<MaterialRequestDto | null>(null);
  const [openItems, setOpenItems] = useState<PurchaseRow[]>([]);
  const [itemsByKey, setItemsByKey] = useState<Map<string, PurchaseRow>>(new Map());
  const [pickOpen, setPickOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState<string | null>(null);
  const [publicUrl, setPublicUrl] = useState("");
  const [view, setView] = useState<"form" | "replies">(initialView);
  const [pickEditing, setPickEditing] = useState(false);
  const [remcardSellers, setRemcardSellers] = useState<MaterialRequestSellerOption[]>([]);
  const [sellersLoadState, setSellersLoadState] =
    useState<MaterialRequestSellersLoadState>("loading");
  const [pickedSellerIds, setPickedSellerIds] = useState<Set<string>>(() => new Set());
  const [dispatchedSellerIds, setDispatchedSellerIds] = useState<Set<string>>(() => new Set());

  const load = useCallback(async () => {
    if (!stage) return;
    try {
      const res = await fetchRepairProjectMaterialRequest(projectId, stage.id);
      setRequest(res.request);
      const sent = new Set(res.request.sentSellerIds);
      setPickedSellerIds(sent);
      setDispatchedSellerIds(sent);
      const open = res.purchases.items.filter((i) => !i.bought);
      setOpenItems(open);
      setItemsByKey(new Map(res.purchases.items.map((i) => [i.key, i])));
      if (res.request.publicToken && !res.request.linkRevoked) {
        setPublicUrl(materialRequestPublicUrl(res.request.publicToken));
      } else {
        setPublicUrl("");
      }
    } catch (caught) {
      setSay(purchaseApiMessage(caught));
    }
  }, [projectId, stage]);

  useEffect(() => {
    window.scrollTo(0, 0);
    void load();
  }, [load]);

  useEffect(() => {
    if (!canEdit) return;
    setSellersLoadState("loading");
    void fetchRepairProjectMaterialRequestSellers(projectId)
      .then((res) => {
        setRemcardSellers(res.sellers);
        setSellersLoadState("ready");
      })
      .catch(() => {
        setRemcardSellers([]);
        setSellersLoadState("error");
      });
  }, [projectId, canEdit]);

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  useEffect(() => {
    if (request && request.status === "draft") setView("form");
  }, [request?.status, request]);

  const selectedKeys = useMemo(() => {
    if (!request) return new Set<string>();
    return new Set(request.lines.map((l) => l.key));
  }, [request]);

  const patch = async (body: Parameters<typeof patchRepairProjectMaterialRequest>[2]) => {
    if (!stage || !canEdit || locked) return;
    setBusy(true);
    try {
      const res = await patchRepairProjectMaterialRequest(projectId, stage.id, body);
      setRequest(res.request);
      setSay(null);
    } catch (caught) {
      setSay(purchaseApiMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const toggleLine = (key: string, on: boolean) => {
    if (!request) return;
    const next = new Set(selectedKeys);
    if (on) next.add(key);
    else next.delete(key);
    void patch({
      lines: [...next].map((k) => ({ key: k })),
    });
  };

  const toggleSeller = (sellerId: string, on: boolean) => {
    if (!stage || !canEdit || locked) return;
    if (dispatchedSellerIds.has(sellerId)) return;
    const next = new Set(pickedSellerIds);
    if (on) next.add(sellerId);
    else next.delete(sellerId);
    setPickedSellerIds(next);
  };

  const onSendRemcardSellers = async () => {
    if (!stage || !canEdit || locked) return;
    const chosen = [...pickedSellerIds];
    if (!chosen.length) {
      setSay("Отметьте продавцов, которым отправить заявку.");
      return;
    }
    setBusy(true);
    try {
      const res = await postRepairProjectMaterialRequestSend(projectId, stage.id, {
        sellerIds: chosen,
      });
      setRequest(res.request);
      const sent = new Set(res.request.sentSellerIds);
      setPickedSellerIds(sent);
      setDispatchedSellerIds(sent);
      if (res.request.publicToken && !res.request.linkRevoked) {
        setPublicUrl(materialRequestPublicUrl(res.request.publicToken));
      }
      setSay(null);
    } catch (caught) {
      setSay(purchaseApiMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const ensureSend = async (): Promise<string | null> => {
    if (!stage) return null;
    setBusy(true);
    try {
      const res = await postRepairProjectMaterialRequestSend(projectId, stage.id, {});
      setRequest(res.request);
      const url = res.request.publicToken
        ? materialRequestPublicUrl(res.request.publicToken)
        : materialRequestPublicUrlFromApiPath(res.publicUrl);
      setPublicUrl(url);
      setSay(null);
      return url;
    } catch (caught) {
      setSay(purchaseApiMessage(caught));
      return null;
    } finally {
      setBusy(false);
    }
  };

  const onPdf = async () => {
    if (!stage) return;
    setBusy(true);
    try {
      if (!publicUrl) {
        const url = await ensureSend();
        if (!url) return;
      }
      const { blob, filename } = await remcardFetchBlob(
        repairProjectMaterialRequestPdfPath(projectId, stage.id),
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename ?? `request-${request?.number ?? "materials"}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setSay(purchaseApiMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const onRevoke = async () => {
    if (!stage) return;
    setBusy(true);
    try {
      const res = await postRepairProjectMaterialRequestRevoke(projectId, stage.id);
      setRequest(res.request);
      setPublicUrl("");
    } catch (caught) {
      setSay(purchaseApiMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  if (!stage) {
    return (
      <PanelMessage text="Этап не найден" href={backHref} />
    );
  }

  const onChooseReply = async (replyId: string) => {
    if (!stage || !canEdit || locked) return;
    setBusy(true);
    try {
      const res = await postRepairProjectMaterialRequestChoose(projectId, stage.id, { replyId });
      setRequest(res.request);
      setPickEditing(false);
      setView("replies");
      setSay(null);
    } catch (caught) {
      setSay(purchaseApiMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const onBought = async () => {
    if (!stage || !canEdit || locked) return;
    setBusy(true);
    try {
      const res = await postRepairProjectMaterialRequestBought(projectId, stage.id);
      setRequest(res.request);
      setSay(null);
    } catch (caught) {
      setSay(purchaseApiMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const req = request;
  const pickSummary = req
    ? materialRequestPickSummary(req, openItems.length)
    : `Позиции: 0 из ${openItems.length}`;
  const statusPair = req ? MATERIAL_REQUEST_STATUS[req.status] : null;
  const showTabs = req && req.status !== "draft";
  const effectiveView =
    req && req.status !== "draft" && view === "replies" ? "replies" : "form";
  const expensesHref = repairProjectStagePath(projectId, stageL1Id, "expenses");
  const specialistName =
    detail.r.members.find((m) => m.role === "lead")?.displayName?.trim() || "Специалист";

  return (
    <>
      <div className="rt-back">
        <Link href={backHref} className="linkbtn">
          <RtIconByName name="arrow-left" />
          {backLabel}
        </Link>
      </div>

      <section className="rt-offer rt-reqpage" data-testid="rt-req">
        <div className="rt-offer-head">
          <div>
            <h2 tabIndex={-1}>Заявка на материалы</h2>
            <small>
              {detail.r.name} · {stage.name}
              {req ? ` · № ${req.number}` : ""}
            </small>
          </div>
          {statusPair ? <RtPill tone={statusPair[1]}>{statusPair[0]}</RtPill> : null}
        </div>

        {say ? (
          <p className="field-error" role="alert">
            {say}
          </p>
        ) : null}

        {showTabs ? (
          <div className="tabs proc-tabs rt-reqtabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={effectiveView === "form"}
              className={effectiveView === "form" ? "selected" : ""}
              data-testid="rt-req-tab-form"
              onClick={() => setView("form")}
            >
              Заявка
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={effectiveView === "replies"}
              className={effectiveView === "replies" ? "selected" : ""}
              data-testid="rt-req-tab-replies"
              onClick={() => setView("replies")}
            >
              {materialRequestRepliesTabLabel(req.replies ?? [])}
            </button>
          </div>
        ) : null}

        {effectiveView === "replies" && req ? (
          <RepairProjectMaterialRequestReplies
            request={req}
            itemsByKey={itemsByKey}
            canMutate={canEdit && !locked}
            busy={busy}
            pickEditing={pickEditing}
            onPickEditing={setPickEditing}
            expensesHref={expensesHref}
            onChoose={(id) => void onChooseReply(id)}
            onBought={() => void onBought()}
          />
        ) : (
        <div className="rt-offer-grid">
          <section className="panel stack rt-offer-set" data-testid="rt-req-set">
            <h3>Что в заявке</h3>
            <details
              className="rt-req-pick"
              data-testid="rt-req-pick"
              open={pickOpen}
              onToggle={(e) => setPickOpen(e.currentTarget.open)}
            >
              <summary>
                <span>
                  <strong data-testid="rt-req-pick-summary">
                    {pickSummary}
                  </strong>
                  <small>Купленное в заявку не попадает</small>
                </span>
                <RtIconByName name="chevron-down" />
              </summary>
              {pickOpen ? (
                <div className="rt-req-pick-body">
                  {openItems.length ? (
                    openItems.map((x) => (
                      <label key={x.key} className="rt-check">
                        <input
                          type="checkbox"
                          checked={selectedKeys.has(x.key)}
                          disabled={!canEdit || locked}
                          onChange={(e) => toggleLine(x.key, e.target.checked)}
                        />
                        <span>
                          <b>{x.title}</b>
                          <small>{purchaseRowSubtitle(x)}</small>
                        </span>
                      </label>
                    ))
                  ) : (
                    <p className="muted">Все позиции этапа уже куплены.</p>
                  )}
                </div>
              ) : null}
            </details>
            <label className="field">
              Нужно к
              <input
                type="date"
                value={req?.needDate ?? ""}
                disabled={!canEdit || locked}
                onChange={(e) => void patch({ needDate: e.target.value || null })}
              />
            </label>
            <label className="field">
              Получение
              <select
                value={req?.fulfillment ?? "delivery"}
                disabled={!canEdit || locked}
                onChange={(e) =>
                  void patch({
                    fulfillment: e.target.value === "pickup" ? "pickup" : "delivery",
                  })
                }
              >
                <option value="delivery">Доставка на объект</option>
                <option value="pickup">Самовывоз</option>
              </select>
            </label>
            <label className="field">
              Комментарий для продавца
              <textarea
                rows={3}
                maxLength={400}
                disabled={!canEdit || locked}
                placeholder="Например: нужен счёт на ИП, разгрузка до квартиры"
                defaultValue={req?.comment ?? ""}
                onBlur={(e) => void patch({ comment: e.target.value.trim() || null })}
              />
            </label>
            <RtButton
              type="button"
              data-testid="rt-req-edit"
              disabled={!canEdit}
              onClick={() =>
                router.push(repairProjectStagePath(projectId, stageL1Id, "buy"))
              }
            >
              <RtIconByName name="pencil" /> Изменить список покупок
            </RtButton>
            <small>
              Количество берётся из расчётов этапа и списка покупок. Заявку видите вы и исполнители
              этапа.
            </small>
          </section>

          <div className="rt-offer-sheet">
            {req ? (
              <RepairProjectMaterialRequestSheet
                request={req}
                projectName={detail.r.name}
                stageName={stage.name}
                itemsByKey={itemsByKey}
                specialistName={specialistName}
              />
            ) : null}
          </div>

          <section className="panel stack rt-offer-send" data-testid="rt-req-send">
            <div className="row between">
              <h3>Отправить заявку</h3>
              {req ? (
                <span data-testid="rt-req-status">
                  <RtPill tone={MATERIAL_REQUEST_STATUS[req.status][1]}>
                    {MATERIAL_REQUEST_STATUS[req.status][0]}
                  </RtPill>
                </span>
              ) : null}
            </div>

            <div className="rt-send">
              {canEdit && req ? (
                <RepairProjectMaterialRequestRemcardSellers
                  sellers={remcardSellers}
                  sellersLoadState={sellersLoadState}
                  request={req}
                  pickedSellerIds={pickedSellerIds}
                  dispatchedSellerIds={dispatchedSellerIds}
                  canEdit={!locked}
                  busy={busy}
                  onToggleSeller={toggleSeller}
                  onSendSellers={() => void onSendRemcardSellers()}
                />
              ) : null}
              <div className="rt-send-row is-col">
                <span className="rt-ico">
                  <RtIconByName name="link" />
                </span>
                <div>
                  <strong>Ссылкой</strong>
                  <small>Для любого продавца: откроет заявку в браузере и ответит без регистрации.</small>
                </div>
                <div className="rt-send-body">
                  <label className="field">
                    Ссылка
                    <input readOnly value={publicUrl} data-testid="rt-req-url" />
                  </label>
                  <div className="rt-linkshare">
                    <CopyButton
                      label="Скопировать ссылку"
                      copiedLabel="Скопировано"
                      variant="primary"
                      value={publicUrl}
                      resolveValue={async () => {
                        const existing = publicUrl.trim();
                        if (existing) return existing;
                        const url = await ensureSend();
                        if (!url) throw new Error("Не удалось создать ссылку на заявку");
                        return url;
                      }}
                      disabled={busy || !canEdit}
                      data-testid="rt-req-send-copy"
                    />
                    {canEdit ? (
                      <RtButton
                        type="button"
                        variant="primary"
                        data-testid="rt-req-send-link"
                        disabled={busy}
                        onClick={() => void ensureSend()}
                      >
                        <RtIconByName name="send" />
                        {publicUrl ? "Обновить ссылку" : "Создать и отправить ссылку"}
                      </RtButton>
                    ) : null}
                  </div>
                </div>
              </div>
              <div className="rt-send-row">
                <span className="rt-ico">
                  <RtIconByName name="file-down" />
                </span>
                <div>
                  <strong>PDF-файлом</strong>
                  <small>
                    Лист А4 с разбивкой: приложить к письму, переслать в мессенджере или распечатать.
                  </small>
                </div>
                <RtButton
                  type="button"
                  className="rt-btn-sm"
                  data-testid="rt-req-pdf"
                  disabled={busy || !canEdit}
                  onClick={() => void onPdf()}
                >
                  <RtIconByName name="download" />
                  Скачать PDF
                </RtButton>
              </div>
            </div>

            {publicUrl && !req?.linkRevoked && canEdit ? (
              <RtButton type="button" variant="ghost" disabled={busy} onClick={() => void onRevoke()}>
                Отозвать ссылку
              </RtButton>
            ) : null}

            {req?.eventLog.length ? (
              <ul className="rt-offer-log" data-testid="rt-req-log">
                {req.eventLog.map((entry, i) => (
                  <li key={`${entry.at}-${i}`}>
                    <span>{entry.text}</span>
                    <small>{entry.at.slice(0, 16).replace("T", " ")}</small>
                  </li>
                ))}
              </ul>
            ) : null}

            <small className="rt-offer-legal">
              RemCard деньги не принимает: заказ и оплата — напрямую с продавцом.
            </small>
          </section>
        </div>
        )}
      </section>
    </>
  );
}

function PanelMessage({ text, href }: { text: string; href: string }) {
  return (
    <div className="panel stack">
      <p>{text}</p>
      <Link href={href} className="btn secondary">
        Назад
      </Link>
    </div>
  );
}