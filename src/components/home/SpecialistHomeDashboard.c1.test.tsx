import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants";
import { SpecialistHomeDashboard } from "./SpecialistHomeDashboard";

vi.mock("@/lib/api-client", () => ({
  remcardFetch: vi.fn(),
  RemcardApiError: class RemcardApiError extends Error {
    status: number;
    constructor(message: string, status = 500) {
      super(message);
      this.status = status;
    }
  },
}));

vi.mock("@/lib/cabinet-variants/useCabinetVariant", () => ({
  useCabinetVariantOptional: vi.fn(),
}));

vi.mock("@/components/layout/CabinetPresentationContext", () => ({
  useCabinetPresentation: vi.fn(() => null),
}));

vi.mock("@/lib/repair-projects/api", () => ({
  fetchRepairProjects: vi.fn(),
  fetchRepairProjectsTasksBoard: vi.fn(),
}));

const { remcardFetch } = await import("@/lib/api-client");
const { useCabinetVariantOptional } = await import("@/lib/cabinet-variants/useCabinetVariant");
const { fetchRepairProjects, fetchRepairProjectsTasksBoard } = await import(
  "@/lib/repair-projects/api"
);

function walletHandler(path: string) {
  if (path === "/api/pro/wallet/balance") {
    return { role: "MASTER", totalRub: 100, paidRub: 0, pendingRub: 100, count: 1 };
  }
  if (path === "/api/store/certificate") {
    return { certificates: [{ id: "c1" }] };
  }
  if (path === "/api/partnership/list") {
    return { partnerships: [{ id: "p1" }] };
  }
  throw new Error(path);
}

describe("SpecialistHomeDashboard cabinet variant c1", () => {
  beforeEach(() => {
    cleanup();
    vi.mocked(remcardFetch).mockReset();
    vi.mocked(fetchRepairProjects).mockReset();
    vi.mocked(fetchRepairProjectsTasksBoard).mockReset();
  });

  it("renders c1 project list blocks and create-project CTA", async () => {
    vi.mocked(useCabinetVariantOptional).mockReturnValue({
      effectiveVariant: CABINET_VARIANTS.c1,
    } as ReturnType<typeof useCabinetVariantOptional>);
    vi.mocked(remcardFetch).mockImplementation(async (path: string) => walletHandler(path));
    vi.mocked(fetchRepairProjects).mockResolvedValue({
      projects: [],
      counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
    });
    vi.mocked(fetchRepairProjectsTasksBoard).mockResolvedValue({
      scope: "mine",
      summary: { open: 0 },
      myTasksCount: 0,
      groups: [],
    });

    render(<SpecialistHomeDashboard />);

    await waitFor(() => {
      expect(screen.getByTestId("cabinet-variant-home-projects")).toBeInTheDocument();
    });
    expect(screen.getByTestId("cabinet-variant-home-main")).toHaveAttribute(
      "href",
      "/projects/new",
    );
    expect(screen.getByText("Создать проект")).toBeInTheDocument();
  });

  it("does not render c1 project list for c2", async () => {
    vi.mocked(useCabinetVariantOptional).mockReturnValue({
      effectiveVariant: CABINET_VARIANTS.c2,
    } as ReturnType<typeof useCabinetVariantOptional>);
    vi.mocked(remcardFetch).mockImplementation(async (path: string) => walletHandler(path));

    render(<SpecialistHomeDashboard />);

    await waitFor(() => {
      expect(screen.getByTestId("cabinet-variant-home-main")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("cabinet-variant-home-c1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("cabinet-variant-home-projects")).not.toBeInTheDocument();
    expect(fetchRepairProjects).not.toHaveBeenCalled();
  });
});