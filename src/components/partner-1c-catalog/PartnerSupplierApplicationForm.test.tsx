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

  it("saves card without documents via patch body of card fields only", async () => {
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
      }),
    );
    expect(body).not.toHaveProperty("docReq");
    expect(body).not.toHaveProperty("docProof");
    expect(body).not.toHaveProperty("categories");
    expect(body).not.toHaveProperty("supplierRole");
    expect(body).not.toHaveProperty("supplierConsent");
    expect(body).not.toHaveProperty("submit");
    expect(screen.queryByTestId("pc-sme-card-errors")).toBeNull();
    expect(screen.queryByTestId("pc-sme-errors")).toBeNull();
  });

  it("shows required card field errors near save button", async () => {
    const ui = userEvent.setup();
    const { onSaveCard } = renderForm({
      initial: approvedWithoutDocs({
        supplierDisplayName: "",
        supplierCity: "",
        supplierPhone: "",
      }),
    });

    await ui.click(screen.getByTestId("pc-sme-submit"));

    expect(onSaveCard).not.toHaveBeenCalled();
    const box = screen.getByTestId("pc-sme-card-errors");
    expect(box.textContent).toMatch(/Укажите название поставщика/);
    expect(box.textContent).toMatch(/Укажите город склада/);
    expect(box.textContent).toMatch(/Укажите телефон/);
    expect(box.textContent).not.toMatch(/реквизиты|дистрибуции|согласие/i);
    expect(screen.queryByTestId("pc-sme-errors")).toBeNull();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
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
  });
});
