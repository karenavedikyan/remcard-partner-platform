"use client";

import { useCallback, useRef } from "react";
import type {
  RepairProjectDetailResponse,
  RepairProjectRouteTask,
} from "@/lib/repair-projects/detail-types";
import type {
  DeleteRepairProjectSubBody,
  PatchRepairProjectStageBody,
  PatchRepairProjectSubBody,
  PatchRepairProjectTaskBody,
  PostRepairProjectSubBody,
  PostRepairProjectTaskBody,
  PostRepairProjectTasksBulkBody,
} from "@/lib/repair-projects/stage-tasks-logic";
import {
  deleteRepairProjectSub,
  deleteRepairProjectTask,
  patchRepairProjectStage,
  patchRepairProjectSub,
  patchRepairProjectTask,
  postRepairProjectSub,
  postRepairProjectTask,
  postRepairProjectTasksBulk,
} from "@/lib/repair-projects/api";

export type RepairProjectSay = (message: string) => void;

function patchStageInData(
  data: RepairProjectDetailResponse,
  stageRowId: string,
  patchTasks: (tasks: RepairProjectRouteTask[]) => RepairProjectRouteTask[],
): RepairProjectDetailResponse {
  return {
    ...data,
    r: {
      ...data.r,
      stages: data.r.stages.map((st) =>
        st.id === stageRowId
          ? { ...st, tasks: patchTasks(st.tasks) }
          : st,
      ),
    },
  };
}

export function useRepairProjectMutations(
  projectId: string,
  stageRowId: string,
  data: RepairProjectDetailResponse | null,
  setData: (next: RepairProjectDetailResponse) => void,
  say: RepairProjectSay,
) {
  const queueRef = useRef(Promise.resolve());
  const epochRef = useRef(0);
  const dataRef = useRef(data);
  dataRef.current = data;

  const enqueue = useCallback(
    <T>(
      optimistic: (snapshot: RepairProjectDetailResponse) => RepairProjectDetailResponse,
      request: () => Promise<RepairProjectDetailResponse>,
    ) => {
      const snapshot = dataRef.current;
      if (!snapshot) return Promise.resolve();
      const epoch = ++epochRef.current;
      const optimisticData = optimistic(snapshot);
      setData(optimisticData);
      dataRef.current = optimisticData;

      const work = queueRef.current.then(async () => {
        try {
          const response = await request();
          if (epochRef.current === epoch) {
            setData(response);
            dataRef.current = response;
          }
        } catch {
          if (epochRef.current === epoch && snapshot) {
            setData(snapshot);
            dataRef.current = snapshot;
          }
          say("Не удалось сохранить изменения. Повторите.");
        }
      });
      queueRef.current = work;
      return work;
    },
    [say, setData],
  );

  const patchTask = useCallback(
    (taskId: string, body: PatchRepairProjectTaskBody) => {
      return enqueue(
        (snapshot) =>
          patchStageInData(snapshot, stageRowId, (tasks) =>
            tasks.map((t) =>
              t.id === taskId
                ? {
                    ...t,
                    ...(body.done !== undefined ? { done: body.done } : {}),
                    ...(body.skipped !== undefined ? { skipped: body.skipped } : {}),
                    ...(body.title !== undefined ? { title: body.title } : {}),
                    ...(body.responsibleMemberId !== undefined
                      ? { responsibleMemberId: body.responsibleMemberId }
                      : {}),
                    ...(body.dueDate !== undefined ? { dueDate: body.dueDate } : {}),
                    ...(body.sum !== undefined ? { sum: body.sum } : {}),
                    ...(body.note !== undefined ? { note: body.note } : {}),
                  }
                : t,
            ),
          ),
        () => patchRepairProjectTask(projectId, stageRowId, taskId, body),
      );
    },
    [enqueue, projectId, stageRowId],
  );

  return {
    patchStage: (body: PatchRepairProjectStageBody) =>
      enqueue((s) => s, () => patchRepairProjectStage(projectId, stageRowId, body)),
    postSub: (body: PostRepairProjectSubBody) =>
      enqueue((s) => s, () => postRepairProjectSub(projectId, stageRowId, body)),
    patchSub: (subId: string, body: PatchRepairProjectSubBody) =>
      enqueue((s) => s, () => patchRepairProjectSub(projectId, stageRowId, subId, body)),
    deleteSub: (subId: string, body: DeleteRepairProjectSubBody) =>
      enqueue((s) => s, () => deleteRepairProjectSub(projectId, stageRowId, subId, body)),
    postTask: (body: PostRepairProjectTaskBody) =>
      enqueue((s) => s, () => postRepairProjectTask(projectId, stageRowId, body)),
    patchTask,
    deleteTask: (taskId: string) =>
      enqueue((s) => s, () => deleteRepairProjectTask(projectId, stageRowId, taskId)),
    bulkTasks: (body: PostRepairProjectTasksBulkBody) =>
      enqueue(
        (snapshot) =>
          patchStageInData(snapshot, stageRowId, (tasks) =>
            tasks.map((t) => {
              if (!body.taskIds.includes(t.id)) return t;
              if (body.action === "complete") return { ...t, done: true };
              if (body.action === "skip") return { ...t, skipped: true };
              return { ...t, skipped: false };
            }),
          ),
        () => postRepairProjectTasksBulk(projectId, stageRowId, body),
      ),
  };
}