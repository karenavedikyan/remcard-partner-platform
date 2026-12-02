import { describe, expect, it } from "vitest";
import {
  applicationProblems,
  blankApplicationForm,
  cardOnlyApiBody,
  cardProblems,
  copyCardFromPartnerProfile,
  partnerPreviewFromForm,
  partnerPublicHasNoRequisites,
  toPartnerPublicCard,
} from "./form";
import {
  assertSupplierCardReady,
  isValidInn,
  validateSupplierCardForm,
  validateSupplierCardFormats,
} from "./validation";
import { fixtureExampleApplicationForm } from "./fixtures";

describe("supplier card validation", () => {
  it("requires name, city, phone", () => {
    expect(assertSupplierCardReady({ supplierDisplayName: "", supplierCity: "", supplierPhone: "" })).toEqual([
      { field: "supplierDisplayName", message: "Укажите название поставщика для партнёров" },
      { field: "supplierCity", message: "Укажите город склада" },
      { field: "supplierPhone", message: "Укажите телефон для партнёров" },
    ]);
    expect(
      assertSupplierCardReady({
        supplierDisplayName: "Тандор",
        supplierCity: "Краснодар",
        supplierPhone: "+7 861",
      }),
    ).toEqual([]);
  });

  it("validates INN 10/12 digits, email and site", () => {
    expect(isValidInn("2300000000")).toBe(true);
    expect(isValidInn("230000000012")).toBe(true);
    expect(isValidInn("123")).toBe(false);
    const bad = validateSupplierCardFormats({
      supplierDisplayName: "A",
      supplierAbout: "",
      supplierLogoUrl: "",
      supplierCity: "B",
      supplierAddress: "",
      supplierHours: "",
      supplierContactName: "",
      supplierPhone: "1",
      supplierEmail: "not-email",
      supplierSite: "nospace",
      supplierLegalName: "",
      supplierInn: "123",
      supplierVat: "",
    });
    expect(bad.map((p) => p.field).sort()).toEqual(["supplierEmail", "supplierInn", "supplierSite"]);
  });

  it("accepts with/without VAT and valid formats", () => {
    expect(
      validateSupplierCardForm({
        supplierDisplayName: "Тандор",
        supplierAbout: "x".repeat(50),
        supplierLogoUrl: "",
        supplierCity: "Краснодар",
        supplierAddress: "ул. Северная",
        supplierHours: "9–18",
        supplierContactName: "Отдел",
        supplierPhone: "+7 861 000-00-00",
        supplierEmail: "opt@example.ru",
        supplierSite: "tandoor.example.ru",
        supplierLegalName: "ООО «Тандор»",
        supplierInn: "2300000000",
        supplierVat: "with",
      }),
    ).toEqual([]);
  });
});

describe("application problems include card requirements", () => {
  it("lists card gaps with other application problems", () => {
    const problems = applicationProblems(blankApplicationForm());
    expect(problems.some((p) => p.field === "supplierDisplayName")).toBe(true);
    expect(problems.some((p) => p.field === "supplierCity")).toBe(true);
    expect(problems.some((p) => p.field === "supplierPhone")).toBe(true);
    expect(problems.some((p) => p.field === "supplierRole")).toBe(true);
  });

  it("passes for filled example without consent until checked", () => {
    const form = fixtureExampleApplicationForm();
    expect(applicationProblems(form).some((p) => p.field === "consent")).toBe(true);
    form.supplierConsent = true;
    expect(applicationProblems(form)).toEqual([]);
  });
});

describe("cardProblems for APPROVED card save", () => {
  it("requires role, name, city, phone and ignores docs/categories/consent", () => {
    const form = {
      ...blankApplicationForm(),
      supplierDocReq: false,
      supplierDocProof: false,
      supplierConsent: false,
      supplierRole: "" as const,
      categories: [],
    };
    const problems = cardProblems(form);
    expect(problems.map((p) => p.field).sort()).toEqual([
      "supplierCity",
      "supplierDisplayName",
      "supplierPhone",
      "supplierRole",
    ]);
    expect(problems.find((p) => p.field === "supplierRole")?.message).toBe("Выберите, кем вы работаете");
    expect(problems.some((p) => p.field === "docs" || p.field === "consent" || p.field === "categories")).toBe(
      false,
    );
  });

  it("accepts filled card without documents", () => {
    const form = fixtureExampleApplicationForm();
    form.supplierDocReq = false;
    form.supplierDocProof = false;
    form.supplierConsent = false;
    expect(cardProblems(form)).toEqual([]);
    const body = cardOnlyApiBody(form);
    expect(body).not.toHaveProperty("docReq");
    expect(body).not.toHaveProperty("categories");
    expect(body).not.toHaveProperty("supplierConsent");
    expect(body.supplierRole).toBe("regional");
    expect(body.supplierDisplayName).toBeTruthy();
  });

  it("includes conditions and role, excludes categories/docs/consent", () => {
    const form = fixtureExampleApplicationForm();
    const body = cardOnlyApiBody(form);
    expect(body).toEqual(
      expect.objectContaining({
        supplierDisplayName: "Тандор",
        supplierRole: "regional",
        supplierFlags: ["stock", "delivery"],
        supplierGeo: "south",
        supplierDelivery: ["pickup", "city", "tk"],
        supplierPayment: ["invoice", "defer"],
        supplierMinOrder: "от 5 000 ₽",
        supplierBrands: "Tandoor, Профильдорс",
        supplierSource: "1c",
      }),
    );
    expect(body).not.toHaveProperty("categories");
    expect(body).not.toHaveProperty("supplierConsent");
    expect(body).not.toHaveProperty("docReq");
    expect(body).not.toHaveProperty("docProof");
    expect(body).not.toHaveProperty("docPrice");
    expect(body).not.toHaveProperty("submit");
  });
});

describe("partner public card hides requisites", () => {
  it("toPartnerPublicCard drops legal/inn/vat/org name", () => {
    const card = toPartnerPublicCard({
      name: "Тандор",
      description: "Двери",
      city: "Краснодар",
      phone: "+7",
      address: "склад",
      hours: "9–18",
      contactName: "Отдел",
      email: "a@b.ru",
      site: "https://tandoor.example.ru",
      supplierLegalName: "ООО Секрет",
      supplierInn: "2300000000",
      supplierVat: "with",
      organizationName: "Оптовик",
    });
    expect(card).toEqual({
      name: "Тандор",
      description: "Двери",
      logoUrl: null,
      city: "Краснодар",
      address: "склад",
      hours: "9–18",
      contactName: "Отдел",
      phone: "+7",
      email: "a@b.ru",
      site: "https://tandoor.example.ru",
    });
    expect(partnerPublicHasNoRequisites(card as unknown as Record<string, unknown>)).toBe(true);
    expect(
      partnerPublicHasNoRequisites({
        ...card,
        supplierInn: "2300000000",
      } as unknown as Record<string, unknown>),
    ).toBe(false);
  });

  it("preview omits requisites from partner-facing facts", () => {
    const preview = partnerPreviewFromForm({
      supplierDisplayName: "Тандор",
      supplierAbout: "Описание",
      supplierLogoUrl: "",
      supplierCity: "Краснодар",
      supplierAddress: "ул. Северная",
      supplierHours: "Пн–Пт",
      supplierContactName: "Отдел",
      supplierPhone: "+7 861",
      supplierEmail: "opt@example.ru",
      supplierSite: "tandoor.example.ru",
      supplierLegalName: "ООО Секрет",
      supplierInn: "2300000000",
      supplierVat: "with",
      supplierRole: "regional",
      supplierFlags: ["stock"],
      categories: ["doors"],
      supplierMinOrder: "от 5 000",
      supplierPayment: ["invoice"],
      supplierGeo: "south",
      supplierDelivery: ["pickup"],
    });
    const blob = JSON.stringify(preview);
    expect(blob).not.toContain("ООО Секрет");
    expect(blob).not.toContain("2300000000");
    expect(blob).not.toMatch(/"vat"/i);
    expect(preview.card.name).toBe("Тандор");
    expect(preview.card.phone).toBe("+7 861");
  });
});

describe("copy from partner profile", () => {
  it("fills card fields once without wiping about if set", () => {
    const next = copyCardFromPartnerProfile(
      {
        ...blankApplicationForm(),
        supplierAbout: "Своё описание",
      },
      {
        name: "Оптовик",
        city: "Краснодар",
        phone: "+7 900",
        email: "info@example.ru",
        about: "Из профиля",
        website: "opt.example.ru",
      },
    );
    expect(next.supplierDisplayName).toBe("Оптовик");
    expect(next.supplierCity).toBe("Краснодар");
    expect(next.supplierPhone).toBe("+7 900");
    expect(next.supplierAbout).toBe("Своё описание");
    expect(next.supplierSite).toBe("opt.example.ru");
  });
});
