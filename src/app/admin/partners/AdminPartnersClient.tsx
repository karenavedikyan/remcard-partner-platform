"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  registryFiltersFromSearchParams,
  urlRegistryFilterKey,
} from "@/app/admin/partners/adminPartnersUrlFilters";
import { AdminPartnersBulkPanel } from "@/app/admin/partners/AdminPartnersBulkPanel";
import { AdminPartnersRegistryList } from "@/app/admin/partners/AdminPartnersRegistryList";
import {
  bulkSnapshotMatches,
  fetchBulkPreviews,
  runBulkApplyQueue,
  type BulkApplyRowResult,
  type BulkPreviewSnapshot,
} from "@/app/admin/partners/adminPartnersBulkLifecycle";
import {
  REGISTRY_PAGE_SIZES,
  type BulkLifecycleAction,
  type RegistryPageSize,
} from "@/app/admin/partners/adminPartnersRegistryConstants";
import { countActiveRegistryFilters } from "@/app/admin/partners/adminPartnersFilterHelpers";
import { usePartnersRegistryViewMode } from "@/app/admin/partners/adminPartnersViewMode";
import type { PartnerRegistryItem, PartnerRegistrySort } from "@/lib/prof-admin-partners-api";
import {
  clearAllSelection,
  clearPageSelection,
  pageSelectionState,
  selectAllPartnersOnPage,
  selectedOnOtherPagesCount,
  togglePartnerSelection,
  type SelectedPartnerRef,
} from "@/app/admin/partners/adminPartnersSelection";
import { selectedPartnerRef } from "@/app/admin/partners/partnerRegistryDisplay";
import { Button } from "@/components/ui/Button";
import styles from "./AdminPartners.module.css";
import type { PartnerRegistryFacets } from "@/lib/prof-admin-management-api";
import { RemcardApiError } from "@/lib/api-client";
import {
  applyPartnerAccountDelete,
  applyPartnerLifecycle,
  fetchPartnerRegistry,
  fetchPartnerWalletOperations,
  previewPartnerAccountDelete,
  previewPartnerLifecycle,
  type PartnerAccountDeletePreview,
} from "@/lib/prof-admin-partners-api";
import { AdminPartnersMetricsBar } from "./AdminPartnersMetricsBar";
import { AdminPartnerWalletDrawer } from "./AdminPartnerWalletDrawer";
import { AdminPartnersPartnerDetailDialog } from "./AdminPartnersPartnerDetailDialog";
import { partnerWalletOrganization } from "./partnerWalletOrganization";

type PendingPreview = {
  partnerId: string;
  action: string;
  reason: string;
  effects: string[];
  warnings: string[];
  confirmToken: string;
};

type PendingAccountDelete = PartnerAccountDeletePreview & {
  partnerId: string;
  reason: string;
};

export function AdminPartnersClient() {
  const searchParams = useSearchParams();
  const initialUrlFilters = registryFiltersFromSearchParams(searchParams);
  const urlFilterKey = urlRegistryFilterKey(searchParams);
  const lastSyncedUrlKeyRef = useRef(urlFilterKey);

  const [items, setItems] = useState<PartnerRegistryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [facets, setFacets] = useState<PartnerRegistryFacets | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [registration, setRegistration] = useState(initialUrlFilters.registration);
  const [partnerType, setPartnerType] = useState(initialUrlFilters.partnerType);
  const [city, setCity] = useState("");
  const [catalog, setCatalog] = useState("");
  const [archived, setArchived] = useState("");
  /** Empty = server default order (updatedAt/id); registered_* after backend rollout. */
  const [sort, setSort] = useState<PartnerRegistrySort | "">("");
  const [pageLimit, setPageLimit] = useState<RegistryPageSize>(25);
  const [cursorStack, setCursorStack] = useState<(string | null)[]>([null]);
  const [stackIndex, setStackIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [registryError, setRegistryError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pageSuccess, setPageSuccess] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  /** Page-level errors only (registry / bulk) — never dialog workflow errors behind backdrop. */
  const pageError = actionError ?? registryError;
  const { storedViewMode, setStoredViewMode, effectiveViewMode, mobileDense } =
    usePartnersRegistryViewMode();
  const [bulkFormExpanded, setBulkFormExpanded] = useState(false);

  const [selectedIds, setSelectedIds] = useState<Map<string, SelectedPartnerRef>>(() => new Map());
  const [selectionLimitHit, setSelectionLimitHit] = useState(false);

  const [singleSelected, setSingleSelected] = useState<PartnerRegistryItem | null>(null);
  const [pendingPreview, setPendingPreview] = useState<PendingPreview | null>(null);
  const [pendingAccountDelete, setPendingAccountDelete] = useState<PendingAccountDelete | null>(
    null,
  );
  const [publicIdConfirm, setPublicIdConfirm] = useState("");
  const [accountDeleteSuccess, setAccountDeleteSuccess] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [isApplyingSingle, setIsApplyingSingle] = useState(false);
  const detailReturnFocusRef = useRef<HTMLElement | null>(null);
  const singlePreviewGen = useRef(0);
  const singleSelectedIdRef = useRef<string | null>(null);
  const reasonRef = useRef("");
  const lastDialogActionRef = useRef<string | null>(null);
  const [postApplyFocusKey, setPostApplyFocusKey] = useState(0);

  const [walletDrawerOpen, setWalletDrawerOpen] = useState(false);
  const [walletSummary, setWalletSummary] = useState<{
    receivableRub: number;
    payableRub: number;
    liveOperationCount: number;
  } | null>(null);
  const [walletSummaryLoading, setWalletSummaryLoading] = useState(false);
  const [walletSummaryError, setWalletSummaryError] = useState<string | null>(null);

  const [bulkReason, setBulkReason] = useState("");
  const [bulkAction, setBulkAction] = useState<BulkLifecycleAction | "">("");
  const [bulkPreview, setBulkPreview] = useState<BulkPreviewSnapshot | null>(null);
  const [bulkPreviewFailures, setBulkPreviewFailures] = useState<
    { userId: string; displayName: string | null; message: string }[] | null
  >(null);
  const [bulkPreviewLoading, setBulkPreviewLoading] = useState(false);
  const [bulkApplying, setBulkApplying] = useState(false);
  const [bulkApplyProgress, setBulkApplyProgress] = useState({ done: 0, total: 0 });
  const [bulkApplyResults, setBulkApplyResults] = useState<BulkApplyRowResult[] | null>(null);
  const bulkStopRef = useRef(false);
  const bulkRevisionRef = useRef(0);
  const previewRequestGen = useRef(0);
  const mountedRef = useRef(true);

  singleSelectedIdRef.current = singleSelected?.id ?? null;
  reasonRef.current = reason;

  function invalidateSinglePreviewContext() {
    singlePreviewGen.current += 1;
    setPendingPreview(null);
    setPendingAccountDelete(null);
    setPublicIdConfirm("");
    setAccountDeleteSuccess(null);
    setDialogError(null);
  }

  function restoreDetailFocus(partnerId: string | null | undefined) {
    const tryFocus = () => {
      const preferred = detailReturnFocusRef.current;
      if (preferred instanceof HTMLElement && preferred.isConnected) {
        preferred.focus();
        return true;
      }
      if (!partnerId) return false;
      const fallback = document.querySelector<HTMLElement>(
        `[data-partner-open-trigger="${CSS.escape(partnerId)}"]`,
      );
      if (fallback && fallback.isConnected) {
        fallback.focus();
        return true;
      }
      return false;
    };
    queueMicrotask(() => {
      if (tryFocus()) return;
      // After reload/list remount the trigger may appear one frame later.
      requestAnimationFrame(() => {
        tryFocus();
      });
    });
  }

  function closePartnerDetail() {
    const partnerId = singleSelectedIdRef.current;
    invalidateSinglePreviewContext();
    setWalletDrawerOpen(false);
    setWalletSummary(null);
    setWalletSummaryLoading(false);
    setWalletSummaryError(null);
    setSingleSelected(null);
    setReason("");
    reasonRef.current = "";
    restoreDetailFocus(partnerId);
  }

  const walletOrg = useMemo(
    () => (singleSelected ? partnerWalletOrganization(singleSelected) : null),
    [singleSelected],
  );

  const reloadWalletSummary = useCallback(async () => {
    if (!singleSelected || !walletOrg) {
      setWalletSummary(null);
      setWalletSummaryError(null);
      setWalletSummaryLoading(false);
      return;
    }
    const partnerId = singleSelected.id;
    setWalletSummaryLoading(true);
    setWalletSummaryError(null);
    try {
      const res = await fetchPartnerWalletOperations(partnerId, walletOrg.id, "live");
      if (singleSelectedIdRef.current !== partnerId) return;
      setWalletSummary({
        receivableRub: res.totals.receivableRub,
        payableRub: res.totals.payableRub,
        liveOperationCount: res.totals.liveOperationCount,
      });
    } catch (error) {
      if (singleSelectedIdRef.current !== partnerId) return;
      setWalletSummary(null);
      setWalletSummaryError(
        error instanceof RemcardApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : "Не удалось загрузить кошелёк",
      );
    } finally {
      if (singleSelectedIdRef.current === partnerId) {
        setWalletSummaryLoading(false);
      }
    }
  }, [singleSelected, walletOrg]);

  useEffect(() => {
    if (!singleSelected) {
      setWalletDrawerOpen(false);
      return;
    }
    void reloadWalletSummary();
  }, [singleSelected, reloadWalletSummary]);

  const loadVersion = useRef(0);
  const headerSelectRef = useRef<HTMLInputElement>(null);
  const cardsPageSelectRef = useRef<HTMLInputElement>(null);

  const currentCursor = cursorStack[stackIndex] ?? null;

  const filterSignature = useMemo(
    () =>
      [q, registration, partnerType, city, catalog, archived, sort, pageLimit, urlFilterKey].join(
        "|",
      ),
    [q, registration, partnerType, city, catalog, archived, sort, pageLimit, urlFilterKey],
  );

  const interactionsDisabled = bulkApplying || isApplyingSingle || bulkPreviewLoading;
  const listInteractionsDisabled = interactionsDisabled || loading;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      bulkStopRef.current = true;
      loadVersion.current += 1;
      previewRequestGen.current += 1;
      singlePreviewGen.current += 1;
    };
  }, []);

  function guardFilterChange<T>(setter: (value: T) => void, value: T) {
    if (interactionsDisabled) return;
    setter(value);
  }

  useLayoutEffect(() => {
    if (lastSyncedUrlKeyRef.current === urlFilterKey) return;
    lastSyncedUrlKeyRef.current = urlFilterKey;
    const next = registryFiltersFromSearchParams(searchParams);
    setRegistration(next.registration);
    setPartnerType(next.partnerType);
    if (interactionsDisabled) return;
    resetPagination();
    resetWorkflowForFilterChange();
  }, [urlFilterKey, searchParams, interactionsDisabled]);

  useEffect(() => {
    if (selectedIds.size === 0) setBulkFormExpanded(false);
  }, [selectedIds.size]);

  const activeFilterCount = countActiveRegistryFilters({
    registration,
    partnerType,
    city,
    catalog,
    archived,
  });

  function resetOptionalFilters() {
    if (interactionsDisabled) return;
    setRegistration("");
    setPartnerType("");
    setCity("");
    setCatalog("");
    setArchived("");
    resetPagination();
    resetWorkflowForFilterChange();
  }

  function resetWorkflowForFilterChange() {
    setSelectedIds(clearAllSelection());
    setSelectionLimitHit(false);
    setBulkPreview(null);
    setBulkPreviewFailures(null);
    setBulkApplyResults(null);
    bulkRevisionRef.current += 1;
    invalidateSinglePreviewContext();
  }

  function resetPagination() {
    setCursorStack([null]);
    setStackIndex(0);
  }

  const loadPage = useCallback(
    async (cursor: string | null) => {
      const version = ++loadVersion.current;
      setLoading(true);
      setRegistryError(null);
      try {
        const params = new URLSearchParams();
        params.set("limit", String(pageLimit));
        if (q.trim()) params.set("q", q.trim());
        if (registration) params.set("registration", registration);
        if (partnerType) params.set("partnerType", partnerType);
        if (city.trim()) params.set("city", city.trim());
        if (catalog === "visible") params.set("catalogHidden", "false");
        if (catalog === "hidden") params.set("catalogHidden", "true");
        if (catalog === "not_public") params.set("catalogVisibility", "not_public");
        if (archived) params.set("projectArchived", archived);
        if (sort) params.set("sort", sort);
        if (cursor) params.set("cursor", cursor);
        const data = await fetchPartnerRegistry(params);
        if (version !== loadVersion.current || !mountedRef.current) return null;
        setItems(data.items);
        setTotal(data.total);
        setFacets(data.facets ?? null);
        setNextCursor(data.nextCursor);
        return data;
      } catch (e) {
        if (version === loadVersion.current) {
          setRegistryError(e instanceof Error ? e.message : "Ошибка загрузки");
        }
        return null;
      } finally {
        if (version === loadVersion.current) setLoading(false);
      }
    },
    [q, registration, partnerType, city, catalog, archived, sort, pageLimit],
  );

  const prevFilterSignature = useRef(filterSignature);
  useEffect(() => {
    let cursorToLoad = cursorStack[stackIndex] ?? null;
    if (prevFilterSignature.current !== filterSignature) {
      prevFilterSignature.current = filterSignature;
      cursorToLoad = null;
      setItems([]);
      setCursorStack([null]);
      setStackIndex(0);
      if (!interactionsDisabled) {
        resetWorkflowForFilterChange();
        setSingleSelected(null);
        setReason("");
      }
    }
    void loadPage(cursorToLoad);
  }, [filterSignature, stackIndex, loadPage]);

  const pageIds = useMemo(() => items.map((i) => i.id), [items]);
  const pageSelect = pageSelectionState(selectedIds, pageIds);
  const otherPagesSelected = selectedOnOtherPagesCount(selectedIds, pageIds);

  useLayoutEffect(() => {
    for (const el of [headerSelectRef.current, cardsPageSelectRef.current]) {
      if (!el) continue;
      el.indeterminate = pageSelect === "partial";
    }
  }, [pageSelect, effectiveViewMode]);

  function invalidateBulkPreview() {
    setBulkPreview(null);
    setBulkPreviewFailures(null);
    bulkRevisionRef.current += 1;
  }

  function onToggleRow(row: PartnerRegistryItem) {
    const { next, blockedByLimit } = togglePartnerSelection(selectedIds, selectedPartnerRef(row));
    setSelectedIds(next);
    setSelectionLimitHit(blockedByLimit);
    invalidateBulkPreview();
  }

  function onTogglePageSelect() {
    if (pageSelect === "all") {
      setSelectedIds(clearPageSelection(selectedIds, pageIds));
    } else {
      const partners = items.map(selectedPartnerRef);
      const { next, capped } = selectAllPartnersOnPage(selectedIds, partners);
      setSelectedIds(next);
      setSelectionLimitHit(capped);
    }
    invalidateBulkPreview();
  }

  async function requestPreview(action: string) {
    const partnerId = singleSelectedIdRef.current;
    if (!partnerId) return;
    const reasonAtRequest = reasonRef.current.trim();
    if (!reasonAtRequest) {
      setDialogError("Укажите причину перед проверкой последствий");
      return;
    }
    const gen = ++singlePreviewGen.current;
    const actionAtRequest = action;
    lastDialogActionRef.current = actionAtRequest;
    setDialogError(null);
    setPageSuccess(null);
    setPendingAccountDelete(null);
    setPublicIdConfirm("");
    setAccountDeleteSuccess(null);
    try {
      const preview = await previewPartnerLifecycle(partnerId, actionAtRequest);
      if (!mountedRef.current || gen !== singlePreviewGen.current) return;
      if (singleSelectedIdRef.current !== partnerId) return;
      if (reasonRef.current.trim() !== reasonAtRequest) return;
      setPendingPreview({
        partnerId,
        action: actionAtRequest,
        reason: reasonAtRequest,
        effects: preview.preview.effects,
        warnings: preview.preview.warnings,
        confirmToken: preview.preview.confirmToken,
      });
    } catch (e) {
      if (!mountedRef.current || gen !== singlePreviewGen.current) return;
      if (singleSelectedIdRef.current !== partnerId) return;
      setPendingPreview(null);
      setDialogError(e instanceof Error ? e.message : "Не удалось проверить последствия");
    }
  }

  async function requestAccountDeletePreview() {
    const partnerId = singleSelectedIdRef.current;
    if (!partnerId) return;
    const reasonAtRequest = reasonRef.current.trim();
    if (!reasonAtRequest) {
      setDialogError("Укажите причину перед проверкой последствий удаления");
      return;
    }
    const gen = ++singlePreviewGen.current;
    lastDialogActionRef.current = "delete_partner_account";
    setDialogError(null);
    setPageSuccess(null);
    setPendingPreview(null);
    setAccountDeleteSuccess(null);
    setPublicIdConfirm("");
    try {
      const preview = await previewPartnerAccountDelete(partnerId, reasonAtRequest);
      if (!mountedRef.current || gen !== singlePreviewGen.current) return;
      if (singleSelectedIdRef.current !== partnerId) return;
      if (reasonRef.current.trim() !== reasonAtRequest) return;
      setPendingAccountDelete({
        partnerId,
        reason: reasonAtRequest,
        ...preview.preview,
      });
    } catch (e) {
      if (!mountedRef.current || gen !== singlePreviewGen.current) return;
      if (singleSelectedIdRef.current !== partnerId) return;
      setPendingAccountDelete(null);
      setDialogError(e instanceof Error ? e.message : "Не удалось проверить последствия удаления");
    }
  }

  async function confirmAccountDelete() {
    if (!pendingAccountDelete || isApplyingSingle || bulkApplying) return;
    const partnerId = singleSelectedIdRef.current;
    const reasonNow = reasonRef.current.trim();
    if (
      !partnerId ||
      pendingAccountDelete.partnerId !== partnerId ||
      pendingAccountDelete.reason !== reasonNow
    ) {
      setDialogError("Контекст изменился — снова проверьте последствия удаления");
      setPendingAccountDelete(null);
      return;
    }
    if (publicIdConfirm.trim() !== pendingAccountDelete.publicId) {
      setDialogError("Публичный ID не совпадает — удаление не выполнено");
      return;
    }
    const gen = singlePreviewGen.current;
    const tokenAtConfirm = pendingAccountDelete.confirmToken;
    const publicIdAtConfirm = pendingAccountDelete.publicId;
    setDialogError(null);
    setIsApplyingSingle(true);
    try {
      const result = await applyPartnerAccountDelete(
        partnerId,
        reasonNow,
        tokenAtConfirm,
        publicIdAtConfirm,
      );
      if (!mountedRef.current || gen !== singlePreviewGen.current) return;
      setPendingAccountDelete(null);
      setPublicIdConfirm("");
      setReason("");
      reasonRef.current = "";
      const successMessage =
        result.message ||
        "Аккаунт удалён. Партнёр может зарегистрироваться заново через прежний сервис входа. Новый аккаунт не связан со старой историей.";
      setAccountDeleteSuccess(successMessage);
      setActionError(null);
      setPageSuccess(successMessage);
      await loadPage(currentCursor);
      if (!mountedRef.current || gen !== singlePreviewGen.current) return;
      // Close detail (row gone); surface success on the registry page.
      setSingleSelected(null);
    } catch (e) {
      if (!mountedRef.current || gen !== singlePreviewGen.current) return;
      if (singleSelectedIdRef.current !== partnerId) return;
      setDialogError(e instanceof Error ? e.message : "Не удалось удалить аккаунт");
    } finally {
      if (mountedRef.current) setIsApplyingSingle(false);
    }
  }

  function retryDialogWorkflow() {
    if (isApplyingSingle || bulkApplying) return;
    const action = lastDialogActionRef.current;
    // Account-delete must never fall through to lifecycle preview/apply.
    if (action === "delete_partner_account") {
      // After unknown network result: refresh consequence review and require a new
      // publicId confirmation — do not silently re-fire the dangerous apply.
      setDialogError(null);
      setPublicIdConfirm("");
      setPendingAccountDelete(null);
      void requestAccountDeletePreview();
      return;
    }
    if (pendingPreview && pendingPreview.partnerId === singleSelectedIdRef.current) {
      void confirmApply();
      return;
    }
    if (action) void requestPreview(action);
  }

  async function confirmApply() {
    if (!pendingPreview || isApplyingSingle || bulkApplying) return;
    const partnerId = singleSelectedIdRef.current;
    const reasonNow = reasonRef.current.trim();
    if (
      !partnerId ||
      pendingPreview.partnerId !== partnerId ||
      pendingPreview.reason !== reasonNow
    ) {
      setDialogError("Контекст изменился — снова проверьте последствия");
      setPendingPreview(null);
      return;
    }
    const gen = singlePreviewGen.current;
    const actionAtConfirm = pendingPreview.action;
    const tokenAtConfirm = pendingPreview.confirmToken;
    lastDialogActionRef.current = actionAtConfirm;
    setDialogError(null);
    setIsApplyingSingle(true);
    try {
      await applyPartnerLifecycle(partnerId, actionAtConfirm, reasonNow, tokenAtConfirm);
      if (!mountedRef.current || gen !== singlePreviewGen.current) return;
      if (singleSelectedIdRef.current !== partnerId) return;
      setPendingPreview(null);
      setReason("");
      reasonRef.current = "";
      setDialogError(null);
      // Keep dialog open with refreshed row; focus a live in-dialog control after reload.
      const refreshed = await loadPage(currentCursor);
      if (!mountedRef.current || gen !== singlePreviewGen.current) return;
      if (singleSelectedIdRef.current !== partnerId) return;
      const nextRow = refreshed?.items.find((item) => item.id === partnerId);
      if (nextRow) setSingleSelected(nextRow);
      setPostApplyFocusKey((k) => k + 1);
    } catch (e) {
      if (!mountedRef.current || gen !== singlePreviewGen.current) return;
      if (singleSelectedIdRef.current !== partnerId) return;
      setDialogError(e instanceof Error ? e.message : "Не удалось применить изменение");
    } finally {
      if (mountedRef.current) setIsApplyingSingle(false);
    }
  }

  async function requestBulkPreviewForMembers(members: SelectedPartnerRef[]) {
    if (members.length === 0 || !bulkAction || !bulkReason.trim()) return;
    const gen = ++previewRequestGen.current;
    setBulkPreviewLoading(true);
    setBulkPreviewFailures(null);
    setActionError(null);
    const result = await fetchBulkPreviews(
      members.map((m) => ({ userId: m.id, displayName: m.displayName })),
      bulkAction,
      previewPartnerLifecycle,
    );
    if (gen !== previewRequestGen.current || !mountedRef.current) return;
    setBulkPreviewLoading(false);
    if ("failures" in result) {
      setBulkPreview(null);
      setBulkPreviewFailures(result.failures);
      return;
    }
    setBulkPreviewFailures(null);
    setBulkPreview({
      action: bulkAction,
      reason: bulkReason,
      members: result.ok,
      revision: bulkRevisionRef.current,
    });
  }

  async function requestBulkPreview() {
    await requestBulkPreviewForMembers([...selectedIds.values()]);
  }

  async function confirmBulkApply() {
    if (!bulkPreview || bulkApplying || (bulkPreviewFailures && bulkPreviewFailures.length > 0)) return;
    const memberIds = [...selectedIds.keys()];
    if (
      bulkPreview.members.length !== memberIds.length ||
      !bulkSnapshotMatches(bulkPreview, bulkAction as BulkLifecycleAction, bulkReason, memberIds)
    ) {
      setActionError("Группа или причина изменились — снова проверьте последствия");
      invalidateBulkPreview();
      return;
    }
    setBulkApplying(true);
    bulkStopRef.current = false;
    setBulkApplyProgress({ done: 0, total: bulkPreview.members.length });
    setBulkApplyResults([]);
    const liveResults: BulkApplyRowResult[] = [];
    try {
      await runBulkApplyQueue({
        snapshot: bulkPreview,
        applyFn: applyPartnerLifecycle,
        shouldStop: () => bulkStopRef.current || !mountedRef.current,
        onRowStart: () => {},
        onRowDone: (row) => {
          if (!mountedRef.current) return;
          liveResults.push(row);
          setBulkApplyProgress((p) => ({ ...p, done: p.done + 1 }));
          setBulkApplyResults([...liveResults]);
        },
      });
      if (!mountedRef.current) return;
      setBulkPreview(null);
      setSelectedIds(clearAllSelection());
      try {
        await loadPage(currentCursor);
      } catch {
        /* keep apply report */
      }
    } finally {
      if (mountedRef.current) setBulkApplying(false);
    }
  }

  function goNextPage() {
    if (!nextCursor || interactionsDisabled) return;
    setCursorStack((prev) => {
      const trimmed = prev.slice(0, stackIndex + 1);
      return [...trimmed, nextCursor];
    });
    setStackIndex((i) => i + 1);
  }

  function goPrevPage() {
    if (stackIndex <= 0 || interactionsDisabled) return;
    setStackIndex((i) => i - 1);
  }

  const pageFrom = total === 0 ? 0 : stackIndex * pageLimit + 1;
  const pageTo = Math.min(total, (stackIndex + 1) * pageLimit);

  const pageChosen = pageSelect === "all" && items.length > 0;

  return (
    <div className={styles.registry} data-mobile-dense={mobileDense || undefined}>
      <header className={styles.registryPageHead}>
        <div>
          <h1>Партнёры</h1>
          <p className={styles.registryPageHeadMeta}>Регистрация и видимость</p>
        </div>
        <div className={styles.headActions}>
          <Button
            variant="secondary"
            disabled={interactionsDisabled || (loading && !registryError)}
            onClick={() => void loadPage(currentCursor)}
          >
            Обновить
          </Button>
        </div>
      </header>

      <AdminPartnersMetricsBar
        compact={mobileDense}
        facets={facets}
        matchedTotal={total}
        partnerType={partnerType}
        filtersDisabled={interactionsDisabled}
        onPartnerType={(v) => guardFilterChange(setPartnerType, v)}
      />

      <section className={styles.panel} aria-label="Поиск и фильтры реестра">
        <div className={styles.toolbar}>
          <div className={styles.searchField}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              data-testid="partner-search"
              placeholder="Имя, компания, город, ID"
              value={q}
              onChange={(e) => guardFilterChange(setQ, e.target.value)}
              aria-label="Поиск партнёров"
              disabled={interactionsDisabled}
            />
          </div>
          <select
            className={styles.filterSelect}
            aria-label="Статус регистрации"
            value={
              archived === "true" ? "archive" : registration === "active" ? "active" : registration === "demo" ? "demo" : "all"
            }
            disabled={interactionsDisabled}
            onChange={(e) => {
              const v = e.target.value;
              if (interactionsDisabled) return;
              if (v === "archive") {
                setArchived("true");
                setRegistration("");
              } else if (v === "active" || v === "demo") {
                setArchived("");
                setRegistration(v);
              } else {
                setArchived("");
                setRegistration("");
              }
              resetPagination();
              resetWorkflowForFilterChange();
            }}
          >
            <option value="all">Все статусы</option>
            <option value="active">Активные</option>
            <option value="demo">Демо</option>
            <option value="archive">Архив</option>
          </select>
          <select
            className={styles.filterSelect}
            aria-label="Видимость"
            value={catalog || "all"}
            disabled={interactionsDisabled}
            onChange={(e) => {
              const v = e.target.value;
              guardFilterChange(setCatalog, v === "all" ? "" : v);
            }}
          >
            <option value="all">Любая видимость</option>
            <option value="visible">В каталоге</option>
            <option value="hidden">Скрыты в каталоге</option>
            <option value="not_public">Не виден в каталоге</option>
          </select>
          <label className={styles.cityField}>
            <span className={styles.srOnly}>Город</span>
            <input
              className={styles.filterSelect}
              aria-label="Город"
              placeholder="Город"
              value={city}
              onChange={(e) => guardFilterChange(setCity, e.target.value)}
              disabled={interactionsDisabled}
            />
          </label>
          <select
            className={styles.filterSelect}
            aria-label="Сортировка по дате регистрации"
            data-testid="partner-registry-sort"
            value={sort}
            disabled={interactionsDisabled}
            onChange={(e) => {
              if (interactionsDisabled) return;
              const v = e.target.value;
              if (v === "registered_desc" || v === "registered_asc" || v === "") {
                setSort(v);
                resetPagination();
                resetWorkflowForFilterChange();
              }
            }}
          >
            <option value="">По умолчанию</option>
            <option value="registered_desc">Сначала новые</option>
            <option value="registered_asc">Сначала старые</option>
          </select>
          <select
            className={styles.filterSelect}
            aria-label="Записей на странице"
            value={pageLimit}
            disabled={interactionsDisabled}
            onChange={(e) =>
              guardFilterChange(setPageLimit, Number(e.target.value) as RegistryPageSize)
            }
          >
            {REGISTRY_PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n} на стр.
              </option>
            ))}
          </select>
        </div>

        <div className={styles.toolbar}>
          <button
            type="button"
            className={styles.toolbarSmallBtn}
            disabled={listInteractionsDisabled || items.length === 0}
            onClick={onTogglePageSelect}
          >
            {pageChosen ? "Снять выбор" : "Выбрать страницу"}
          </button>
          <span className={styles.toolbarFound}>
            Найдено: <strong data-testid="partner-result-count">{total}</strong>
            {total > 0 ? (
              <span className={styles.bulkHint}>
                {" "}
                · {pageFrom}–{pageTo}
              </span>
            ) : null}
          </span>
          {activeFilterCount > 0 || q.trim() || partnerType ? (
            <button
              type="button"
              className={styles.toolbarSmallBtn}
              style={{ marginLeft: "auto" }}
              disabled={interactionsDisabled}
              onClick={() => {
                resetOptionalFilters();
                setQ("");
              }}
            >
              Сбросить
            </button>
          ) : (
            <span style={{ marginLeft: "auto" }} />
          )}
          {!mobileDense ? (
            <div className={styles.viewToggle} role="group" aria-label="Вид реестра">
              <button
                type="button"
                className={storedViewMode === "table" ? styles.viewToggleActive : undefined}
                aria-pressed={storedViewMode === "table"}
                disabled={interactionsDisabled}
                onClick={() => setStoredViewMode("table")}
              >
                Таблица
              </button>
              <button
                type="button"
                className={storedViewMode === "cards" ? styles.viewToggleActive : undefined}
                aria-pressed={storedViewMode === "cards"}
                disabled={interactionsDisabled}
                onClick={() => setStoredViewMode("cards")}
              >
                Карточки
              </button>
            </div>
          ) : null}
        </div>

        {selectionLimitHit ? (
          <p role="status" className={styles.bulkHintInline}>
            Достигнут лимит выбора ({selectedIds.size} из 100). Снимите часть выбора, чтобы добавить
            других.
          </p>
        ) : null}

        <AdminPartnersBulkPanel
          selectedCount={selectedIds.size}
          otherPagesCount={otherPagesSelected}
          onClearSelection={() => {
            setSelectedIds(clearAllSelection());
            invalidateBulkPreview();
          }}
          bulkReason={bulkReason}
          onBulkReasonChange={(v) => {
            setBulkReason(v);
            invalidateBulkPreview();
          }}
          bulkAction={bulkAction}
          onBulkActionChange={(a) => {
            setBulkAction(a);
            invalidateBulkPreview();
          }}
          onRequestBulkPreview={() => void requestBulkPreview()}
          bulkPreview={bulkPreview}
          onConfirmBulk={() => void confirmBulkApply()}
          onCancelBulkPreview={invalidateBulkPreview}
          previewLoading={bulkPreviewLoading}
          applying={bulkApplying}
          applyProgress={bulkApplyProgress}
          applyResults={bulkApplyResults}
          onStopApply={() => {
            bulkStopRef.current = true;
          }}
          onExcludeFailedAndRetryPreview={(ids) => {
            setSelectedIds((prev) => {
              const next = new Map(prev);
              for (const id of ids) next.delete(id);
              queueMicrotask(() => {
                if (next.size === 0) return;
                void requestBulkPreviewForMembers([...next.values()]);
              });
              return next;
            });
            invalidateBulkPreview();
          }}
          previewFailures={bulkPreviewFailures}
          disabled={interactionsDisabled}
          compactSelectionBar
          selectionFormExpanded={bulkFormExpanded}
          onOpenSelectionForm={() => setBulkFormExpanded(true)}
        />

        {pageError ? (
          <div className={styles.registryErrorBlock} role="alert">
            <p className={styles.error}>{pageError}</p>
            {registryError ? (
              <button
                type="button"
                className={styles.toolbarSmallBtn}
                disabled={interactionsDisabled || loading}
                onClick={() => void loadPage(currentCursor)}
              >
                Повторить загрузку
              </button>
            ) : null}
          </div>
        ) : null}
        {pageSuccess && !pageError ? (
          <div className={styles.registryErrorBlock} role="status">
            <p>{pageSuccess}</p>
          </div>
        ) : null}
        {loading ? (
          <p role="status" className={styles.panelStatus}>
            Загрузка…
          </p>
        ) : null}

        <div className={styles.tableWrapR1}>
          <AdminPartnersRegistryList
            viewMode={effectiveViewMode}
            items={items}
            loading={loading}
            selectedIds={selectedIds}
            pageSelectState={pageSelect}
            onTogglePageSelect={onTogglePageSelect}
            onToggleRow={onToggleRow}
            selectionBlocked={selectionLimitHit}
            singleSelected={singleSelected}
            onOpenPartner={(row, trigger) => {
              invalidateSinglePreviewContext();
              detailReturnFocusRef.current = trigger;
              singleSelectedIdRef.current = row.id;
              setSingleSelected(row);
              setReason("");
              reasonRef.current = "";
              setActionError(null);
            }}
            interactionsDisabled={listInteractionsDisabled}
            headerSelectRef={headerSelectRef}
            cardsPageSelectRef={cardsPageSelectRef}
          />
          {!loading && !pageError && items.length === 0 ? (
            <div className={styles.emptyState}>
              <strong>Ничего не найдено</strong>
              <p>Попробуйте изменить условия поиска.</p>
            </div>
          ) : null}
        </div>

        <div className={styles.tableFooter}>
          <span>
            {total === 0 ? "0 партнёров" : `${pageFrom}–${pageTo} из ${total} партнёров`}
          </span>
          <div className={styles.pagination}>
            <button
              type="button"
              className={styles.iconButton}
              aria-label="Предыдущая страница"
              disabled={stackIndex === 0 || loading || interactionsDisabled}
              onClick={goPrevPage}
            >
              ‹
            </button>
            <span>
              {stackIndex + 1}
              {nextCursor ? " · …" : ""}
            </span>
            <button
              type="button"
              className={styles.iconButton}
              aria-label="Следующая страница"
              disabled={!nextCursor || loading || interactionsDisabled}
              onClick={goNextPage}
            >
              ›
            </button>
          </div>
        </div>
      </section>

      <p className={styles.helpTip}>
        Активный = новая регистрация. Демо видно только администратору. * Визиты: Нет данных о
        посещениях. Глобальная сортировка прототипа не перенесена: пагинация курсорная, серверная.
      </p>

      {singleSelected ? (
        <AdminPartnersPartnerDetailDialog
          open
          row={singleSelected}
          reason={reason}
          onReasonChange={(v) => {
            reasonRef.current = v;
            setReason(v);
            invalidateSinglePreviewContext();
          }}
          pendingPreview={
            pendingPreview && pendingPreview.partnerId === singleSelected.id
              ? pendingPreview
              : null
          }
          pendingAccountDelete={
            pendingAccountDelete && pendingAccountDelete.partnerId === singleSelected.id
              ? pendingAccountDelete
              : null
          }
          publicIdConfirm={publicIdConfirm}
          onPublicIdConfirmChange={setPublicIdConfirm}
          onCancelPreview={() => {
            invalidateSinglePreviewContext();
          }}
          onRequestPreview={(action) => void requestPreview(action)}
          onRequestAccountDeletePreview={() => void requestAccountDeletePreview()}
          onConfirmApply={() => void confirmApply()}
          onConfirmAccountDelete={() => void confirmAccountDelete()}
          onRetryDialogError={retryDialogWorkflow}
          onClose={closePartnerDetail}
          isApplying={isApplyingSingle}
          disabled={interactionsDisabled}
          dialogError={dialogError}
          accountDeleteSuccess={accountDeleteSuccess}
          postApplyFocusKey={postApplyFocusKey}
          walletSummary={walletSummary}
          walletSummaryLoading={walletSummaryLoading}
          walletSummaryError={walletSummaryError}
          walletUnavailableReason={
            walletOrg ? null : "Нет организации партнёра — кошелёк недоступен."
          }
          onOpenWallet={() => setWalletDrawerOpen(true)}
        />
      ) : null}

      {singleSelected && walletOrg && walletDrawerOpen ? (
        <AdminPartnerWalletDrawer
          open
          partnerId={singleSelected.id}
          partnerName={singleSelected.displayName}
          organizationId={walletOrg.id}
          organizationName={walletOrg.name}
          onClose={() => setWalletDrawerOpen(false)}
          onChanged={() => void reloadWalletSummary()}
        />
      ) : null}
    </div>
  );
}
