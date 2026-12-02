/**
 * @vitest-environment jsdom
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fixtureSupplierStatus,
  resetSupplierCardFixtures,
} from "@/lib/partner-supplier-card/fixtures";
import { PartnerSupplierMe } from "./PartnerSupplierMe";

vi.mock("@/lib/api-client", () => ({
  RemcardApiError: class RemcardApiError extends Error {
    status: number;
    body: unknown;
    constructor(message: string, status = 400, body: unknown = null) {
      super(message);
      this.status = status;
      this.body = body;
    }
  },
  remcardFetch: vi.fn(),
}));

const { remcardFetch } = await import("@/lib/api-client");

describe("PartnerSupplierMe APPROVED conditions save", () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    window.scrollTo = vi.fn() as typeof window.scrollTo;
    resetSupplierCardFixtures("APPROVED");
    vi.mocked(remcardFetch).mockReset();
    vi.mocked(remcardFetch).mockImplementation(async (path: string) => {
      if (path === "/api/pro/profile") {
        return {
          organization: {
            name: "Оптовик",
            publicCatalogCity: "Краснодар",
            publicPhone: "+7 861 000-00-00",
            publicEmail: "info@example.ru",
          },
        };
      }
      throw new Error(`Unexpected remcardFetch ${path}`);
    });
  });

  it("saves conditions, remounts from GET status, and keeps values on reopen", async () => {
    const ui = userEvent.setup();
    render(<PartnerSupplierMe />);

    await waitFor(() => expect(screen.getByTestId("pc-me-edit")).toBeTruthy());
    await ui.click(screen.getByTestId("pc-me-edit"));

    const min = screen.getByTestId("pc-sme-min") as HTMLInputElement;
    expect(min.value).toBe("от 5 000 ₽");
    expect((screen.getByTestId("pc-sme-brands") as HTMLInputElement).value).toBe(
      "Tandoor, Профильдорс",
    );

    const stock = screen.getByRole("checkbox", { name: /Есть склад/i }) as HTMLInputElement;
    expect(stock.checked).toBe(true);
    await ui.click(stock);
    expect(stock.checked).toBe(false);

    await ui.clear(min);
    await ui.type(min, "от 10 000 ₽");

    const geoRu = screen.getByRole("radio", { name: /Вся Россия/i });
    await ui.click(geoRu);

    await ui.click(screen.getByTestId("pc-sme-submit"));

    await waitFor(() => expect(screen.getByTestId("pc-sme-save-ok")).toHaveTextContent("Карточка сохранена"));

    const status = fixtureSupplierStatus();
    expect(status.profile?.supplierFlags).toEqual(["delivery"]);
    expect(status.profile?.supplierMinOrder).toBe("от 10 000 ₽");
    expect(status.profile?.supplierGeo).toBe("ru");

    // После save форма пересобрана из свежего GET status
    await waitFor(() => {
      expect((screen.getByTestId("pc-sme-min") as HTMLInputElement).value).toBe("от 10 000 ₽");
    });
    expect((screen.getByRole("checkbox", { name: /Есть склад/i }) as HTMLInputElement).checked).toBe(
      false,
    );
    expect((screen.getByRole("radio", { name: /Вся Россия/i }) as HTMLInputElement).checked).toBe(
      true,
    );
    expect(
      (screen.getByRole("radio", { name: /Региональный дистрибьютор/i }) as HTMLInputElement).checked,
    ).toBe(true);

    await ui.click(screen.getByTestId("pc-sme-back"));
    await waitFor(() => expect(screen.getByTestId("pc-me-edit")).toBeTruthy());
    await ui.click(screen.getByTestId("pc-me-edit"));

    const page = screen.getByTestId("pc-me-page");
    expect(within(page).getByTestId("pc-sme-min")).toHaveValue("от 10 000 ₽");
    expect(within(page).getByRole("checkbox", { name: /Есть склад/i })).not.toBeChecked();
    expect(within(page).getByRole("radio", { name: /Вся Россия/i })).toBeChecked();
    expect(within(page).getByTestId("pc-sme-brands")).toHaveValue("Tandoor, Профильдорс");
    expect(within(page).getByRole("checkbox", { name: /Доставка по региону/i })).toBeChecked();
  });
});
