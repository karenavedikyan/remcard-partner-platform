"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { modelIssues, type PublicationState } from "@/lib/partner-1c-catalog/models";
import { clonePublication } from "./publication";
import {
  fetchPartnerCatalogListClient,
  fetchPartnerCatalogModelDetail,
  snapshotForAudience,
  type PartnerCatalogSnapshot,
} from "@/lib/partner-1c-catalog/api";
import type { PartnerCatalogModel } from "@/lib/partner-1c-catalog/types";
import { DOORS_CALCULATOR_HREF } from "@/lib/door-calculator/access";
import { blank } from "@/lib/partner-1c-catalog/lk";
import { listQueryFromItemsUi } from "@/lib/partner-1c-catalog/list-query";
import {
  applyLocalShowWithoutPhoto,
  batchPartnerCatalogShowWithoutPhoto,
  formatBulkShowWithoutPhotoNotice,
  patchPartnerCatalogShowWithoutPhoto,
  parseShowWithoutPhotoError,
} from "@/lib/partner-1c-catalog/show-without-photo";
import { probePartnerSuppliersTab } from "@/lib/partner-catalog-suppliers/api";
import { probePartnerTrimTab } from "@/lib/partner-catalog-trim/api";
import { Partner1cItemsTab, type ItemsUiState } from "./Partner1cItemsTab";
import { Partner1cSuppliersTab } from "./Partner1cSuppliersTab";
import { Partner1cCatalog1cUpload } from "./Partner1cCatalog1cUpload";
import { Partner1cTrimTab } from "./Partner1cTrimTab";
import { Partner1cSupplierCatalog } from "./Partner1cSupplierCatalog";
import { Partner1cModelDetail } from "./Partner1cModelDetail";
import { Partner1cSitePreviewTab } from "./Partner1cSitePreviewTab";
import { Partner1cCatalogDataNotice } from "./Partner1cCatalogDataNotice";
import { Partner1cCatalogPageIntro } from "./Partner1cCatalogPageIntro";
import { Partner1cCatalogEmptyOnboarding } from "./Partner1cCatalogEmptyOnboarding";
import { Partner1cCatalogOwnActions } from "./Partner1cCatalogOwnActions";
import { Partner1cCatalogOwnManual } from "./Partner1cCatalogOwnManual";
import { Partner1cCatalogOwnUpload } from "./Partner1cCatalogOwnUpload";
import { PcIconCalc } from "./Partner1cIcons";
import styles from "./Partner1cCatalog.module.css";

type Tab = "items" | "site" | "suppliers" | "trim" | "exchange";
type OwnScreen = "manual" | "file" | null;

type Props = {
  snapshot: PartnerCatalogSnapshot;
  canReload?: boolean;
};

const initialUi = (manage: boolean): ItemsUiState => ({
  q: "",
  sectionPath: "",
  status: "",
  branch: "",
  low: false,
  f: blank(),
  selected: new Set(),
  layout: "list",
  full: false,
  showCost: manage,
});

export function Partner1cCatalogWorkspace({ snapshot: initialSnap, canReload = true }: Props) {
  const router = useRouter();
  const serverPaging = initialSnap.source === "real" && initialSnap.notice?.kind !== "error";
  const [snap, setSnap] = useState(initialSnap);
  const [tab, setTab] = useState<Tab>("items");
  const [publication, setPublication] = useState<PublicationState>(() =>
    clonePublication(snap.publication),
  );
  const [viewId, setViewId] = useState("");
  const [models, setModels] = useState<PartnerCatalogModel[]>(() => snap.models);
  const [ui, setUi] = useState<ItemsUiState>(() => initialUi(snap.manage));
  const [listLoading, setListLoading] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [listPage, setListPage] = useState(snap.listMeta?.page ?? 1);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [modelActionError, setModelActionError] = useState<string | null>(null);
  const [supplierViewId, setSupplierViewId] = useState("");
  const [suppliersTabOn, setSuppliersTabOn] = useState(false);
  const [trimTabOn, setTrimTabOn] = useState(false);
  const [trimKitId, setTrimKitId] = useState("");
  const [catalogRefreshEpoch, setCatalogRefreshEpoch] = useState(0);
  const [ownScreen, setOwnScreen] = useState<OwnScreen>(null);
  const [catalogShellOpen, setCatalogShellOpen] = useState(false);
  const catalogSectionRef = useRef<HTMLDivElement>(null);
  const skipServerReloadRef = useRef(true);
  const showSuppliersTab = snap.manage && suppliersTabOn;
  const showTrimTab = snap.manage && trimTabOn;

  useEffect(() => {
    if (!snap.manage) {
      setSuppliersTabOn(false);
      return;
    }
    let cancelled = false;
    void probePartnerSuppliersTab().then((on) => {
      if (!cancelled) setSuppliersTabOn(on);
    });
    return () => {
      cancelled = true;
    };
  }, [snap.manage]);

  useEffect(() => {
    if (!snap.manage) {
      setTrimTabOn(false);
      return;
    }
    let cancelled = false;
    void probePartnerTrimTab().then((on) => {
      if (!cancelled) setTrimTabOn(on);
    });
    return () => {
      cancelled = true;
    };
  }, [snap.manage, catalogRefreshEpoch]);

  useEffect(() => {
    setSnap(initialSnap);
    setModels(initialSnap.models);
    setPublication(clonePublication(initialSnap.publication));
    setListPage(initialSnap.listMeta?.page ?? 1);
  }, [initialSnap]);

  useEffect(() => {
    if (tab === "suppliers" && supplierViewId && typeof window !== "undefined") {
      const onPop = () => {
        if (supplierViewId) setSupplierViewId("");
      };
      window.addEventListener("popstate", onPop);
      return () => window.removeEventListener("popstate", onPop);
    }
    return undefined;
  }, [tab, supplierViewId]);

  const openSupplierCatalog = useCallback((id: string) => {
    setSupplierViewId(id);
    if (typeof window !== "undefined") {
      window.history.pushState({ pcSupplier: id }, "", `#supplier-${id}`);
    }
  }, []);

  const closeSupplierCatalog = useCallback(() => {
    setSupplierViewId("");
    if (typeof window !== "undefined" && window.history.length > 1) {
      window.history.back();
    }
  }, []);

  const scrollCatalogSection = useCallback(() => {
    catalogSectionRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }, []);

  const openTrimKit = useCallback(
    (id: string) => {
      setTrimKitId(id);
      scrollCatalogSection();
    },
    [scrollCatalogSection],
  );

  const closeTrimKit = useCallback(() => {
    setTrimKitId("");
    scrollCatalogSection();
  }, [scrollCatalogSection]);

  useEffect(() => {
    if (!ui.full || tab !== "items") return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [ui.full, tab]);

  const model = useMemo(
    () => models.find((m) => m.id === viewId) ?? null,
    [models, viewId],
  );

  useEffect(() => {
    if (!viewId || snap.source !== "real") return;
    let cancelled = false;
    void fetchPartnerCatalogModelDetail(viewId, snap.manage).then((detailed) => {
      if (cancelled || !detailed) return;
      setModels((prev) => prev.map((m) => (m.id === viewId ? detailed : m)));
    });
    return () => {
      cancelled = true;
    };
  }, [viewId, snap.manage, snap.source]);

  const reloadFromServer = useCallback(
    async (page: number, append: boolean) => {
      if (!serverPaging) return;
      setListLoading(true);
      try {
        const query = listQueryFromItemsUi({
          q: ui.q,
          sectionPath: ui.sectionPath,
          status: ui.status,
          branch: ui.branch,
          low: ui.low,
          sort: ui.f.sort,
          page,
        });
        const next = await fetchPartnerCatalogListClient(query, { manage: snap.manage });
        setSnap(next);
        setPublication(clonePublication(next.publication));
        setListPage(next.listMeta?.page ?? page);
        setModels((prev) => (append ? [...prev, ...next.models] : next.models));
      } finally {
        setListLoading(false);
      }
    },
    [serverPaging, snap.manage, ui],
  );

  const onCatalogDataChanged = useCallback(() => {
    setCatalogRefreshEpoch((n) => n + 1);
    if (canReload) {
      router.refresh();
    }
    if (serverPaging) {
      void reloadFromServer(1, false);
    }
  }, [canReload, router, serverPaging, reloadFromServer]);

  const on1cCatalogUploadApplied = onCatalogDataChanged;

  const onOwnCatalogSaved = useCallback(() => {
    setOwnScreen(null);
    setCatalogShellOpen(true);
    onCatalogDataChanged();
  }, [onCatalogDataChanged]);

  const openConnect1c = useCallback(() => {
    setCatalogShellOpen(true);
    setOwnScreen(null);
    setTab("exchange");
    scrollCatalogSection();
  }, [scrollCatalogSection]);

  useEffect(() => {
    if (!serverPaging) return;
    if (skipServerReloadRef.current) {
      skipServerReloadRef.current = false;
      return;
    }
    const handle = window.setTimeout(() => {
      void reloadFromServer(1, false);
    }, ui.q.trim() ? 350 : 0);
    return () => window.clearTimeout(handle);
  }, [
    serverPaging,
    ui.q,
    ui.sectionPath,
    ui.status,
    ui.branch,
    ui.low,
    ui.f.sort,
    reloadFromServer,
  ]);

  const onRetry = useCallback(async () => {
    if (!canReload) {
      router.refresh();
      return;
    }
    setRetrying(true);
    try {
      router.refresh();
    } finally {
      setRetrying(false);
    }
  }, [canReload, router]);

  const runShowWithoutPhoto = useCallback(
    async (modelIds: string[], enable: boolean) => {
      setActionNotice(null);
      setModelActionError(null);
      try {
        if (snap.source === "real") {
          const { updated, skippedCount } = await batchPartnerCatalogShowWithoutPhoto(
            modelIds,
            enable,
          );
          setActionNotice(formatBulkShowWithoutPhotoNotice(enable, updated, skippedCount));
          setUi((prev) => ({ ...prev, selected: new Set() }));
          if (serverPaging) {
            await reloadFromServer(listPage, false);
          } else {
            setModels((prev) => applyLocalShowWithoutPhoto(prev, modelIds, enable));
          }
        } else {
          const before = new Map(models.map((m) => [m.id, m.cabinetStatus]));
          const next = applyLocalShowWithoutPhoto(models, modelIds, enable);
          const updated = next.filter((m) => before.get(m.id) !== m.cabinetStatus).length;
          const skipped = modelIds.length - updated;
          setModels(next);
          setActionNotice(formatBulkShowWithoutPhotoNotice(enable, updated, skipped));
          setUi((prev) => ({ ...prev, selected: new Set() }));
        }
      } catch (error) {
        setActionNotice(parseShowWithoutPhotoError(error));
      }
    },
    [snap.source, serverPaging, reloadFromServer, listPage, models],
  );

  const setModelShowWithoutPhoto = useCallback(
    async (enable: boolean) => {
      if (!viewId) return;
      setModelActionError(null);
      try {
        if (snap.source === "real") {
          await patchPartnerCatalogShowWithoutPhoto(viewId, enable);
          const detailed = await fetchPartnerCatalogModelDetail(viewId, snap.manage);
          if (detailed) {
            setModels((prev) => prev.map((m) => (m.id === viewId ? detailed : m)));
          } else if (serverPaging) {
            await reloadFromServer(listPage, false);
          }
        } else {
          setModels((prev) => applyLocalShowWithoutPhoto(prev, [viewId], enable));
        }
      } catch (error) {
        setModelActionError(parseShowWithoutPhotoError(error));
      }
    },
    [viewId, snap.source, snap.manage, serverPaging, reloadFromServer, listPage],
  );

  const toggleHidden = useCallback(
    (id: string) => {
      const m = models.find((x) => x.id === id);
      if (!m || modelIssues(m).length) return;
      setPublication((pub) => {
        const next = clonePublication(pub);
        if (next.hidden.has(id)) next.hidden.delete(id);
        else next.hidden.add(id);
        return next;
      });
    },
    [models],
  );

  const filterForDetail = useMemo(() => {
    const [section, group = ""] = String(ui.sectionPath || "").split("/");
    return { ...ui.f, q: ui.q, section, group };
  }, [ui]);

  const showDemoNotice =
    snap.notice && (snap.notice.kind === "demo" || snap.notice.kind === "fixture");
  const showError = snap.notice?.kind === "error";
  const showEmptyOnly =
    snap.notice?.kind === "empty" && snap.models.length === 0 && tab === "items";

  const ownerEmptyOnboarding =
    snap.manage &&
    snap.source === "real" &&
    snap.notice?.kind === "empty" &&
    models.length === 0 &&
    !catalogShellOpen;

  const showOwnerOwnTools = snap.manage && !showError;
  const showCatalogChrome = !ownerEmptyOnboarding;

  return (
    <div
      ref={catalogSectionRef}
      className={`stack pc-section ${ui.full && tab === "items" ? "is-full" : ""} ${styles.catalogScope}`}
      data-testid="product-catalog-section"
      data-catalog-source={snap.source}
    >
      <Partner1cCatalogPageIntro />
      {showDemoNotice && snap.notice ? (
        <Partner1cCatalogDataNotice notice={snap.notice} />
      ) : null}
      {showError && snap.notice ? (
        <Partner1cCatalogDataNotice notice={snap.notice} onRetry={onRetry} retrying={retrying} />
      ) : null}
      {showEmptyOnly && !ownerEmptyOnboarding && snap.notice ? (
        <Partner1cCatalogDataNotice notice={snap.notice} />
      ) : null}

      {ownScreen === "manual" ? (
        <Partner1cCatalogOwnManual onBack={() => setOwnScreen(null)} onSaved={onOwnCatalogSaved} />
      ) : ownScreen === "file" ? (
        <Partner1cCatalogOwnUpload onBack={() => setOwnScreen(null)} onApplied={onOwnCatalogSaved} />
      ) : ownerEmptyOnboarding ? (
        <Partner1cCatalogEmptyOnboarding
          onConnect1c={openConnect1c}
          onUploadFile={() => setOwnScreen("file")}
          onAddManual={() => setOwnScreen("manual")}
        />
      ) : null}

      {!showError && showCatalogChrome && !ownScreen ? (
        <>
          {showOwnerOwnTools ? (
            <Partner1cCatalogOwnActions
              layout="toolbar"
              onConnect1c={openConnect1c}
              onUploadFile={() => setOwnScreen("file")}
              onAddManual={() => setOwnScreen("manual")}
            />
          ) : null}
          <div className="pc-tabrow">
            <div className="tabs proc-tabs pc-tabs" role="tablist">
              <button
                type="button"
                className={tab === "items" ? "selected" : ""}
                data-testid="pc-tab-items"
                role="tab"
                aria-selected={tab === "items"}
                onClick={() => {
                  setTab("items");
                  setViewId("");
                }}
              >
                Товары
              </button>
              <button
                type="button"
                className={tab === "site" ? "selected" : ""}
                data-testid="pc-tab-site"
                role="tab"
                aria-selected={tab === "site"}
                onClick={() => {
                  setTab("site");
                  setViewId("");
                  setSupplierViewId("");
                  setTrimKitId("");
                }}
              >
                Вид на сайте
              </button>
              {showSuppliersTab ? (
                <button
                  type="button"
                  className={tab === "suppliers" ? "selected" : ""}
                  data-testid="pc-tab-suppliers"
                  role="tab"
                  aria-selected={tab === "suppliers"}
                  onClick={() => {
                    setTab("suppliers");
                    setViewId("");
                    setTrimKitId("");
                  }}
                >
                  Поставщики
                </button>
              ) : null}
              {showTrimTab ? (
                <button
                  type="button"
                  className={tab === "trim" ? "selected" : ""}
                  data-testid="pc-tab-trim"
                  role="tab"
                  aria-selected={tab === "trim"}
                  onClick={() => {
                    setTab("trim");
                    setViewId("");
                    setSupplierViewId("");
                  }}
                >
                  Погонаж
                </button>
              ) : null}
              {snap.manage ? (
                <button
                  type="button"
                  className={tab === "exchange" ? "selected" : ""}
                  data-testid="pc-tab-exchange"
                  role="tab"
                  aria-selected={tab === "exchange"}
                  onClick={() => {
                    setTab("exchange");
                    setViewId("");
                    setSupplierViewId("");
                    setTrimKitId("");
                  }}
                >
                  Обмен с 1С
                </button>
              ) : null}
            </div>
            <Link className="pc-calcbtn" href={DOORS_CALCULATOR_HREF} data-testid="pc-door-calc-global">
              <PcIconCalc />
              <span>Калькулятор дверей</span>
            </Link>
          </div>

          {viewId && model ? (
            <Partner1cModelDetail
              model={model}
              publication={publication}
              catalogBranches={snap.branches}
              manage={snap.manage}
              showCost={ui.showCost}
              priceType={snap.priceType}
              filter={filterForDetail}
              onBack={() => setViewId("")}
              onPublication={setPublication}
              onToggleHidden={() => toggleHidden(model.id)}
              onSetShowWithoutPhoto={snap.manage ? setModelShowWithoutPhoto : undefined}
              actionError={modelActionError}
            />
          ) : tab === "site" ? (
            <Partner1cSitePreviewTab models={models} publication={publication} />
          ) : tab === "suppliers" && showSuppliersTab ? (
            supplierViewId ? (
              <Partner1cSupplierCatalog
                supplierOrganizationId={supplierViewId}
                onBack={closeSupplierCatalog}
              />
            ) : (
              <Partner1cSuppliersTab onOpenCatalog={openSupplierCatalog} />
            )
          ) : tab === "trim" && showTrimTab ? (
            <Partner1cTrimTab
              openKitId={trimKitId}
              onOpenKit={openTrimKit}
              onCloseKit={closeTrimKit}
              scrollAnchorRef={catalogSectionRef}
              refreshEpoch={catalogRefreshEpoch}
            />
          ) : tab === "exchange" && snap.manage ? (
            <Partner1cCatalog1cUpload onApplied={on1cCatalogUploadApplied} />
          ) : (
            <Partner1cItemsTab
              models={models}
              publication={publication}
              catalogBranches={snap.branches}
              manage={snap.manage}
              priceType={snap.priceType}
              access={snap.access}
              ui={ui}
              onUi={setUi}
              onPublication={setPublication}
              onOpenModel={setViewId}
              listMeta={snap.listMeta}
              dataSource={snap.source}
              serverPaging={serverPaging}
              listLoading={listLoading}
              onLoadMore={
                snap.listMeta?.hasMore
                  ? () => void reloadFromServer(listPage + 1, true)
                  : undefined
              }
              onShowWithoutPhoto={snap.manage ? runShowWithoutPhoto : undefined}
              actionNotice={actionNotice}
              onDismissActionNotice={() => setActionNotice(null)}
            />
          )}
        </>
      ) : null}
    </div>
  );
}