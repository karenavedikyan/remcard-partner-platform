import { SUPPLIER_CARD_LIMITS } from "./limits";
import {
  categoriesForRole,
  labelOf,
  roleLabel,
  supplierRoleRequiresProof,
  SUPPLIER_DELIVERY,
  SUPPLIER_FLAGS,
  SUPPLIER_GEO,
  SUPPLIER_PAYMENT,
} from "./dictionaries";
import type {
  FormProblem,
  PartnerProfileSeed,
  SupplierApplicationFormState,
  SupplierCardFormFields,
  SupplierPartnerPublicCard,
  SupplierProfileWire,
  SupplierRoleCode,
} from "./types";
import {
  assertSupplierCardReady,
  cardFieldsToApiBody,
  normalizeVat,
  validateSupplierCardForm,
  validateSupplierCardFormats,
} from "./validation";

export function blankCardFields(): SupplierCardFormFields {
  return {
    supplierDisplayName: "",
    supplierAbout: "",
    supplierLogoUrl: "",
    supplierCity: "",
    supplierAddress: "",
    supplierHours: "",
    supplierContactName: "",
    supplierPhone: "",
    supplierEmail: "",
    supplierSite: "",
    supplierLegalName: "",
    supplierInn: "",
    supplierVat: "",
  };
}

export function blankApplicationForm(): SupplierApplicationFormState {
  return {
    ...blankCardFields(),
    supplierRole: "",
    supplierFlags: [],
    categories: [],
    supplierBrands: "",
    supplierGeo: "",
    supplierDelivery: [],
    supplierPayment: ["invoice"],
    supplierMinOrder: "",
    supplierSource: "",
    supplierDocReq: false,
    supplierDocProof: false,
    supplierDocPrice: false,
    supplierConsent: false,
  };
}

function str(v: string | null | undefined): string {
  return v?.trim() ?? "";
}

export function cardFieldsFromProfile(profile: SupplierProfileWire | null | undefined): SupplierCardFormFields {
  if (!profile) return blankCardFields();
  return {
    supplierDisplayName: str(profile.supplierDisplayName),
    supplierAbout: str(profile.supplierAbout),
    supplierLogoUrl: str(profile.supplierLogoUrl),
    supplierCity: str(profile.supplierCity),
    supplierAddress: str(profile.supplierAddress),
    supplierHours: str(profile.supplierHours),
    supplierContactName: str(profile.supplierContactName),
    supplierPhone: str(profile.supplierPhone),
    supplierEmail: str(profile.supplierEmail),
    supplierSite: str(profile.supplierSite),
    supplierLegalName: str(profile.supplierLegalName),
    supplierInn: str(profile.supplierInn),
    supplierVat: normalizeVat(str(profile.supplierVat)),
  };
}

export function applicationFormFromProfile(
  profile: SupplierProfileWire | null | undefined,
  selectedCategories?: string[],
): SupplierApplicationFormState {
  const card = cardFieldsFromProfile(profile);
  if (!profile) return { ...blankApplicationForm(), ...card };
  const role = (profile.supplierRole ?? "") as SupplierRoleCode | "";
  return {
    ...card,
    supplierRole: role,
    supplierFlags: profile.supplierFlags ?? [],
    categories: selectedCategories ?? [],
    supplierBrands: str(profile.supplierBrands),
    supplierGeo: str(profile.supplierGeo),
    supplierDelivery: profile.supplierDelivery ?? [],
    supplierPayment: profile.supplierPayment?.length ? profile.supplierPayment : ["invoice"],
    supplierMinOrder: str(profile.supplierMinOrder),
    supplierSource: str(profile.supplierSource),
    supplierDocReq: !!profile.supplierDocReq,
    supplierDocProof: !!profile.supplierDocProof,
    supplierDocPrice: !!profile.supplierDocPrice,
    supplierConsent: !!profile.supplierConsentAt,
  };
}

/** Копирует из профиля партнёра один раз — не меняет сам профиль. */
export function copyCardFromPartnerProfile(
  form: SupplierCardFormFields,
  seed: PartnerProfileSeed,
): SupplierCardFormFields {
  return {
    ...form,
    supplierDisplayName: str(seed.name) || form.supplierDisplayName,
    supplierCity: str(seed.city) || form.supplierCity,
    supplierPhone: str(seed.phone) || form.supplierPhone,
    supplierEmail: str(seed.email) || form.supplierEmail,
    supplierAbout: form.supplierAbout || str(seed.about),
    supplierSite: form.supplierSite || str(seed.website),
  };
}

/**
 * Проверки карточки APPROVED → «Сохранить карточку».
 * Роль обязательна; документы, категории и согласие не входят.
 */
export function cardProblems(
  form: SupplierCardFormFields & { supplierRole?: string },
): FormProblem[] {
  const out: FormProblem[] = [];
  if (!form.supplierRole) {
    out.push({ field: "supplierRole", message: "Выберите, кем вы работаете" });
  }
  out.push(...validateSupplierCardForm(form));
  return out;
}

/**
 * Тело PATCH /card для APPROVED: поля карточки + условия + роль.
 * Категории, согласие и документы не входят.
 */
export function cardOnlyApiBody(
  form: SupplierCardFormFields &
    Pick<
      SupplierApplicationFormState,
      | "supplierRole"
      | "supplierFlags"
      | "supplierGeo"
      | "supplierDelivery"
      | "supplierPayment"
      | "supplierMinOrder"
      | "supplierBrands"
      | "supplierSource"
    > & { supplierDeliveryDays?: string },
): Record<string, unknown> {
  const cut = (v: string, max: number) => {
    const t = v.trim();
    return t ? t.slice(0, max) : null;
  };
  const body: Record<string, unknown> = {
    ...cardFieldsToApiBody(form),
    supplierRole: form.supplierRole || null,
    supplierFlags: form.supplierFlags,
    supplierGeo: form.supplierGeo || null,
    supplierDelivery: form.supplierDelivery,
    supplierPayment: form.supplierPayment,
    supplierMinOrder: cut(form.supplierMinOrder, 120),
    supplierBrands: cut(form.supplierBrands, 500),
    supplierSource: form.supplierSource || null,
  };
  if (form.supplierDeliveryDays !== undefined) {
    body.supplierDeliveryDays = cut(form.supplierDeliveryDays, 120);
  }
  return body;
}

export function applicationProblems(form: SupplierApplicationFormState): FormProblem[] {
  const out: FormProblem[] = [];
  if (!form.supplierRole) out.push({ field: "supplierRole", message: "Выберите, кем вы работаете" });
  if (!form.categories.length) out.push({ field: "categories", message: "Отметьте хотя бы одну категорию" });
  out.push(...assertSupplierCardReady(form));
  out.push(...validateSupplierCardFormats(form));
  if (!form.supplierGeo) out.push({ field: "supplierGeo", message: "Укажите, куда поставляете" });
  if (!form.supplierSource) out.push({ field: "supplierSource", message: "Укажите, откуда берётся ассортимент" });
  if (!form.supplierDocReq) {
    out.push({ field: "docs", message: "Приложите реквизиты организации" });
  }
  if (supplierRoleRequiresProof(form.supplierRole) && !form.supplierDocProof) {
    out.push({
      field: "docs",
      message: "Для этого статуса нужен договор дистрибуции или письмо производителя",
    });
  }
  if (!form.supplierConsent) {
    out.push({ field: "consent", message: "Нужно согласие на показ условий партнёрам" });
  }
  return out;
}

export function applicationToApiBody(
  form: SupplierApplicationFormState,
  opts: { submit: boolean },
): Record<string, unknown> {
  const L = SUPPLIER_CARD_LIMITS;
  const cut = (v: string, max: number) => {
    const t = v.trim();
    return t ? t.slice(0, max) : null;
  };
  return {
    submit: opts.submit,
    categories: form.categories,
    supplierRole: form.supplierRole || null,
    supplierFlags: form.supplierFlags,
    supplierBrands: cut(form.supplierBrands, 500),
    supplierGeo: form.supplierGeo || null,
    supplierDelivery: form.supplierDelivery,
    supplierPayment: form.supplierPayment,
    supplierMinOrder: cut(form.supplierMinOrder, 120),
    supplierSource: form.supplierSource || null,
    supplierConsent: form.supplierConsent,
    docReq: form.supplierDocReq,
    docProof: form.supplierDocProof,
    docPrice: form.supplierDocPrice,
    supplierDisplayName: cut(form.supplierDisplayName, L.supplierDisplayName),
    supplierAbout: cut(form.supplierAbout, L.supplierAbout),
    supplierLogoUrl: cut(form.supplierLogoUrl, L.supplierLogoUrl),
    supplierCity: cut(form.supplierCity, L.supplierCity),
    supplierAddress: cut(form.supplierAddress, L.supplierAddress),
    supplierHours: cut(form.supplierHours, L.supplierHours),
    supplierContactName: cut(form.supplierContactName, L.supplierContactName),
    supplierPhone: cut(form.supplierPhone, L.supplierPhone),
    supplierEmail: cut(form.supplierEmail, L.supplierEmail),
    supplierSite: cut(form.supplierSite, L.supplierSite),
    supplierLegalName: cut(form.supplierLegalName, L.supplierLegalName),
    supplierInn: cut(form.supplierInn.replace(/\s+/g, ""), L.supplierInn),
    supplierVat: normalizeVat(form.supplierVat) || null,
  };
}

export function filterCategoriesForRole(
  categories: string[],
  role: string | null | undefined,
): string[] {
  const ok = new Set(categoriesForRole(role).map((c) => c.id));
  return categories.filter((c) => ok.has(c));
}

/** Предпросмотр «Так вас видят партнёры» — без реквизитов. */
export function partnerPreviewFromForm(
  form: SupplierCardFormFields & {
    supplierRole?: string;
    supplierFlags?: string[];
    categories?: string[];
    supplierMinOrder?: string;
    supplierPayment?: string[];
    supplierGeo?: string;
    supplierDelivery?: string[];
  },
  opts?: { verified?: boolean; categoryLabels?: string[] },
): {
  card: SupplierPartnerPublicCard;
  roleLabel: string;
  flags: string[];
  categories: string[];
  facts: { key: string; value: string }[];
  verified: boolean;
} {
  const name = form.supplierDisplayName.trim() || "Название поставщика";
  const city = form.supplierCity.trim() || null;
  const contacts = [form.supplierPhone, form.supplierHours].filter((x) => x.trim()).join(" · ");
  const facts: { key: string; value: string }[] = [];
  if (contacts) facts.push({ key: "Контакты", value: contacts });
  if (form.supplierMinOrder != null) {
    facts.push({ key: "Минимальный заказ", value: form.supplierMinOrder.trim() || "не ограничен" });
  }
  if (form.supplierPayment) {
    facts.push({
      key: "Оплата",
      value: form.supplierPayment.map((p) => labelOf(SUPPLIER_PAYMENT, p)).join(", ") || "по счёту",
    });
  }
  if (form.supplierGeo) {
    const deliv = (form.supplierDelivery ?? [])
      .map((d) => labelOf(SUPPLIER_DELIVERY, d).toLowerCase())
      .join(", ");
    facts.push({
      key: "География",
      value: `${labelOf(SUPPLIER_GEO, form.supplierGeo || "city")}${deliv ? ` · ${deliv}` : ""}`,
    });
  }
  return {
    card: {
      name,
      description: form.supplierAbout.trim() || null,
      logoUrl: form.supplierLogoUrl.trim() || null,
      city,
      address: form.supplierAddress.trim() || null,
      hours: form.supplierHours.trim() || null,
      contactName: form.supplierContactName.trim() || null,
      phone: form.supplierPhone.trim() || null,
      email: form.supplierEmail.trim() || null,
      site: form.supplierSite.trim() || null,
    },
    roleLabel: form.supplierRole ? roleLabel(form.supplierRole) : "Поставщик",
    flags: (form.supplierFlags ?? []).map((f) => labelOf(SUPPLIER_FLAGS, f)),
    categories: opts?.categoryLabels ?? form.categories ?? [],
    facts,
    verified: !!opts?.verified,
  };
}

/** Партнёрский DTO без реквизитов — для тестов и отображения. */
export function toPartnerPublicCard(input: {
  name: string;
  description?: string | null;
  logoUrl?: string | null;
  city?: string | null;
  address?: string | null;
  hours?: string | null;
  contactName?: string | null;
  phone?: string | null;
  email?: string | null;
  site?: string | null;
  /** Не должны попасть в публичный вид */
  supplierLegalName?: string | null;
  supplierInn?: string | null;
  supplierVat?: string | null;
  organizationName?: string | null;
}): SupplierPartnerPublicCard {
  return {
    name: input.name,
    description: input.description ?? null,
    logoUrl: input.logoUrl ?? null,
    city: input.city ?? null,
    address: input.address ?? null,
    hours: input.hours ?? null,
    contactName: input.contactName ?? null,
    phone: input.phone ?? null,
    email: input.email ?? null,
    site: input.site ?? null,
  };
}

export function partnerPublicHasNoRequisites(card: Record<string, unknown>): boolean {
  const forbidden = [
    "supplierLegalName",
    "supplierInn",
    "supplierVat",
    "legalName",
    "inn",
    "vat",
    "organizationName",
    "organizationLegalName",
  ];
  return forbidden.every((k) => !(k in card) || card[k] == null || card[k] === "");
}
