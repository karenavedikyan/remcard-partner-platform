import { readFileSync } from "node:fs";
import path from "node:path";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RemcardApiError } from "@/lib/api-client";
import { RepairProjectWorkerPublicView } from "@/components/repair-projects/worker/RepairProjectWorkerPublicView";

const fetchPublicWorkerRepairProject = vi.fn();
const postProRepairProjectWorkerLinkClaim = vi.fn();

vi.mock("@/lib/repair-projects/worker-public-api", () => ({
  fetchPublicWorkerRepairProject: (...args: unknown[]) => fetchPublicWorkerRepairProject(...args),
  postProRepairProjectWorkerLinkClaim: (...args: unknown[]) =>
    postProRepairProjectWorkerLinkClaim(...args),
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
    viewer: unknown;
  };
}

describe("RepairProjectWorkerPublicView", () => {
  beforeEach(() => {
    fetchPublicWorkerRepairProject.mockReset();
    postProRepairProjectWorkerLinkClaim.mockReset();
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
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
    expect(screen.queryByTestId("mw-cab")).not.toBeInTheDocument();
    expect(screen.queryByTestId("mw-moved")).not.toBeInTheDocument();
  });

  it("shows cab card when viewer can claim", async () => {
    const base = loadFixture(workFixturePath);
    base.viewer = { displayName: "Сергей Власов", canClaim: true, claimed: false };
    fetchPublicWorkerRepairProject.mockResolvedValue(base);
    render(<RepairProjectWorkerPublicView token="tok" />);
    await waitFor(() => expect(screen.getByTestId("mw-cab")).toBeInTheDocument());
    expect(screen.getByText(/Вы вошли в RemCard PROF: Сергей Власов/)).toBeInTheDocument();
    expect(screen.getByTestId("pj-summary")).toBeInTheDocument();
  });

  it("shows moved-only screen when viewer already claimed", async () => {
    const base = loadFixture(workFixturePath);
    base.viewer = { displayName: "Сергей Власов", canClaim: false, claimed: true };
    fetchPublicWorkerRepairProject.mockResolvedValue(base);
    render(<RepairProjectWorkerPublicView token="tok" />);
    await waitFor(() => expect(screen.getByTestId("mw-moved")).toBeInTheDocument());
    expect(screen.getByText(/Задачи перенесены в ваш кабинет/)).toBeInTheDocument();
    expect(screen.getByTestId("mw-open-cab")).toHaveAttribute("href", "/projects/tasks");
    expect(screen.queryByTestId("pj-summary")).not.toBeInTheDocument();
    expect(screen.queryByTestId("mw-tasks")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("mw-stay"));
    await waitFor(() => expect(screen.getByTestId("pj-summary")).toBeInTheDocument());
    expect(screen.getByTestId("mw-tasks")).toBeInTheDocument();
    expect(screen.queryByTestId("mw-moved")).not.toBeInTheDocument();
  });

  it("claims link and shows moved card on success", async () => {
    const base = loadFixture(workFixturePath);
    base.viewer = { displayName: "Сергей Власов", canClaim: true, claimed: false };
    const claimed = {
      ...base,
      viewer: { displayName: "Сергей Власов", canClaim: false, claimed: true },
    };
    fetchPublicWorkerRepairProject.mockResolvedValueOnce(base).mockResolvedValueOnce(claimed);
    postProRepairProjectWorkerLinkClaim.mockResolvedValue({ ok: true, projectId: "pr-1" });
    render(<RepairProjectWorkerPublicView token="tok" />);
    await waitFor(() => expect(screen.getByTestId("mw-to-cab")).toBeInTheDocument());
    fireEvent.click(screen.getByTestId("mw-to-cab"));
    await waitFor(() => expect(screen.getByTestId("mw-moved")).toBeInTheDocument());
    expect(screen.queryByTestId("pj-summary")).not.toBeInTheDocument();
    expect(screen.queryByTestId("mw-tasks")).not.toBeInTheDocument();
    expect(postProRepairProjectWorkerLinkClaim).toHaveBeenCalledWith("tok");
    expect(fetchPublicWorkerRepairProject).toHaveBeenCalledTimes(2);
    expect(fetchPublicWorkerRepairProject).toHaveBeenNthCalledWith(1, "tok");
    expect(fetchPublicWorkerRepairProject).toHaveBeenNthCalledWith(2, "tok");
  });

  it("shows claim 409 error and re-enables button", async () => {
    const base = loadFixture(workFixturePath);
    base.viewer = { displayName: "Сергей Власов", canClaim: true, claimed: false };
    fetchPublicWorkerRepairProject.mockResolvedValue(base);
    postProRepairProjectWorkerLinkClaim.mockRejectedValue(
      new RemcardApiError(409, "Ссылка уже привязана другому исполнителю", {
        errorCode: "repair_worker_link_claimed",
      }),
    );
    render(<RepairProjectWorkerPublicView token="tok" />);
    await waitFor(() => expect(screen.getByTestId("mw-to-cab")).toBeInTheDocument());
    fireEvent.click(screen.getByTestId("mw-to-cab"));
    await waitFor(() =>
      expect(screen.getByText("Ссылка уже привязана другому исполнителю")).toBeInTheDocument(),
    );
    expect(screen.getByTestId("mw-to-cab")).not.toBeDisabled();
    expect(fetchPublicWorkerRepairProject).toHaveBeenCalledTimes(1);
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

  it("shows project address in summary under stage line", async () => {
    const base = loadFixture(workFixturePath);
    base.sheet.opened = { customer: null, amount: null };
    fetchPublicWorkerRepairProject.mockResolvedValue(base);
    render(<RepairProjectWorkerPublicView token="tok" />);
    await waitFor(() => expect(screen.getByTestId("pj-summary")).toBeInTheDocument());
    const addr = screen.getByTestId("mw-addr");
    expect(addr).toHaveTextContent("Адрес: Краснодар, ЖК «Аврора», корп. 2, кв. 64");
    expect(screen.queryByTestId("mw-open")).not.toBeInTheDocument();
  });

  it("hides address line in summary when project.address is null", async () => {
    const base = loadFixture(workFixturePath);
    base.sheet.project = {
      ...(base.sheet.project as Record<string, unknown>),
      address: null,
    };
    fetchPublicWorkerRepairProject.mockResolvedValue(base);
    render(<RepairProjectWorkerPublicView token="tok" />);
    await waitFor(() => expect(screen.getByTestId("pj-summary")).toBeInTheDocument());
    expect(screen.queryByTestId("mw-addr")).not.toBeInTheDocument();
  });

  it("does not show address on wait state", async () => {
    fetchPublicWorkerRepairProject.mockResolvedValue(loadFixture(waitFixturePath));
    render(<RepairProjectWorkerPublicView token="tok" />);
    await waitFor(() => expect(screen.getByTestId("mw-wait")).toBeInTheDocument());
    expect(screen.queryByTestId("mw-addr")).not.toBeInTheDocument();
  });
});