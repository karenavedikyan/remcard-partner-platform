"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RepairProjectDetailSkeleton } from "@/components/repair-projects/RepairProjectDetailSkeleton";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import { RepairProjectStageDialogs, type StageDialogMode } from "@/components/repair-projects/stage/RepairProjectStageDialogs";
import { RepairProjectStageHead } from "@/components/repair-projects/stage/RepairProjectStageHead";
import { RepairProjectStageTasksPanel } from "@/components/repair-projects/stage/RepairProjectStageTasksPanel";
import { useRepairProjectMutations } from "@/components/repair-projects/stage/useRepairProjectMutations";
import { RemcardApiError } from "@/lib/api-client";
import {
  fetchNavigatorRef,
  fetchRepairProjectDetail,
  patchRepairProjectStageStart,
} from "@/lib/repair-projects/api";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import { repairProjectPath } from "@/lib/repair-projects/routes";
import { isReadOnlyStage } from "@/lib/repair-projects/stage-tasks-logic";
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
  const [data, setData] = useState<RepairProjectDetailResponse | null>(null);
  const [navigator, setNavigator] = useState<RepairNavigatorRef | null>(null);
  const [initialLoad, setInitialLoad] = useState(true);
  const [error, setError] = useState<LoadError | null>(null);
  const [sayMessage, setSayMessage] = useState<string | null>(null);
  const [dialog, setDialog] = useState<StageDialogMode>({ kind: "closed" });
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const stage = useMemo(
    () => data?.r.stages.find((s) => s.stageL1Id === stageL1Id) ?? null,
    [data, stageL1Id],
  );

  const say = useCallback((message: string) => {
    setSayMessage(message);
  }, []);

  const mutations = useRepairProjectMutations(
    projectId,
    stage?.id ?? "",
    data,
    setData,
    say,
  );

  const refresh = useCallback(async () => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    try {
      const detail = await fetchRepairProjectDetail(projectId, { signal: ac.signal });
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
  }, [projectId]);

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

  const readOnly = data ? isReadOnlyStage(data.viewer) : true;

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

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      setDialog({ kind: "closed" });
    } finally {
      setBusy(false);
    }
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
        onStartStage={
          readOnly
            ? undefined
            : () =>
                void run(async () => {
                  const next = await patchRepairProjectStageStart(projectId, stage.id);
                  setData(next);
                  say("Этап начат. Заказчик видит, что работы идут.");
                })
        }
      />
      <RepairProjectStageTasksPanel
        stage={stage}
        members={data.r.members}
        viewer={data.viewer}
        navigator={navigator}
        mutations={mutations}
        say={say}
        onOpenTask={(task) => setDialog({ kind: "task", task })}
        onAddSub={(ctx) => setDialog({ kind: "sub", ...ctx })}
        onRenameSub={(subId, title) => setDialog({ kind: "renameSub", subId, title })}
        onDeleteSub={(subId) => setDialog({ kind: "delSub", subId })}
        onWorkAdd={() => setDialog({ kind: "workAdd" })}
      />
      <RepairProjectStageDialogs
        mode={dialog}
        members={data.r.members}
        busy={busy}
        onClose={() => setDialog({ kind: "closed" })}
        onSaveTask={(taskId, patch) =>
          void run(() => mutations.patchTask(taskId, patch).then(() => say("План по задаче сохранён.")))
        }
        onCreateSub={(body) =>
          void run(() =>
            mutations.postSub(body).then(() => {
              if (body.parentStepL2Id) {
                say(`Подэтап добавлен: «${body.title}». Добавьте в него задачи.`);
              } else {
                say(`Подэтап добавлен: «${body.title}». Добавьте в него задачи.`);
              }
            }),
          )
        }
        onRenameSub={(subId, title) =>
          void run(() =>
            mutations.patchSub(subId, { title }).then(() => say("Название подэтапа сохранено.")),
          )
        }
        onDeleteSub={(subId, transferTo) =>
          void run(() =>
            mutations.deleteSub(subId, { transferTo }).then(() => say("Подэтап удалён.")),
          )
        }
      />
      <p className="small">
        <Link href={repairProjectPath(projectId)} className="linkbtn">
          Вернуться к обзору проекта
        </Link>
      </p>
    </div>
  );
}