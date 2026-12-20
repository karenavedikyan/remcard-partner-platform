"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import { RtButton } from "@/components/repair-projects/RtButton";
import { Panel } from "@/components/ui/Panel";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { useRepairProjectsSectionScroll } from "@/lib/repair-projects/useRepairProjectsSectionScroll";
import { WizardStepCustomer } from "@/components/repair-projects/wizard/WizardStepCustomer";
import { WizardStepOfferWho } from "@/components/repair-projects/wizard/WizardStepOfferWho";
import { WizardStepPlan } from "@/components/repair-projects/wizard/WizardStepPlan";
import { WizardStepQuestions } from "@/components/repair-projects/wizard/WizardStepQuestions";
import { WizardStepStages } from "@/components/repair-projects/wizard/WizardStepStages";
import {
  WizardWhoDialog,
  type WizardWhoDialogTarget,
} from "@/components/repair-projects/wizard/WizardWhoDialog";
import { useRepairProjectsStaffGate } from "@/components/repair-projects/RepairProjectsStaffRedirect";
import { WizardHandoutDialog } from "@/components/repair-projects/wizard/WizardHandoutDialog";
import { WizardTeamLinkPreviewDialog } from "@/components/repair-projects/wizard/WizardTeamLinkPreviewDialog";
import type { WizardTeamPerson } from "@/lib/repair-projects/wizard-assignment-logic";
import {
  pruneAssigneeSees,
  pruneWorkAssignees,
  wizPartsForPerson,
} from "@/lib/repair-projects/wizard-assignment-logic";
import type { RepairProjectCreateHandoutRow } from "@/lib/repair-projects/wizard-types";
import {
  fetchCalculatorRef,
  fetchNavigatorRef,
  fetchWizardClients,
  postRepairEstimate,
} from "@/lib/repair-projects/api";
import {
  fetchRepairProjectWizardDraft,
  postWizardWorkerLinkFromMaster,
  putRepairProjectWizardDraft,
} from "@/lib/repair-projects/draft-api";
import {
  buildWizardDraftPutInputFromState,
  createWizardDraftSaveQueue,
  WIZARD_DRAFT_SAVE_ERROR,
} from "@/lib/repair-projects/wizard-draft-save-logic";
import { seesDefault } from "@/lib/repair-projects/sees-logic";
import {
  restoreWizardStateFromSnapshot,
  wizardSnapshotFromState,
  wizardStateAfterOfferContinue,
} from "@/lib/repair-projects/wizard-draft-serialize";
import {
  mergeWizardLinkMembers,
  personKeyFromLinkDisplayName,
  wizardLinkMasterPublicUrl,
} from "@/lib/repair-projects/wizard-worker-link-logic";
import {
  buildCreatePayload,
  buildEstimateDepsKey,
  buildEstimateRequestByMode,
  defaultSpecializationKind,
  resolveEstimateRequestMode,
  freshWizardState,
  objReady,
  presetWorks,
  questionValid,
  mergeCalculatorObjPatch,
  shouldScheduleWizardAutoAdvance,
  WIZARD_AUTO_ADVANCE_MS,
  isLatestEstimateSeq,
  visibleWizardQuestions,
  type WizardObjChangePick,
  wizardStages,
  workFinishDateForWizard,
} from "@/lib/repair-projects/wizard-mapper";
import {
  RepairProjectWizardCreateProjectButton,
  RepairProjectWizardOfferCard,
} from "@/components/repair-projects/wizard/RepairProjectWizardCreateAction";
import { useRepairProjectWizardCreate } from "@/components/repair-projects/wizard/useRepairProjectWizardCreate";
import type {
  CalculatorObjectAnswers,
  RepairCalculatorRef,
  RepairEstimateResponse,
  RepairNavigatorRef,
  RepairWizardState,
  WizardClientOption,
} from "@/lib/repair-projects/wizard-types";
import { RemcardApiError } from "@/lib/api-client";

const STEP_LABELS = ["Объект", "Расчёт", "Мои этапы", "Заказчик"];
const LOAD_ERROR = "Не удалось загрузить данные мастера. Повторите позже.";
const WIZARD_WORKER_LINK_FAIL = "Не удалось получить ссылку. Повторите.";

type Props = {
  pageEyebrow?: string;
};

function scrollWizardIntoView(el: HTMLElement | null) {
  if (!el) return;
  const topbar = document.querySelector("header[class*='topbar'], [class*='topbar']");
  const headerH = topbar instanceof HTMLElement ? topbar.getBoundingClientRect().height : 76;
  const offset = headerH + 16;
  const top = el.getBoundingClientRect().top + window.scrollY - offset;
  try {
    window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
  } catch {
    /* jsdom */
  }
}

function flushFocusedInput() {
  const el = document.activeElement;
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    el.blur();
  }
}

function PlanStepSkeleton() {
  return (
    <div className="rt-plan rt-plan--loading" data-testid="rt-wiz-plan-loading" aria-busy="true">
      <div className="rt-skeleton-block rt-skeleton-title" />
      <div className="rt-skeleton-block rt-skeleton-line" />
      <div className="rt-skeleton-block rt-skeleton-bar" />
    </div>
  );
}

export function RepairProjectsNewWorkspace(_props: Props) {
  const staffGate = useRepairProjectsStaffGate();
  const searchParams = useSearchParams();
  const resumeDraftId = searchParams.get("draft");
  const continueStages = searchParams.get("continue") === "stages";
  const [calc, setCalc] = useState<RepairCalculatorRef | null>(null);
  const draftResumeSeq = useRef(0);
  const [navigator, setNavigator] = useState<RepairNavigatorRef | null>(null);
  const [clients, setClients] = useState<WizardClientOption[]>([]);
  const [state, setState] = useState<RepairWizardState>(() => freshWizardState());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [estimateLoading, setEstimateLoading] = useState(false);
  const [segmentComparison, setSegmentComparison] =
    useState<RepairEstimateResponse | null>(null);
  const [wqAutoAfterPick, setWqAutoAfterPick] = useState(false);
  const [offerWhoOpen, setOfferWhoOpen] = useState(false);
  const [whoDialogTarget, setWhoDialogTarget] = useState<WizardWhoDialogTarget | null>(null);
  const [sayMessage, setSayMessage] = useState<string | null>(null);
  const [teamLinkPreview, setTeamLinkPreview] = useState<{
    name: string;
    partsLine: string;
    justAssigned: boolean;
    publicUrl: string;
  } | null>(null);
  const [workerLinkLoadingKey, setWorkerLinkLoadingKey] = useState<string | null>(null);
  const [handoutState, setHandoutState] = useState<{
    rows: RepairProjectCreateHandoutRow[];
    href: string;
  } | null>(null);
  const estimateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const estimateSeq = useRef(0);
  const estimateAbort = useRef<AbortController | null>(null);
  const manualQuestionNav = useRef(false);
  const returnedToObjectFromPlan = useRef(false);
  const wqAdvanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wqAdvanceSnapshot = useRef<{ q: number; qId: string } | null>(null);

  const cancelWqAutoAdvance = useCallback(() => {
    if (wqAdvanceTimer.current) {
      clearTimeout(wqAdvanceTimer.current);
      wqAdvanceTimer.current = null;
    }
    wqAdvanceSnapshot.current = null;
  }, []);
  const wizardRef = useRef<HTMLElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const calcRef = useRef(calc);
  calcRef.current = calc;
  const navigatorRef = useRef(navigator);
  navigatorRef.current = navigator;
  const clientsRef = useRef(clients);
  clientsRef.current = clients;
  const draftSaveQueue = useRef(createWizardDraftSaveQueue());
  useRepairProjectsSectionScroll(state.step, state.q);

  const setWizardError = useCallback((message: string) => {
    setState((s) => ({ ...s, error: message }));
  }, []);

  const enqueueWizardDraftSave = useCallback(() => {
    draftSaveQueue.current.enqueue(async () => {
      const st = stateRef.current;
      const draftId = st.draftProjectId?.trim();
      if (!draftId) return;
      const calcNow = calcRef.current;
      const navNow = navigatorRef.current;
      if (!calcNow || !navNow) return;
      const input = buildWizardDraftPutInputFromState(
        st,
        calcNow,
        navNow,
        clientsRef.current,
      );
      try {
        await putRepairProjectWizardDraft(draftId, input);
        setState((s) => (s.error === WIZARD_DRAFT_SAVE_ERROR ? { ...s, error: "" } : s));
      } catch (caught) {
        if (caught instanceof RemcardApiError && caught.status === 404) {
          setState((s) => ({
            ...s,
            draftProjectId: null,
            error: s.error === WIZARD_DRAFT_SAVE_ERROR ? "" : s.error,
          }));
          return;
        }
        setState((s) => ({ ...s, error: WIZARD_DRAFT_SAVE_ERROR }));
      }
    });
  }, []);

  const scheduleWizardDraftSave = useCallback(() => {
    queueMicrotask(() => enqueueWizardDraftSave());
  }, [enqueueWizardDraftSave]);

  const requestMasterLink = useCallback(
    async (
      name: string,
      partsLine: string,
      justAssigned: boolean,
      snapshot?: Partial<
        Pick<RepairWizardState, "workAssignees" | "assigneeSees" | "linkMembers" | "draftProjectId">
      >,
    ) => {
      const key = personKeyFromLinkDisplayName(name);
      const base = stateRef.current;
      const st: RepairWizardState = snapshot ? { ...base, ...snapshot } : base;
      const existing = st.linkMembers[key];
      if (existing?.workerUrl) {
        setTeamLinkPreview({
          name,
          partsLine,
          justAssigned,
          publicUrl: wizardLinkMasterPublicUrl(existing.workerUrl),
        });
        return;
      }
      if (!calc || !navigator) {
        setWizardError(LOAD_ERROR);
        return;
      }
      setWorkerLinkLoadingKey(key);
      const clientLabel =
        clients.find((c) => c.appealId === st.clientAppealId)?.label ?? "";
      const payload = buildCreatePayload(st, calc, navigator, clientLabel);
      const wizard = wizardSnapshotFromState(st);
      const sees = st.assigneeSees[key] ?? seesDefault(true);
      try {
        const res = await postWizardWorkerLinkFromMaster({
          draftProjectId: st.draftProjectId ?? undefined,
          create: payload,
          wizard,
          linkMaster: { displayName: name },
          sees,
        });
        setState((s) => ({
          ...s,
          draftProjectId: res.projectId,
          linkMembers: mergeWizardLinkMembers(s.linkMembers, name, res),
          error: "",
        }));
        setTeamLinkPreview({
          name,
          partsLine,
          justAssigned,
          publicUrl: wizardLinkMasterPublicUrl(res.workerUrl),
        });
      } catch (caught) {
        const message =
          caught instanceof RemcardApiError && caught.status === 400
            ? caught.message
            : WIZARD_WORKER_LINK_FAIL;
        setState((s) => ({ ...s, error: message }));
      } finally {
        setWorkerLinkLoadingKey(null);
      }
    },
    [calc, clients, navigator, setWizardError],
  );

  const router = useRouter();
  const { creating, createProject } = useRepairProjectWizardCreate({
    getState: () => stateRef.current,
    setError: setWizardError,
    onCreateFailed: (message, focusStep3) => {
      if (focusStep3) {
        setState((s) => ({ ...s, step: 3, error: message }));
        queueMicrotask(() => scrollWizardIntoView(wizardRef.current));
      }
    },
    onHandout: ({ handout, href }) => {
      setHandoutState({ rows: handout, href });
    },
    calc,
    navigator,
    clients,
  });

  const loadRefs = useCallback(async () => {
    setLoadError(null);
    try {
      const [c, clientRows] = await Promise.all([fetchCalculatorRef(), fetchWizardClients()]);
      setCalc(c);
      setClients(clientRows);
      setState((prev) => ({
        ...prev,
        kind: defaultSpecializationKind(c),
        clientAppealId: clientRows[0]?.appealId ?? "",
        custMode: clientRows.length ? "existing" : "new",
      }));
    } catch {
      setLoadError(LOAD_ERROR);
    }
  }, []);

  const loadNavigator = useCallback(async (objectType: string, roomType: string | null) => {
    try {
      const n = await fetchNavigatorRef(objectType, roomType);
      setNavigator(n);
    } catch {
      setLoadError(LOAD_ERROR);
    }
  }, []);

  useEffect(() => {
    void loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    if (!resumeDraftId || !calc) return;
    const seq = ++draftResumeSeq.current;
    void fetchRepairProjectWizardDraft(resumeDraftId)
      .then((wire) => {
        if (seq !== draftResumeSeq.current) return;
        let next = restoreWizardStateFromSnapshot(wire.wizard, wire.projectId, {
          workerLinks: wire.workerLinks,
        });
        if (continueStages) next = wizardStateAfterOfferContinue(next);
        setOfferWhoOpen(false);
        setState(next);
        queueMicrotask(() => scrollWizardIntoView(wizardRef.current));
      })
      .catch(() => {
        if (seq !== draftResumeSeq.current) return;
        setState((s) => ({ ...s, error: "Не удалось открыть черновик. Повторите из списка проектов." }));
      });
  }, [resumeDraftId, continueStages, calc]);

  const visible = useMemo(
    () => (calc ? visibleWizardQuestions(state.obj) : []),
    [calc, state.obj],
  );

  const estimateDepsKey = calc ? buildEstimateDepsKey(state, calc, state.step) : "";

  const refreshEstimate = useCallback(
    async (depsKey: string, snapshot: RepairWizardState) => {
      if (!calc || !depsKey) {
        setSegmentComparison(null);
        setState((s) => ({ ...s, estimate: null }));
        setEstimateLoading(false);
        return;
      }
      const seq = ++estimateSeq.current;
      estimateAbort.current?.abort();
      const ac = new AbortController();
      estimateAbort.current = ac;
      const mode = resolveEstimateRequestMode(snapshot, calc, snapshot.step);
      setEstimateLoading(true);
      try {
        const estimate = await postRepairEstimate(
          buildEstimateRequestByMode(snapshot, calc, mode),
          { signal: ac.signal },
        );
        if (!isLatestEstimateSeq(seq, estimateSeq.current)) return;
        if (mode === "segment-preview") {
          setSegmentComparison(estimate);
          setState((s) => ({ ...s, error: "" }));
        } else {
          setSegmentComparison(null);
          setState((s) => ({
            ...s,
            estimate,
            name: s.nameTouched ? s.name : estimate.defaultName ?? s.name,
            error: "",
          }));
        }
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        if (!isLatestEstimateSeq(seq, estimateSeq.current)) return;
        const message =
          caught instanceof RemcardApiError && caught.status === 400
            ? caught.message
            : "Не удалось пересчитать смету. Повторите.";
        if (mode === "segment-preview") {
          setSegmentComparison(null);
        }
        setState((s) => ({ ...s, error: message }));
      } finally {
        if (seq === estimateSeq.current) setEstimateLoading(false);
      }
    },
    [calc],
  );

  useEffect(() => {
    if (!calc || state.step > 3) return;
    if (estimateTimer.current) clearTimeout(estimateTimer.current);
    if (!estimateDepsKey) {
      setSegmentComparison(null);
      setState((s) => ({ ...s, estimate: null }));
      setEstimateLoading(false);
      return;
    }
    estimateTimer.current = setTimeout(() => {
      void refreshEstimate(estimateDepsKey, stateRef.current);
    }, 300);
    return () => {
      if (estimateTimer.current) clearTimeout(estimateTimer.current);
    };
  }, [calc, state.step, estimateDepsKey, refreshEstimate]);

  useEffect(() => {
    if (!calc || !state.obj.objectType) return;
    void loadNavigator(
      state.obj.objectType,
      state.obj.scope === "room" ? state.obj.roomType : null,
    );
  }, [calc, state.obj.objectType, state.obj.roomType, state.obj.scope, loadNavigator]);

  useEffect(() => {
    return () => cancelWqAutoAdvance();
  }, [cancelWqAutoAdvance]);

  useEffect(() => {
    setWqAutoAfterPick(false);
    cancelWqAutoAdvance();
    scrollWizardIntoView(wizardRef.current);
    const focusEl = wizardRef.current?.querySelector<HTMLElement>(
      ".rt-q-title, .rt-plan h3, .rt-est strong, .rt-seg",
    );
    focusEl?.focus();
  }, [state.step, state.q, cancelWqAutoAdvance]);

  const goToStep = (step: RepairWizardState["step"]) => {
    flushFocusedInput();
    if (step === 1 && stateRef.current.step > 1) {
      manualQuestionNav.current = true;
      returnedToObjectFromPlan.current = true;
      cancelWqAutoAdvance();
      setWqAutoAfterPick(false);
    }
    setState((s) => ({ ...s, step, error: "" }));
    scheduleWizardDraftSave();
  };

  const finishQuestions = () => {
    flushFocusedInput();
    cancelWqAutoAdvance();
    setWqAutoAfterPick(false);
    returnedToObjectFromPlan.current = false;
    if (!calc || !objReady(state.obj, calc.cities)) return;
    setState((s) => ({ ...s, step: 2, error: "" }));
    scheduleWizardDraftSave();
  };

  const flushAndCreate = (destination: Parameters<typeof createProject>[0]) => {
    flushFocusedInput();
    void createProject(destination);
  };

  const openOfferWho = useCallback(() => {
    flushFocusedInput();
    setOfferWhoOpen(true);
    setState((s) => ({
      ...s,
      custMode: clients.length ? "existing" : "new",
      clientAppealId: "",
      custKind: "person",
      members: [{ name: "", main: true }],
      org: "",
      error: "",
    }));
    queueMicrotask(() => scrollWizardIntoView(wizardRef.current));
  }, [clients.length]);

  const closeOfferWho = useCallback(() => {
    setOfferWhoOpen(false);
    setState((s) => ({ ...s, error: "" }));
  }, []);

  const confirmOfferWho = useCallback(() => {
    flushFocusedInput();
    void createProject("offer", { fromOfferWho: true });
  }, [createProject]);

  if (staffGate === "pending" || staffGate === "redirecting") {
    return <p className="muted">Загрузка мастера…</p>;
  }

  if (loadError) {
    return (
      <Panel className="rt-error-panel">
        <p role="alert">{loadError}</p>
        <RtButton type="button" onClick={() => void loadRefs()}>
          Повторить
        </RtButton>
      </Panel>
    );
  }

  if (!calc) {
    return <p className="muted">Загрузка мастера…</p>;
  }

  if (state.step >= 3 && !navigator) {
    return <p className="muted">Загрузка этапов навигатора…</p>;
  }

  const stages = navigator ? wizardStages(state.obj, navigator) : [];
  const works =
    state.step >= 3 && navigator
      ? state.works ?? presetWorks(state, navigator, calc)
      : state.works ?? new Set<string>();

  const planStepReady = state.step === 2 && !!state.estimate;
  const segmentQuestionActive = visible[state.q]?.id === "segment";
  const hideGlobalErrorForSegmentPreview =
    state.step === 1 && segmentQuestionActive && !state.obj.segment && !!state.error;

  return (
    <>
      <div className="stack rt-section" data-testid="routes-section" data-rt-view="new">
        <Link
          href="/projects"
          className="rt-back"
          onClick={(e) => {
            const draftId = stateRef.current.draftProjectId?.trim();
            const modifiedClick =
              e.button !== 0 ||
              e.metaKey ||
              e.ctrlKey ||
              e.shiftKey ||
              e.altKey;
            if (!draftId || modifiedClick) return;
            e.preventDefault();
            enqueueWizardDraftSave();
            void draftSaveQueue.current.flush().then(() => router.push("/projects"));
          }}
        >
          <RtIconByName name="arrow-left" />
          <span>Проекты</span>
        </Link>
        <section
          ref={wizardRef}
          className="panel stack rt-wizard"
          data-testid="rt-wizard"
          data-rt-step={state.step}
        >
          <RepairProjectSay>{sayMessage}</RepairProjectSay>
          <div className="rt-wizard-head">
            <h2 tabIndex={-1}>Новый проект</h2>
            <ol className="rt-steps">
              {STEP_LABELS.map((label, index) => {
                const n = index + 1;
                const current = state.step === n;
                const done = state.step > n;
                return (
                  <li key={label} className={current ? "is-current" : done ? "is-done" : ""}>
                    <span>{done ? <RtIconByName name="check" /> : n}</span>
                    <b>{label}</b>
                  </li>
                );
              })}
            </ol>
          </div>

          {state.step === 1 ? (
            <WizardStepQuestions
              calc={calc}
              obj={state.obj}
              qIndex={state.q}
              estimatePreview={state.obj.segment ? state.estimate : null}
              segmentComparison={segmentComparison}
              segmentError={
                segmentQuestionActive && !state.obj.segment ? state.error : ""
              }
              wqAutoAfterPick={wqAutoAfterPick}
              onObjChange={(patch, pick: WizardObjChangePick = { kind: "default" }) => {
                manualQuestionNav.current = false;
                cancelWqAutoAdvance();

                const snapshot = stateRef.current;
                const prevObj = snapshot.obj;
                const qSnap = snapshot.q;
                const mergedObj = mergeCalculatorObjPatch(prevObj, patch);
                stateRef.current = { ...snapshot, obj: mergedObj, error: "" };
                setState((s) => ({ ...s, obj: mergedObj, error: "" }));

                const cities = calcRef.current?.cities;
                if (!cities) {
                  setWqAutoAfterPick(false);
                  return;
                }
                const qBefore = visibleWizardQuestions(prevObj)[qSnap];
                const blockAutoFromPlanReturn =
                  returnedToObjectFromPlan.current && !!qBefore?.last;
                if (
                  qBefore &&
                  shouldScheduleWizardAutoAdvance(
                    qBefore,
                    prevObj,
                    mergedObj,
                    cities,
                    manualQuestionNav.current || blockAutoFromPlanReturn,
                    pick,
                  )
                ) {
                  setWqAutoAfterPick(true);
                  const snap = { q: qSnap, qId: qBefore.id };
                  wqAdvanceSnapshot.current = snap;
                  wqAdvanceTimer.current = setTimeout(() => {
                    wqAdvanceTimer.current = null;
                    const snapshot = wqAdvanceSnapshot.current;
                    wqAdvanceSnapshot.current = null;
                    if (!snapshot || !calcRef.current) return;
                    flushFocusedInput();
                    let finished = false;
                    setState((s) => {
                      if (s.step !== 1 || s.q !== snapshot.q) return s;
                      const v = visibleWizardQuestions(s.obj);
                      const qNow = v[s.q];
                      if (!qNow || qNow.id !== snapshot.qId) return s;
                      if (!questionValid(qNow, s.obj, calcRef.current!.cities)) return s;
                      if (qNow.last) {
                        if (!objReady(s.obj, calcRef.current!.cities)) return s;
                        finished = true;
                        return { ...s, step: 2, error: "" };
                      }
                      const at = Math.min(s.q + 1, v.length - 1);
                      return { ...s, q: at };
                    });
                    if (finished) {
                      returnedToObjectFromPlan.current = false;
                      scheduleWizardDraftSave();
                    }
                  }, WIZARD_AUTO_ADVANCE_MS);
                } else {
                  setWqAutoAfterPick(false);
                }
              }}
              onCustomChange={(custom) => {
                cancelWqAutoAdvance();
                setWqAutoAfterPick(false);
                const snapshot = stateRef.current;
                const mergedObj = mergeCalculatorObjPatch(snapshot.obj, { custom });
                stateRef.current = { ...snapshot, obj: mergedObj, error: "" };
                setState((s) => ({ ...s, obj: mergedObj, error: "" }));
              }}
              onNext={() => {
                cancelWqAutoAdvance();
                setWqAutoAfterPick(false);
                manualQuestionNav.current = true;
                returnedToObjectFromPlan.current = false;
                const q = visible[state.q];
                if (q?.last) {
                  finishQuestions();
                  return;
                }
                setState((s) => ({
                  ...s,
                  q: Math.min(s.q + 1, visible.length - 1),
                  error: "",
                }));
              }}
              onPrev={() => {
                cancelWqAutoAdvance();
                setWqAutoAfterPick(false);
                manualQuestionNav.current = true;
                returnedToObjectFromPlan.current = false;
                setState((s) => ({ ...s, q: Math.max(0, s.q - 1), error: "" }));
              }}
              onSkip={() => {
                cancelWqAutoAdvance();
                setWqAutoAfterPick(false);
                manualQuestionNav.current = true;
                returnedToObjectFromPlan.current = false;
                setState((s) => ({
                  ...s,
                  q: Math.min(s.q + 1, visible.length - 1),
                  error: "",
                }));
              }}
              onSkipAll={finishQuestions}
            />
          ) : null}

          {state.step === 2 && !planStepReady ? <PlanStepSkeleton /> : null}

          {offerWhoOpen && planStepReady ? (
            <WizardStepOfferWho
              custMode={state.custMode}
              custKind={state.custKind}
              clientAppealId={state.clientAppealId}
              members={state.members}
              org={state.org}
              error={state.error}
              creating={creating}
              onCustMode={(custMode) => setState((s) => ({ ...s, custMode, error: "" }))}
              onCustKind={(custKind) => setState((s) => ({ ...s, custKind, error: "" }))}
              onClientAppealId={(clientAppealId) =>
                setState((s) => ({ ...s, clientAppealId, error: "" }))
              }
              onActiveClientsChange={setClients}
              onMembers={(members) => setState((s) => ({ ...s, members, error: "" }))}
              onOrg={(org) => setState((s) => ({ ...s, org, error: "" }))}
              onBackToPlan={closeOfferWho}
              onConfirmOffer={confirmOfferWho}
            />
          ) : null}

          {planStepReady && !offerWhoOpen ? (
            <div className="rt-plan-wrap" aria-busy={estimateLoading || undefined}>
            <WizardStepPlan
              calc={calc}
              navigator={
                navigator ?? { objectType: state.obj.objectType ?? "", roomType: null, stages: [] }
              }
              obj={state.obj}
              plan={state.plan}
              estimate={state.estimate!}
              name={state.name}
              nameTouched={state.nameTouched}
              levelsOpen={state.levelsOpen}
              planOpenStageId={state.planOpenStageId}
              planDraft={state.planDraft}
              onNameChange={(name, touched) =>
                setState((s) => ({ ...s, name, nameTouched: touched, error: "" }))
              }
              onEditAnswers={() => goToStep(1)}
              onToggleLevels={() => setState((s) => ({ ...s, levelsOpen: !s.levelsOpen }))}
              onSelectSegment={(segmentId) =>
                setState((s) => ({
                  ...s,
                  obj: { ...s.obj, segment: segmentId },
                  levelsOpen: false,
                  error: "",
                }))
              }
              onPlanChange={(plan) => setState((s) => ({ ...s, plan, error: "" }))}
              onPlanOpenStage={(planOpenStageId) =>
                setState((s) => ({
                  ...s,
                  planOpenStageId,
                  planDraft: { label: "", sum: "", err: "" },
                }))
              }
              onPlanDraftChange={(planDraft) => setState((s) => ({ ...s, planDraft }))}
              onResetPlan={() =>
                setState((s) => ({
                  ...s,
                  plan: { ...s.plan, own: {}, items: {} },
                  error: "",
                }))
              }
              condFormOpen={state.condOpen}
              condDraft={state.condDraft}
              exclOpen={state.exclOpen}
              exclDraft={state.exclDraft}
              onCondFormOpen={(condOpen) => setState((s) => ({ ...s, condOpen }))}
              onCondDraftChange={(condDraft) => setState((s) => ({ ...s, condDraft }))}
              onExclOpen={(exclOpen) => setState((s) => ({ ...s, exclOpen }))}
              onExclDraftChange={(exclDraft) => setState((s) => ({ ...s, exclDraft }))}
              offerCard={
                <RepairProjectWizardOfferCard
                  creating={creating}
                  disabled={estimateLoading || !navigator}
                  onOpenOfferWho={openOfferWho}
                />
              }
            />
            </div>
          ) : null}

          {state.step === 3 && state.estimate && navigator ? (
            <WizardStepStages
              calc={calc}
              navigator={navigator}
              obj={state.obj}
              estimate={state.estimate}
              scope={state.scope}
              kind={state.kind}
              works={works}
              stages={stages}
              onEditAnswers={() => goToStep(1)}
              workAssignees={state.workAssignees}
              onScopeChange={(scope) =>
                setState((s) => {
                  const works = presetWorks({ ...s, scope }, navigator!, calc);
                  const workAssignees = pruneWorkAssignees(s.workAssignees, works);
                  return {
                    ...s,
                    scope,
                    works,
                    workAssignees,
                    assigneeSees: pruneAssigneeSees(s.assigneeSees, workAssignees),
                    error: "",
                  };
                })
              }
              onKindChange={(kind) =>
                setState((s) => {
                  const works = presetWorks({ ...s, kind }, navigator!, calc);
                  const workAssignees = pruneWorkAssignees(s.workAssignees, works);
                  return {
                    ...s,
                    kind,
                    works,
                    workAssignees,
                    assigneeSees: pruneAssigneeSees(s.assigneeSees, workAssignees),
                    error: "",
                  };
                })
              }
              onToggleWork={(workId) =>
                setState((s) => {
                  const base = new Set(s.works ?? presetWorks(s, navigator!, calc));
                  const workAssignees = { ...s.workAssignees };
                  if (base.has(workId)) {
                    base.delete(workId);
                    delete workAssignees[workId];
                  } else base.add(workId);
                  return {
                    ...s,
                    works: base,
                    workAssignees,
                    assigneeSees: pruneAssigneeSees(s.assigneeSees, workAssignees),
                    error: "",
                  };
                })
              }
              onOpenWhoForStage={(stageId) =>
                setWhoDialogTarget({ mode: "stage", stageId })
              }
              onOpenWhoForPerson={(person: WizardTeamPerson | "new-link") =>
                setWhoDialogTarget({
                  mode: "person",
                  person,
                })
              }
              workerLinkLoadingKey={workerLinkLoadingKey}
              onOpenTeamLink={(name, partsLine) =>
                void requestMasterLink(name, partsLine, false)
              }
            />
          ) : null}

          {state.step === 4 && state.estimate ? (
            <WizardStepCustomer
              calc={calc}
              obj={state.obj}
              estimate={state.estimate}
              custMode={state.custMode}
              custKind={state.custKind}
              clientAppealId={state.clientAppealId}
              members={state.members}
              org={state.org}
              address={state.address}
              start={state.start}
              finish={state.finish}
              onCustMode={(custMode) => setState((s) => ({ ...s, custMode, error: "" }))}
              onCustKind={(custKind) => setState((s) => ({ ...s, custKind, error: "" }))}
              onClientAppealId={(clientAppealId) =>
                setState((s) => ({ ...s, clientAppealId, error: "" }))
              }
              onActiveClientsChange={setClients}
              onMembers={(members) => setState((s) => ({ ...s, members, error: "" }))}
              onOrg={(org) => setState((s) => ({ ...s, org, error: "" }))}
              onAddress={(address) => setState((s) => ({ ...s, address, error: "" }))}
              onStart={(start) =>
                setState((s) => ({
                  ...s,
                  start,
                  finish: workFinishDateForWizard(
                    start,
                    s.estimate?.dmax ?? 0,
                    s.finishTouched,
                    s.finish,
                  ),
                  error: "",
                }))
              }
              onFinish={(finish) =>
                setState((s) => ({ ...s, finish, finishTouched: true, error: "" }))
              }
            />
          ) : null}

          {state.error && !hideGlobalErrorForSegmentPreview && !offerWhoOpen ? (
            <p className="field-error" role="alert">
              {state.error}
            </p>
          ) : null}

          {state.step > 1 && !offerWhoOpen ? (
            <div className="rt-wizard-foot">
              <RtButton
                type="button"
                onClick={() => goToStep((state.step - 1) as RepairWizardState["step"])}
              >
                Назад
              </RtButton>
              {state.step < 4 ? (
                <RtButton
                  type="button"
                  variant={state.step === 2 ? "default" : "primary"}
                  data-testid="rt-wiz-next"
                  disabled={state.step === 2 && !state.estimate}
                  onClick={() => {
                    flushFocusedInput();
                    if (state.step === 3 && works.size === 0) {
                      setState((s) => ({
                        ...s,
                        error: "Отметьте хотя бы одну работу, за которую отвечаете.",
                      }));
                      return;
                    }
                    goToStep((state.step + 1) as RepairWizardState["step"]);
                  }}
                >
                  {state.step === 2 ? "Дальше: мои этапы" : "Дальше"}
                </RtButton>
              ) : (
                <RepairProjectWizardCreateProjectButton
                  creating={creating}
                  disabled={works.size === 0}
                  onCreate={flushAndCreate}
                />
              )}
            </div>
          ) : null}
        </section>
      </div>

      {navigator && state.step === 3 ? (
        <WizardWhoDialog
          open={whoDialogTarget !== null}
          target={whoDialogTarget}
          stages={stages}
          works={works}
          assignees={state.workAssignees}
          assigneeSees={state.assigneeSees}
          onClose={() => setWhoDialogTarget(null)}
          onSave={(workAssignees, assigneeSees, opts) => {
            setState((s) => ({
              ...s,
              workAssignees,
              assigneeSees: pruneAssigneeSees(assigneeSees, workAssignees),
              error: "",
            }));
            scheduleWizardDraftSave();
            if (!opts) return;
            if ("openLinkPreview" in opts) {
              void requestMasterLink(
                opts.openLinkPreview.name,
                opts.openLinkPreview.partsLine,
                true,
                {
                  workAssignees,
                  assigneeSees: pruneAssigneeSees(assigneeSees, workAssignees),
                },
              );
            } else {
              setSayMessage(opts.say);
            }
          }}
        />
      ) : null}

      <WizardTeamLinkPreviewDialog
        open={teamLinkPreview !== null}
        name={teamLinkPreview?.name ?? ""}
        partsLine={teamLinkPreview?.partsLine ?? ""}
        publicUrl={teamLinkPreview?.publicUrl ?? ""}
        justAssigned={teamLinkPreview?.justAssigned}
        onClose={() => {
          setTeamLinkPreview(null);
          scheduleWizardDraftSave();
        }}
      />

      {navigator && handoutState ? (
        <WizardHandoutDialog
          open
          handout={handoutState.rows}
          navigator={navigator}
          onDone={() => {
            const href = handoutState.href;
            setHandoutState(null);
            router.push(href);
          }}
        />
      ) : null}
    </>
  );
}