"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { PageHeading } from "@/components/ui/PageHeading";
import {
  createPartnerOrder,
  fetchPartnerOrders,
  patchPartnerOrder,
} from "@/lib/partner-orders/api";
import { formatVisitDayKey } from "@/lib/partner-orders/calendar";
import type {
  CreatePartnerOrderBody,
  PartnerOrderListFilter,
  PartnerOrderVariantId,
  PartnerOrderWire,
} from "@/lib/partner-orders/types";
import { PartnerOrderCreateForm } from "@/components/partner-orders/PartnerOrderCreateForm";
import { PartnerOrderDetail } from "@/components/partner-orders/PartnerOrderDetail";
import { PartnerOrdersList } from "@/components/partner-orders/PartnerOrdersList";
import { scrollPartnerOrdersToTop } from "@/components/partner-orders/scrollPartnerOrdersToTop";
import styles from "./partner-orders.module.css";

export type PartnerOrdersScreen = "list" | "detail" | "create";

type PartnerOrdersWorkspaceProps = {
  variant: CabinetVariant;
  variantId: PartnerOrderVariantId;
  /** Превью / layout-тесты без сети. */
  previewItems?: PartnerOrderWire[];
  initialScreen?: PartnerOrdersScreen;
  /** При создании с /orders/new «К списку» ведёт на этот URL (например /orders). */
  createListHref?: string;
};

export function PartnerOrdersWorkspace({
  variant,
  variantId,
  previewItems,
  initialScreen = "list",
  createListHref,
}: PartnerOrdersWorkspaceProps) {
  const previewMode = previewItems != null;
  const [screen, setScreen] = useState<PartnerOrdersScreen>(initialScreen);
  const [items, setItems] = useState<PartnerOrderWire[]>(previewItems ?? []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<PartnerOrderListFilter>("open");
  const [visitDay, setVisitDay] = useState<Date | null>(null);
  const [loading, setLoading] = useState(!previewMode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navDir = useRef<"forward" | "back">("forward");
  const previousScreen = useRef<PartnerOrdersScreen>("list");

  const selected = useMemo(
    () => items.find((x) => x.id === selectedId) ?? null,
    [items, selectedId],
  );

  const loadList = useCallback(async () => {
    if (previewMode) return;
    setLoading(true);
    setError(null);
    try {
      const day = visitDay ? formatVisitDayKey(visitDay) : null;
      const data = await fetchPartnerOrders({ filter, day });
      setItems(data.items);
    } catch (caught) {
      const message =
        caught instanceof RemcardApiError
          ? caught.message
          : caught instanceof Error
            ? caught.message
            : "Не удалось загрузить заказы";
      setError(message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [filter, previewMode, visitDay]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (previewItems) setItems(previewItems);
  }, [previewItems]);

  useEffect(() => {
    if (previousScreen.current === screen) return;
    previousScreen.current = screen;
    scrollPartnerOrdersToTop(navDir.current === "back" ? "auto" : "smooth");
  }, [screen]);

  function goTo(next: PartnerOrdersScreen, dir: "forward" | "back" = "forward") {
    navDir.current = dir;
    setScreen(next);
  }

  function openOrder(id: string) {
    setSelectedId(id);
    goTo("detail", "forward");
  }

  function openCreate() {
    goTo("create", "forward");
  }

  function backToList() {
    setSelectedId(null);
    goTo("list", "back");
  }

  async function handleCreate(body: CreatePartnerOrderBody) {
    if (previewMode) {
      const stub: PartnerOrderWire = {
        id: `preview-${Date.now()}`,
        ownerUserId: "preview",
        variantId: body.variantId,
        number: items.length + 1,
        title: body.title,
        clientName: body.clientName,
        clientPhone: body.clientPhone,
        address: body.address,
        sumRub: body.sumRub ?? 0,
        paidRub: body.paidRub ?? 0,
        stageIndex: 0,
        visitAt: body.visitAt ?? null,
        waitingCustomer: false,
        closedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setItems((prev) => [stub, ...prev]);
      setSelectedId(stub.id);
      goTo("detail", "forward");
      return;
    }
    const res = await createPartnerOrder(body);
    await loadList();
    setSelectedId(res.item.id);
    goTo("detail", "forward");
  }

  async function mutateSelected(patch: Parameters<typeof patchPartnerOrder>[1]) {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      if (previewMode) {
        setItems((prev) =>
          prev.map((row) =>
            row.id === selected.id
              ? applyPreviewPatch(row, patch)
              : row,
          ),
        );
        return;
      }
      const res = await patchPartnerOrder(selected.id, patch);
      setItems((prev) => prev.map((row) => (row.id === res.item.id ? res.item : row)));
    } catch (caught) {
      const message =
        caught instanceof RemcardApiError
          ? caught.message
          : caught instanceof Error
            ? caught.message
            : "Не удалось обновить заказ";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  const enterClass =
    screen === "list"
      ? styles.enter
      : navDir.current === "back"
        ? styles.enterBack
        : styles.enterForward;

  return (
    <div className={styles.scope} data-testid="partner-orders-root">
      <PageHeading eyebrow="СПЕЦИАЛИСТ" title={variant.list} description={variant.format} compact />
      <h2 id="partner-orders-heading" className="sr-only">
        {variant.section}
      </h2>
      {error ? (
        <p className={styles.error} role="alert" data-testid="partner-orders-error">
          {error}
        </p>
      ) : null}
      <div className={enterClass} data-testid={`partner-orders-screen-${screen}`}>
        {screen === "list" ? (
          <PartnerOrdersList
            variant={variant}
            items={items}
            filter={filter}
            onFilterChange={setFilter}
            visitDay={visitDay}
            onVisitDayChange={setVisitDay}
            onOpenOrder={openOrder}
            onCreate={openCreate}
            loading={loading}
          />
        ) : null}
        {screen === "detail" && selected ? (
          <PartnerOrderDetail
            order={selected}
            variant={variant}
            onBack={backToList}
            onAdvance={() => void mutateSelected({ stageStep: "next" })}
            onRetreat={() => void mutateSelected({ stageStep: "prev" })}
            onClose={() => void mutateSelected({ close: true })}
            busy={busy}
          />
        ) : null}
        {screen === "create" ? (
          <PartnerOrderCreateForm
            variant={variant}
            variantId={variantId}
            onBack={backToList}
            backHref={createListHref}
            onSubmit={handleCreate}
          />
        ) : null}
      </div>
    </div>
  );
}

function applyPreviewPatch(
  row: PartnerOrderWire,
  patch: Parameters<typeof patchPartnerOrder>[1],
): PartnerOrderWire {
  let next = { ...row };
  if (patch.stageStep === "next") next = { ...next, stageIndex: next.stageIndex + 1 };
  if (patch.stageStep === "prev") next = { ...next, stageIndex: Math.max(0, next.stageIndex - 1) };
  if (patch.close) next = { ...next, closedAt: new Date().toISOString() };
  if (typeof patch.waitingCustomer === "boolean") {
    next = { ...next, waitingCustomer: patch.waitingCustomer };
  }
  return next;
}