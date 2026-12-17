"use client";

import { useCallback, useRef } from "react";
import { RemcardApiError } from "@/lib/api-client";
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
  deleteRepairProjectStageExpense,
  deleteRepairProjectStagePhoto,
  deleteRepairProjectSub,
  deleteRepairProjectTask,
  patchRepairProjectStage,
  patchRepairProjectStageExpense,
  patchRepairProjectStagePhoto,
  patchRepairProjectSub,
  patchRepairProjectTask,
  postRepairProjectStageExpense,
  postRepairProjectStagePhoto,
  postRepairProjectStageTimerStart,
  postRepairProjectStageTimerStop,
  postRepairProjectSub,
  postRepairProjectTask,
  postRepairProjectTasksBulk,
  type PatchRepairProjectStageExpenseBody,
  type PatchRepairProjectStagePhotoBody,
  type PostRepairProjectStageExpenseBody,
  type PostRepairProjectStagePhotoBody,
} from "@/lib/repair-projects/api";
import { stageExtrasApiMessage } from "@/lib/repair-projects/stage-extras-logic";

export type RepairProjectSay = (message: string | null) => void;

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
        st.id === stageRowId ? { ...st, tasks: patchTasks(st.tasks) } : st,
      ),
    },
  };
}

type MutationOptions = {
  onSuccessfulMutation?: () => void;
};

export function useRepairProjectMutations(
  projectId: string,
  stageRowId: string,
  data: RepairProjectDetailResponse | null,
  setData: (next: RepairProjectDetailResponse) => void,
  say: RepairProjectSay,
  options?: MutationOptions,
) {
  const queueRef = useRef(Promise.resolve(true));
  const epochRef = useRef(0);
  const dataRef = useRef(data);
  dataRef.current = data;

  const enqueue = useCallback(
    <T>(
      optimistic: (snapshot: RepairProjectDetailResponse) => RepairProjectDetailResponse,
      request: () => Promise<RepairProjectDetailResponse>,
    ): Promise<boolean> => {
      const snapshot = dataRef.current;
      if (!snapshot) return Promise.resolve(false);
      const epoch = ++epochRef.current;
      const optimisticData = optimistic(snapshot);
      setData(optimisticData);
      dataRef.current = optimisticData;

      const work = queueRef.current.then(async (): Promise<boolean> => {
        try {
          const response = await request();
          if (epochRef.current === epoch) {
            setData(response);
            dataRef.current = response;
            options?.onSuccessfulMutation?.();
          }
          return true;
        } catch (caught) {
          if (epochRef.current === epoch && snapshot) {
            setData(snapshot);
            dataRef.current = snapshot;
          }
          if (caught instanceof RemcardApiError) {
            say(stageExtrasApiMessage(caught));
          } else {
            say("Не удалось сохранить изменения. Повторите.");
          }
          return false;
        }
      });
      queueRef.current = work;
      return work;
    },
    [options, say, setData],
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
        () => patchRepairProjectTask(projectId, taskId, body),
      );
    },
    [enqueue, projectId, stageRowId],
  );

  const withStageId = useCallback(
    (body: Omit<PostRepairProjectTaskBody, "stageId"> & { stageId?: string }): PostRepairProjectTaskBody => ({
      ...body,
      stageId: body.stageId ?? stageRowId,
    }),
    [stageRowId],
  );

  return {
    getData: () => dataRef.current,
    patchStage: (body: PatchRepairProjectStageBody) =>
      enqueue((s) => s, () => patchRepairProjectStage(projectId, stageRowId, body)),
    postSub: (body: PostRepairProjectSubBody) =>
      enqueue((s) => s, () => postRepairProjectSub(projectId, stageRowId, body)),
    patchSub: (subId: string, body: PatchRepairProjectSubBody) =>
      enqueue((s) => s, () => patchRepairProjectSub(projectId, stageRowId, subId, body)),
    deleteSub: (subId: string, body: DeleteRepairProjectSubBody) =>
      enqueue((s) => s, () => deleteRepairProjectSub(projectId, stageRowId, subId, body)),
    postTask: (body: Omit<PostRepairProjectTaskBody, "stageId"> & { stageId?: string }) =>
      enqueue((s) => s, () => postRepairProjectTask(projectId, withStageId(body))),
    patchTask,
    deleteTask: (taskId: string) =>
      enqueue((s) => s, () => deleteRepairProjectTask(projectId, taskId)),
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
        () => postRepairProjectTasksBulk(projectId, body),
      ),
    postPhoto: (body: PostRepairProjectStagePhotoBody) =>
      enqueue((s) => s, () => postRepairProjectStagePhoto(projectId, stageRowId, body)),
    patchPhoto: (photoId: string, body: PatchRepairProjectStagePhotoBody) =>
      enqueue((s) => s, () =>
        patchRepairProjectStagePhoto(projectId, stageRowId, photoId, body),
      ),
    deletePhoto: (photoId: string) =>
      enqueue((s) => s, () => deleteRepairProjectStagePhoto(projectId, stageRowId, photoId)),
    postExpense: (body: PostRepairProjectStageExpenseBody) =>
      enqueue((s) => s, () => postRepairProjectStageExpense(projectId, stageRowId, body)),
    patchExpense: (expenseId: string, body: PatchRepairProjectStageExpenseBody) =>
      enqueue((s) => s, () =>
        patchRepairProjectStageExpense(projectId, stageRowId, expenseId, body),
      ),
    deleteExpense: (expenseId: string) =>
      enqueue((s) => s, () => deleteRepairProjectStageExpense(projectId, stageRowId, expenseId)),
    startTimer: (taskId: string) =>
      enqueue((s) => s, () => postRepairProjectStageTimerStart(projectId, stageRowId, taskId)),
    stopTimer: (taskId: string) =>
      enqueue((s) => s, () => postRepairProjectStageTimerStop(projectId, stageRowId, taskId)),
  };
}