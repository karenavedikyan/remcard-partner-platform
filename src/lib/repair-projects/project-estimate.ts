import { toApiPlan } from "@/lib/repair-projects/wizard-api";
import type { RepairProjectPlan, RepairProjectRoute } from "@/lib/repair-projects/detail-types";
import type {
  CalculatorObjectAnswers,
  RepairEstimateRequest,
  RepairPlanEdits,
} from "@/lib/repair-projects/wizard-types";

export function buildEstimateRequestFromRoute(r: RepairProjectRoute): RepairEstimateRequest {
  return {
    calculatorAnswers: { ...r.obj },
    plan: { ...r.plan } as Record<string, unknown>,
  };
}

export function projectPlanToEdits(plan: RepairProjectPlan): RepairPlanEdits {
  return {
    own: { ...plan.own },
    items: { ...plan.items },
    conds: Object.fromEntries(
      Object.entries(plan.conds).map(([id, row]) => [
        id,
        {
          id,
          on: row.on,
          value: Number(String(row.val).replace(/\s/g, "")) || 0,
          unit: "rub" as const,
        },
      ]),
    ),
    condsOwn: plan.condsOwn.map((c) => ({
      id: c.id,
      label: c.label,
      on: c.on,
      value: Number(String(c.val).replace(/\s/g, "")) || 0,
      unit: "rub" as const,
      own: true,
    })),
    exclOff: [...plan.exclOff],
    exclOwn: plan.exclOwn.map((e) => e.label),
  };
}

export function routeObjToWizardObj(obj: RepairProjectRoute["obj"]): CalculatorObjectAnswers {
  const customRaw = obj.custom;
  const optionsRaw = obj.options;
  return {
    objectType: (obj.objectType as string) || null,
    city: obj.city || "krasnodar",
    scope: obj.scope === "room" ? "room" : "full",
    roomType: (obj.room as string) ?? (obj.roomType as string) ?? null,
    area: Number(obj.area) || 60,
    rooms: Number(obj.rooms) || 2,
    stage: (obj.stage as string) ?? null,
    segment: obj.segment ?? null,
    options: Array.isArray(optionsRaw) ? (optionsRaw as string[]) : [],
    custom: Array.isArray(customRaw)
      ? (
          customRaw as Array<{
            id?: string;
            label: string;
            sum: number;
            on?: boolean;
            mode?: "m2" | "sum";
            perM2?: number;
          }>
        ).map((c, i) => ({
          id: c.id ?? `c-${i}`,
          label: c.label,
          sum: c.sum,
          on: c.on !== false,
          ...(c.mode ? { mode: c.mode } : {}),
          ...(c.perM2 != null ? { perM2: c.perM2 } : {}),
        }))
      : [],
    furniture: (obj.furnitureLevel as string) ?? null,
    appliance: (obj.applianceLevel as string) ?? null,
    style: (obj.style as string) ?? null,
    localityName: obj.localityName ?? "",
    localityRegion: obj.localityRegion ?? "",
    customDraft: { label: "", sum: "", perM2: "", mode: "m2", err: "" },
  };
}

export function patchBodyFromPlan(plan: RepairPlanEdits) {
  return { plan: toApiPlan(plan) };
}