import type { PartnerRegistryItem } from "@/lib/prof-admin-partners-api";
import {
  collaborationVisibilityPresentation,
  formatRegistryCount,
  hasPartnershipCounts,
} from "./partnerCollaborationDisplay";
import { partnerTypeLabel } from "./partnerRegistryDisplay";

/** Europe/Moscow — registration dates in admin partners registry (no browser-local slicing). */
export const PARTNER_REGISTRY_MSK_TIME_ZONE = "Europe/Moscow";

const registeredAtDateFmt = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: PARTNER_REGISTRY_MSK_TIME_ZONE,
});

const registeredAtDateTimeFmt = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: PARTNER_REGISTRY_MSK_TIME_ZONE,
});

/**
 * Registry table / card date: `дд.мм.гггг` in Europe/Moscow.
 * Returns "" when the field is missing or not a valid ISO instant (pre-backend rollout).
 */
export function formatPartnerRegisteredAtDate(
  createdAt: string | null | undefined,
): string {
  if (!createdAt) return "";
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return "";
  return registeredAtDateFmt.format(d);
}

/**
 * Partner detail: date and time in Europe/Moscow.
 * Returns "" when the field is missing or invalid.
 */
export function formatPartnerRegisteredAtDateTime(
  createdAt: string | null | undefined,
): string {
  if (!createdAt) return "";
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return "";
  return registeredAtDateTimeFmt.format(d);
}

/** Initials for prototype-style avatar (first letters of up to two words). */
export function partnerInitials(name: string | null | undefined, fallbackId: string): string {
  const source = (name?.trim() || fallbackId).trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase() || "?";
}

export function registrationPillLabel(row: PartnerRegistryItem): string {
  if (row.lifecycle?.projectArchivedAt) return "В архиве";
  return row.registrationLabel === "ACTIVE" ? "Активный" : "Демо";
}

export function registrationPillTone(
  row: PartnerRegistryItem,
): "good" | "neutral" | "archived" {
  if (row.lifecycle?.projectArchivedAt) return "archived";
  return row.registrationLabel === "ACTIVE" ? "good" : "neutral";
}

/**
 * Compact catalog cell: Виден / Скрыт / Нет данных.
 * Optional catalogVisibility + lifecycle both absent → unknown (never fabricate false/hidden).
 */
export function catalogVisibilityToken(row: PartnerRegistryItem): {
  label: string;
  visible: boolean | null;
} {
  if (row.lifecycle?.projectArchivedAt) return { label: "Скрыт", visible: false };
  if (row.lifecycle?.catalogHiddenAt) return { label: "Скрыт", visible: false };
  if (row.catalogVisibility === "VISIBLE") return { label: "Виден", visible: true };
  if (
    row.catalogVisibility === "HIDDEN" ||
    row.catalogVisibility === "NOT_PUBLISHED" ||
    row.catalogVisibility === "ARCHIVED"
  ) {
    return { label: "Скрыт", visible: false };
  }
  // Missing optional field — honest unknown (do not map via catalogStatusLabel → «Не опубликован»).
  return { label: "Нет данных", visible: null };
}

export function catalogDetailCopy(token: { visible: boolean | null }): string {
  if (token.visible === true) return "Виден посетителям remcard.ru";
  if (token.visible === false) return "Не отображается на сайте";
  return "Нет данных с сервера";
}

export function cooperationVisibilityToken(row: PartnerRegistryItem): {
  label: string;
  visible: boolean | null;
} {
  const p = collaborationVisibilityPresentation(row);
  if (p.kind === "missing") return { label: "Нет данных", visible: null };
  return { label: p.kind === "visible" ? "Виден" : "Скрыт", visible: p.kind === "visible" };
}

export function partnershipTotalLabel(row: PartnerRegistryItem): string {
  if (!hasPartnershipCounts(row)) return "Партнёрств: нет данных";
  return `Партнёрств: ${formatRegistryCount(row.partnershipCounts.total)}`;
}

export function partnerIdentitySubtitle(row: PartnerRegistryItem): string {
  const type = partnerTypeLabel(row);
  const city = row.city?.trim() || "—";
  return `${type} · ${city}`;
}

export function partnerPublicIdLine(row: PartnerRegistryItem): string {
  return row.publicId?.trim() || row.id;
}
