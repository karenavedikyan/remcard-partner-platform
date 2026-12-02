/**
 * @vitest-environment jsdom
 */
import { type ComponentProps } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fixtureExampleApplicationForm } from "@/lib/partner-supplier-card/fixtures";
import type { SupplierApplicationFormState } from "@/lib/partner-supplier-card/types";
import { PartnerSupplierApplicationForm } from "./PartnerSupplierApplicationForm";

const seed = {
  name: "Оптовик",
  city: "Краснодар",
  phone: "+7 861 000-00-00",
  email: "info@example.ru",
};

function approvedWithoutDocs(
  overrides: Partial<SupplierApplicationFormState> = {},
): SupplierApplicationFormState {
  return {
    ...fixtureExampleApplicationForm(),
    supplierConsent: false,
    supplierDocReq: false,
    supplierDocProof: false,
    supplierDocPrice: false,
    ...overrides,
  };
}

function renderForm(props: Partial<ComponentProps<typeof PartnerSupplierApplicationForm>> = {}) {
  const onSaveCard = props.onSaveCard ?? vi.fn(async () => undefined);
  const onSubmit = props.onSubmit ?? vi.fn(async () => undefined);
  const onSaveDraft = props.onSaveDraft ?? vi.fn(async () => undefined);
  const onCancel = props.onCancel ?? vi.fn();
  render(
    <PartnerSupplierApplicationForm
      initial={props.initial ?? approvedWithoutDocs()}
      status={props.status ?? "APPROVED"}
      profileSeed={seed}
      saving={props.saving}
      error={props.error}
      saveSuccess={props.saveSuccess}
      onCancel={onCancel}
      onSaveDraft={onSaveDraft}
      onSubmit={onSubmit}
      onSaveCard={props.status === "DRAFT" || props.status === "PENDING" ? undefined : onSaveCard}
    />,
  );
  return { onSaveCard, onSubmit, onSaveDraft, onCancel };
}

describe("PartnerSupplierApplicationForm APPROVED card save", () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("saves card, conditions and role without categories/docs/consent", async () => {
    const ui = userEvent.setup();
    const { onSaveCard, onSubmit } = renderForm();

    await ui.click(screen.getByTestId("pc-sme-submit"));

    await waitFor(() => expect(onSaveCard).toHaveBeenCalledTimes(1));
    expect(onSubmit).not.toHaveBeenCalled();
    const body = (onSaveCard as ReturnType<typeof vi.fn>).mock.calls[0][0] as Record<string, unknown>;
    expect(body).toEqual(
      expect.objectContaining({
        supplierDisplayName: "Тандор",
        supplierCity: "Краснодар",
        supplierPhone: "+7 861 000-00-00",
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
    expect(body).not.toHaveProperty("docReq");
    expect(body).not.toHaveProperty("docProof");
    expect(body).not.toHaveProperty("categories");
    expect(body).not.toHaveProperty("supplierConsent");
    expect(body).not.toHaveProperty("submit");
    expect(screen.queryByTestId("pc-sme-card-errors")).toBeNull();
    expect(screen.queryByTestId("pc-sme-errors")).toBeNull();
  });

  it("allows role radios, keeps categories read-only, hides docs/consent", async () => {
    const ui = userEvent.setup();
    renderForm();

    const maker = screen.getByRole("radio", { name: /Производитель/i }) as HTMLInputElement;
    const regional = screen.getByRole("radio", { name: /Региональный дистрибьютор/i }) as HTMLInputElement;
    expect(regional.checked).toBe(true);
    expect(maker.checked).toBe(false);

    await ui.click(maker);
    expect(maker.checked).toBe(true);
    // Смена роли не сбрасывает категории APPROVED
    expect(screen.getByTestId("pc-sme-categories-readonly").textContent).toMatch(/Двери/);
    expect(screen.getByTestId("pc-sme-moderation-hint")).toHaveTextContent(
      "Роль меняется сразу. Категории — через модерацию RemCard",
    );
    expect(screen.getByTestId("pc-sme-moderation-hint-cats")).toHaveTextContent(
      "Категории меняются через модерацию RemCard",
    );
    expect(screen.queryByTestId("pc-sme-role-readonly")).toBeNull();
    expect(screen.queryByTestId("pc-sme-sec-docs")).toBeNull();
    expect(screen.queryByTestId("pc-sme-sec-consent")).toBeNull();
    expect(screen.queryByTestId("pc-sme-doc-req")).toBeNull();
    // Условия остаются редактируемыми
    expect(screen.getByDisplayValue("от 5 000 ₽")).toBeTruthy();
    expect(screen.getByLabelText(/Есть склад/i)).toBeTruthy();
  });

  it("shows required card field errors near save button", async () => {
    const ui = userEvent.setup();
    const { onSaveCard } = renderForm({
      initial: approvedWithoutDocs({
        supplierDisplayName: "",
        supplierCity: "",
        supplierPhone: "",
        supplierRole: "",
      }),
    });

    await ui.click(screen.getByTestId("pc-sme-submit"));

    expect(onSaveCard).not.toHaveBeenCalled();
    const box = screen.getByTestId("pc-sme-card-errors");
    expect(box.textContent).toMatch(/Выберите, кем вы работаете/);
    expect(box.textContent).toMatch(/Укажите название поставщика/);
    expect(box.textContent).toMatch(/Укажите город склада/);
    expect(box.textContent).toMatch(/Укажите телефон/);
    expect(box.textContent).not.toMatch(/реквизиты|дистрибуции|согласие/i);
    expect(screen.queryByTestId("pc-sme-errors")).toBeNull();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it("saves changed role without filtering categories", async () => {
    const ui = userEvent.setup();
    const { onSaveCard } = renderForm({
      initial: approvedWithoutDocs({ categories: ["doors", "plumbing"] }),
    });

    await ui.click(screen.getByRole("radio", { name: /Производитель/i }));
    await ui.click(screen.getByTestId("pc-sme-submit"));

    await waitFor(() => expect(onSaveCard).toHaveBeenCalledTimes(1));
    const body = (onSaveCard as ReturnType<typeof vi.fn>).mock.calls[0][0] as Record<string, unknown>;
    expect(body.supplierRole).toBe("maker");
    expect(body).not.toHaveProperty("categories");
    expect(screen.getByTestId("pc-sme-categories-readonly").textContent).toMatch(/Двери/);
  });

  it("shows server error and success near save button", () => {
    const { rerender } = render(
      <PartnerSupplierApplicationForm
        initial={approvedWithoutDocs()}
        status="APPROVED"
        profileSeed={seed}
        error="Такое торговое название уже занято"
        onCancel={() => undefined}
        onSaveDraft={async () => undefined}
        onSubmit={async () => undefined}
        onSaveCard={async () => undefined}
      />,
    );
    expect(screen.getByTestId("pc-sme-save-error")).toHaveTextContent("уже занято");

    rerender(
      <PartnerSupplierApplicationForm
        initial={approvedWithoutDocs()}
        status="APPROVED"
        profileSeed={seed}
        saveSuccess
        onCancel={() => undefined}
        onSaveDraft={async () => undefined}
        onSubmit={async () => undefined}
        onSaveCard={async () => undefined}
      />,
    );
    expect(screen.getByTestId("pc-sme-save-ok")).toHaveTextContent("Карточка сохранена");
  });
});

describe("PartnerSupplierApplicationForm non-APPROVED", () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("still validates full application including documents", async () => {
    const ui = userEvent.setup();
    const { onSubmit, onSaveCard } = renderForm({
      status: "DRAFT",
      initial: {
        ...fixtureExampleApplicationForm(),
        supplierRole: "official",
        supplierConsent: true,
        supplierDocReq: false,
        supplierDocProof: false,
      },
    });

    await ui.click(screen.getByTestId("pc-sme-submit"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(onSaveCard).not.toHaveBeenCalled();
    const box = screen.getByTestId("pc-sme-errors");
    expect(box.textContent).toMatch(/реквизиты организации/i);
    expect(box.textContent).toMatch(/дистрибуции|письмо производителя/i);
    expect(screen.queryByTestId("pc-sme-card-errors")).toBeNull();
    expect(screen.getByTestId("pc-sme-submit")).toHaveTextContent("Отправить на модерацию");
    expect(screen.getByTestId("pc-sme-sec-docs")).toBeTruthy();
    expect(screen.getByTestId("pc-sme-sec-consent")).toBeTruthy();
    expect(screen.getByRole("radio", { name: /Производитель/i })).toBeTruthy();
  });
});
