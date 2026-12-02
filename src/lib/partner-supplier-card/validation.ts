import { SUPPLIER_CARD_LIMITS, SUPPLIER_VAT_CODES, type SupplierVatCode } from "./limits";
import type { FormProblem, SupplierCardFormFields } from "./types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function truncate(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) : value;
}

export function normalizeOptional(value: string, max: number): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return truncate(trimmed, max);
}

export function isValidInn(inn: string): boolean {
  return /^\d{10}$|^\d{12}$/.test(inn.replace(/\s+/g, ""));
}

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email);
}

/** Упрощённая проверка сайта как на бэкенде: нужен хост с точкой. */
export function isValidSite(site: string): boolean {
  const raw = site.trim();
  if (!raw) return true;
  try {
    const withProto = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const u = new URL(withProto);
    return u.hostname.includes(".");
  } catch {
    return false;
  }
}

export function normalizeVat(value: string): SupplierVatCode | "" {
  const raw = value.trim();
  if (!(SUPPLIER_VAT_CODES as readonly string[]).includes(raw)) return "";
  return raw as SupplierVatCode;
}

/** Обязательные поля карточки — как assertSupplierCardReady на сервере. */
export function assertSupplierCardReady(fields: Pick<
  SupplierCardFormFields,
  "supplierDisplayName" | "supplierCity" | "supplierPhone"
>): FormProblem[] {
  const out: FormProblem[] = [];
  if (!fields.supplierDisplayName.trim()) {
    out.push({ field: "supplierDisplayName", message: "Укажите название поставщика для партнёров" });
  }
  if (!fields.supplierCity.trim()) {
    out.push({ field: "supplierCity", message: "Укажите город склада" });
  }
  if (!fields.supplierPhone.trim()) {
    out.push({ field: "supplierPhone", message: "Укажите телефон для партнёров" });
  }
  return out;
}

/** Форматные проверки опциональных полей (ИНН / email / сайт / НДС). */
export function validateSupplierCardFormats(fields: SupplierCardFormFields): FormProblem[] {
  const out: FormProblem[] = [];
  const inn = fields.supplierInn.trim().replace(/\s+/g, "");
  if (inn && !isValidInn(inn)) {
    out.push({ field: "supplierInn", message: "ИНН: 10 или 12 цифр" });
  }
  const email = fields.supplierEmail.trim();
  if (email && !isValidEmail(email)) {
    out.push({ field: "supplierEmail", message: "Укажите корректный email" });
  }
  const site = fields.supplierSite.trim();
  if (site && !isValidSite(site)) {
    out.push({ field: "supplierSite", message: "Укажите сайт в формате example.ru" });
  }
  if (fields.supplierVat && !(SUPPLIER_VAT_CODES as readonly string[]).includes(fields.supplierVat)) {
    out.push({ field: "supplierVat", message: "НДС: укажите with или without" });
  }
  return out;
}

export function validateSupplierCardForm(fields: SupplierCardFormFields): FormProblem[] {
  return [...assertSupplierCardReady(fields), ...validateSupplierCardFormats(fields)];
}

/** Тело PATCH/POST карточки: пустые → null, обрезка по лимитам. */
export function cardFieldsToApiBody(fields: SupplierCardFormFields): Record<string, string | null> {
  const L = SUPPLIER_CARD_LIMITS;
  const innRaw = normalizeOptional(fields.supplierInn, L.supplierInn).replace(/\s+/g, "");
  return {
    supplierDisplayName: normalizeOptional(fields.supplierDisplayName, L.supplierDisplayName) || null,
    supplierAbout: normalizeOptional(fields.supplierAbout, L.supplierAbout) || null,
    supplierLogoUrl: normalizeOptional(fields.supplierLogoUrl, L.supplierLogoUrl) || null,
    supplierCity: normalizeOptional(fields.supplierCity, L.supplierCity) || null,
    supplierAddress: normalizeOptional(fields.supplierAddress, L.supplierAddress) || null,
    supplierHours: normalizeOptional(fields.supplierHours, L.supplierHours) || null,
    supplierContactName: normalizeOptional(fields.supplierContactName, L.supplierContactName) || null,
    supplierPhone: normalizeOptional(fields.supplierPhone, L.supplierPhone) || null,
    supplierEmail: normalizeOptional(fields.supplierEmail, L.supplierEmail) || null,
    supplierSite: normalizeOptional(fields.supplierSite, L.supplierSite) || null,
    supplierLegalName: normalizeOptional(fields.supplierLegalName, L.supplierLegalName) || null,
    supplierInn: innRaw || null,
    supplierVat: normalizeVat(fields.supplierVat) || null,
  };
}
