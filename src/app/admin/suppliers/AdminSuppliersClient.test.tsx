import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AdminSuppliersClient } from "./AdminSuppliersClient";

describe("AdminSuppliersClient", () => {
  it("renders registry and REVOKED filter", async () => {
    render(<AdminSuppliersClient />);
    await waitFor(() => expect(screen.getByTestId("admin-suppliers-page")).toBeTruthy());
    const select = screen.getByLabelText("Статус заявки");
    expect(Array.from((select as HTMLSelectElement).options).some((o) => o.value === "REVOKED")).toBe(
      true,
    );
    await waitFor(() => expect(screen.getByTestId("sup-row-tandoor")).toBeTruthy());
    const row = screen.getByTestId("sup-row-tandoor");
    expect(row.textContent).toContain("Тандор");
    expect(row.textContent).toContain("Организация: Оптовик");
  });

  it("opens detail for pending application", async () => {
    const user = userEvent.setup();
    render(<AdminSuppliersClient />);
    await waitFor(() => screen.getByText("Проверить"));
    const btn = screen.getAllByText("Проверить")[0]!;
    await user.click(btn);
    await waitFor(() => expect(screen.getByTestId("sup-detail-dialog")).toBeTruthy());
  });
});