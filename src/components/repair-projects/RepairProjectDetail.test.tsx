import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { RepairProjectDetailWorkspace } from "@/components/repair-projects/RepairProjectDetailWorkspace";
import { DETAIL_FIXTURE_ACTIVE, DETAIL_FIXTURE_FRESH } from "@/lib/repair-projects/detail-fixtures";
import type { RepairCalculatorRef, RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import "@/components/repair-projects/repair-projects.global.css";

const replace = vi.fn();
let search = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(search),
}));

const fetchRepairProjectDetail = vi.fn();
const fetchCalculatorRef = vi.fn();
const fetchNavigatorRef = vi.fn();

const patchRepairProject = vi.fn();
const fetchWizardClients = vi.fn();

vi.mock("@/lib/repair-projects/api", () => ({
  fetchRepairProjectDetail: (...args: unknown[]) => fetchRepairProjectDetail(...args),
  fetchCalculatorRef: () => fetchCalculatorRef(),
  fetchNavigatorRef: () => fetchNavigatorRef(),
  patchRepairProject: (...args: unknown[]) => patchRepairProject(...args),
  fetchWizardClients: () => fetchWizardClients(),
}));

const calcStub: RepairCalculatorRef = {
  cities: [{ id: "krasnodar", label: "Краснодар", cost: 1 }],
  objectTypes: [],
  stages: [],
  segments: [],
  styles: [],
  options: [],
  furniture: [],
  appliances: [],
  rooms: [],
  reservePercent: 10,
  exclusions: [],
  priceConditions: [],
  kinds: { foreman: { label: "Прораб", whole: true, works: [] } },
  limits: { areaMin: 10, areaMax: 500, roomsMin: 1, roomsMax: 20 },
  locality: {
    otherCityId: "other",
    nameMax: 100,
    regionMax: 100,
    pricingCity: "krasnodar",
    caveat: "",
  },
};

const navStub: RepairNavigatorRef = {
  objectType: "apartment-new",
  roomType: null,
  stages: [
    {
      id: "L1-0",
      title: "Диагностика",
      icon: "search",
      works: [
        { id: "survey", name: "Обследование", calc: [] },
        { id: "inspect", name: "Инспекция", calc: [] },
      ],
    },
    {
      id: "L1-1",
      title: "Планирование",
      icon: "ruler",
      works: [
        { id: "design", name: "Дизайн", calc: [] },
      ],
    },
  ],
};

describe("RepairProjectDetailWorkspace", () => {
  beforeEach(() => {
    search = "";
    replace.mockReset();
    fetchRepairProjectDetail.mockReset();
    fetchCalculatorRef.mockReset();
    fetchNavigatorRef.mockReset();
    patchRepairProject.mockReset();
    fetchWizardClients.mockReset();
    fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_ACTIVE);
    fetchCalculatorRef.mockResolvedValue(calcStub);
    fetchNavigatorRef.mockResolvedValue(navStub);
    fetchWizardClients.mockResolvedValue([]);
  });

  it("renders overview blocks for active project fixture", async () => {
    render(<RepairProjectDetailWorkspace projectId="cmxdibkpf0001215rfxcu1sfv" />);
    expect(await screen.findByTestId("rt-route")).toBeTruthy();
    expect(screen.getByTestId("rt-now")).toBeTruthy();
    expect(screen.getByTestId("rt-map")).toBeTruthy();
    expect(screen.getByTestId("rt-now-next")).toHaveTextContent(/Осмотреть вводы/);
    expect(screen.queryByTestId("rt-actions")).toBeNull();
  });

  it("renders fresh project without customer or schedule in head meta", async () => {
    fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_FRESH);
    render(<RepairProjectDetailWorkspace projectId="fresh-project" />);
    expect(await screen.findByTestId("rt-route")).toBeTruthy();
    expect(screen.getByText("Заказчик не добавлен")).toBeTruthy();
    expect(screen.getByText(/не задано/)).toBeTruthy();
    expect(screen.getByTestId("rt-actions")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Добавить заказчика" })).toHaveAttribute(
      "href",
      "/projects/fresh-project?view=cust",
    );
    expect(screen.getByTestId("rt-head-cust-add")).toHaveAttribute(
      "href",
      "/projects/fresh-project?view=cust",
    );
  });

  it("shows say message from query and strips param", async () => {
    search = `say=${encodeURIComponent("Проект загружен. Вы ведущий.")}`;
    render(<RepairProjectDetailWorkspace projectId="cmxdibkpf0001215rfxcu1sfv" />);
    expect(await screen.findByText("Проект загружен. Вы ведущий.")).toBeTruthy();
    expect(replace).toHaveBeenCalledWith("/projects/cmxdibkpf0001215rfxcu1sfv", { scroll: false });
  });

  it("shows created banner from query over project head", async () => {
    search = "created=Квартира+64";
    render(<RepairProjectDetailWorkspace projectId="cmxdibkpf0001215rfxcu1sfv" />);
    const banner = await screen.findByTestId("rt-created-banner");
    expect(banner).toHaveTextContent("Квартира 64");
    expect(banner).toHaveTextContent("План взят из расчёта");
  });

  it("reloads detail when projectId changes (copy navigation)", async () => {
    const copyDetail = {
      ...DETAIL_FIXTURE_ACTIVE,
      r: {
        ...DETAIL_FIXTURE_ACTIVE.r,
        id: "pr-copy",
        name: "Квартира 60 м² · Копия",
      },
    };
    fetchRepairProjectDetail.mockImplementation((id: string) =>
      Promise.resolve(id === "pr-copy" ? copyDetail : DETAIL_FIXTURE_ACTIVE),
    );
    const { rerender } = render(
      <RepairProjectDetailWorkspace projectId="cmxdibkpf0001215rfxcu1sfv" />,
    );
    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: DETAIL_FIXTURE_ACTIVE.r.name,
      }),
    ).toBeTruthy();
    rerender(<RepairProjectDetailWorkspace projectId="pr-copy" />);
    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: copyDetail.r.name,
      }),
    ).toBeTruthy();
    expect(fetchRepairProjectDetail).toHaveBeenCalledWith(
      "pr-copy",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("after saving customer on view=cust opens team tab", async () => {
    const withCustomer = {
      ...DETAIL_FIXTURE_FRESH,
      r: {
        ...DETAIL_FIXTURE_FRESH.r,
        customer: {
          kind: "person" as const,
          title: "Мария",
          members: [{ name: "Мария", main: true, access: "Приглашение по ссылке" }],
        },
      },
    };
    patchRepairProject.mockResolvedValue(withCustomer);
    fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_FRESH);
    search = "view=cust";
    const user = userEvent.setup();
    render(<RepairProjectDetailWorkspace projectId="fresh-project" />);
    await screen.findByTestId("rt-cust-view");
    await user.click(screen.getByRole("button", { name: "Новый заказчик" }));
    await user.type(screen.getAllByRole("textbox")[0]!, "Мария");
    await user.click(screen.getByTestId("rt-cust-save"));
    expect(patchRepairProject).toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith("/projects/fresh-project?tab=team", { scroll: false });
  });

  it("switches to stages tab via router replace", async () => {
    const user = userEvent.setup();
    render(<RepairProjectDetailWorkspace projectId="cmxdibkpf0001215rfxcu1sfv" />);
    await screen.findByTestId("rt-tab-overview");
    await user.click(screen.getByTestId("rt-tab-stages"));
    expect(replace).toHaveBeenCalledWith("/projects/cmxdibkpf0001215rfxcu1sfv?tab=stages", {
      scroll: false,
    });
  });
});