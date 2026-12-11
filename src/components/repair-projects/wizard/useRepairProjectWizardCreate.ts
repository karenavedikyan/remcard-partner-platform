"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  runWizardCreateFlow,
  type WizardCreateDestination,
  type WizardCreateOptions,
} from "@/lib/repair-projects/wizard-create-flow";
import type {
  RepairCalculatorRef,
  RepairNavigatorRef,
  RepairWizardState,
  WizardClientOption,
} from "@/lib/repair-projects/wizard-types";

type Options = {
  getState: () => RepairWizardState;
  setError: (message: string) => void;
  calc: RepairCalculatorRef | null;
  navigator: RepairNavigatorRef | null;
  clients: WizardClientOption[];
};

export function useRepairProjectWizardCreate({
  getState,
  setError,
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
          return { ok: false as const, message: result.message };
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
    [calc, clients, creating, getState, navigator, router, setError],
  );

  return { creating, createProject };
}