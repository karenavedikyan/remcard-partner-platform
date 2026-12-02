import type {
  SupplierApplicationFormState,
  SupplierProfileWire,
  SupplierStatusWireResponse,
} from "./types";
import { blankApplicationForm, cardFieldsFromProfile } from "./form";

let fixtureProfile: SupplierProfileWire | null = {
  organizationId: "org-optovik",
  status: "APPROVED",
  statusLabel: "Одобрен",
  isBootstrapSupplier: false,
  supplierDisplayName: "Тандор",
  supplierAbout:
    "Межкомнатные двери и фурнитура со склада в Краснодаре. Дилерские цены, отгрузка в день оплаты.",
  supplierLogoUrl: null,
  supplierCity: "Краснодар",
  supplierAddress: "ул. Северная, 12, склад 3",
  supplierHours: "Пн–Пт 9:00–18:00",
  supplierContactName: "Отдел продаж",
  supplierPhone: "+7 861 000-00-00",
  supplierEmail: "opt@example.ru",
  supplierSite: "https://tandoor.example.ru",
  supplierLegalName: "ООО «Тандор Опт»",
  supplierInn: "2300000000",
  supplierVat: "with",
  supplierRole: "regional",
  supplierRoleLabel: "Региональный дистрибьютор",
  supplierFlags: ["stock", "delivery"],
  supplierBrands: "Tandoor, Профильдорс",
  supplierGeo: "south",
  supplierDelivery: ["pickup", "city", "tk"],
  supplierPayment: ["invoice", "defer"],
  supplierMinOrder: "от 5 000 ₽",
  supplierSource: "1c",
  supplierConsentAt: "2026-09-12T08:00:00Z",
  supplierDocReq: true,
  supplierDocProof: false,
  supplierDocPrice: true,
};

const fixtureCategories = [
  { category: "doors", categoryLabel: "Двери", approved: true },
  { category: "handles", categoryLabel: "Фурнитура и замки", approved: true },
];

export function resetSupplierCardFixtures(status: SupplierProfileWire["status"] | "none" = "APPROVED") {
  if (status === "none") {
    fixtureProfile = null;
    return;
  }
  if (!fixtureProfile) {
    fixtureProfile = {
      organizationId: "org-optovik",
      status: "DRAFT",
      supplierDisplayName: null,
      supplierCity: null,
      supplierPhone: null,
    };
  }
  fixtureProfile = { ...fixtureProfile, status, statusLabel: status };
}

export function fixtureSupplierStatus(): SupplierStatusWireResponse {
  return {
    profile: fixtureProfile ? { ...fixtureProfile } : null,
    categories: fixtureProfile?.status === "APPROVED" || fixtureProfile?.status === "REVOKED"
      ? [...fixtureCategories]
      : fixtureProfile
        ? fixtureCategories.map((c) => ({ ...c, approved: false }))
        : [],
    thresholds: {},
  };
}

export function fixtureSubmitApplication(body: Record<string, unknown>): {
  profile: SupplierProfileWire;
} {
  const submit = body.submit !== false;
  fixtureProfile = {
    ...(fixtureProfile ?? {
      organizationId: "org-optovik",
      status: "DRAFT",
      isBootstrapSupplier: false,
    }),
    status: submit ? "PENDING" : "DRAFT",
    statusLabel: submit ? "На модерации" : "Черновик",
    supplierDisplayName: (body.supplierDisplayName as string | null) ?? fixtureProfile?.supplierDisplayName ?? null,
    supplierAbout: (body.supplierAbout as string | null) ?? fixtureProfile?.supplierAbout ?? null,
    supplierLogoUrl: (body.supplierLogoUrl as string | null) ?? fixtureProfile?.supplierLogoUrl ?? null,
    supplierCity: (body.supplierCity as string | null) ?? fixtureProfile?.supplierCity ?? null,
    supplierAddress: (body.supplierAddress as string | null) ?? fixtureProfile?.supplierAddress ?? null,
    supplierHours: (body.supplierHours as string | null) ?? fixtureProfile?.supplierHours ?? null,
    supplierContactName:
      (body.supplierContactName as string | null) ?? fixtureProfile?.supplierContactName ?? null,
    supplierPhone: (body.supplierPhone as string | null) ?? fixtureProfile?.supplierPhone ?? null,
    supplierEmail: (body.supplierEmail as string | null) ?? fixtureProfile?.supplierEmail ?? null,
    supplierSite: (body.supplierSite as string | null) ?? fixtureProfile?.supplierSite ?? null,
    supplierLegalName:
      (body.supplierLegalName as string | null) ?? fixtureProfile?.supplierLegalName ?? null,
    supplierInn: (body.supplierInn as string | null) ?? fixtureProfile?.supplierInn ?? null,
    supplierVat: (body.supplierVat as string | null) ?? fixtureProfile?.supplierVat ?? null,
    supplierRole: (body.supplierRole as string | null) ?? fixtureProfile?.supplierRole ?? null,
    supplierFlags: (body.supplierFlags as string[]) ?? fixtureProfile?.supplierFlags ?? [],
    supplierBrands: (body.supplierBrands as string | null) ?? fixtureProfile?.supplierBrands ?? null,
    supplierGeo: (body.supplierGeo as string | null) ?? fixtureProfile?.supplierGeo ?? null,
    supplierDelivery: (body.supplierDelivery as string[]) ?? fixtureProfile?.supplierDelivery ?? [],
    supplierPayment: (body.supplierPayment as string[]) ?? fixtureProfile?.supplierPayment ?? [],
    supplierMinOrder: (body.supplierMinOrder as string | null) ?? fixtureProfile?.supplierMinOrder ?? null,
    supplierSource: (body.supplierSource as string | null) ?? fixtureProfile?.supplierSource ?? null,
    supplierDocReq: Boolean(body.docReq ?? fixtureProfile?.supplierDocReq),
    supplierDocProof: Boolean(body.docProof ?? fixtureProfile?.supplierDocProof),
    supplierDocPrice: Boolean(body.docPrice ?? fixtureProfile?.supplierDocPrice),
    supplierConsentAt: body.supplierConsent ? new Date().toISOString() : fixtureProfile?.supplierConsentAt ?? null,
  };
  return { profile: { ...fixtureProfile } };
}

export function fixturePatchSupplierCard(body: Record<string, unknown>): {
  profile: SupplierProfileWire;
} {
  if (!fixtureProfile || fixtureProfile.status !== "APPROVED") {
    throw new Error("INVALID_STATUS");
  }
  fixtureProfile = {
    ...fixtureProfile,
    ...(body.supplierDisplayName !== undefined
      ? { supplierDisplayName: body.supplierDisplayName as string | null }
      : {}),
    ...(body.supplierAbout !== undefined ? { supplierAbout: body.supplierAbout as string | null } : {}),
    ...(body.supplierLogoUrl !== undefined
      ? { supplierLogoUrl: body.supplierLogoUrl as string | null }
      : {}),
    ...(body.supplierCity !== undefined ? { supplierCity: body.supplierCity as string | null } : {}),
    ...(body.supplierAddress !== undefined
      ? { supplierAddress: body.supplierAddress as string | null }
      : {}),
    ...(body.supplierHours !== undefined ? { supplierHours: body.supplierHours as string | null } : {}),
    ...(body.supplierContactName !== undefined
      ? { supplierContactName: body.supplierContactName as string | null }
      : {}),
    ...(body.supplierPhone !== undefined ? { supplierPhone: body.supplierPhone as string | null } : {}),
    ...(body.supplierEmail !== undefined ? { supplierEmail: body.supplierEmail as string | null } : {}),
    ...(body.supplierSite !== undefined ? { supplierSite: body.supplierSite as string | null } : {}),
    ...(body.supplierLegalName !== undefined
      ? { supplierLegalName: body.supplierLegalName as string | null }
      : {}),
    ...(body.supplierInn !== undefined ? { supplierInn: body.supplierInn as string | null } : {}),
    ...(body.supplierVat !== undefined ? { supplierVat: body.supplierVat as string | null } : {}),
    ...(body.supplierFlags !== undefined ? { supplierFlags: body.supplierFlags as string[] } : {}),
    ...(body.supplierGeo !== undefined ? { supplierGeo: body.supplierGeo as string | null } : {}),
    ...(body.supplierDelivery !== undefined
      ? { supplierDelivery: body.supplierDelivery as string[] }
      : {}),
    ...(body.supplierPayment !== undefined
      ? { supplierPayment: body.supplierPayment as string[] }
      : {}),
    ...(body.supplierMinOrder !== undefined
      ? { supplierMinOrder: body.supplierMinOrder as string | null }
      : {}),
    ...(body.supplierDeliveryDays !== undefined
      ? { supplierDeliveryDays: body.supplierDeliveryDays as string | null }
      : {}),
    ...(body.supplierBrands !== undefined
      ? { supplierBrands: body.supplierBrands as string | null }
      : {}),
    ...(body.supplierSource !== undefined
      ? { supplierSource: body.supplierSource as string | null }
      : {}),
  };
  return { profile: { ...fixtureProfile } };
}

export function fixtureExampleApplicationForm(): SupplierApplicationFormState {
  const base = blankApplicationForm();
  return {
    ...base,
    ...cardFieldsFromProfile(fixtureProfile),
    supplierRole: "regional",
    supplierFlags: ["stock", "delivery"],
    categories: ["doors", "handles"],
    supplierBrands: "Tandoor, Профильдорс",
    supplierGeo: "south",
    supplierDelivery: ["pickup", "city", "tk"],
    supplierPayment: ["invoice", "defer"],
    supplierMinOrder: "от 5 000 ₽",
    supplierSource: "1c",
    supplierDocReq: true,
    supplierDocProof: false,
    supplierDocPrice: true,
    supplierConsent: false,
  };
}
