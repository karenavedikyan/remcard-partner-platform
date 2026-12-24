"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import { Panel } from "@/components/ui/Panel";
import { CreatedProjectBanner } from "@/components/repair-projects/CreatedProjectBanner";
import { RepairProjectDetailSkeleton } from "@/components/repair-projects/RepairProjectDetailSkeleton";
import { RepairProjectDetailTabs } from "@/components/repair-projects/detail/RepairProjectDetailTabs";
import { RepairProjectHead } from "@/components/repair-projects/detail/RepairProjectHead";
import { RepairProjectDetailLifecycleControls } from "@/components/repair-projects/lifecycle/RepairProjectDetailLifecycleControls";
import { RepairProjectRouteActions } from "@/components/repair-projects/detail/RepairProjectRouteActions";
import { RepairProjectRouteMap } from "@/components/repair-projects/detail/RepairProjectRouteMap";
import { RepairProjectRoutePlanFact } from "@/components/repair-projects/detail/RepairProjectRoutePlanFact";
import { RepairProjectRouteNow } from "@/components/repair-projects/detail/RepairProjectRouteNow";
import { RepairProjectCalcsTab } from "@/components/repair-projects/calc/RepairProjectCalcsTab";
import { RepairProjectDetailPurchasesTab } from "@/components/repair-projects/detail/RepairProjectDetailPurchasesTab";
import { RepairProjectStagesTab } from "@/components/repair-projects/detail/RepairProjectStagesTab";
import { useRepairProjectsSectionScroll } from "@/lib/repair-projects/useRepairProjectsSectionScroll";
import { RepairProjectDetailFilesTab } from "@/components/repair-projects/detail/RepairProjectDetailFilesTab";
import { RepairProjectDetailMoneyTab } from "@/components/repair-projects/detail/RepairProjectDetailMoneyTab";
import { RepairProjectDetailTeamTab } from "@/components/repair-projects/detail/RepairProjectDetailTeamTab";
import { RepairProjectAddCustomerForm } from "@/components/repair-projects/customer/RepairProjectAddCustomerForm";
import { RemcardApiError } from "@/lib/api-client";
import {
  fetchCalculatorRef,
  fetchNavigatorRef,
  fetchRepairProjectDetail,
} from "@/lib/repair-projects/api";
import type {
  RepairProjectDetailResponse,
  RepairProjectDetailTab,
} from "@/lib/repair-projects/detail-types";
import { repairProjectTabFromParam } from "@/lib/repair-projects/project-route-logic";
import {
  repairProjectDetailTabAllowed,
  repairProjectShowCalcsTab,
  repairProjectShowMoneyTab,
} from "@/lib/repair-projects/repair-project-viewer-rights";
import {
  repairProjectCustomerReturnTab,
  repairProjectCustomerViewPath,
  repairProjectNewWizardPath,
  repairProjectPath,
  REPAIR_PROJECTS_HREF,
} from "@/lib/repair-projects/routes";
import { wizardDraftFromDetail } from "@/lib/repair-projects/wizard-draft-detect";
import type { RepairCalculatorRef, RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

type LoadError =
  | { kind: "not-found" }
  | { kind: "forbidden" }
  | { kind: "network"; message: string };

type Props = {
  projectId: string;
};

export function RepairProjectDetailWorkspace({ projectId }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = repairProjectTabFromParam(searchParams.get("tab"));
  const viewParam = searchParams.get("view");
  const customerReturnTab = repairProjectCustomerReturnTab(searchParams.get("from"));
  useRepairProjectsSectionScroll(projectId, tab);
  const createdName = searchParams.get("created");
  const sayParam = searchParams.get("say");
  const [data, setData] = useState<RepairProjectDetailResponse | null>(null);
  const [calc, setCalc] = useState<RepairCalculatorRef | null>(null);
  const [navigator, setNavigator] = useState<RepairNavigatorRef | null>(null);
  const [initialLoad, setInitialLoad] = useState(true);
  const [error, setError] = useState<LoadError | null>(null);
  const [sayMessage, setSayMessage] = useState<string | null>(null);
  const [moneyReloadKey, setMoneyReloadKey] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const calcRef = useRef<RepairCalculatorRef | null>(null);
  const dataRef = useRef<RepairProjectDetailResponse | null>(null);
  dataRef.current = data;

  const loadNavigatorFor = useCallback(async (detail: RepairProjectDetailResponse) => {
    const roomType =
      detail.r.roomScope === "room" ? detail.r.roomType : null;
    const nav = await fetchNavigatorRef(detail.r.obj.objectType, roomType);
    setNavigator(nav);
  }, []);

  const refresh = useCallback(async () => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    try {
      const detail = await fetchRepairProjectDetail(projectId, { signal: ac.signal });
      let calculator = calcRef.current;
      if (!calculator) {
        calculator = await fetchCalculatorRef();
        calcRef.current = calculator;
        setCalc(calculator);
      }
      if (wizardDraftFromDetail(detail)) {
        router.replace(repairProjectNewWizardPath(projectId));
        return;
      }
      setData(detail);
      setError(null);
      await loadNavigatorFor(detail);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      const hadData = !!dataRef.current;
      if (caught instanceof RemcardApiError) {
        if (caught.status === 404) {
          setError({ kind: "not-found" });
          return;
        }
        if (caught.status === 403) {
          setError({ kind: "forbidden" });
          return;
        }
        if (!hadData) setError({ kind: "network", message: caught.message });
        return;
      }
      if (!hadData) {
        setError({ kind: "network", message: "Не удалось загрузить проект. Повторите." });
      }
    } finally {
      setInitialLoad(false);
    }
  }, [projectId, loadNavigatorFor, router]);

  useEffect(() => {
    abortRef.current?.abort();
    setData(null);
    setNavigator(null);
    setError(null);
    setInitialLoad(true);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [projectId]);

  useEffect(() => {
    void refresh();
    return () => abortRef.current?.abort();
  }, [refresh]);

  useEffect(() => {
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  useEffect(() => {
    if (createdName) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [createdName, projectId]);

  useEffect(() => {
    if (viewParam !== "cust" || !data) return;
    if (data.r.customer) {
      router.replace(repairProjectPath(projectId, "team"), { scroll: false });
      return;
    }
    if (!data.viewer.isLead || !data.viewer.canViewQuotes) {
      router.replace(repairProjectPath(projectId, "overview"), { scroll: false });
    }
  }, [viewParam, data, projectId, tab, router]);

  useEffect(() => {
    if (!sayParam) return;
    setSayMessage(sayParam);
    window.scrollTo({ top: 0, behavior: "auto" });
    router.replace(repairProjectPath(projectId, tab), { scroll: false });
  }, [sayParam, projectId, tab, router]);

  const setTab = (next: RepairProjectDetailTab) => {
    if (data && !repairProjectDetailTabAllowed(next, data.viewer)) {
      router.replace(repairProjectPath(projectId, "overview"), { scroll: false });
      return;
    }
    const href = repairProjectPath(projectId, next);
    router.replace(href, { scroll: false });
  };

  useEffect(() => {
    if (data && !repairProjectDetailTabAllowed(tab, data.viewer)) {
      router.replace(repairProjectPath(projectId, "overview"), { scroll: false });
    }
  }, [tab, data, projectId, router]);

  if (error?.kind === "not-found") {
    return (
      <Panel className="rt-error-panel">
        <p role="alert">Проект не найден</p>
        <Link href={REPAIR_PROJECTS_HREF} className="btn secondary">
          К проектам
        </Link>
      </Panel>
    );
  }

  if (error?.kind === "forbidden") {
    return (
      <Panel className="rt-error-panel">
        <p role="alert">Нет доступа к проекту</p>
        <Link href={REPAIR_PROJECTS_HREF} className="btn secondary">
          К проектам
        </Link>
      </Panel>
    );
  }

  if (error?.kind === "network") {
    return (
      <Panel className="rt-error-panel">
        <p role="alert">{error.message}</p>
        <RtButton type="button" onClick={() => void refresh()}>
          Повторить
        </RtButton>
      </Panel>
    );
  }

  const showSkeleton = initialLoad && !data;
  const showCustomerView =
    viewParam === "cust" &&
    !!data?.viewer.isLead &&
    !!data?.viewer.canViewQuotes &&
    !data?.r.customer &&
    !!calc;

  const closeCustomerView = () => {
    router.replace(repairProjectPath(projectId, customerReturnTab), { scroll: false });
  };

  return (
    <div
      className="stack rt-section"
      data-testid="routes-section"
      data-rt-view={showCustomerView ? "cust" : tab}
    >
      {createdName ? <CreatedProjectBanner name={createdName} /> : null}
      {showSkeleton ? <RepairProjectDetailSkeleton /> : null}
      {data && calc && navigator ? (
        <>
          <RepairProjectHead
            r={data.r}
            calc={calc}
            leadCustomerAdd={
              data.viewer.isLead &&
              data.viewer.canViewQuotes &&
              !data.r.customer &&
              !showCustomerView ? (
                <Link
                  href={repairProjectCustomerViewPath(projectId, tab)}
                  className="btn rt-btn-sm"
                  data-testid="rt-head-cust-add"
                >
                  Добавить
                </Link>
              ) : null
            }
            lifecycleControls={
              <RepairProjectDetailLifecycleControls
                projectId={projectId}
                detail={data}
                onDetailChange={setData}
                onSay={setSayMessage}
              />
            }
          />
          <RepairProjectSay>{sayMessage}</RepairProjectSay>
          {showCustomerView ? (
            <RepairProjectAddCustomerForm
              projectId={projectId}
              detail={data}
              calc={calc}
              onCancel={closeCustomerView}
              onSay={setSayMessage}
              onSaved={(next) => {
                setData(next);
                window.scrollTo({ top: 0, behavior: "auto" });
                router.replace(repairProjectPath(projectId, "team"), { scroll: false });
              }}
            />
          ) : (
            <>
          <RepairProjectDetailTabs
            tab={tab}
            onTab={setTab}
            showCalcs={repairProjectShowCalcsTab(data.viewer)}
            showMoney={repairProjectShowMoneyTab(data.viewer)}
            showPurchases={data.r.showPurchasesTab !== false && data.r.state !== "done"}
          />
          {tab === "overview" ? (
            <div className="stack rt-tabbody" data-testid="rt-tab-body-overview">
              <RepairProjectRouteNow r={data.r} viewer={data.viewer} navigator={navigator} />
              <RepairProjectRouteMap r={data.r} viewer={data.viewer} navigator={navigator} />
              <RepairProjectRouteActions r={data.r} viewer={data.viewer} />
              <RepairProjectRoutePlanFact
                projectId={projectId}
                r={data.r}
                viewer={data.viewer}
                navigator={navigator}
              />
            </div>
          ) : tab === "calcs" ? (
            <div className="stack rt-tabbody" data-testid="rt-tab-body-calcs">
              <RepairProjectCalcsTab
                projectId={projectId}
                detail={data}
                calc={calc}
                navigator={navigator}
                onDetailChange={setData}
              />
            </div>
          ) : tab === "buy" ? (
            <RepairProjectDetailPurchasesTab
              projectId={projectId}
              viewer={data.viewer}
              onSay={setSayMessage}
            />
          ) : tab === "team" ? (
            <div className="stack rt-tabbody" data-testid="rt-tab-body-team">
              <RepairProjectDetailTeamTab
                projectId={projectId}
                detail={data}
                navigator={navigator}
                onDetailChange={setData}
                onSay={setSayMessage}
                onMoneyRefresh={() => setMoneyReloadKey((k) => k + 1)}
              />
            </div>
          ) : tab === "money" ? (
            <RepairProjectDetailMoneyTab
              projectId={projectId}
              detail={data}
              onSay={setSayMessage}
              reloadKey={moneyReloadKey}
            />
          ) : tab === "files" ? (
            <RepairProjectDetailFilesTab
              projectId={projectId}
              detail={data}
              onSay={setSayMessage}
            />
          ) : (
            <div className="stack rt-tabbody" data-testid="rt-tab-body-stages">
              <RepairProjectStagesTab
                r={data.r}
                viewer={data.viewer}
                navigator={navigator}
                onEditMyStages={() =>
                  setSayMessage(
                    "Откроется тот же выбор этапов и работ, что при создании проекта.",
                  )
                }
              />
            </div>
          )}
            </>
          )}
        </>
      ) : null}
      {!showSkeleton && data && (!calc || !navigator) ? (
        <p className="muted">Загрузка справочников…</p>
      ) : null}
    </div>
  );
}