import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectWorkerPublicView } from "@/components/repair-projects/worker/RepairProjectWorkerPublicView";

const fetchPublicWorkerRepairProject = vi.fn();

vi.mock("@/lib/repair-projects/worker-public-api", () => ({
  fetchPublicWorkerRepairProject: (...args: unknown[]) => fetchPublicWorkerRepairProject(...args),
  patchPublicWorkerRepairProjectTask: vi.fn(),
  postPublicWorkerRepairProjectComment: vi.fn(),
  postPublicWorkerRepairProjectPhoto: vi.fn(),
  postPublicWorkerRepairProjectReady: vi.fn(),
}));

const workFixturePath = path.join(
  import.meta.dirname,
  "../../../lib/repair-projects/fixtures/worker-sheet.snapshot.json",
);
const waitFixturePath = path.join(
  import.meta.dirname,
  "../../../lib/repair-projects/fixtures/worker-sheet-wait.snapshot.json",
);

function loadFixture(file: string) {
  return JSON.parse(readFileSync(file, "utf8")) as {
    sheet: Record<string, unknown>;
  };
}

describe("RepairProjectWorkerPublicView", () => {
  beforeEach(() => {
    fetchPublicWorkerRepairProject.mockReset();
  });

  it("shows wait card before project exists", async () => {
    fetchPublicWorkerRepairProject.mockResolvedValue(loadFixture(waitFixturePath));
    render(<RepairProjectWorkerPublicView token="tok" />);
    await waitFor(() => expect(screen.getByTestId("mw-wait")).toBeInTheDocument());
    expect(screen.getByText(/Игорь Волков готовит проект/)).toBeInTheDocument();
    expect(screen.queryByTestId("pj-summary")).not.toBeInTheDocument();
    expect(screen.queryByTestId("mw-tasks")).not.toBeInTheDocument();
    expect(screen.queryByTestId("mw-photos")).not.toBeInTheDocument();
    expect(screen.queryByTestId("mw-comment")).not.toBeInTheDocument();
    expect(screen.queryByTestId("mw-submit")).not.toBeInTheDocument();
  });

  it("shows work state without opened block", async () => {
    fetchPublicWorkerRepairProject.mockResolvedValue(loadFixture(workFixturePath));
    render(<RepairProjectWorkerPublicView token="tok" />);
    await waitFor(() => expect(screen.getByTestId("pj-summary")).toBeInTheDocument());
    expect(screen.queryByTestId("mw-open")).not.toBeInTheDocument();
    expect(screen.getByTestId("mw-tasks")).toBeInTheDocument();
  });

  it("shows customer row when opened.customer is set", async () => {
    const base = loadFixture(workFixturePath);
    base.sheet.opened = {
      customer: { title: "Семён Рогов", phone: "79182001122" },
      amount: null,
    };
    fetchPublicWorkerRepairProject.mockResolvedValue(base);
    render(<RepairProjectWorkerPublicView token="tok" />);
    await waitFor(() => expect(screen.getByTestId("mw-cust")).toBeInTheDocument());
    expect(screen.getByText(/Заказчик: Семён Рогов/)).toBeInTheDocument();
    expect(screen.getByText(/\+7 \(918\) 200-11-22/)).toBeInTheDocument();
    expect(screen.queryByTestId("mw-sum")).not.toBeInTheDocument();
  });

  it("shows customer without phone line", async () => {
    const base = loadFixture(workFixturePath);
    base.sheet.opened = {
      customer: { title: "Семён Рогов", phone: null },
      amount: null,
    };
    fetchPublicWorkerRepairProject.mockResolvedValue(base);
    render(<RepairProjectWorkerPublicView token="tok" />);
    await waitFor(() => expect(screen.getByTestId("mw-cust")).toBeInTheDocument());
    expect(screen.queryByText(/\+7/)).not.toBeInTheDocument();
  });

  it("shows amount row when opened.amount is set", async () => {
    const base = loadFixture(workFixturePath);
    base.sheet.opened = {
      customer: null,
      amount: { assigned: 58000, by: "Игорь Волков" },
    };
    fetchPublicWorkerRepairProject.mockResolvedValue(base);
    render(<RepairProjectWorkerPublicView token="tok" />);
    await waitFor(() => expect(screen.getByTestId("mw-sum")).toBeInTheDocument());
    expect(screen.getByText(/Вам за работу: 58 000 ₽/)).toBeInTheDocument();
    expect(screen.getByText(/Сумму назначил Игорь Волков/)).toBeInTheDocument();
    expect(screen.queryByTestId("mw-cust")).not.toBeInTheDocument();
  });

  it("shows customer before amount when both opened", async () => {
    const base = loadFixture(workFixturePath);
    base.sheet.opened = {
      customer: { title: "Семён Рогов", phone: "79182001122" },
      amount: { assigned: 58000, by: "Игорь Волков" },
    };
    fetchPublicWorkerRepairProject.mockResolvedValue(base);
    const { container } = render(<RepairProjectWorkerPublicView token="tok" />);
    await waitFor(() => expect(screen.getByTestId("mw-open")).toBeInTheDocument());
    const open = container.querySelector('[data-testid="mw-open"] .pj-list');
    const children = open?.querySelectorAll("[data-testid]");
    expect(children?.[0]?.getAttribute("data-testid")).toBe("mw-cust");
    expect(children?.[1]?.getAttribute("data-testid")).toBe("mw-sum");
  });
});