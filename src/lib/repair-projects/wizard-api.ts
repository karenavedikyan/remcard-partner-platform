import { customLineEffectiveSum } from "@/lib/repair-projects/wizard-mapper";
import type {
  CalculatorObjectAnswers,
  RepairCalculatorRef,
  RepairEstimateResponse,
  RepairNavigatorRef,
  RepairNavigatorStage,
  RepairPlanEdits,
} from "@/lib/repair-projects/wizard-types";

/** Wire shapes from docs/repair-projects/API.md */

export type CalculatorWire = {
  objectTypes: Array<{
    id: string;
    label: string;
    full: string;
    description: string;
    cost: number;
    time: number;
    icon: string;
  }>;
  rooms: Array<{ id: string; label: string; factor: number }>;
  cities: Array<{ id: string; label: string; description: string; cost: number; time: number }>;
  objectStages: Array<{
    id: string;
    label: string;
    description: string;
    cost: number;
    time: number;
  }>;
  segments: Array<{
    id: string;
    label: string;
    description: string;
    basePerM2: number;
    popular?: boolean;
  }>;
  styles: Array<{ id: string; label: string; description: string; cost: number }>;
  options: Array<{ id: string; label: string; description: string; costPerM2: number; daysAdd?: number }>;
  furnitureLevels: Array<{ id: string; label: string; costPerM2: number }>;
  applianceLevels: Array<{ id: string; label: string; fixedCost: number }>;
  kinds: Record<string, { label: string; whole?: boolean; works: string[] }>;
  limits: {
    areaMin: number;
    areaMax: number;
    roomsMin: number;
    roomsMax: number;
  };
  locality: {
    otherCityId: string;
    nameMax: number;
    regionMax: number;
    pricingCity: string;
    caveat: string;
  };
};

export type NavigatorWire = {
  objectType: string;
  roomType: string | null;
  rtStages: Array<{
    id: string;
    name: string;
    icon: string;
    works: Array<{ id: string; name: string; calc: string[] }>;
    stages?: Array<{
      id: string;
      title?: string;
      name?: string;
      description?: string;
      duration?: number | string;
    }>;
  }>;
  stagesL1?: Array<{
    id: string;
    name?: string;
    title?: string;
    stages: Array<{
      id: string;
      title?: string;
      name?: string;
      description?: string;
      duration?: number | string;
    }>;
  }>;
};

function mapNavigatorSteps(
  steps: Array<{
    id: string;
    title?: string;
    name?: string;
    description?: string;
    duration?: number | string;
  }>,
) {
  return steps.map((step) => ({
    id: step.id,
    title: step.title ?? step.name ?? step.id,
    description: step.description,
    duration:
      step.duration === undefined || step.duration === null ? null : String(step.duration),
  }));
}

export type EstimateWire = {
  estimate: {
    input: unknown;
    total: number;
    extra: number;
    min: number;
    max: number;
    works: number;
    materials: number;
    options: number;
    perM2: number;
    furniture: number;
    appliance: number;
    turnkey: number;
    reserve: number;
    reservePercent: number;
    workShare?: number;
    factors: string[];
    exclusions: string[];
    comparison: Array<{
      id: string;
      label: string;
      total: number;
      perM2: number;
      days: number;
      daysLabel: string;
      popular: boolean;
    }>;
    dmin: number;
    dmax: number;
    segment: string;
    breakdown: Array<{
      id: string;
      title: string;
      total: number;
      work: number;
      material: number;
      percent: number;
      days: number;
    }>;
  };
  plan: RepairPlanEdits;
  total: number;
  totalLabel: string;
  planDelta: number;
  stageDelta: number;
  condSum: number;
  planChanged: boolean;
  planTouched: boolean;
  planBars: Array<{
    id: string;
    name: string;
    icon: string;
    days: number;
    calcTotal: number;
    work: number;
    material: number;
    own: boolean;
    base: number;
    items: Array<{ id: string; label: string; sum: number }>;
    add: number;
    total: number;
    percent: number;
  }>;
  condRows: RepairEstimateResponse["condRows"];
  exclRows: Array<{ text: string; on: boolean; own?: boolean }>;
  summary: {
    reserve: number;
    perM2: number;
    turnkey: number;
    durationLabel: string;
  };
  defaultName: string;
  objectSummary: string;
  placeLabel: string;
};

export function mapCalculatorWire(wire: CalculatorWire): RepairCalculatorRef {
  return {
    cities: wire.cities.map((c) => ({
      id: c.id,
      label: c.label,
      cost: c.cost,
      time: c.time,
    })),
    objectTypes: wire.objectTypes.map((t) => ({
      id: t.id,
      label: t.label,
      desc: t.description,
      full: t.full,
      icon: t.icon,
      cost: t.cost,
      time: t.time,
      yard: t.id === "yard",
    })),
    stages: wire.objectStages.map((s) => ({
      id: s.id,
      label: s.label,
      desc: s.description,
      cost: s.cost,
      time: s.time,
    })),
    segments: wire.segments.map((s) => ({
      id: s.id,
      label: s.label,
      desc: s.description,
      popular: s.popular,
      basePerM2: s.basePerM2,
      daysPerM2: 0,
      min: 0,
      max: 0,
      workShare: 0.5,
    })),
    styles: wire.styles.map((s) => ({ id: s.id, label: s.label, cost: s.cost })),
    options: wire.options.map((o) => ({
      id: o.id,
      label: o.label,
      perM2: o.costPerM2,
      days: o.daysAdd,
    })),
    furniture: wire.furnitureLevels.map((f) => ({
      id: f.id,
      label: f.label,
      perM2: f.costPerM2,
    })),
    appliances: wire.applianceLevels.map((a) => ({
      id: a.id,
      label: a.label,
      fixed: a.fixedCost,
    })),
    rooms: wire.rooms,
    reservePercent: 10,
    exclusions: [],
    priceConditions: [],
    kinds: wire.kinds ?? {},
    limits: wire.limits ?? { areaMin: 10, areaMax: 500, roomsMin: 1, roomsMax: 20 },
    locality:
      wire.locality ??
      ({
        otherCityId: "other",
        nameMax: 100,
        regionMax: 100,
        pricingCity: "krasnodar",
        caveat: LOCALITY_FALLBACK_CAVEAT,
      } as CalculatorWire["locality"]),
  };
}

const LOCALITY_FALLBACK_CAVEAT =
  "Для этого населённого пункта расчёт ориентировочный, по базовым ценам Краснодара. Местные цены могут отличаться.";

export function mapNavigatorWire(wire: NavigatorWire): RepairNavigatorRef {
  const stepsByL1Id = new Map(
    (wire.stagesL1 ?? []).map((l1) => [l1.id, l1.stages ?? []]),
  );
  const stages: RepairNavigatorStage[] = wire.rtStages.map((st) => {
    const stepsWire = stepsByL1Id.get(st.id);
    const steps = stepsWire ? mapNavigatorSteps(stepsWire) : mapNavigatorSteps(st.stages ?? []);
    return {
      id: st.id,
      title: st.name,
      icon: st.icon,
      works: st.works.map((w) => ({ id: w.id, name: w.name, calc: w.calc ?? [] })),
      steps,
    };
  });
  return {
    objectType: wire.objectType,
    roomType: wire.roomType,
    stages,
  };
}

export function mapEstimateWire(wire: EstimateWire): RepairEstimateResponse {
  const e = wire.estimate;
  return {
    input: (e.input ?? {}) as CalculatorObjectAnswers,
    total: e.total,
    extra: e.extra,
    min: e.min,
    max: e.max,
    works: e.works,
    materials: e.materials,
    options: e.options,
    perM2: e.perM2,
    furniture: e.furniture,
    appliance: e.appliance,
    turnkey: e.turnkey,
    reserve: e.reserve,
    reservePercent: e.reservePercent,
    factors: e.factors,
    exclusions: e.exclusions,
    dmin: e.dmin,
    dmax: e.dmax,
    breakdown: e.breakdown,
    segment: e.segment,
    planDelta: wire.planDelta,
    stageDelta: wire.stageDelta,
    condSum: wire.condSum,
    displayTotal: wire.total,
    planChanged: wire.planChanged,
    planTouched: wire.planTouched,
    plan: wire.plan,
    planBars: wire.planBars,
    condRows: wire.condRows ?? [],
    exclRows: wire.exclRows ?? [],
    summary: wire.summary,
    defaultName: wire.defaultName,
    objectSummary: wire.objectSummary,
    placeLabel: wire.placeLabel,
    comparison: e.comparison.map((c) => ({
      id: c.id,
      label: c.label,
      total: c.total,
      perM2: c.perM2,
      days: c.days,
      daysLabel: c.daysLabel,
      popular: c.popular,
    })),
  };
}

export function toApiCalculatorAnswers(
  obj: CalculatorObjectAnswers,
  localityOtherId: string,
): Record<string, unknown> {
  const custom = obj.custom
    .filter((c) => c.on)
    .map((c) => ({ label: c.label, sum: customLineEffectiveSum(c, obj.area) }));
  const city = obj.city === "__custom__" ? localityOtherId : obj.city;
  const body: Record<string, unknown> = {
    objectType: obj.objectType,
    scope: obj.scope,
    city,
    area: obj.area,
    stage: obj.stage,
    segment: obj.segment,
    options: obj.options,
    custom,
    furnitureLevel: obj.furniture,
    applianceLevel: obj.appliance,
  };
  if (obj.scope === "room" && obj.roomType) body.room = obj.roomType;
  if (obj.scope !== "room") body.rooms = obj.rooms;
  if (city === localityOtherId) {
    if (obj.localityName.trim()) body.localityName = obj.localityName.trim();
    if (obj.localityRegion.trim()) body.localityRegion = obj.localityRegion.trim();
  }
  if (obj.style) body.style = obj.style;
  return body;
}

function toApiPlanCond(row: RepairPlanEdits["conds"][string]): Record<string, unknown> {
  const out: Record<string, unknown> = { on: row.on };
  if (row.value !== undefined && row.value !== null) out.value = row.value;
  return out;
}

function toApiPlanCondOwn(c: RepairPlanEdits["condsOwn"][number]): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: c.id,
    label: c.label ?? "",
    unit: c.unit,
    value: c.value,
    on: c.on,
  };
  if (c.off) out.off = true;
  return out;
}

/** Wire plan for navigator: built-in conds only on/value — never off (catalog defines discount). */
export function toApiPlan(plan: RepairPlanEdits): Record<string, unknown> {
  return {
    own: { ...plan.own },
    items: Object.fromEntries(
      Object.entries(plan.items).map(([k, items]) => [
        k,
        items.map(({ id, label, sum }) => ({ id, label, sum })),
      ]),
    ),
    conds: Object.fromEntries(
      Object.entries(plan.conds).map(([k, v]) => [k, toApiPlanCond(v)]),
    ),
    condsOwn: plan.condsOwn.map(toApiPlanCondOwn),
    exclOff: [...plan.exclOff],
    exclOwn: [...plan.exclOwn],
  };
}