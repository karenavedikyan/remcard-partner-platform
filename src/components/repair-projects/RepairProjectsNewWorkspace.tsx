"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { RtLucide } from "@/components/repair-projects/RtLucide";
import { WizardStepCustomer } from "@/components/repair-projects/wizard/WizardStepCustomer";
import { WizardStepPlan } from "@/components/repair-projects/wizard/WizardStepPlan";
import { WizardStepQuestions } from "@/components/repair-projects/wizard/WizardStepQuestions";
import { WizardStepStages } from "@/components/repair-projects/wizard/WizardStepStages";
import {
  createRepairProject,
  fetchCalculatorRef,
  fetchNavigatorRef,
  fetchWizardClients,
  postRepairEstimate,
} from "@/lib/repair-projects/api";
import { repairProjectAfterCreatePath } from "@/lib/repair-projects/routes";
import {
  buildCreatePayload,
  buildEstimateRequest,
  defaultSpecializationKind,
  freshWizardState,
  objReady,
  presetWorks,
  shouldAutoAdvanceQuestion,
  visibleWizardQuestions,
  wizardStages,
} from "@/lib/repair-projects/wizard-mapper";
import type {
  RepairCalculatorRef,
  RepairNavigatorRef,
  RepairWizardState,
  WizardClientOption,
} from "@/lib/repair-projects/wizard-types";
import { RemcardApiError } from "@/lib/api-client";

const STEP_LABELS = ["Объект", "Расчёт", "Мои этапы", "Заказчик"];
const LOAD_ERROR = "Не удалось загрузить данные мастера. Повторите позже.";
const GENERIC_CREATE_ERROR = "Не удалось создать проект. Проверьте данные и повторите.";

type Props = {
  pageEyebrow: string;
};

export function RepairProjectsNewWorkspace({ pageEyebrow }: Props) {
  const router = useRouter();
  const [calc, setCalc] = useState<RepairCalculatorRef | null>(null);
  const [navigator, setNavigator] = useState<RepairNavigatorRef | null>(null);
  const [clients, setClients] = useState<WizardClientOption[]>([]);
  const [state, setState] = useState<RepairWizardState>(() => freshWizardState());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const estimateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const manualQuestionNav = useRef(false);
  const createInFlight = useRef(false);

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

  const visible = useMemo(
    () => (calc ? visibleWizardQuestions(state.obj) : []),
    [calc, state.obj],
  );

  const refreshEstimate = useCallback(async (next: RepairWizardState) => {
    if (!calc || !objReady(next.obj, calc.cities)) {
      setState((s) => ({ ...s, estimate: null }));
      return;
    }
    try {
      const estimate = await postRepairEstimate(buildEstimateRequest(next, calc));
      setState((s) => ({
        ...s,
        estimate,
        plan: estimate.plan ?? s.plan,
        name: s.nameTouched ? s.name : estimate.defaultName ?? s.name,
        finish:
          s.finishTouched || s.finish
            ? s.finish
            : defaultFinishFromEstimate(estimate.dmax, s.start),
        error: "",
      }));
    } catch (caught) {
      const message =
        caught instanceof RemcardApiError && caught.status === 400
          ? caught.message
          : "Не удалось пересчитать смету. Повторите.";
      setState((s) => ({ ...s, error: message }));
    }
  }, [calc]);

  const scheduleEstimate = useCallback(
    (next: RepairWizardState) => {
      if (estimateTimer.current) clearTimeout(estimateTimer.current);
      estimateTimer.current = setTimeout(() => {
        void refreshEstimate(next);
      }, 300);
    },
    [refreshEstimate],
  );

  useEffect(() => {
    if (!calc || !state.obj.objectType) return;
    void loadNavigator(
      state.obj.objectType,
      state.obj.scope === "room" ? state.obj.roomType : null,
    );
  }, [calc, state.obj.objectType, state.obj.roomType, state.obj.scope, loadNavigator]);

  useEffect(() => {
    if (!calc) return;
    if (state.step === 1 || state.step === 2) {
      scheduleEstimate(state);
    }
    return () => {
      if (estimateTimer.current) clearTimeout(estimateTimer.current);
    };
  }, [calc, state.step, state.obj, state.plan, scheduleEstimate]);

  const goToStep = (step: RepairWizardState["step"]) => {
    setState((s) => ({ ...s, step, error: "" }));
  };

  const finishQuestions = () => {
    if (!calc || !objReady(state.obj, calc.cities)) return;
    setState((s) => ({ ...s, step: 2, error: "" }));
  };

  const handleCreate = async () => {
    if (createInFlight.current || creating) return;
    createInFlight.current = true;
    setCreating(true);
    setState((s) => ({ ...s, error: "" }));
    try {
      const clientLabel =
        clients.find((c) => c.appealId === state.clientAppealId)?.label ?? "";
      const payload = buildCreatePayload(state, calc!, clientLabel);
      const created = await createRepairProject(payload);
      const href = `${repairProjectAfterCreatePath(created.id)}?created=${encodeURIComponent(created.name)}`;
      router.push(href);
    } catch (caught) {
      createInFlight.current = false;
      const message =
        caught instanceof RemcardApiError && caught.status === 400
          ? caught.message || GENERIC_CREATE_ERROR
          : GENERIC_CREATE_ERROR;
      setState((s) => ({ ...s, error: message }));
    } finally {
      setCreating(false);
    }
  };

  if (loadError) {
    return (
      <Panel className="rt-error-panel">
        <p role="alert">{loadError}</p>
        <Button type="button" variant="secondary" onClick={() => void loadRefs()}>
          Повторить
        </Button>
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

  return (
  <>
      <p className="eyebrow">{pageEyebrow}</p>
      <Link href="/projects" className="rt-back">
        <RtLucide name="arrow-left" />
        <span>Проекты</span>
      </Link>
      <section className="panel stack rt-wizard" data-testid="rt-wizard" data-rt-step={state.step}>
        <div className="rt-wizard-head">
          <h2>Новый проект</h2>
          <ol className="rt-steps">
            {STEP_LABELS.map((label, index) => {
              const n = index + 1;
              const current = state.step === n;
              const done = state.step > n;
              return (
                <li key={label} className={current ? "is-current" : done ? "is-done" : ""}>
                  <span>{done ? <RtLucide name="check" /> : n}</span>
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
            estimatePreview={state.estimate}
            onObjChange={(patch) => {
              manualQuestionNav.current = false;
              setState((s) => {
                const obj = { ...s.obj, ...patch };
                const next = { ...s, obj, error: "" };
                const q = visibleWizardQuestions(obj)[s.q];
                if (
                  q &&
                  shouldAutoAdvanceQuestion(q, obj, calc.cities, manualQuestionNav.current)
                ) {
                  const v = visibleWizardQuestions(obj);
                  const at = Math.min(s.q + 1, v.length - 1);
                  return { ...next, q: at };
                }
                return next;
              });
            }}
            onCustomChange={(custom) =>
              setState((s) => ({ ...s, obj: { ...s.obj, custom }, error: "" }))
            }
            onNext={() => {
              manualQuestionNav.current = true;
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
              manualQuestionNav.current = true;
              setState((s) => ({ ...s, q: Math.max(0, s.q - 1), error: "" }));
            }}
            onSkip={() => {
              manualQuestionNav.current = true;
              setState((s) => ({
                ...s,
                q: Math.min(s.q + 1, visible.length - 1),
                error: "",
              }));
            }}
            onSkipAll={finishQuestions}
          />
        ) : null}

        {state.step === 2 && state.estimate ? (
          <WizardStepPlan
            calc={calc}
            navigator={
              navigator ?? { objectType: state.obj.objectType ?? "", roomType: null, stages: [] }
            }
            obj={state.obj}
            plan={state.plan}
            estimate={state.estimate}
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
                error: "",
              }))
            }
            onPlanChange={(plan) => setState((s) => ({ ...s, plan, error: "" }))}
            onPlanOpenStage={(planOpenStageId) =>
              setState((s) => ({ ...s, planOpenStageId, planDraft: { label: "", sum: "", err: "" } }))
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
          />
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
            onScopeChange={(scope) =>
              setState((s) => ({
                ...s,
                scope,
                works: presetWorks({ ...s, scope }, navigator!, calc),
                error: "",
              }))
            }
            onKindChange={(kind) =>
              setState((s) => ({
                ...s,
                kind,
                works: presetWorks({ ...s, kind }, navigator!, calc),
                error: "",
              }))
            }
            onToggleWork={(workId) =>
              setState((s) => {
                const base = new Set(s.works ?? presetWorks(s, navigator!, calc));
                if (base.has(workId)) base.delete(workId);
                else base.add(workId);
                return { ...s, works: base, error: "" };
              })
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
            clients={clients}
            members={state.members}
            org={state.org}
            address={state.address}
            start={state.start}
            finish={state.finish}
            onCustMode={(custMode) => setState((s) => ({ ...s, custMode, error: "" }))}
            onCustKind={(custKind) => setState((s) => ({ ...s, custKind, error: "" }))}
            onClientAppealId={(clientAppealId) => setState((s) => ({ ...s, clientAppealId, error: "" }))}
            onMembers={(members) => setState((s) => ({ ...s, members, error: "" }))}
            onOrg={(org) => setState((s) => ({ ...s, org, error: "" }))}
            onAddress={(address) => setState((s) => ({ ...s, address, error: "" }))}
            onStart={(start) =>
              setState((s) => ({
                ...s,
                start,
                finish:
                  s.finishTouched || !s.estimate
                    ? s.finish
                    : defaultFinishFromEstimate(s.estimate.dmax, start),
                error: "",
              }))
            }
            onFinish={(finish) => setState((s) => ({ ...s, finish, finishTouched: true, error: "" }))}
          />
        ) : null}

        {state.error ? (
          <p className="field-error" role="alert">
            {state.error}
          </p>
        ) : null}

        {state.step > 1 ? (
          <div className="rt-wizard-foot">
            <Button
              type="button"
              variant="secondary"
              onClick={() => goToStep((state.step - 1) as RepairWizardState["step"])}
            >
              Назад
            </Button>
            {state.step < 4 ? (
              <Button
                type="button"
                variant={state.step === 2 ? "secondary" : "primary"}
                data-testid="rt-wiz-next"
                disabled={state.step === 2 && !state.estimate}
                onClick={() => {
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
              </Button>
            ) : (
              <Button
                type="button"
                data-testid="rt-wiz-create"
                disabled={creating || works.size === 0}
                onClick={() => void handleCreate()}
              >
                {creating ? "Создаём…" : "Создать проект"}
              </Button>
            )}
          </div>
        ) : null}
      </section>
    </>
  );
}

function defaultFinishFromEstimate(dmax: number, startIso: string): string {
  if (startIso) {
    const d = new Date(`${startIso}T12:00:00`);
    d.setDate(d.getDate() + Math.max(1, Math.round(dmax)));
    return d.toISOString().slice(0, 10);
  }
  const d = new Date();
  d.setDate(d.getDate() + Math.max(1, Math.round(dmax)));
  return d.toISOString().slice(0, 10);
}