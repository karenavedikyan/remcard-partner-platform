"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  runWizardCreateFlow,
  type WizardCreateDestination,
  type WizardCreateOptions,
} from "@/lib/repair-projects/wizard-create-flow";
import type { RepairProjectCreateHandoutRow } from "@/lib/repair-projects/wizard-types";
import type {
  RepairCalculatorRef,
  RepairNavigatorRef,
  RepairWizardState,
  WizardClientOption,
} from "@/lib/repair-projects/wizard-types";

type Options = {
  getState: () => RepairWizardState;
  setError: (message: string) => void;
  onCreateFailed?: (message: string, focusStep3: boolean) => void;
  onHandout?: (payload: {
    handout: RepairProjectCreateHandoutRow[];
    href: string;
    projectName: string;
  }) => void;
  calc: RepairCalculatorRef | null;
  navigator: RepairNavigatorRef | null;
  clients: WizardClientOption[];
};

export function useRepairProjectWizardCreate({
  getState,
  setError,
  onCreateFailed,
  onHandout,
  calc,
  navigator,
  clients,
}: Options) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const createInFlight = useRef(false);

  type CreateResult =
    | { ok: true; projectId: string }
    | { ok: false; message: string }
    | undefined;

  const createProject = useCallback(
    async (destination: WizardCreateDestination, options?: WizardCreateOptions): Promise<CreateResult> => {
      if (createInFlight.current || creating) return;
      const state = getState();
      if (!calc || !navigator) {
        setError("Не удалось загрузить данные мастера. Повторите позже.");
        return { ok: false, message: "Не удалось загрузить данные мастера. Повторите позже." };
      }
      createInFlight.current = true;
      setCreating(true);
      setError("");
      try {
        const result = await runWizardCreateFlow(
          state,
          calc,
          navigator,
          clients,
          destination,
          options,
        );
        if (!result.ok) {
          createInFlight.current = false;
          setError(result.message);
          onCreateFailed?.(result.message, Boolean(result.focusStep3));
          return { ok: false as const, message: result.message };
        }
        const handout = result.handout ?? [];
        if (destination === "project" && handout.length > 0) {
          createInFlight.current = false;
          onHandout?.({
            handout,
            href: result.href,
            projectName: result.projectName,
          });
          try {
            window.scrollTo(0, 0);
          } catch {
            /* jsdom */
          }
          return { ok: true as const, projectId: result.projectId };
        }
        try {
          window.scrollTo(0, 0);
        } catch {
          /* jsdom */
        }
        router.push(result.href);
        return { ok: true as const, projectId: result.projectId };
      } finally {
        setCreating(false);
      }
    },
    [calc, clients, creating, getState, navigator, onCreateFailed, onHandout, router, setError],
  );

  return { creating, createProject };
}