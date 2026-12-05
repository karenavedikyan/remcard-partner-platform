export type PartnerExperienceKey = "LT1" | "Y1_2" | "Y3_5" | "Y6_10" | "GT10";
export type PartnerTeamKey = "SOLO" | "T2_5" | "T6_15" | "GT15";
export type PartnerSegmentKey =
  | "ECONOMY"
  | "MIDDLE"
  | "MIDDLE_PREMIUM"
  | "PREMIUM"
  | "ANY";

export type PartnerPublicTerms = {
  termAvail?: string | null;
  termDelivery?: string | null;
  termReturn?: string | null;
  termPay?: string | null;
  termStart?: string | null;
  termMeasure?: string | null;
  termWarranty?: string | null;
};

export const PARTNER_TAGLINE_MAX = 80;
export const PARTNER_ABOUT_MAX = 1000;
export const PARTNER_HOURS_MAX = 80;
export const PARTNER_TERM_MAX = 120;
export const PARTNER_BRAND_MAX_LEN = 40;
export const PARTNER_BRANDS_MAX_COUNT = 8;

export const PARTNER_EXPERIENCE_OPTIONS: { value: PartnerExperienceKey | ""; label: string }[] = [
  { value: "", label: "Не указано" },
  { value: "LT1", label: "Меньше года" },
  { value: "Y1_2", label: "1–2 года" },
  { value: "Y3_5", label: "3–5 лет" },
  { value: "Y6_10", label: "6–10 лет" },
  { value: "GT10", label: "Больше 10 лет" },
];

export const PARTNER_TEAM_OPTIONS: { value: PartnerTeamKey | ""; label: string }[] = [
  { value: "", label: "Не указано" },
  { value: "SOLO", label: "Работаю один" },
  { value: "T2_5", label: "2–5 человек" },
  { value: "T6_15", label: "6–15 человек" },
  { value: "GT15", label: "Больше 15 человек" },
];

export const PARTNER_SEGMENT_OPTIONS: { value: PartnerSegmentKey | ""; label: string }[] = [
  { value: "", label: "Не указано" },
  { value: "ECONOMY", label: "Эконом" },
  { value: "MIDDLE", label: "Средний" },
  { value: "MIDDLE_PREMIUM", label: "Средний и премиум" },
  { value: "PREMIUM", label: "Премиум" },
  { value: "ANY", label: "Любой" },
];

const EXPERIENCE_LABEL: Record<PartnerExperienceKey, string> = {
  LT1: "Меньше года",
  Y1_2: "1–2 года",
  Y3_5: "3–5 лет",
  Y6_10: "6–10 лет",
  GT10: "Больше 10 лет",
};

const TEAM_LABEL: Record<PartnerTeamKey, string> = {
  SOLO: "Работаю один",
  T2_5: "2–5 человек",
  T6_15: "6–15 человек",
  GT15: "Больше 15 человек",
};

const SEGMENT_LABEL: Record<PartnerSegmentKey, string> = {
  ECONOMY: "Эконом",
  MIDDLE: "Средний",
  MIDDLE_PREMIUM: "Средний и премиум",
  PREMIUM: "Премиум",
  ANY: "Любой",
};

export function partnerExperienceLabel(key: string | null | undefined): string | null {
  if (!key?.trim()) return null;
  return EXPERIENCE_LABEL[key as PartnerExperienceKey] ?? null;
}

export function partnerTeamLabel(key: string | null | undefined): string | null {
  if (!key?.trim()) return null;
  return TEAM_LABEL[key as PartnerTeamKey] ?? null;
}

export function partnerSegmentLabel(key: string | null | undefined): string | null {
  if (!key?.trim()) return null;
  return SEGMENT_LABEL[key as PartnerSegmentKey] ?? null;
}

export function clampText(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) : value;
}

/** Parse brands from comma-separated input; enforces count and per-brand length. */
export function parseBrandsFromText(text: string): string[] {
  const parts = text
    .split(",")
    .map((p) => clampText(p.trim(), PARTNER_BRAND_MAX_LEN))
    .filter(Boolean);
  return [...new Set(parts)].slice(0, PARTNER_BRANDS_MAX_COUNT);
}

export function formatBrandsForTextField(brands: string[]): string {
  return brands.join(", ");
}

export type PartnerPublicRoleKind = "store" | "company" | "specialist";

export type PartnerPublicTermField = {
  key: keyof PartnerPublicTerms;
  label: string;
  placeholder: string;
};

export function partnerPublicTermFields(role: PartnerPublicRoleKind): PartnerPublicTermField[] {
  if (role === "store") {
    return [
      {
        key: "termAvail",
        label: "Наличие",
        placeholder: "Например, ходовые позиции со склада, остальное под заказ",
      },
      {
        key: "termDelivery",
        label: "Доставка",
        placeholder: "Например, по городу на следующий день",
      },
      {
        key: "termReturn",
        label: "Возврат",
        placeholder: "Например, целые коробки в течение 14 дней",
      },
      {
        key: "termPay",
        label: "Оплата",
        placeholder: "Например, карта, счёт для юрлиц",
      },
    ];
  }
  return [
    {
      key: "termStart",
      label: "Начало работ",
      placeholder: "Например, через 5–7 дней после договора",
    },
    {
      key: "termMeasure",
      label: "Выезд на замер",
      placeholder: "Например, бесплатно по городу",
    },
    {
      key: "termWarranty",
      label: "Гарантия",
      placeholder: "Например, 12 месяцев на работы",
    },
    {
      key: "termPay",
      label: "Оплата",
      placeholder: "Например, этапами по акту",
    },
  ];
}

export function partnerPublicFactsLine(input: {
  experience?: string | null;
  team?: string | null;
  segment?: string | null;
}): string {
  const parts: string[] = [];
  const exp = partnerExperienceLabel(input.experience);
  if (exp) parts.push(`Опыт ${exp}`);
  const team = partnerTeamLabel(input.team);
  if (team) parts.push(team);
  const seg = partnerSegmentLabel(input.segment);
  if (seg) parts.push(seg);
  return parts.join(" · ");
}

export function normalizePartnerPublicTerms(terms: PartnerPublicTerms | null | undefined): PartnerPublicTerms {
  const out: PartnerPublicTerms = {};
  if (!terms) return out;
  for (const [key, value] of Object.entries(terms)) {
    if (typeof value === "string" && value.trim()) {
      out[key as keyof PartnerPublicTerms] = clampText(value.trim(), PARTNER_TERM_MAX);
    }
  }
  return out;
}

export function termsPatchEqual(a: PartnerPublicTerms, b: PartnerPublicTerms): boolean {
  const keys = new Set([
    ...Object.keys(a),
    ...Object.keys(b),
  ]) as Set<keyof PartnerPublicTerms>;
  for (const key of keys) {
    const left = (a[key] ?? "").trim();
    const right = (b[key] ?? "").trim();
    if (left !== right) return false;
  }
  return true;
}

export function buildTermsPatchBody(
  saved: PartnerPublicTerms,
  draft: PartnerPublicTerms,
): Record<string, string | null> | null {
  const body: Record<string, string | null> = {};
  const keys = new Set([
    ...Object.keys(saved),
    ...Object.keys(draft),
  ]) as Set<keyof PartnerPublicTerms>;
  for (const key of keys) {
    const next = (draft[key] ?? "").trim();
    const prev = (saved[key] ?? "").trim();
    if (next !== prev) {
      body[key] = next || null;
    }
  }
  return Object.keys(body).length ? body : null;
}