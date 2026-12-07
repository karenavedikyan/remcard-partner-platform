import { remcardFetch } from "@/lib/api-client";
import { fetchReceivingAppealsWorkspace } from "@/lib/clients-parity/receiving-appeals-api";
import {
  mapAppealsToWizardClients,
  wizardClientLabel,
} from "@/lib/repair-projects/wizard-mapper";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";
import type {
  CreateRepairProjectBody,
  CreateRepairProjectResponse,
  RepairCalculatorRef,
  RepairEstimateRequest,
  RepairEstimateResponse,
  RepairNavigatorRef,
  WizardClientOption,
} from "@/lib/repair-projects/wizard-types";

export async function fetchRepairProjects(): Promise<RepairProjectListResponse> {
  return remcardFetch<RepairProjectListResponse>("/api/pro/repair-projects");
}

export async function fetchCalculatorRef(): Promise<RepairCalculatorRef> {
  return remcardFetch<RepairCalculatorRef>("/api/pro/repair-projects/calculator");
}

export async function fetchNavigatorRef(): Promise<RepairNavigatorRef> {
  return remcardFetch<RepairNavigatorRef>("/api/pro/repair-projects/navigator");
}

export async function postRepairEstimate(body: RepairEstimateRequest): Promise<RepairEstimateResponse> {
  return remcardFetch<RepairEstimateResponse>("/api/pro/repair-projects/estimate", {
    method: "POST",
    body,
  });
}

export async function createRepairProject(
  body: CreateRepairProjectBody,
): Promise<CreateRepairProjectResponse> {
  return remcardFetch<CreateRepairProjectResponse>("/api/pro/repair-projects", {
    method: "POST",
    body,
  });
}

/** Clients picker — same visible label as ReceivingAppealsProfTable primary name cell. */
export async function fetchWizardClients(): Promise<WizardClientOption[]> {
  const loaded = await fetchReceivingAppealsWorkspace({ bucket: "active" });
  if (!loaded.ok) return [];
  const rows = loaded.data.profAppeals ?? loaded.data.appeals;
  return mapAppealsToWizardClients(
    rows.map((row) => {
      const prof = row as {
        id: string;
        appealTitle?: string | null;
        clientName?: string | null;
        clientDisplayName?: string | null;
      };
      return {
        id: prof.id,
        appealTitle: prof.appealTitle ?? null,
        clientName: prof.clientName ?? null,
        clientDisplayName: prof.clientDisplayName ?? null,
      };
    }),
  );
}

export { wizardClientLabel };