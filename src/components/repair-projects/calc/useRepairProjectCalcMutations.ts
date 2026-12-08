"use client";

import { useCallback, useRef } from "react";
import { RemcardApiError } from "@/lib/api-client";
import {
  patchRepairProjectCalc,
  postRepairProjectCalc,
  postRepairProjectCalcSend,
  postRepairProjectCalcVersion,
  postRepairProjectSendEstimate,
} from "@/lib/repair-projects/api";
import type { PatchRepairProjectCalcBody, RepairProjectCalcDto } from "@/lib/repair-projects/calc-types";

export type RepairProjectCalcSay = (message: string | null) => void;

export function useRepairProjectCalcMutations(
  projectId: string,
  calc: RepairProjectCalcDto | null,
  setCalc: (next: RepairProjectCalcDto) => void,
  say: RepairProjectCalcSay,
) {
  const queueRef = useRef(Promise.resolve(true));
  const epochRef = useRef(0);
  const calcRef = useRef(calc);
  calcRef.current = calc;

  const enqueue = useCallback(
    (
      optimistic: ((snapshot: RepairProjectCalcDto) => RepairProjectCalcDto) | null,
      request: () => Promise<RepairProjectCalcDto>,
    ): Promise<boolean> => {
      const snapshot = calcRef.current;
      if (!snapshot) return Promise.resolve(false);
      const epoch = ++epochRef.current;
      if (optimistic) {
        const optimisticCalc = optimistic(snapshot);
        setCalc(optimisticCalc);
        calcRef.current = optimisticCalc;
      }

      const work = queueRef.current.then(async (): Promise<boolean> => {
        try {
          const response = await request();
          if (epochRef.current === epoch) {
            setCalc(response);
            calcRef.current = response;
          }
          return true;
        } catch (caught) {
          if (epochRef.current === epoch && snapshot) {
            setCalc(snapshot);
            calcRef.current = snapshot;
          }
          if (caught instanceof RemcardApiError) {
            say(caught.message);
          } else {
            say("Не удалось сохранить изменения. Повторите.");
          }
          return false;
        }
      });
      queueRef.current = work;
      return work;
    },
    [say, setCalc],
  );

  const patch = useCallback(
    (body: PatchRepairProjectCalcBody, optimistic?: (c: RepairProjectCalcDto) => RepairProjectCalcDto) => {
      const id = calcRef.current?.id;
      if (!id) return Promise.resolve(false);
      return enqueue(optimistic ?? null, () => patchRepairProjectCalc(projectId, id, body));
    },
    [enqueue, projectId],
  );

  const createCalc = useCallback(
    (body: Parameters<typeof postRepairProjectCalc>[1]) =>
      postRepairProjectCalc(projectId, body),
    [projectId],
  );

  const saveVersion = useCallback(
    (note: string) => {
      const id = calcRef.current?.id;
      if (!id) return Promise.resolve(false);
      return enqueue(null, () => postRepairProjectCalcVersion(projectId, id, note));
    },
    [enqueue, projectId],
  );

  const sendCalc = useCallback(() => {
    const id = calcRef.current?.id;
    if (!id) return Promise.resolve(false);
    return enqueue(null, () => postRepairProjectCalcSend(projectId, id));
  }, [enqueue, projectId]);

  return { patch, createCalc, saveVersion, sendCalc, sendEstimate: () => postRepairProjectSendEstimate(projectId) };
}