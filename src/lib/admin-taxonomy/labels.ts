import type { AdminTaxonomyProposalStatus } from "./types";

export type TaxonomyStatusFilter = "PENDING" | "ADDED" | "REJECTED" | "ALL";

export const TAXONOMY_FILTER_OPTIONS: { value: TaxonomyStatusFilter; label: string }[] = [
  { value: "PENDING", label: "На проверке" },
  { value: "ADDED", label: "Добавлены" },
  { value: "REJECTED", label: "Отклонены" },
  { value: "ALL", label: "Все заявки" },
];

export const TAXONOMY_STATUS_LABELS: Record<AdminTaxonomyProposalStatus, string> = {
  pending: "На проверке",
  approved: "Подтверждён",
  renamed: "Название исправлено",
  merged: "Заменён на существующий",
  rejected: "Отклонён",
};

export type TaxonomyStatusPillTone = "warn" | "good" | "blue" | "red";

export const TAXONOMY_STATUS_PILL_TONE: Record<AdminTaxonomyProposalStatus, TaxonomyStatusPillTone> =
  {
    pending: "warn",
    approved: "good",
    renamed: "good",
    merged: "blue",
    rejected: "red",
  };

export function isAddedTaxonomyStatus(status: AdminTaxonomyProposalStatus): boolean {
  return status === "approved" || status === "renamed" || status === "merged";
}