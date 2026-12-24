"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RepairProjectDetailSkeleton } from "@/components/repair-projects/RepairProjectDetailSkeleton";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import { useRepairProjectsSectionScroll } from "@/lib/repair-projects/useRepairProjectsSectionScroll";
import { RepairProjectStageDialogs, type StageDialogMode } from "@/components/repair-projects/stage/RepairProjectStageDialogs";
import { RepairProjectStageHead } from "@/components/repair-projects/stage/RepairProjectStageHead";
import { RepairProjectStageExpensesTab } from "@/components/repair-projects/stage/RepairProjectStageExpensesTab";
import { RepairProjectStagePurchasesTab } from "@/components/repair-projects/stage/RepairProjectStagePurchasesTab";
import { RepairProjectStagePhotosTab } from "@/components/repair-projects/stage/RepairProjectStagePhotosTab";
import { RepairProjectStagePlanDialog } from "@/components/repair-projects/stage/RepairProjectStagePlanDialog";
import { RepairProjectStageTabs } from "@/components/repair-projects/stage/RepairProjectStageTabs";
import { RepairProjectStageTasksPanel } from "@/components/repair-projects/stage/RepairProjectStageTasksPanel";
import { useRepairProjectMutations } from "@/components/repair-projects/stage/useRepairProjectMutations";
import { RemcardApiError } from "@/lib/api-client";
import { repairProjectNewWizardPath } from "@/lib/repair-projects/routes";
import { wizardDraftFromDetail } from "@/lib/repair-projects/wizard-draft-detect";
import {
  fetchNavigatorRef,
  fetchRepairProjectDetail,
  deleteRepairProjectStageExtra,
  patchRepairProjectStageExtra,
  postRepairProjectStageExtra,
  postRepairProjectStageRecall,
  postRepairProjectStageSubmit,
  refreshRepairProjectDetail,
} from "@/lib/repair-projects/api";
import { RepairProjectStageExtrasTab } from "@/components/repair-projects/stage/RepairProjectStageExtrasTab";
import { RepairProjectStageNextPanel } from "@/components/repair-projects/stage/RepairProjectStageNextPanel";
import { RepairProjectStageSubmitDialog } from "@/components/repair-projects/stage/RepairProjectStageSubmitDialog";
import {
  buildStageSubmitBody,
  canSubmitStage,
  openTasksCount,
  repairProjectApiErrorMessage,
  stageSubmitApiMessage,
  submitTargetLabel,
} from "@/lib/repair-projects/stage-submit-logic";
import { stageExtrasApiMessage } from "@/lib/repair-projects/stage-extras-logic";
import { RepairProjectAssignDialog } from "@/components/repair-projects/team/RepairProjectAssignDialog";
import { useRepairProjectWorkerLinkDialog } from "@/components/repair-projects/worker/useRepairProjectWorkerLinkDialog";
import {
  runRepairProjectAssignFlow,
  type RepairProjectAssignSubmitResult,
} from "@/lib/repair-projects/worker-link-flow";
import type { PostRepairProjectAssignBody } from "@/lib/repair-projects/team-types";
import { RtStageForeignBand } from "@/components/repair-projects/RtStageForeignBand";
import { RtViewOnlyGuard } from "@/components/repair-projects/RtViewOnlyGuard";
import { DETAIL_FIXTURE_FRESH } from "@/lib/repair-projects/detail-fixtures";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import {
  repairProjectMaterialRequestPath,
  repairProjectPath,
  repairProjectStagePath,
} from "@/lib/repair-projects/routes";
import { repairProjectStageTabFromParam } from "@/lib/repair-projects/project-route-logic";
import type { RepairProjectStageTab } from "@/lib/repair-projects/routes";
import {
  defaultDeleteSubTransferTo,
  deleteSubTargetOptions,
  formatDeleteSubMessage,
  formatImmediateDeleteSubMessage,
  findCreatedSubStage,
  formatWorkAddAfterResponse,
  isReadOnlyStage,
  shouldDeleteSubImmediately,
  stepGroups,
  workAddValidationMessage,
} from "@/lib/repair-projects/stage-tasks-logic";
import { activeTasks } from "@/lib/repair-projects/project-route-logic";
import { stageForeign } from "@/lib/repair-projects/ownership";
import {
  foreignStagePathHint,
  formatForeignStageEditNotice,
  isStageContentReadOnly,
  resolvedTeamRights,
  stageDoneMetaLine,
  stageTeamHidden,
  stageTeamMode,
  stageViewOnly,
} from "@/lib/repair-projects/team-rights-logic";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

type LoadError =
  | { kind: "not-found" }
  | { kind: "forbidden" }
  | { kind: "network"; message: string };

type Props = {
  projectId: string;
  stageL1Id: string;
};

export function RepairProjectStageWorkspace({ projectId, stageL1Id }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = repairProjectStageTabFromParam(searchParams.get("tab"));
  useRepairProjectsSectionScroll(projectId, stageL1Id, tab);
  const [data, setData] = useState<RepairProjectDetailResponse | null>(null);
  const [navigator, setNavigator] = useState<RepairNavigatorRef | null>(null);
  const [initialLoad, setInitialLoad] = useState(true);
  const [error, setError] = useState<LoadError | null>(null);
  const [sayMessage, setSayMessage] = useState<string | null>(null);
  const [dialog, setDialog] = useState<StageDialogMode>({ kind: "closed" });
  const [busy, setBusy] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [scrollPhotoForm, setScrollPhotoForm] = useState(false);
  const [photoFormStepId, setPhotoFormStepId] = useState<string | null>(null);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignWorkKey, setAssignWorkKey] = useState<string>("*");
  const [revealSub, setRevealSub] = useState<{
    subId: string;
    parentStepL2Id: string | null;
    parentSubStageId: string | null;
  } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const stage = useMemo(
    () => data?.r.stages.find((s) => s.stageL1Id === stageL1Id) ?? null,
    [data, stageL1Id],
  );

  const groups = useMemo(
    () => (stage && navigator ? stepGroups(stage, navigator, stageL1Id) : []),
    [stage, navigator, stageL1Id],
  );

  const say = useCallback((message: string | null) => {
    setSayMessage(message);
  }, []);

  const detailForWorkerLink = useMemo((): RepairProjectDetailResponse => {
    if (data) return data;
    return {
      ...DETAIL_FIXTURE_FRESH,
      r: { ...DETAIL_FIXTURE_FRESH.r, id: projectId },
    };
  }, [data, projectId]);

  const workerLinkUi = useRepairProjectWorkerLinkDialog({
    projectId,
    detail: detailForWorkerLink,
    onDetailChange: setData,
    onSay: say,
    canManage: Boolean(data?.viewer.isLead && data?.r.state !== "done"),
  });

  const submitAssign = useCallback(
    async (body: PostRepairProjectAssignBody): Promise<RepairProjectAssignSubmitResult> => {
      if (!data) return { ok: false, message: "Не удалось поручить задачи." };
      setBusy(true);
      try {
        const result = await runRepairProjectAssignFlow(projectId, data, body);
        if (!result.ok) {
          if (result.linkDuplicate) return { ok: false, linkDuplicate: true };
          say(result.message);
          return { ok: false, message: result.message };
        }
        setData(result.detail);
        return {
          ok: true,
          sayMessage: result.sayMessage,
          workerLinkTarget: result.workerLinkTarget,
        };
      } finally {
        setBusy(false);
      }
    },
    [data, projectId, say],
  );

  const foreignEditRef = useRef(false);
  foreignEditRef.current =
    !!data &&
    !!stage &&
    stageForeign(
      data.viewer,
      stage,
      data.r.members.find((m) => m.role === "lead")?.id ?? null,
    ) &&
    !!resolvedTeamRights(data.r, data.viewer.isLead)?.edit;

  const mutations = useRepairProjectMutations(
    projectId,
    stage?.id ?? "",
    data,
    setData,
    say,
    {
      onSuccessfulMutation: () => {
        if (!foreignEditRef.current || !data || !stage) return;
        say(
          formatForeignStageEditNotice(
            stage,
            data.r.members,
            data.viewer.memberId,
            data.r.members.find((m) => m.role === "lead")?.id ?? null,
          ),
        );
      },
    },
  );

  const refresh = useCallback(async () => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    try {
      const detail = await fetchRepairProjectDetail(projectId, { signal: ac.signal });
      if (wizardDraftFromDetail(detail)) {
        router.replace(repairProjectNewWizardPath(projectId));
        return;
      }
      const roomType =
        detail.r.roomScope === "room" ? detail.r.roomType : null;
      const nav = await fetchNavigatorRef(detail.r.obj.objectType, roomType);
      setData(detail);
      setNavigator(nav);
      setError(null);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      if (caught instanceof RemcardApiError) {
        if (caught.status === 404) {
          setError({ kind: "not-found" });
          return;
        }
        if (caught.status === 403) {
          setError({ kind: "forbidden" });
          return;
        }
        setError({ kind: "network", message: caught.message });
        return;
      }
      setError({ kind: "network", message: "Не удалось загрузить этап." });
    } finally {
      setInitialLoad(false);
    }
  }, [projectId, router]);

  const setTab = useCallback(
    (next: RepairProjectStageTab) => {
      router.replace(repairProjectStagePath(projectId, stageL1Id, next));
      try {
        window.scrollTo(0, 0);
      } catch {
        /* jsdom */
      }
    },
    [projectId, router, stageL1Id],
  );

  useEffect(() => {
    try {
      window.scrollTo(0, 0);
    } catch {
      /* jsdom */
    }
    void refresh();
    return () => abortRef.current?.abort();
  }, [refresh]);

  useEffect(() => {
    if (!initialLoad && data && !stage) {
      router.replace(repairProjectPath(projectId));
    }
  }, [initialLoad, data, stage, projectId, router]);

  const readOnly =
    data && stage
      ? data.viewer.isLead
        ? isStageContentReadOnly(data.viewer, stage, data.r)
        : isReadOnlyStage(data.viewer)
      : true;

  if (initialLoad && !data) {
    return <RepairProjectDetailSkeleton />;
  }

  if (error?.kind === "forbidden") {
    return (
      <div className="rt-section stack">
        <p className="notice">Нет доступа к этому проекту.</p>
      </div>
    );
  }

  if (error?.kind === "network") {
    return (
      <div className="rt-section stack">
        <p className="notice">{error.message}</p>
        <RtButton onClick={() => void refresh()}>Повторить</RtButton>
      </div>
    );
  }

  if (!data || !navigator || !stage) {
    return null;
  }

  const leadMemberId = data.r.members.find((m) => m.role === "lead")?.id ?? null;
  const teamRights = resolvedTeamRights(data.r, data.viewer.isLead);
  const foreign = stageForeign(data.viewer, stage, leadMemberId);
  const teamHidden = stageTeamHidden(data.viewer, stage, leadMemberId, teamRights);
  const viewOnly = stageViewOnly(data.viewer, stage, leadMemberId, teamRights);
  const foreignMode = stageTeamMode(data.viewer, stage, leadMemberId, teamRights);

  const submitLabel = submitTargetLabel(data.r, data.viewer);
  const showNextPanel =
    !teamHidden &&
    (stage.status === "review" ||
      stage.status === "done" ||
      (stage.status === "active" && openTasksCount(stage) === 0));
  const showHeadSubmit = viewOnly
    ? stage.status === "active" &&
      activeTasks(stage).length > 0 &&
      openTasksCount(stage) === 0 &&
      canSubmitStage(data.viewer, stage)
    : !readOnly &&
      canSubmitStage(data.viewer, stage) &&
      stage.status === "active" &&
      !showNextPanel;

  const run = async (fn: () => Promise<boolean | void>): Promise<boolean> => {
    setBusy(true);
    try {
      const result = await fn();
      const ok = result !== false;
      if (ok) {
        setDialog({ kind: "closed" });
      }
      return ok;
    } finally {
      setBusy(false);
    }
  };

  const subById = (subId: string) => stage.subs?.find((s) => s.id === subId);

  const parentSubTitle = (subId: string | null) => {
    if (!subId) return null;
    return stage.subs?.find((s) => s.id === subId)?.title ?? groups.find((g) => g.id === subId)?.title ?? null;
  };

  const canAssign =
    data.viewer.isLead &&
    !foreign &&
    !readOnly &&
    data.r.state !== "done" &&
    stage.status !== "done";
  const teamExecutors =
    data.r.team?.executors ??
    data.r.team?.members.filter((m) => m.role === "executor") ??
    [];
  const memberName = (memberId: string | null) => {
    if (!memberId) return "";
    if (memberId === data.viewer.memberId) return "вы";
    return (
      data.r.team?.members.find((m) => m.id === memberId)?.name ??
      data.r.members.find((m) => m.id === memberId)?.displayName ??
      ""
    );
  };

  const openAssign = (workKey: string) => {
    setAssignWorkKey(workKey);
    setAssignOpen(true);
  };

  return (
    <div className="rt-section stack" data-testid="rt-stage-workspace">
      <RepairProjectSay>{sayMessage}</RepairProjectSay>
      <RepairProjectStageHead
        projectId={projectId}
        projectName={data.r.name}
        stage={stage}
        viewer={data.viewer}
        navigator={navigator}
        startBusy={busy}
        foreignBand={
          foreign && foreignMode ? (
            <RtStageForeignBand
              projectId={projectId}
              r={data.r}
              stage={stage}
              viewer={data.viewer}
              mode={foreignMode}
              leadMemberId={leadMemberId}
              busy={busy}
              onDetailChange={setData}
              onBusy={setBusy}
              onSay={say}
            />
          ) : null
        }
        ownHeadKind={foreign ? "team" : null}
        pathHint={
          foreign
            ? foreignStagePathHint(
                stage,
                data.r.members,
                data.viewer.memberId,
                leadMemberId,
              )
            : undefined
        }
        doneMeta={foreign ? stageDoneMetaLine(stage) : null}
        hiddenBody={teamHidden}
        onStartStage={
          readOnly
            ? undefined
            : () =>
                void run(async () => {
                  const ok = await mutations.patchStage({ start: true });
                  if (ok) say("Этап начат. Заказчик видит, что работы идут.");
                  return ok;
                })
        }
        showAssign={canAssign}
        onAssign={canAssign ? () => openAssign("*") : undefined}
        showSubmitStage={showHeadSubmit}
        submitStageLabel={submitLabel}
        onSubmitStage={() => setSubmitOpen(true)}
        customerRemarks={stage.returnComment}
        hideHeadCta={showNextPanel && !viewOnly}
      />
      {showNextPanel ? (
        <RepairProjectStageNextPanel
          projectId={projectId}
          route={data.r}
          stage={stage}
          viewer={data.viewer}
          onSubmit={() => setSubmitOpen(true)}
          onRecall={() =>
            void run(async () => {
              try {
                const next = await refreshRepairProjectDetail(projectId, () =>
                  postRepairProjectStageRecall(projectId, stage.id),
                );
                setData(next);
                say("Этап возвращён в работу.");
                return true;
              } catch (err) {
                say(repairProjectApiErrorMessage(err, "Не удалось отозвать со сдачи."));
                return false;
              }
            })
          }
          onOpenPhotos={() => setTab("photos")}
        />
      ) : null}
      {teamHidden
        ? null
        : (() => {
            const tabsAndPanels = (
              <>
                <RepairProjectStageTabs tab={tab} stage={stage} onTab={setTab} />
                {tab === "tasks" ? (
                  <>
                    <RepairProjectStageTasksPanel
                      stage={stage}
                      members={data.r.members}
                      viewer={data.viewer}
                      navigator={navigator}
                      mutations={mutations}
                      say={say}
                      busy={busy}
                      revealSub={revealSub}
                      onRevealSubDone={() => setRevealSub(null)}
                      onPhotoAdd={(stepId) => {
                        setPhotoFormStepId(stepId);
                        setScrollPhotoForm(true);
                        setTab("photos");
                      }}
                      onOpenTask={(task) =>
                        setDialog({ kind: "task", task, stage, navigator, groups })
                      }
                      onAddSub={(ctx) => {
                        const parentLabel = ctx.parentSubStageId
                          ? (subById(ctx.parentSubStageId)?.title ??
                            groups.find((g) => g.id === ctx.parentSubStageId)?.title ??
                            "")
                          : (groups.find((g) => g.id === ctx.parentStepL2Id)?.title ?? "");
                        setDialog({
                          kind: "sub",
                          stage,
                          parentLabel,
                          parentStepL2Id: ctx.parentStepL2Id,
                          parentSubStageId: ctx.parentSubStageId,
                        });
                      }}
                      onRenameSub={(subId, title) =>
                        setDialog({ kind: "renameSub", subId, title })
                      }
                      onDeleteSub={(subId) => {
                        const sub = subById(subId);
                        if (!sub) return;
                        if (shouldDeleteSubImmediately(sub, stage)) {
                          const transferTo = defaultDeleteSubTransferTo(sub);
                          const hadLive = stage.tasks.some(
                            (t) =>
                              !t.skipped &&
                              (t.nestedSubStageId === sub.id ||
                                (t.stepId === sub.id && !t.nestedSubStageId)),
                          );
                          void run(async () => {
                            const ok = await mutations.deleteSub(subId, { transferTo });
                            if (ok) {
                              say(
                                formatImmediateDeleteSubMessage(
                                  sub.title,
                                  parentSubTitle(sub.parentSubStageId ?? sub.parentStepL2Id),
                                  hadLive,
                                ),
                              );
                            }
                            return ok;
                          });
                          return;
                        }
                        setDialog({ kind: "delSub", subId, stage, groups });
                      }}
                      onWorkAdd={() => setDialog({ kind: "workAdd", stage, navigator })}
                      onAssign={canAssign ? openAssign : undefined}
                      interactionReadOnly={readOnly}
                    />
                    {!viewOnly ? (
                      <RepairProjectStageNextPanel
                        projectId={projectId}
                        route={data.r}
                        stage={stage}
                        viewer={data.viewer}
                        compact
                        onSubmit={() => setSubmitOpen(true)}
                        onRecall={() =>
                          void run(async () => {
                            try {
                              const next = await refreshRepairProjectDetail(projectId, () =>
                                postRepairProjectStageRecall(projectId, stage.id),
                              );
                              setData(next);
                              say("Этап возвращён в работу.");
                              return true;
                            } catch (err) {
                              say(
                                repairProjectApiErrorMessage(err, "Не удалось отозвать со сдачи."),
                              );
                              return false;
                            }
                          })
                        }
                        onOpenPhotos={() => setTab("photos")}
                      />
                    ) : null}
                  </>
                ) : tab === "photos" ? (
        <RepairProjectStagePhotosTab
          stage={stage}
          stageL1Id={stageL1Id}
          members={data.r.members}
          viewer={data.viewer}
          navigator={navigator}
          mutations={mutations}
          say={say}
          busy={busy}
          scrollForm={scrollPhotoForm}
          preferredStepId={photoFormStepId}
          onScrollFormDone={() => {
            setScrollPhotoForm(false);
            setPhotoFormStepId(null);
          }}
        />
      ) : tab === "extras" ? (
        <RepairProjectStageExtrasTab
          stage={stage}
          viewer={data.viewer}
          busy={busy}
          onPropose={(title, sum) =>
            run(async () => {
              try {
                const next = await refreshRepairProjectDetail(projectId, () =>
                  postRepairProjectStageExtra(projectId, stage.id, { title, sum }),
                );
                setData(next);
                say("Предложение отправлено заказчику.");
                return true;
              } catch (err) {
                say(stageExtrasApiMessage(err));
                return false;
              }
            })
          }
          onPatch={(extraId, title, sum) =>
            run(async () => {
              try {
                const next = await refreshRepairProjectDetail(projectId, () =>
                  patchRepairProjectStageExtra(projectId, stage.id, extraId, { title, sum }),
                );
                setData(next);
                say("Предложение обновлено.");
                return true;
              } catch (err) {
                say(stageExtrasApiMessage(err));
                return false;
              }
            })
          }
          onRevoke={(extraId) =>
            run(async () => {
              try {
                const next = await refreshRepairProjectDetail(projectId, () =>
                  deleteRepairProjectStageExtra(projectId, stage.id, extraId),
                );
                setData(next);
                say("Предложение отозвано.");
                return true;
              } catch (err) {
                say(stageExtrasApiMessage(err));
                return false;
              }
            })
          }
        />
      ) : tab === "buy" ? (
        <RepairProjectStagePurchasesTab
          projectId={projectId}
          stage={stage}
          viewer={data.viewer}
          hideActions={viewOnly}
          onSay={say}
          onOpenRequest={(view) =>
            router.push(
              repairProjectMaterialRequestPath(projectId, stageL1Id, view ? { view } : undefined),
            )
          }
        />
      ) : (
        <RepairProjectStageExpensesTab
          stage={stage}
          members={data.r.members}
          viewer={data.viewer}
          mutations={mutations}
          say={say}
          busy={busy}
          onSetPlan={() => setPlanOpen(true)}
        />
      )}
              </>
            );

            if (foreign && viewOnly) {
              return (
                <RtViewOnlyGuard onBlocked={(message) => say(message)}>
                  <div className="rt-ownscope is-viewonly">{tabsAndPanels}</div>
                </RtViewOnlyGuard>
              );
            }
            if (foreign) {
              return <div className="rt-ownscope">{tabsAndPanels}</div>;
            }
            return tabsAndPanels;
          })()}
      <RepairProjectStagePlanDialog
        open={planOpen}
        stage={stage}
        busy={busy}
        onClose={() => setPlanOpen(false)}
        onSave={(planOwn, planMat) =>
          void run(async () => {
            const ok = await mutations.patchStage({ planOwn, planMat });
            if (ok) say("План этапа сохранён.");
            return ok;
          })
        }
      />
      <RepairProjectStageDialogs
        mode={dialog}
        members={data.r.members}
        busy={busy}
        onClose={() => setDialog({ kind: "closed" })}
        onSaveTask={(taskId, patch) =>
          void run(async () => {
            const ok = await mutations.patchTask(taskId, patch);
            if (ok) say("План по задаче сохранён.");
            return ok;
          })
        }
        onDeleteTask={(taskId) =>
          void run(async () => {
            const ok = await mutations.deleteTask(taskId);
            if (ok) say("Задача удалена.");
            return ok;
          })
        }
        onCreateSub={(body) =>
          void run(async () => {
            if (!body.title.trim()) {
              say(
                body.parentStepL2Id || body.parentSubStageId
                  ? "Напишите название подэтапа."
                  : workAddValidationMessage(null),
              );
              return false;
            }
            const before = mutations.getData()?.r.stages.find((s) => s.id === stage.id) ?? stage;
            const ok = await mutations.postSub(body);
            if (!ok) return false;
            const afterStage =
              mutations.getData()?.r.stages.find((s) => s.id === stage.id) ?? before;
            const subId = findCreatedSubStage(afterStage, body);
            if (subId) {
              setRevealSub({
                subId,
                parentStepL2Id: body.parentStepL2Id ?? null,
                parentSubStageId: body.parentSubStageId ?? null,
              });
            }
            say(`Подэтап добавлен: «${body.title}». Добавьте в него задачи.`);
            return true;
          })
        }
        onRenameSub={(subId, title) =>
          void run(async () => {
            const ok = await mutations.patchSub(subId, { title });
            if (ok) say("Название подэтапа сохранено.");
            return ok;
          })
        }
        onDeleteSub={(subId, transferTo) => {
          const sub = subById(subId);
          if (!sub) return;
          const taskCount = stage.tasks.filter(
            (t) => t.stepId === sub.id || t.nestedSubStageId === sub.id,
          ).length;
          const transferLabel =
            transferTo && transferTo !== "__del"
              ? (deleteSubTargetOptions(groups, subId).find((t) => t.value === transferTo)?.label ??
                null)
              : null;
          void run(async () => {
            const ok = await mutations.deleteSub(subId, { transferTo });
            if (ok) {
              say(formatDeleteSubMessage(sub.title, transferTo, taskCount, transferLabel));
            }
            return ok;
          });
        }}
        onWorkAdd={({ ownName, pickedWorkIds }) =>
          void run(async () => {
            if (!pickedWorkIds.length && !ownName) {
              say(workAddValidationMessage(null));
              return false;
            }
            const before =
              mutations.getData()?.r.stages.find((s) => s.id === stage.id) ?? stage;
            if (pickedWorkIds.length) {
              const nextWorkIds = [...new Set([...stage.workIds, ...pickedWorkIds])];
              const ok = await mutations.patchStage({ workIds: nextWorkIds });
              if (!ok) return false;
            }
            let afterStage =
              mutations.getData()?.r.stages.find((s) => s.id === stage.id) ?? before;
            if (ownName) {
              const subBody = {
                title: ownName,
                parentStepL2Id: null,
                parentSubStageId: null,
              };
              const ok = await mutations.postSub(subBody);
              if (!ok) return false;
              afterStage =
                mutations.getData()?.r.stages.find((s) => s.id === stage.id) ?? afterStage;
              const subId = findCreatedSubStage(afterStage, subBody);
              if (subId) {
                setRevealSub({
                  subId,
                  parentStepL2Id: null,
                  parentSubStageId: null,
                });
              }
            }
            const message = formatWorkAddAfterResponse(
              before,
              afterStage,
              ownName || null,
              navigator,
              stageL1Id,
            );
            if (message) say(message);
            return true;
          })
        }
      />
      <RepairProjectStageSubmitDialog
        open={submitOpen}
        busy={busy}
        route={data.r}
        stage={stage}
        viewer={data.viewer}
        onClose={() => setSubmitOpen(false)}
        onSubmit={async (comment) => {
          setBusy(true);
          try {
            const next = await refreshRepairProjectDetail(projectId, () =>
              postRepairProjectStageSubmit(
                projectId,
                stage.id,
                buildStageSubmitBody(stage, comment || null),
              ),
            );
            setData(next);
            say("Этап сдан на приёмку.");
            return { ok: true as const };
          } catch (err) {
            return { ok: false as const, error: stageSubmitApiMessage(err) };
          } finally {
            setBusy(false);
          }
        }}
      />
      <RepairProjectAssignDialog
        open={assignOpen}
        title={`Поручить: ${stage.name}`}
        stage={stage}
        stageL1Id={stageL1Id}
        navigator={navigator}
        executors={teamExecutors}
        viewerMemberId={data.viewer.memberId}
        memberName={memberName}
        initialWorkKey={assignWorkKey}
        busy={busy}
        showFundSum={data.viewer.isLead && data.viewer.canSeeMoney}
        scopeWhole={data.r.scope === "whole"}
        onClose={() => setAssignOpen(false)}
        onSubmit={submitAssign}
        onAssigned={(result) => {
          setAssignOpen(false);
          if (result.workerLinkTarget) {
            workerLinkUi.openForMember(result.workerLinkTarget.memberId, {
              banner: result.sayMessage,
            });
          } else {
            say(result.sayMessage);
          }
        }}
        onWorkerLink={(memberId) => workerLinkUi.openForMember(memberId)}
      />
      {workerLinkUi.dialog}
    </div>
  );
}