import type { CabinetVariantId } from "./types";

export type CabinetSpecKey = number | "m3" | "k2" | "k3";

/** Prototype `SPEC`: specialization → cabinet variant id (`v`). */
const SPEC_VARIANT_BY_KEY: Record<string, CabinetVariantId> = {
  m3: "m3",
  k2: "k2",
  k3: "k3",
  "7": "c1",
  "32": "c1",
  "25": "c2",
  "40": "c2",
  "24": "c2",
  "26": "c2",
  "38": "c2",
  "37": "c2",
  "41": "c2",
  "42": "c2",
  "43": "c2",
  "44": "c2",
  "65": "c2",
  "54": "c2",
  "36": "c3",
  "19": "c3",
  "20": "c3",
  "21": "c3",
  "22": "c3",
  "23": "c3",
  "46": "c3",
  "59": "c3",
  "12": "c3",
  "11": "c3",
  "64": "c3",
  "13": "c3",
  "28": "c3",
  "29": "c3",
  "45": "c3",
  "15": "c3",
  "14": "c3",
  "39": "c3",
  "17": "c3",
  "9": "c3",
  "16": "c3",
  "18": "c3",
  "47": "c3",
  "57": "c3",
  "53": "c3",
  "49": "c3",
  "50": "c3",
  "62": "c3",
  "55": "c3",
  "56": "c3",
  "1": "c4",
  "2": "c4",
  "3": "c4",
  "58": "c4",
  "4": "c4",
  "5": "c4",
  "60": "c4",
  "61": "c4",
  "6": "c4",
  "63": "c4",
  "8": "c5",
  "51": "c5",
  "52": "c5",
  "27": "c5",
  "48": "c5",
  "66": "c5",
  "10": "c5",
  "31": "c5",
  "30": "c5",
};

/**
 * Catalog service ids that differ from prototype numeric ids (`r-N` in partner-taxonomy).
 * Keys are prototype `SPEC` indices from roles-data.js.
 */
const PROTOTYPE_INDEX_TO_PLATFORM_SERVICE_ID: Partial<Record<number, string>> = {
  1: "design",
  7: "renovation",
  10: "demolition",
  14: "plumbing",
  15: "electrical",
  17: "climate",
  20: "tiles",
  23: "flooring",
  24: "ceilings",
  25: "doors",
  26: "furniture",
  40: "windows",
};

const PLATFORM_SERVICE_ID_TO_SPEC_KEY = new Map<string, CabinetSpecKey>();

for (const [index, variantId] of Object.entries(SPEC_VARIANT_BY_KEY)) {
  if (index === "m3" || index === "k2" || index === "k3") {
    PLATFORM_SERVICE_ID_TO_SPEC_KEY.set(index, index);
    continue;
  }
  const n = Number(index);
  const specKey = n as CabinetSpecKey;
  PLATFORM_SERVICE_ID_TO_SPEC_KEY.set(String(n), specKey);
  const serviceId = PROTOTYPE_INDEX_TO_PLATFORM_SERVICE_ID[n] ?? `r-${n}`;
  PLATFORM_SERVICE_ID_TO_SPEC_KEY.set(serviceId, specKey);
}

/** Prototype `ORDER` (specialization lists per variant). */
export const CABINET_SPEC_ORDER: Record<CabinetVariantId, readonly CabinetSpecKey[]> = {
  c1: [7, 32],
  c2: [25, 40, 24, 26, 38, 37, 41, 42, 43, 44, 65, 54],
  c3: [
    19, 20, 21, 22, 23, 46, 59, 12, 11, 36, 64, 13, 28, 29, 45, 15, 14, 39, 17, 9, 16, 18, 47, 57,
    53, 49, 50, 62, 55, 56,
  ],
  c4: [1, 2, 3, 58, 4, 5, 60, 61, 6, 63],
  c5: [8, 51, 52, 27, 48, 66, 10, 31, 30],
  m3: ["m3"],
  k2: ["k2"],
  k3: ["k3"],
};

export const ALL_PROTOTYPE_SPEC_KEYS: CabinetSpecKey[] = [
  ...new Set(
    (Object.values(CABINET_SPEC_ORDER) as CabinetSpecKey[][]).flat(),
  ),
];

export function prototypeSpecKeyToPlatformId(key: CabinetSpecKey): string {
  if (key === "m3" || key === "k2" || key === "k3") return key;
  return PROTOTYPE_INDEX_TO_PLATFORM_SERVICE_ID[key] ?? `r-${key}`;
}

export function platformSpecializationToSpecKey(id: string): CabinetSpecKey | null {
  const trimmed = id.trim();
  if (!trimmed) return null;
  if (trimmed === "m3" || trimmed === "k2" || trimmed === "k3") return trimmed;
  const mapped = PLATFORM_SERVICE_ID_TO_SPEC_KEY.get(trimmed);
  if (mapped !== undefined) return mapped;
  const asR = /^r-(\d+)$/i.exec(trimmed);
  if (asR) {
    const n = Number(asR[1]);
    return SPEC_VARIANT_BY_KEY[String(n)] ? (n as CabinetSpecKey) : null;
  }
  if (/^\d+$/.test(trimmed)) {
    const n = Number(trimmed);
    return SPEC_VARIANT_BY_KEY[String(n)] ? (n as CabinetSpecKey) : null;
  }
  return null;
}

export function cabinetVariantIdForSpecKey(key: CabinetSpecKey): CabinetVariantId | null {
  return SPEC_VARIANT_BY_KEY[String(key)] ?? null;
}