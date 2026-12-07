import { remcardFetch } from "@/lib/api-client";
import { fetchReceivingAppealsWorkspace } from "@/lib/clients-parity/receiving-appeals-api";
import {
  mapAppealsToWizardClients,
  wizardClientLabel,
} from "@/lib/repair-projects/wizard-mapper";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";
import {
  mapCalculatorWire,
  mapEstimateWire,
  mapNavigatorWire,
  type CalculatorWire,
  type EstimateWire,
  type NavigatorWire,
} from "@/lib/repair-projects/wizard-api";
import type {
  CreateRepairProjectBody,
  CreateRepairProjectResponse,
  RepairCalculatorRef,
  RepairEstimateRequest,
  RepairEstimateResponse,
  RepairNavigatorRef,
  WizardClientOption,
} from "@/lib/repair-projects/wizard-types";

const CALCULATOR_PATH = "/api/pro/repair-projects/reference/calculator";
const NAVIGATOR_PATH = "/api/pro/repair-projects/reference/navigator";
const ESTIMATE_PATH = "/api/pro/repair-projects/estimate";

export async function fetchRepairProjects(): Promise<RepairProjectListResponse> {
  return remcardFetch<RepairProjectListResponse>("/api/pro/repair-projects");
}

export async function fetchRepairProjectDetail(
  id: string,
  options?: { signal?: AbortSignal },
): Promise<RepairProjectDetailResponse> {
  return remcardFetch<RepairProjectDetailResponse>(
    `/api/pro/repair-projects/${encodeURIComponent(id)}`,
    { signal: options?.signal },
  );
}

export async function fetchCalculatorRef(): Promise<RepairCalculatorRef> {
  const wire = await remcardFetch<CalculatorWire>(CALCULATOR_PATH);
  return mapCalculatorWire(wire);
}

export async function fetchNavigatorRef(
  objectType: string,
  roomType: string | null,
): Promise<RepairNavigatorRef> {
  const params = new URLSearchParams({ objectType });
  if (roomType) params.set("roomType", roomType);
  const wire = await remcardFetch<NavigatorWire>(`${NAVIGATOR_PATH}?${params.toString()}`);
  return mapNavigatorWire(wire);
}

export async function postRepairEstimate(
  body: RepairEstimateRequest,
  options?: { signal?: AbortSignal },
): Promise<RepairEstimateResponse> {
  const wire = await remcardFetch<EstimateWire>(ESTIMATE_PATH, {
    method: "POST",
    body,
    signal: options?.signal,
  });
  return mapEstimateWire(wire);
}

export async function createRepairProject(
  body: CreateRepairProjectBody,
): Promise<CreateRepairProjectResponse> {
  const wire = await remcardFetch<{ r: { id: string; name?: string } }>("/api/pro/repair-projects", {
    method: "POST",
    body,
  });
  return {
    id: wire.r.id,
    name: wire.r.name ?? body.name ?? "Проект",
  };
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