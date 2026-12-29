import "./door-calculator-vitest-mocks";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import { DoorCalculatorLkWizard } from "./DoorCalculatorLkWizard";

const catalogModels: DoorCatalogModel[] = [
  {
    id: "m-inter",
    name: "Скандинавия",
    maker: "Тандор",
    color: "#e9e4da",
    photoUrl: "https://cdn.example/door.webp",
    price: 9800,
    blades: [{ w: 800, from: 851, to: 940 }],
    section: "inter",
  },
  {
    id: "m-entry",
    name: "Шторм",
    maker: "Тандор",
    price: 19440,
    blades: null,
    section: "entry",
  },
];

vi.mock("@/lib/doorCalculator/partner-door-models", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/doorCalculator/partner-door-models")>();
  return {
    ...actual,
    fetchPartnerDoorModels: vi.fn(),
  };
});

import { fetchPartnerDoorModels } from "@/lib/doorCalculator/partner-door-models";

const fetchMock = vi.mocked(fetchPartnerDoorModels);

async function gotoModelStep(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /Далее: размеры/i }));
  for (let i = 0; i < 8; i += 1) {
    if (screen.queryByTestId("door-picker")) return;
    if (screen.queryByRole("heading", { name: /Двери по проёмам/i })) return;
    const next = screen.queryByRole("button", { name: /Далее:/i });
    if (!next) return;
    await user.click(next);
  }
}

describe("DoorCalculatorWizard — каталог партнёра на шаге модели", () => {
  beforeEach(() => {
    fetchMock.mockReset();
  });

  it("shows catalog models with photo and filters межкомнатные", async () => {
    const user = userEvent.setup();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={catalogModels}
        catalogLoad={{ status: "ready" }}
      />,
    );
    await gotoModelStep(user);
    expect(screen.getByText("Скандинавия")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Шторм/i })).not.toBeInTheDocument();
    expect(document.querySelector(".mdoor-photo")).toHaveAttribute("src", "https://cdn.example/door.webp");
  });

  it("shows only own model when catalog is empty", async () => {
    const user = userEvent.setup();
    render(<DoorCalculatorWizard context="lk" catalog={[]} catalogLoad={{ status: "ready" }} />);
    await gotoModelStep(user);
    expect(screen.getByTestId("door-catalog-empty")).toBeInTheDocument();
    expect(screen.getByTestId("pc-pick-manual")).toBeInTheDocument();
    expect(screen.queryByTestId("pc-pick-m-inter")).not.toBeInTheDocument();
  });

  it("shows load error with retry and keeps wizard state", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[]}
        catalogLoad={{
          status: "error",
          errorMessage: "Сбой сети",
          onRetry,
        }}
      />,
    );
    await user.click(screen.getByRole("button", { name: "2" }));
    await gotoModelStep(user);
    expect(screen.getByTestId("door-catalog-error")).toHaveTextContent("Сбой сети");
    await user.click(screen.getByRole("button", { name: "Повторить" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("door-catalog-error")).toBeInTheDocument();
    await user.click(screen.getByTestId("wz-back"));
    await waitFor(() => expect(screen.queryByTestId("door-picker")).toBeNull());
    await user.click(screen.getByTestId("wz-back"));
    await waitFor(() => expect(document.querySelectorAll(".dot").length).toBe(2));
  });

  it("DoorCalculatorLkWizard loads models from API", async () => {
    fetchMock.mockResolvedValue([catalogModels[0]!]);
    render(<DoorCalculatorLkWizard />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const user = userEvent.setup();
    await gotoModelStep(user);
    expect(screen.getByText("Скандинавия")).toBeInTheDocument();
  });
});