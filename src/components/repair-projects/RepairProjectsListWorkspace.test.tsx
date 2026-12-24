import { render, screen, within } from "@testing-library/react";
import { Suspense } from "react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { RepairProjectsListWorkspace } from "./RepairProjectsListWorkspace";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";
import { RemcardApiError } from "@/lib/api-client";
import "@/components/repair-projects/repair-projects.global.css";

const fetchRepairProjects = vi.fn();
const navigationMock = vi.hoisted(() => ({ search: "" }));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(navigationMock.search),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

const fetchRepairProjectIncomingTransfers = vi.fn();

vi.mock("@/lib/repair-projects/api", () => ({
  fetchRepairProjects: () => fetchRepairProjects(),
  fetchRepairProjectIncomingTransfers: () => fetchRepairProjectIncomingTransfers(),
  fetchRepairProjectTransferLink: vi.fn(),
  postRepairProjectImport: vi.fn(),
  postRepairProjectTransferAccept: vi.fn(),
  postRepairProjectTransferDecline: vi.fn(),
  postRepairProjectTransferLinkAccept: vi.fn(),
  postRepairProjectTransferLinkDecline: vi.fn(),
}));

const PAGE_EYEBROW = "Специалист";

function renderWorkspace(search = "") {
  navigationMock.search = search.startsWith("?") ? search.slice(1) : search;
  return render(
    <Suspense fallback={null}>
      <RepairProjectsListWorkspace pageEyebrow={PAGE_EYEBROW} />
    </Suspense>,
  );
}

function demoList(): RepairProjectListResponse {
  return {
    counts: { all: 4, action: 1, active: 3, done: 1, archive: 0, trash: 0 },
    projects: [
      {
        id: "pr-alpha",
        name: "Квартира · ЖК «Север»",
        state: "active",
        scope: "whole",
        viewerRole: "lead",
        roleLabel: "Веду весь проект",
        leadName: null,
        customerTitle: "Семья Ивановых",
        currentStage: { id: "st-1", name: "Инженерия", index: 5, total: 10 },
        progress: 42,
        total: 1_250_000,
        totalKind: "calcs",
        estimateRange: null,
        finishDate: "2027-03-15",
        finishLabel: null,
        doneAt: null,
        myMoves: 2,
        plan: 1_250_000,
        spent: 420_000,
        canSeeMoney: true,
        canViewQuotes: true,
      },
      {
        id: "pr-foreign",
        name: "Дом · пос. Лесной",
        state: "active",
        scope: "part",
        viewerRole: "executor",
        roleLabel: "Моя часть: Электрика",
        leadName: "Пётр Орлов",
        customerTitle: null,
        currentStage: { id: "st-2", name: "Инженерия", index: 1, total: 1 },
        progress: 18,
        total: null,
        totalKind: null,
        estimateRange: null,
        finishDate: "2027-05-01",
        finishLabel: null,
        doneAt: null,
        myMoves: 0,
        plan: 0,
        spent: 0,
        canSeeMoney: true,
        canViewQuotes: true,
      },
      {
        id: "pr-done",
        name: "Студия · ул. Примерная",
        state: "done",
        scope: "whole",
        viewerRole: "lead",
        roleLabel: "Веду весь проект",
        leadName: null,
        customerTitle: "Заказчик Демонов",
        currentStage: null,
        progress: 100,
        total: 640_000,
        totalKind: "calcs",
        estimateRange: null,
        finishDate: null,
        finishLabel: null,
        doneAt: "2026-10-14",
        myMoves: 0,
        plan: 640_000,
        spent: 640_000,
        canSeeMoney: true,
        canViewQuotes: true,
      },
      {
        id: "pr-estimate",
        name: "Комната · ул. Тестовая",
        state: "waiting",
        scope: "whole",
        viewerRole: "lead",
        roleLabel: "Веду весь проект",
        leadName: null,
        customerTitle: "Анна Примерова",
        currentStage: { id: "st-3", name: "Планирование", index: 1, total: 4 },
        progress: 5,
        total: null,
        totalKind: "estimate",
        estimateRange: { min: 180_000, max: 240_000 },
        finishDate: null,
        finishLabel: "по расчёту 3–4 месяца",
        doneAt: null,
        myMoves: 0,
        plan: 210_000,
        spent: 0,
        canSeeMoney: true,
        canViewQuotes: true,
      },
    ],
  };
}

describe("RepairProjectsListWorkspace", () => {
  beforeEach(() => {
    fetchRepairProjects.mockReset();
    fetchRepairProjectIncomingTransfers.mockResolvedValue({ items: [] });
  });

  it("renders onboarding and top tabs when list is empty", async () => {
    fetchRepairProjects.mockResolvedValue({
      projects: [],
      counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
    });
    renderWorkspace();
    expect(await screen.findByTestId("rt-empty")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: /Ведите ремонт объекта/i })).toBeTruthy();
    expect(screen.getByTestId("rt-top-routes")).toBeTruthy();
    expect(screen.getByTestId("rt-top-buys")).toBeTruthy();
    expect(screen.getByTestId("es-show-demo")).toHaveTextContent("Посмотреть на примере");
    const user = userEvent.setup();
    await user.click(screen.getByTestId("es-show-demo"));
    expect(await screen.findByTestId("rt-list")).toBeTruthy();
    expect(screen.getByTestId("rt-card-pr-alpha")).toBeTruthy();
    expect(fetchRepairProjects).toHaveBeenCalledTimes(1);
  });

  it("shows list skeleton while loading", () => {
    fetchRepairProjects.mockReturnValue(new Promise(() => {}));
    renderWorkspace();
    expect(screen.getByTestId("rt-list-skeleton")).toBeTruthy();
    expect(screen.getByText("Загрузка проектов", { selector: ".sr-only" })).toBeTruthy();
  });

  it("renders cards, filters, and footnote with data", async () => {
    fetchRepairProjects.mockResolvedValue(demoList());
    renderWorkspace();
    await screen.findByTestId("rt-list");
    expect(screen.getByText(PAGE_EYEBROW)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Проекты" })).toBeTruthy();
    expect(
      screen.getByText(
        "Ремонт объекта от старта до финиша: этапы, расчёты, команда и деньги.",
      ),
    ).toBeTruthy();
    expect(screen.getByTestId("rt-card-pr-alpha")).toBeTruthy();
    const foreign = screen.getByTestId("rt-card-pr-foreign");
    expect(within(foreign).getByText(/ведёт Пётр Орлов/)).toBeTruthy();
    expect(within(foreign).queryByText(/этап \d+ из/)).toBeNull();

    const done = screen.getByTestId("rt-card-pr-done");
    expect(done.className).toContain("is-done");
    expect(within(done).getByText("Все этапы приняты")).toBeTruthy();
    expect(within(done).getByText("сдан 14.10.2026")).toBeTruthy();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /Ваш ход/i }));
    expect(screen.getByTestId("rt-card-pr-alpha")).toBeTruthy();
    expect(screen.queryByTestId("rt-card-pr-foreign")).toBeNull();

    await user.click(screen.getByRole("button", { name: /^Сданы/i }));
    expect(screen.getByTestId("rt-card-pr-done")).toBeTruthy();
    expect(screen.queryByTestId("rt-card-pr-alpha")).toBeNull();

    expect(screen.getByText("В чужом проекте вы видите только свою часть.")).toBeTruthy();
  });

  it("shows estimate range and waiting status", async () => {
    fetchRepairProjects.mockResolvedValue(demoList());
    renderWorkspace();
    const card = await screen.findByTestId("rt-card-pr-estimate");
    expect(within(card).getByText(/180 тыс\. ₽ – 240 тыс\. ₽/)).toBeTruthy();
    expect(within(card).getByText("Смета у заказчика")).toBeTruthy();
    expect(within(card).getByText("по расчёту 3–4 месяца")).toBeTruthy();
  });

  it("shows generic error with retry and hides server message", async () => {
    fetchRepairProjects.mockRejectedValueOnce(new RemcardApiError(500, "Сбой сервиса"));
    fetchRepairProjects.mockResolvedValueOnce(demoList());
    const user = userEvent.setup();
    renderWorkspace();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Не удалось загрузить проекты. Проверьте соединение и повторите.",
    );
    expect(screen.queryByText("Сбой сервиса")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Повторить" }));
    expect(await screen.findByTestId("rt-list")).toBeTruthy();
  });

  it("shows all six filter chip counts from API", async () => {
    fetchRepairProjects.mockResolvedValue({
      counts: { all: 10, action: 2, active: 5, done: 3, archive: 4, trash: 1 },
      projects: demoList().projects,
    });
    renderWorkspace();
    await screen.findByTestId("rt-list");
    expect(screen.getByRole("button", { name: /Все\s+10/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Ваш ход\s+2/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /В работе\s+5/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Сданы\s+3/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Архив\s+4/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Корзина\s+1/ })).toBeTruthy();
  });

  it("shows import on archive filter but hides in trash", async () => {
    fetchRepairProjects.mockResolvedValue(demoList());
    const user = userEvent.setup();
    renderWorkspace();
    await screen.findByTestId("rt-list");
    await user.click(screen.getByRole("button", { name: /Архив/i }));
    expect(screen.getByTestId("rt-import")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /Корзина/i }));
    expect(screen.queryByTestId("rt-import")).toBeNull();
  });

  it("shows draft row above empty onboarding when only draft exists", async () => {
    fetchRepairProjects.mockResolvedValue({
      counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
      projects: [],
      drafts: [
        {
          id: "dr-only",
          title: "Черновик только КП",
          offerId: "off-1",
          offerNumber: "КП-001",
          offerStatus: "draft",
          wizard: { step: 2 },
          updatedAt: "2026-12-12T10:00:00.000Z",
        },
      ],
    });
    renderWorkspace();
    expect(await screen.findByTestId("rt-draft-row")).toBeTruthy();
    expect(screen.getByTestId("rt-empty")).toBeTruthy();
    expect(screen.queryByTestId("rt-list")).toBeNull();
  });

  it("staff mode hides lead chrome and shows empty assignments block", async () => {
    fetchRepairProjects.mockResolvedValue({
      viewerMode: "staff",
      projects: [],
      counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
    });
    renderWorkspace();
    expect(await screen.findByTestId("rt-emp-empty")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Поручений пока нет" })).toBeTruthy();
    expect(screen.queryByTestId("rt-new")).toBeNull();
    expect(screen.queryByTestId("rt-sel-mode")).toBeNull();
    expect(screen.queryByTestId("rt-top-rates")).toBeNull();
    expect(screen.queryByTestId("rt-empty")).toBeNull();
  });

  it("staff mode with projects shows four filters and staff footnote", async () => {
    fetchRepairProjects.mockResolvedValue({
      viewerMode: "staff",
      canCreateProjects: false,
      ...demoList(),
    });
    renderWorkspace();
    await screen.findByTestId("rt-list");
    expect(screen.getByTestId("rt-listnote")).toHaveTextContent(
      "Здесь проекты, в которых вам поручили этап или работу. Что вам открыто в проекте, решает ведущий.",
    );
    expect(screen.queryByRole("button", { name: /Архив/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Корзина/i })).toBeNull();
    expect(screen.queryByTestId("rt-new")).toBeNull();
  });

  it("staff with canCreateProjects sees create button and own drafts", async () => {
    fetchRepairProjects.mockResolvedValue({
      viewerMode: "staff",
      canCreateProjects: true,
      projects: [],
      counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
      drafts: [
        {
          id: "dr-staff",
          title: "Черновик сотрудника",
          offerId: "off-s",
          wizard: { step: 2 },
          updatedAt: "2026-12-20T10:00:00.000Z",
        },
      ],
    });
    renderWorkspace();
    expect(await screen.findByTestId("rt-new")).toBeTruthy();
    expect(screen.getByTestId("rt-draft-row")).toBeTruthy();
    expect(screen.queryByTestId("rt-emp-empty")).toBeNull();
    expect(screen.queryByTestId("rt-sel-mode")).toBeNull();
  });

  it("staff with canCreateProjects and no drafts shows list chrome with create", async () => {
    fetchRepairProjects.mockResolvedValue({
      viewerMode: "staff",
      canCreateProjects: true,
      projects: [],
      counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
    });
    renderWorkspace();
    expect(await screen.findByTestId("rt-new")).toBeTruthy();
    expect(screen.queryByTestId("rt-emp-empty")).toBeNull();
    expect(screen.getByTestId("rt-list")).toBeTruthy();
  });

  it("shows empty filter message", async () => {
    fetchRepairProjects.mockResolvedValue({
      counts: { all: 1, action: 0, active: 0, done: 1, archive: 0, trash: 0 },
      projects: [demoList().projects.find((p) => p.id === "pr-done")!],
    });
    const user = userEvent.setup();
    renderWorkspace();
    await screen.findByTestId("rt-list");
    await user.click(screen.getByRole("button", { name: /^В работе/i }));
    expect(screen.getByText("В этом фильтре проектов нет.")).toBeTruthy();
  });
});