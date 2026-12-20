/** Контракт GET /api/pro/wallet/settlements/act (Б18, SettlementActPayload). Суммы — в копейках. */

export type SettlementActParty = {
  name: string;
  inn?: string;
  kpp?: string;
};

export type SettlementActRow = {
  date: string;
  doc: string;
  dt: number;
  kt: number;
};

export type SettlementActPayload = {
  from: string;
  to: string;
  partnerName: string;
  our: SettlementActParty;
  partner: SettlementActParty;
  opening: number;
  dt: number;
  kt: number;
  closing: number;
  conclusion: string;
  rows: SettlementActRow[];
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function party(v: unknown): SettlementActParty | null {
  if (!isRecord(v) || typeof v.name !== "string") return null;
  const inn = typeof v.inn === "string" ? v.inn : "";
  const kpp = typeof v.kpp === "string" ? v.kpp : "";
  return { name: v.name, inn, kpp };
}

function row(v: unknown): SettlementActRow | null {
  if (!isRecord(v)) return null;
  if (typeof v.date !== "string" || typeof v.doc !== "string") return null;
  if (typeof v.dt !== "number" || typeof v.kt !== "number") return null;
  return { date: v.date, doc: v.doc, dt: v.dt, kt: v.kt };
}

export function assertSettlementActPayload(body: unknown): asserts body is SettlementActPayload {
  if (!isRecord(body)) throw new Error("Некорректный акт сверки");
  if (
    typeof body.from !== "string" ||
    typeof body.to !== "string" ||
    typeof body.partnerName !== "string" ||
    typeof body.conclusion !== "string"
  ) {
    throw new Error("Некорректный акт сверки");
  }
  const our = party(body.our);
  const partner = party(body.partner);
  if (
    !our ||
    !partner ||
    typeof body.opening !== "number" ||
    typeof body.dt !== "number" ||
    typeof body.kt !== "number" ||
    typeof body.closing !== "number" ||
    !Array.isArray(body.rows)
  ) {
    throw new Error("Некорректный акт сверки");
  }
  for (const item of body.rows) {
    if (!row(item)) throw new Error("Некорректный акт сверки");
  }
}

export function settlementActMissingOurName(data: SettlementActPayload): boolean {
  return !data.our.name.trim();
}