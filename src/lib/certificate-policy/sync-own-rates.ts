import {
  DEFAULT_OWN_DIRECTION_POOL_PERCENT,
  isOwnDirectionCategoryId,
  isOwnDirectionPending,
  ownDirectionCategoryId,
} from "@/lib/own-directions";
import type { OwnDirection } from "@/lib/types";
import type { CertificatePolicyCategoryRate, CertificatePolicyTerms } from "./types";

export type OwnRateRow = {
  category: string;
  label: string;
  pending: boolean;
};

export function ownRateRowsFromDirections(ownDirections: OwnDirection[]): OwnRateRow[] {
  return ownDirections
    .filter((d) => d.name.trim().length >= 2 && ownDirectionCategoryId(d))
    .map((d) => ({
      category: ownDirectionCategoryId(d),
      label: d.name,
      pending: isOwnDirectionPending(d.status),
    }));
}

/**
 * Mirror proto `syncOwnRates`: rows follow profile directions; own variants get 10% default.
 */
export function syncOwnRates(
  current: CertificatePolicyCategoryRate[],
  ownRows: OwnRateRow[],
): CertificatePolicyCategoryRate[] {
  if (!ownRows.length) {
    return current.filter((r) => !isOwnDirectionCategoryId(r.category));
  }
  const ownIds = new Set(ownRows.map((x) => x.category));
  const next = current.filter(
    (r) => !isOwnDirectionCategoryId(r.category) || ownIds.has(r.category),
  );
  for (const row of ownRows) {
    let existing = next.find((r) => r.category === row.category);
    if (!existing) {
      existing = {
        category: row.category,
        categoryLabel: row.label,
        poolPercent: DEFAULT_OWN_DIRECTION_POOL_PERCENT,
      };
      next.push(existing);
    }
    existing.categoryLabel = row.label;
  }
  return next;
}

export function syncOwnRatesIntoTerms(
  terms: CertificatePolicyTerms,
  ownDirections: OwnDirection[],
): CertificatePolicyTerms {
  const rows = ownRateRowsFromDirections(ownDirections);
  if (!rows.length) return terms;
  return {
    ...terms,
    categoryRates: syncOwnRates(terms.categoryRates, rows),
  };
}