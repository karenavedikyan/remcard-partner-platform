import type { SupplierApplicationStatus } from "./types";

export const SUPPLIER_STATUS_LABELS: Record<SupplierApplicationStatus, string> = {
  PENDING: "На модерации",
  REVISED: "Нужны уточнения",
  APPROVED: "Одобрен",
  REVOKED: "Показ приостановлен",
  REJECTED: "Отклонён",
};

export const SUPPLIER_STATUS_TONE: Record<SupplierApplicationStatus, string> = {
  PENDING: "accent",
  REVISED: "warn",
  APPROVED: "good",
  REVOKED: "",
  REJECTED: "red",
};

export type SupplierStatusFilter = SupplierApplicationStatus | "ALL";

export const SUPPLIER_FILTER_OPTIONS: { id: SupplierStatusFilter; label: string }[] = [
  { id: "ALL", label: "Все заявки" },
  { id: "PENDING", label: SUPPLIER_STATUS_LABELS.PENDING },
  { id: "REVISED", label: SUPPLIER_STATUS_LABELS.REVISED },
  { id: "APPROVED", label: SUPPLIER_STATUS_LABELS.APPROVED },
  { id: "REVOKED", label: SUPPLIER_STATUS_LABELS.REVOKED },
  { id: "REJECTED", label: SUPPLIER_STATUS_LABELS.REJECTED },
];

export function supplierStatusPillLabel(status: SupplierApplicationStatus): string {
  return SUPPLIER_STATUS_LABELS[status];
}