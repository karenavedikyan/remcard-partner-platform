import "./door-calculator-vitest-mocks";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createElement, type ReactNode } from "react";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: ReactNode;
    [key: string]: unknown;
  }) => createElement("a", { href, ...rest }, children),
}));

const catalogModel: DoorCatalogModel = {
  id: "m-scroll",
  name: "Скандинавия",
  maker: "Тандор",
  color: "Снежно-белый",
  colors: ["Снежно-белый"],
  photoUrl: null,
  price: 13270,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

function setScrollY(y: number) {
  Object.defineProperty(document.documentElement, "scrollTop", {
    configurable: true,
    writable: true,
    value: y,
  });
  Object.defineProperty(document.body, "scrollTop", {
    configurable: true,
    writable: true,
    value: y,
  });
}

async function openPickerFromStep2(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /Далее: размеры/i }));
  await user.clear(screen.getByPlaceholderText("900"));
  await user.type(screen.getByPlaceholderText("900"), "900");
  setScrollY(840);
  await user.click(screen.getByRole("button", { name: /Далее: модель/i }));
  await screen.findByTestId("door-picker");
}

describe("DoorCalculatorWizard — экран выбора двери", () => {
  it("прокручивает страницу наверх при открытии пикера со шага 2", async () => {
    const user = userEvent.setup();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[catalogModel]}
        catalogLoad={{ status: "ready" }}
      />,
    );
    await openPickerFromStep2(user);
    await waitFor(() => {
      expect(document.documentElement.scrollTop).toBe(0);
    });
    expect(screen.getByTestId("pc-pick-bar")).toBeTruthy();
  });

  it("плашки «от»/«до» сбрасывают поля цены в фильтре", async () => {
    const user = userEvent.setup();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[catalogModel]}
        catalogLoad={{ status: "ready" }}
      />,
    );
    await openPickerFromStep2(user);
    await user.click(screen.getByTestId("door-filters"));
    const panel = screen.getByTestId("door-filter-panel");
    const from = panel.querySelector<HTMLInputElement>('input[placeholder="0"]');
    const to = panel.querySelector<HTMLInputElement>('input[placeholder="∞"]');
    expect(from).toBeTruthy();
    expect(to).toBeTruthy();
    await user.type(from!, "10000");
    await user.type(to!, "15000");
    await waitFor(() => expect(screen.getByText(/от 10000/)).toBeTruthy());
    await waitFor(() => expect(screen.getByText(/до 15000/)).toBeTruthy());
    expect(screen.getAllByTestId("door-chip").length).toBe(2);
    await user.click(screen.getByRole("button", { name: /от 10000/i }));
    await waitFor(() => expect(screen.queryByRole("button", { name: /от 10000/i })).toBeNull());
    expect(screen.getByRole("button", { name: /до 15000/i })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /до 15000/i }));
    await waitFor(() => expect(screen.queryAllByTestId("door-chip").length).toBe(0));
    expect(from!.value).toBe("");
    expect(to!.value).toBe("");
  });
});