import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { RepairProjectsNewWorkspace } from "./RepairProjectsNewWorkspace";
import type {
  RepairCalculatorRef,
  RepairEstimateResponse,
  RepairNavigatorRef,
} from "@/lib/repair-projects/wizard-types";
import { RemcardApiError } from "@/lib/api-client";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import { wizardSnapshotFromState } from "@/lib/repair-projects/wizard-draft-serialize";
import {
  WIZARD_DRAFT_SAVE_ERROR,
  buildWizardDraftPutWireBody,
} from "@/lib/repair-projects/wizard-draft-save-logic";
import { personKeyFromAssignee } from "@/lib/repair-projects/wizard-assignment-logic";
import { repairProjectWorkerPublicUrl } from "@/lib/repair-projects/worker-public-ui";
import {
  selectWizardCliClient,
  wizardCliTestRow,
  wizardCliWorkspaceResult,
} from "@/components/repair-projects/wizard/wizard-cli-test-support";
import { resetRepairProjectsListMetaForTests } from "@/lib/repair-projects/repair-projects-viewer-mode";
import "@/components/repair-projects/repair-projects.global.css";

const fetchReceivingAppealsWorkspace = vi.fn();

vi.mock("@/lib/clients-parity/receiving-appeals-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/clients-parity/receiving-appeals-api")>();
  return {
    ...actual,
    fetchReceivingAppealsWorkspace: (...args: unknown[]) => fetchReceivingAppealsWorkspace(...args),
  };
});

const mockPush = vi.fn();
const mockReplace = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  useSearchParams: () => mockSearchParams,
}));

const fetchCalculatorRef = vi.fn();
const fetchNavigatorRef = vi.fn();
const fetchWizardClients = vi.fn();
const postRepairEstimate = vi.fn();
const createRepairProject = vi.fn();
const fetchRepairProjects = vi.fn();
const postWizardOfferFromMaster = vi.fn();
const postWizardWorkerLinkFromMaster = vi.fn();
const fetchRepairProjectWizardDraft = vi.fn();
const putRepairProjectWizardDraft = vi.fn();

vi.mock("@/lib/repair-projects/draft-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/repair-projects/draft-api")>();
  return {
    ...actual,
    postWizardOfferFromMaster: (...args: unknown[]) => postWizardOfferFromMaster(...args),
    postWizardWorkerLinkFromMaster: (...args: unknown[]) =>
      postWizardWorkerLinkFromMaster(...args),
    fetchRepairProjectWizardDraft: (...args: unknown[]) => fetchRepairProjectWizardDraft(...args),
    putRepairProjectWizardDraft: (...args: unknown[]) => putRepairProjectWizardDraft(...args),
    deleteRepairProjectWizardDraft: vi.fn(),
  };
});

vi.mock("@/lib/repair-projects/api", () => ({
  fetchCalculatorRef: () => fetchCalculatorRef(),
  fetchNavigatorRef: () => fetchNavigatorRef(),
  fetchWizardClients: () => fetchWizardClients(),
  fetchRepairProjects: () => fetchRepairProjects(),
  postRepairEstimate: (body: unknown) => postRepairEstimate(body),
  createRepairProject: (body: unknown) => createRepairProject(body),
}));

const calcRef: RepairCalculatorRef = {
  cities: [{ id: "krasnodar", label: "Краснодар", cost: 1 }],
  objectTypes: [
    {
      id: "apartment-new",
      label: "Квартира",
      desc: "Новостройка",
      full: "Квартира в новостройке",
      icon: "building",
      cost: 1,
    },
  ],
  stages: [{ id: "bare", label: "Без отделки", desc: "", cost: 1 }],
  segments: [
    {
      id: "comfort",
      label: "Комфорт",
      desc: "",
      popular: true,
      basePerM2: 10000,
      daysPerM2: 1,
      min: 0.9,
      max: 1.1,
      workShare: 0.5,
    },
  ],
  styles: [{ id: "modern", label: "Современный", cost: 1 }],
  options: [],
  furniture: [{ id: "none", label: "Не считаем", perM2: 0 }],
  appliances: [{ id: "none", label: "Не считаем", fixed: 0 }],
  rooms: [],
  reservePercent: 10,
  exclusions: [],
  priceConditions: [],
  kinds: {
    foreman: { label: "Прораб", whole: true, works: ["electric", "plumbing"] },
  },
  limits: { areaMin: 10, areaMax: 500, roomsMin: 1, roomsMax: 20 },
  locality: {
    otherCityId: "other",
    nameMax: 100,
    regionMax: 100,
    pricingCity: "krasnodar",
    caveat: "",
  },
};

const navigatorRef: RepairNavigatorRef = {
  objectType: "apartment-new",
  roomType: null,
  stages: [
    {
      id: "L1-7",
      title: "Инженерия",
      icon: "zap",
      works: [{ id: "electric", name: "Электрика", calc: ["electrical"] }],
    },
  ],
};

const navigatorTwoWorks: RepairNavigatorRef = {
  ...navigatorRef,
  stages: [
    navigatorRef.stages[0]!,
    {
      id: "L1-8",
      title: "Отделка",
      icon: "paint",
      works: [{ id: "paint", name: "Покраска", calc: ["paint"] }],
    },
  ],
};

const estimateStub: RepairEstimateResponse = {
  input: {
    objectType: "apartment-new",
    city: "krasnodar",
    scope: "full",
    roomType: null,
    area: 60,
    rooms: 2,
    stage: "bare",
    segment: "comfort",
    style: null,
    options: [],
    custom: [],
    customDraft: { label: "", sum: "", perM2: "", mode: "m2", err: "" },
    furniture: "none",
    appliance: "none",
    localityName: "",
    localityRegion: "",
  },
  total: 900_000,
  extra: 0,
  min: 850_000,
  max: 950_000,
  works: 450_000,
  materials: 450_000,
  options: 0,
  perM2: 14000,
  furniture: 0,
  appliance: 0,
  turnkey: 900_000,
  reserve: 90_000,
  reservePercent: 10,
  factors: ["Фактор"],
  exclusions: [],
  comparison: [
    { id: "comfort", label: "Комфорт", total: 900_000, perM2: 14000, days: 90, popular: true },
  ],
  dmin: 60,
  dmax: 90,
  breakdown: [
    {
      id: "L1-7",
      title: "Инженерия",
      total: 900_000,
      work: 450_000,
      material: 450_000,
      percent: 100,
      days: 30,
    },
  ],
  segment: "Комфорт",
  planDelta: 0,
  stageDelta: 0,
  condSum: 0,
  displayTotal: 900_000,
  planChanged: false,
  planTouched: false,
  plan: { own: {}, items: {}, conds: {}, condsOwn: [], exclOff: [], exclOwn: [] },
  planBars: [
    {
      id: "L1-7",
      name: "Инженерия",
      icon: "zap",
      days: 30,
      calcTotal: 900_000,
      work: 450_000,
      material: 450_000,
      own: false,
      base: 900_000,
      items: [],
      add: 0,
      total: 900_000,
      percent: 100,
    },
  ],
  condRows: [] as RepairEstimateResponse["condRows"],
  exclRows: [],
  summary: { reserve: 90_000, perM2: 15_000, turnkey: 900_000, durationLabel: "2–3 месяца" },
  defaultName: "Квартира 64 м² · Краснодар",
  objectSummary: "Квартира · 64 м² · 2 комнаты · Краснодар",
  placeLabel: "Краснодар",
};

async function completeObjectQuestions(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /Квартира/i }));
  await waitFor(() =>
    expect(screen.getByText(/Весь объект или одна комната/i)).toBeTruthy(),
  );
  await user.click(screen.getByRole("button", { name: /Весь объект/i }));
  await waitFor(() => expect(screen.getByText(/Где объект/i)).toBeTruthy());
  await user.click(screen.getByRole("button", { name: /Краснодар/i }));
  await waitFor(() => expect(screen.getByText(/Какая площадь/i)).toBeTruthy());
  await user.click(screen.getByTestId("rt-wq-next"));
  await waitFor(() => expect(screen.getByText(/Сколько комнат/i)).toBeTruthy());
  await user.click(screen.getByRole("button", { name: "2" }));
  await waitFor(() => expect(screen.getByText(/В каком состоянии/i)).toBeTruthy());
  await user.click(screen.getByRole("button", { name: /Без отделки/i }));
  await waitFor(() => expect(screen.getByText(/Какой уровень ремонта/i)).toBeTruthy());
  await user.click(screen.getByRole("button", { name: /Комфорт/i }));
  await waitFor(() => expect(screen.getByTestId("rt-wq-skip-all")).toBeTruthy());
  await user.click(screen.getByTestId("rt-wq-skip-all"));
}

describe("RepairProjectsNewWorkspace", () => {
  beforeEach(() => {
    resetRepairProjectsListMetaForTests();
    mockSearchParams = new URLSearchParams();
    mockPush.mockReset();
    mockReplace.mockReset();
    fetchRepairProjectWizardDraft.mockReset();
    fetchCalculatorRef.mockReset();
    fetchNavigatorRef.mockReset();
    fetchWizardClients.mockReset();
    fetchRepairProjects.mockReset();
    fetchRepairProjects.mockResolvedValue({
      projects: [],
      counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
    });
    postRepairEstimate.mockReset();
    createRepairProject.mockReset();
    postWizardOfferFromMaster.mockReset();
    postWizardWorkerLinkFromMaster.mockReset();
    putRepairProjectWizardDraft.mockReset();
    putRepairProjectWizardDraft.mockResolvedValue({
      projectId: "dr-link",
      wizard: { step: 3, answers: {} as never },
    });
    postWizardWorkerLinkFromMaster.mockResolvedValue({
      projectId: "dr-link",
      memberId: "mem-link",
      name: "Сергей",
      workerUrl: "/api/public/repair-projects/worker/w-tok",
    });
    postWizardOfferFromMaster.mockResolvedValue({
      projectId: "pr-1",
      offer: { id: "off-1", number: "КП-1" },
      wizard: { step: 2, answers: {} },
    });

    fetchCalculatorRef.mockResolvedValue(calcRef);
    fetchNavigatorRef.mockResolvedValue(navigatorRef);
    fetchWizardClients.mockResolvedValue([{ appealId: "a1", label: "Заявка · Иван" }]);
    fetchReceivingAppealsWorkspace.mockReset();
    fetchReceivingAppealsWorkspace.mockImplementation(async (filters?: { bucket?: string }) => {
      const bucket = filters?.bucket ?? "active";
      if (bucket === "active") {
        return wizardCliWorkspaceResult("active", [
          wizardCliTestRow({ id: "a1", appealTitle: "Заявка · Иван" }),
        ]);
      }
      return wizardCliWorkspaceResult(bucket as "archive" | "trash", []);
    });
    postRepairEstimate.mockResolvedValue(estimateStub);
    createRepairProject.mockResolvedValue({ id: "pr-1", name: "Квартира 64 м²" });
  });

  async function reachCreateStep(user: ReturnType<typeof userEvent.setup>) {
    await completeObjectQuestions(user);
    await waitFor(() => expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy());
    await user.click(screen.getByTestId("rt-wiz-next"));
    await waitFor(() => expect(screen.getByTestId("rt-wiz-est")).toBeTruthy());
    await user.click(screen.getByTestId("rt-wiz-next"));
    await waitFor(() => expect(screen.getByTestId("rt-finish-field")).toBeTruthy());
  }

  it("loads wizard and uses mocked POST estimate amounts", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    expect(await screen.findByTestId("rt-wizard")).toBeTruthy();

    const user = userEvent.setup();
    await completeObjectQuestions(user);
    await waitFor(() => expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy());
    await waitFor(() => expect(postRepairEstimate).toHaveBeenCalled());
    expect(screen.getByTestId("rt-plan-sum")).toHaveTextContent("900");
  });

  it("does not repeat estimate while idle on step 2", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await screen.findByTestId("rt-wizard");
    await completeObjectQuestions(user);
    await waitFor(() => expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy());
    const settledCalls = postRepairEstimate.mock.calls.length;
    vi.advanceTimersByTime(3500);
    expect(postRepairEstimate.mock.calls.length).toBe(settledCalls);
    vi.useRealTimers();
  });

  it("sends preset workIds when step 3 was left unchanged", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    await screen.findByTestId("rt-wizard");
    const user = userEvent.setup();
    await reachCreateStep(user);
    await user.click(screen.getByTestId("rt-wiz-create"));
    await waitFor(() => expect(createRepairProject).toHaveBeenCalled());
    const body = createRepairProject.mock.calls[0]![0] as { workIds: string[] };
    expect(body.workIds).toContain("electric");
  });

  it("shows validation when new customer has no name", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    await screen.findByTestId("rt-wizard");
    const user = userEvent.setup();
    await reachCreateStep(user);
    await user.click(screen.getByRole("button", { name: "Новый заказчик" }));
    await user.click(screen.getByTestId("rt-wiz-create"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Укажите имя заказчика");
    expect(createRepairProject).not.toHaveBeenCalled();
  });

  async function reachSegmentQuestion(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole("button", { name: /Квартира/i }));
    await waitFor(() =>
      expect(screen.getByText(/Весь объект или одна комната/i)).toBeTruthy(),
    );
    await user.click(screen.getByRole("button", { name: /Весь объект/i }));
    await waitFor(() => expect(screen.getByText(/Где объект/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: /Краснодар/i }));
    await waitFor(() => expect(screen.getByText(/Какая площадь/i)).toBeTruthy());
    await user.click(screen.getByTestId("rt-wq-next"));
    await waitFor(() => expect(screen.getByText(/Сколько комнат/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: "2" }));
    await waitFor(() => expect(screen.getByText(/В каком состоянии/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: /Без отделки/i }));
    await waitFor(() => expect(screen.getByText(/Какой уровень ремонта/i)).toBeTruthy());
  }

  async function reachApplianceQuestion(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole("button", { name: /Квартира/i }));
    await waitFor(() =>
      expect(screen.getByText(/Весь объект или одна комната/i)).toBeTruthy(),
    );
    await user.click(screen.getByRole("button", { name: /Весь объект/i }));
    await waitFor(() => expect(screen.getByText(/Где объект/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: /Краснодар/i }));
    await waitFor(() => expect(screen.getByText(/Какая площадь/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: "60" }));
    await waitFor(() => expect(screen.getByText(/Сколько комнат/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: "2" }));
    await waitFor(() => expect(screen.getByText(/В каком состоянии/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: /Без отделки/i }));
    await waitFor(() => expect(screen.getByText(/Какой уровень ремонта/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: /Комфорт/i }));
    await waitFor(() => expect(screen.getByText(/Какой стиль/i)).toBeTruthy());
    await user.click(screen.getByTestId("rt-wq-skip"));
    await waitFor(() => expect(screen.getByText(/Что-то из этого нужно/i)).toBeTruthy());
    await user.click(screen.getByTestId("rt-wq-skip"));
    await waitFor(() => expect(screen.getByText(/Мебель считать/i)).toBeTruthy());
    await user.click(screen.getByTestId("rt-wq-skip"));
    await waitFor(() => expect(screen.getByText(/А технику/i)).toBeTruthy());
  }

  it("auto-advances from appliance pick to plan after 220ms", async () => {
    fetchCalculatorRef.mockResolvedValue({
      ...calcRef,
      appliances: [
        { id: "none", label: "Не считаем", fixed: 0 },
        { id: "kitchen", label: "Кухня", fixed: 150_000 },
      ],
    });
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await reachApplianceQuestion(user);
    await user.click(screen.getByRole("button", { name: /Кухня/i }));
    await waitFor(() => expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy(), {
      timeout: 2000,
    });
    fetchCalculatorRef.mockResolvedValue(calcRef);
  });

  it("does not auto-advance appliance after back from plan step", async () => {
    fetchCalculatorRef.mockResolvedValue({
      ...calcRef,
      appliances: [
        { id: "none", label: "Не считаем", fixed: 0 },
        { id: "kitchen", label: "Кухня", fixed: 150_000 },
      ],
    });
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await reachApplianceQuestion(user);
    await user.click(screen.getByRole("button", { name: /Кухня/i }));
    await waitFor(() => expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy(), {
      timeout: 2000,
    });
    await user.click(screen.getByRole("button", { name: "Назад" }));
    await waitFor(() => expect(screen.getByText(/А технику/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: /Кухня/i }));
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(screen.getByText(/А технику/i)).toBeTruthy();
    fetchCalculatorRef.mockResolvedValue(calcRef);
  });

  it("auto-advances from area chip to rooms after 220ms", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await user.click(screen.getByRole("button", { name: /Квартира/i }));
    await waitFor(() =>
      expect(screen.getByText(/Весь объект или одна комната/i)).toBeTruthy(),
    );
    await user.click(screen.getByRole("button", { name: /Весь объект/i }));
    await waitFor(() => expect(screen.getByText(/Где объект/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: /Краснодар/i }));
    await waitFor(() => expect(screen.getByText(/Какая площадь/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: "60" }));
    await waitFor(
      () => expect(screen.getByText(/Сколько комнат/i)).toBeTruthy(),
      { timeout: 2000 },
    );
  });

  it("does not auto-advance from typed area without Далее", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await user.click(screen.getByRole("button", { name: /Квартира/i }));
    await waitFor(() =>
      expect(screen.getByText(/Весь объект или одна комната/i)).toBeTruthy(),
    );
    await user.click(screen.getByRole("button", { name: /Весь объект/i }));
    await waitFor(() => expect(screen.getByText(/Где объект/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: /Краснодар/i }));
    await waitFor(() => expect(screen.getByText(/Какая площадь/i)).toBeTruthy());
    const areaInput = screen.getByLabelText(/Площадь/i);
    await user.clear(areaInput);
    await user.type(areaInput, "72");
    await waitFor(() => expect(screen.getByDisplayValue("72")).toBeTruthy());
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(screen.getByText(/Какая площадь/i)).toBeTruthy();
    expect(screen.getByTestId("rt-wq-next")).toBeTruthy();
  });

  it("create payload includes computed custom sum for per-m2 line", async () => {
    fetchCalculatorRef.mockResolvedValue({
      ...calcRef,
      options: [{ id: "balc", label: "Балкон", perM2: 1000 }],
    });
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await user.click(screen.getByRole("button", { name: /Квартира/i }));
    await waitFor(() =>
      expect(screen.getByText(/Весь объект или одна комната/i)).toBeTruthy(),
    );
    await user.click(screen.getByRole("button", { name: /Весь объект/i }));
    await waitFor(() => expect(screen.getByText(/Где объект/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: /Краснодар/i }));
    await waitFor(() => expect(screen.getByText(/Какая площадь/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: "60" }));
    await waitFor(() => expect(screen.getByText(/Сколько комнат/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: "2" }));
    await waitFor(() => expect(screen.getByText(/В каком состоянии/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: /Без отделки/i }));
    await waitFor(() => expect(screen.getByText(/Какой уровень ремонта/i)).toBeTruthy());
    await user.click(screen.getByRole("button", { name: /Комфорт/i }));
    await waitFor(() => expect(screen.getByText(/Какой стиль/i)).toBeTruthy());
    await user.click(screen.getByTestId("rt-wq-skip"));
    await waitFor(() => expect(screen.getByText(/Что-то из этого нужно/i)).toBeTruthy());
    await user.type(screen.getByTestId("rt-custom-add-label"), "Сауна");
    await user.type(screen.getByTestId("rt-custom-add-perm2"), "1500");
    await waitFor(() => expect(screen.getByDisplayValue("Сауна")).toBeTruthy());
    await waitFor(() => expect(screen.getByDisplayValue("1500")).toBeTruthy());
    await user.click(screen.getByTestId("rt-custom-add"));
    await waitFor(() => expect(screen.getByTestId("rt-custom-item")).toBeTruthy());
    await user.click(screen.getByTestId("rt-wq-skip-all"));
    await waitFor(() => expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy());
    await user.click(screen.getByTestId("rt-wiz-next"));
    await waitFor(() => expect(screen.getByTestId("rt-wiz-est")).toBeTruthy());
    await user.click(screen.getByTestId("rt-wiz-next"));
    await waitFor(() => expect(screen.getByTestId("rt-finish-field")).toBeTruthy());
    await user.click(screen.getByTestId("rt-wiz-create"));
    await waitFor(() => expect(createRepairProject).toHaveBeenCalled());
    const body = createRepairProject.mock.calls[0]![0] as {
      calculatorAnswers: { custom: Array<{ label: string; sum: number }> };
    };
    expect(body.calculatorAnswers.custom).toEqual([{ label: "Сауна", sum: 90_000 }]);
    fetchCalculatorRef.mockResolvedValue(calcRef);
  });

  it("posts preview segment on level question without server error", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await screen.findByTestId("rt-wizard");
    await reachSegmentQuestion(user);
    postRepairEstimate.mockClear();
    vi.advanceTimersByTime(400);
    await waitFor(() => expect(postRepairEstimate).toHaveBeenCalled());
    const body = postRepairEstimate.mock.calls.at(-1)?.[0] as {
      calculatorAnswers: { segment: string };
    };
    expect(body.calculatorAnswers.segment).toBe("comfort");
    expect(screen.queryByRole("alert")).toBeNull();
    vi.useRealTimers();
  });

  it("shows running total after picking comfort when preview used the same fallback", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await screen.findByTestId("rt-wizard");
    await reachSegmentQuestion(user);
    vi.advanceTimersByTime(400);
    await waitFor(() => expect(postRepairEstimate).toHaveBeenCalled());
    const before = postRepairEstimate.mock.calls.length;
    await user.click(screen.getByRole("button", { name: /Комфорт/i }));
    vi.advanceTimersByTime(400);
    await waitFor(() => expect(postRepairEstimate.mock.calls.length).toBeGreaterThan(before));
    await waitFor(() => expect(screen.getByText(/Пока выходит/i)).toBeTruthy());
    vi.useRealTimers();
  });

  it("keeps plan step mounted during estimate reload", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let resolveSecond!: (value: RepairEstimateResponse) => void;
    postRepairEstimate
      .mockResolvedValueOnce(estimateStub)
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveSecond = resolve;
          }),
      );

    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await screen.findByTestId("rt-wizard");
    await completeObjectQuestions(user);
    await waitFor(() => expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy());
    await user.click(screen.getByTestId("rt-plan-edit"));
    const sumInput = screen.getByLabelText(/Сумма этапа/i);
    await user.clear(sumInput);
    await user.type(sumInput, "500000");
    await user.tab();
    vi.advanceTimersByTime(400);
    await waitFor(() => expect(postRepairEstimate.mock.calls.length).toBeGreaterThan(1));
    expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy();
    expect(screen.queryByTestId("rt-wiz-plan-loading")).toBeNull();
    resolveSecond(estimateStub);
    vi.useRealTimers();
  });

  it("flushes stage sum before advancing to step 3", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const totals = [
      { ...estimateStub, displayTotal: 900_000 },
      { ...estimateStub, displayTotal: 1_200_000 },
    ];
    let i = 0;
    postRepairEstimate.mockImplementation(() => Promise.resolve(totals[Math.min(i++, totals.length - 1)]!));

    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await screen.findByTestId("rt-wizard");
    await completeObjectQuestions(user);
    await waitFor(() => expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy());
    await user.click(screen.getByTestId("rt-plan-edit"));
    const sumInput = screen.getByLabelText(/Сумма этапа/i);
    await user.clear(sumInput);
    await user.type(sumInput, "1200000");
    await user.click(screen.getByTestId("rt-wiz-next"));
    vi.advanceTimersByTime(400);
    await waitFor(() => expect(screen.getByTestId("rt-wiz-est")).toBeTruthy());
    const lastBody = postRepairEstimate.mock.calls.at(-1)?.[0] as { plan?: { own: Record<string, number> } };
    expect(lastBody.plan?.own?.["L1-7"]).toBe(1_200_000);
    vi.useRealTimers();
  });

  it("opens offer-who from plan step and creates project with selected customer", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    await screen.findByTestId("rt-wizard");
    const user = userEvent.setup();
    await completeObjectQuestions(user);
    await waitFor(() => expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy());
    await user.click(screen.getByTestId("rt-offer-open"));
    expect(await screen.findByTestId("rt-offer-who")).toBeTruthy();
    await waitFor(() => expect(screen.getByTestId("rt-cli")).toBeTruthy());
    await selectWizardCliClient(user, "a1");
    await user.click(screen.getByTestId("rt-offer-who-go"));
    await waitFor(() => expect(postWizardOfferFromMaster).toHaveBeenCalledTimes(1));
    expect(createRepairProject).not.toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith("/projects/pr-1/offer");
  });

  it("offer-who: later mode creates without customer name", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await completeObjectQuestions(user);
    await waitFor(() => expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy());
    await user.click(screen.getByTestId("rt-offer-open"));
    await user.click(screen.getByTestId("rt-cust-mode-later"));
    await user.click(screen.getByTestId("rt-offer-who-go"));
    await waitFor(() => expect(postWizardOfferFromMaster).toHaveBeenCalledTimes(1));
  });

  it("resume draft with continue=stages opens step «Мои этапы»", async () => {
    const saved = freshWizardState();
    saved.obj.objectType = "apartment-new";
    saved.obj.segment = "comfort";
    saved.obj.stage = "bare";
    saved.step = 2;
    mockSearchParams = new URLSearchParams("draft=dr-9&continue=stages");
    fetchRepairProjectWizardDraft.mockResolvedValue({
      projectId: "dr-9",
      wizardDraft: true,
      offer: {
        id: "off-9",
        number: "КП-009",
        publicToken: "t".repeat(64),
        status: "draft",
        offerRepair: 900_000,
      },
      workerLinks: [],
      wizard: wizardSnapshotFromState(saved),
    });

    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    await waitFor(() => expect(fetchRepairProjectWizardDraft).toHaveBeenCalledWith("dr-9"));
    expect(await screen.findByTestId("rt-wiz-est")).toBeTruthy();
    expect(screen.queryByTestId("rt-wiz-plan")).toBeNull();
  });

  it("offer-who: new customer without name shows alert", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await completeObjectQuestions(user);
    await waitFor(() => expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy());
    await user.click(screen.getByTestId("rt-offer-open"));
    await user.click(screen.getByTestId("rt-cust-mode-new"));
    await user.click(screen.getByTestId("rt-offer-who-go"));
    expect(createRepairProject).not.toHaveBeenCalled();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Укажите имя заказчика или выберите «Добавлю позже».",
    );
  });

  it("shows 400 error from create and prevents duplicate POST on double click", async () => {
    let rejectCreate!: (reason: unknown) => void;
    createRepairProject.mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectCreate = reject;
        }),
    );

    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    await screen.findByTestId("rt-wizard");
    const user = userEvent.setup();
    await completeObjectQuestions(user);
    await waitFor(() => expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy());

    await user.click(screen.getByTestId("rt-wiz-next"));
    await waitFor(() => expect(screen.getByTestId("rt-wiz-est")).toBeTruthy());
    await user.click(screen.getByTestId("rt-wiz-next"));
    await waitFor(() => expect(screen.getByTestId("rt-finish-field")).toBeTruthy());

    const createBtn = screen.getByTestId("rt-wiz-create");
    await user.click(createBtn);
    await user.click(createBtn);

    expect(createRepairProject).toHaveBeenCalledTimes(1);
    rejectCreate(new RemcardApiError(400, "Укажите хотя бы одну работу"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Укажите хотя бы одну работу");
  });

  async function reachStep3(user: ReturnType<typeof userEvent.setup>) {
    await completeObjectQuestions(user);
    await waitFor(() => expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy());
    await user.click(screen.getByTestId("rt-wiz-next"));
    await waitFor(() => expect(screen.getByTestId("rt-wiz-team")).toBeTruthy());
  }

  async function assignLinkMasterOnStep3(
    user: ReturnType<typeof userEvent.setup>,
    opts?: { name?: string; whoIndex?: number; navigator?: RepairNavigatorRef },
  ) {
    if (opts?.navigator) {
      fetchNavigatorRef.mockResolvedValue(opts.navigator);
    }
    await reachStep3(user);
    await user.click(screen.getAllByTestId("rt-wiz-who")[opts?.whoIndex ?? 0]!);
    await user.click(screen.getByTestId("rt-who-link"));
    await user.type(screen.getByLabelText("Имя мастера"), opts?.name ?? "Сергей");
    await user.click(screen.getByTestId("rt-wiz-who-save"));
  }

  async function assignSecondLinkOnStage(
    user: ReturnType<typeof userEvent.setup>,
    name: string,
    whoIndex: number,
  ) {
    await user.click(screen.getByTestId("rt-wiz-link-done"));
    await user.click(screen.getAllByTestId("rt-wiz-who")[whoIndex]!);
    await user.click(screen.getByTestId("rt-who-link"));
    await user.type(screen.getByLabelText("Имя мастера"), name);
    await user.click(screen.getByTestId("rt-wiz-who-save"));
  }

  function teamLinkButtonForMaster(masterName: string) {
    const row = screen.getAllByTestId("rt-wiz-team-row").find((r) => r.textContent?.includes(masterName));
    if (!row) throw new Error(`team row not found: ${masterName}`);
    return within(row).getByTestId("rt-wiz-team-link");
  }

  it("link master from who dialog calls wizard/worker-link and shows /w/ url", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await assignLinkMasterOnStep3(user);
    await waitFor(() => expect(postWizardWorkerLinkFromMaster).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId("rt-wiz-link-dialog")).toBeTruthy();
    expect(screen.getByTestId("rt-share-url")).toHaveValue(repairProjectWorkerPublicUrl("w-tok"));
    const req = postWizardWorkerLinkFromMaster.mock.calls[0]?.[0] as {
      linkMaster: { displayName: string };
    };
    expect(req.linkMaster).toEqual({ displayName: "Сергей" });
  });

  it("reopens team link without second POST", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await assignLinkMasterOnStep3(user);
    await waitFor(() => expect(screen.getByTestId("rt-wiz-link-dialog")).toBeTruthy());
    await user.click(screen.getByTestId("rt-wiz-link-done"));
    await user.click(screen.getByTestId("rt-wiz-team-link"));
    expect(postWizardWorkerLinkFromMaster).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("rt-share-url")).toHaveValue(repairProjectWorkerPublicUrl("w-tok"));
  });

  it("failed worker-link keeps assignment and shows error", async () => {
    postWizardWorkerLinkFromMaster.mockRejectedValue(
      new RemcardApiError(400, "Такой мастер по ссылке уже в команде"),
    );
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await assignLinkMasterOnStep3(user);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Такой мастер по ссылке уже в команде",
    );
    expect(screen.queryByTestId("rt-wiz-link-dialog")).toBeNull();
    expect(screen.getByTestId("rt-wiz-team-link")).toBeTruthy();
  });

  it("resume draft without offer restores link from workerLinks", async () => {
    const sergey = { kind: "link" as const, displayName: "Сергей" };
    const key = personKeyFromAssignee(sergey);
    const saved = freshWizardState();
    saved.step = 3;
    saved.obj.objectType = "apartment-new";
    saved.obj.segment = "comfort";
    saved.obj.stage = "bare";
    saved.works = new Set(["electric"]);
    saved.workAssignees = { electric: sergey };
    saved.assigneeSees = { [key]: { customer: true, amount: false } };
    mockSearchParams = new URLSearchParams("draft=dr-plain");
    fetchRepairProjectWizardDraft.mockResolvedValue({
      projectId: "dr-plain",
      wizardDraft: true,
      offer: null,
      workerLinks: [
        {
          memberId: "m1",
          name: "Сергей",
          workerUrl: "/api/public/repair-projects/worker/t-resume",
        },
      ],
      wizard: wizardSnapshotFromState(saved),
    });
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    await waitFor(() => expect(fetchRepairProjectWizardDraft).toHaveBeenCalledWith("dr-plain"));
    await screen.findByTestId("rt-wiz-team-link");
    await userEvent.setup().click(screen.getByTestId("rt-wiz-team-link"));
    expect(screen.getByTestId("rt-share-url")).toHaveValue(
      repairProjectWorkerPublicUrl("t-resume"),
    );
    expect(postWizardWorkerLinkFromMaster).not.toHaveBeenCalled();
  });

  it("second external master POST includes draftProjectId from first link", async () => {
    fetchNavigatorRef.mockResolvedValue(navigatorTwoWorks);
    postWizardWorkerLinkFromMaster
      .mockResolvedValueOnce({
        projectId: "dr-shared",
        memberId: "mem-a",
        name: "Сергей",
        workerUrl: "/api/public/repair-projects/worker/t-a",
      })
      .mockResolvedValueOnce({
        projectId: "dr-shared",
        memberId: "mem-b",
        name: "Борис",
        workerUrl: "/api/public/repair-projects/worker/t-b",
      });
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await assignLinkMasterOnStep3(user, { navigator: navigatorTwoWorks });
    await waitFor(() => expect(postWizardWorkerLinkFromMaster).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByTestId("rt-wiz-link-dialog")).toBeTruthy());
    await assignSecondLinkOnStage(user, "Борис", 1);
    await waitFor(() => expect(postWizardWorkerLinkFromMaster).toHaveBeenCalledTimes(2));
    expect(postWizardWorkerLinkFromMaster.mock.calls[1]?.[0]).toMatchObject({
      draftProjectId: "dr-shared",
      linkMaster: { displayName: "Борис" },
    });
  });

  it("offer after worker link sends same draftProjectId", async () => {
    postWizardWorkerLinkFromMaster.mockResolvedValue({
      projectId: "dr-offer-link",
      memberId: "mem-a",
      name: "Сергей",
      workerUrl: "/api/public/repair-projects/worker/t-a",
    });
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await assignLinkMasterOnStep3(user);
    await waitFor(() => expect(screen.getByTestId("rt-wiz-link-dialog")).toBeTruthy());
    await user.click(screen.getByTestId("rt-wiz-link-done"));
    await user.click(screen.getByRole("button", { name: "Назад" }));
    await waitFor(() => expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy());
    await user.click(screen.getByTestId("rt-offer-open"));
    await waitFor(() => expect(screen.getByTestId("rt-cli")).toBeTruthy());
    await selectWizardCliClient(user, "a1");
    await user.click(screen.getByTestId("rt-offer-who-go"));
    await waitFor(() => expect(postWizardOfferFromMaster).toHaveBeenCalledTimes(1));
    expect(postWizardOfferFromMaster.mock.calls[0]?.[0]).toMatchObject({
      draftProjectId: "dr-offer-link",
    });
  });

  it("create project after link uses memberId and draftProjectId without resume", async () => {
    postWizardWorkerLinkFromMaster.mockResolvedValue({
      projectId: "dr-create-link",
      memberId: "mem-link",
      name: "Сергей",
      workerUrl: "/api/public/repair-projects/worker/w-tok",
    });
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await assignLinkMasterOnStep3(user);
    await waitFor(() => expect(screen.getByTestId("rt-wiz-link-dialog")).toBeTruthy());
    await user.click(screen.getByTestId("rt-wiz-link-done"));
    await user.click(screen.getByTestId("rt-wiz-next"));
    await waitFor(() => expect(screen.getByTestId("rt-finish-field")).toBeTruthy());
    await waitFor(() => expect(screen.getByTestId("rt-cli")).toBeTruthy());
    await selectWizardCliClient(user, "a1");
    await user.click(screen.getByTestId("rt-wiz-create"));
    await waitFor(() => expect(createRepairProject).toHaveBeenCalledTimes(1));
    const body = createRepairProject.mock.calls[0]?.[0] as {
      draftProjectId?: string;
      assignments?: Array<{ memberId?: string; linkMaster?: unknown }>;
    };
    expect(body.draftProjectId).toBe("dr-create-link");
    expect(body.assignments).toEqual([
      {
        workIds: ["electric"],
        memberId: "mem-link",
        sees: { customer: false, amount: false },
      },
    ]);
    expect(body.assignments?.[0]).not.toHaveProperty("linkMaster");
  });

  it("resume two link masters restores B from workerLinks and create uses memberIds", async () => {
    const masterA = { kind: "link" as const, displayName: "Сергей" };
    const masterB = { kind: "link" as const, displayName: "Борис" };
    const keyA = personKeyFromAssignee(masterA);
    const keyB = personKeyFromAssignee(masterB);
    const saved = freshWizardState();
    saved.step = 3;
    saved.obj.objectType = "apartment-new";
    saved.obj.segment = "comfort";
    saved.obj.stage = "bare";
    saved.works = new Set(["electric", "paint"]);
    saved.workAssignees = { electric: masterA, paint: masterB };
    saved.assigneeSees = {
      [keyA]: { customer: false, amount: false },
      [keyB]: { customer: true, amount: true },
    };
    saved.linkMembers = {
      [keyA]: {
        memberId: "mem-a",
        workerUrl: "/api/public/repair-projects/worker/tok-a",
      },
    };
    const snap = wizardSnapshotFromState(saved);
    fetchNavigatorRef.mockResolvedValue(navigatorTwoWorks);
    mockSearchParams = new URLSearchParams("draft=dr-two");
    fetchRepairProjectWizardDraft.mockResolvedValue({
      projectId: "dr-two",
      wizardDraft: true,
      offer: null,
      workerLinks: [
        {
          memberId: "mem-a",
          name: "Сергей",
          workerUrl: "/api/public/repair-projects/worker/tok-a",
        },
        {
          memberId: "mem-b",
          name: "Борис",
          workerUrl: "/api/public/repair-projects/worker/tok-b",
        },
      ],
      wizard: snap,
    });
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    await waitFor(() => expect(fetchRepairProjectWizardDraft).toHaveBeenCalledWith("dr-two"));
    const user = userEvent.setup();
    await screen.findAllByTestId("rt-wiz-team-link");
    await user.click(teamLinkButtonForMaster("Борис"));
    expect(screen.getByTestId("rt-share-url")).toHaveValue(
      repairProjectWorkerPublicUrl("tok-b"),
    );
    expect(postWizardWorkerLinkFromMaster).not.toHaveBeenCalled();
    await user.click(screen.getByTestId("rt-wiz-link-done"));
    await user.click(screen.getByTestId("rt-wiz-next"));
    await waitFor(() => expect(screen.getByTestId("rt-finish-field")).toBeTruthy());
    await waitFor(() => expect(screen.getByTestId("rt-cli")).toBeTruthy());
    await selectWizardCliClient(user, "a1");
    await user.click(screen.getByTestId("rt-wiz-create"));
    await waitFor(() => expect(createRepairProject).toHaveBeenCalledTimes(1));
    const body = createRepairProject.mock.calls[0]?.[0] as {
      assignments?: Array<{ workIds: string[]; memberId?: string; linkMaster?: unknown }>;
    };
    expect(body.assignments).toEqual(
      expect.arrayContaining([
        {
          workIds: ["electric"],
          memberId: "mem-a",
          sees: { customer: false, amount: false },
        },
        {
          workIds: ["paint"],
          memberId: "mem-b",
          sees: { customer: true, amount: true },
        },
      ]),
    );
    expect(body.assignments?.every((a) => !("linkMaster" in (a ?? {})))).toBe(true);
  });

  async function linkMasterWithDraftId(
    user: ReturnType<typeof userEvent.setup>,
    projectId = "dr-link",
  ) {
    postWizardWorkerLinkFromMaster.mockResolvedValue({
      projectId,
      memberId: "mem-link",
      name: "Сергей",
      workerUrl: "/api/public/repair-projects/worker/w-tok",
    });
    await assignLinkMasterOnStep3(user);
    await waitFor(() => expect(postWizardWorkerLinkFromMaster).toHaveBeenCalledTimes(1));
    putRepairProjectWizardDraft.mockClear();
  }

  it("without draftProjectId never calls PUT drafts", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await completeObjectQuestions(user);
    await waitFor(() => expect(screen.getByTestId("rt-wiz-plan")).toBeTruthy());
    await user.click(screen.getByTestId("rt-wiz-next"));
    await waitFor(() => expect(screen.getByTestId("rt-wiz-est")).toBeTruthy());
    expect(putRepairProjectWizardDraft).not.toHaveBeenCalled();
  });

  it("step forward with draftProjectId sends PUT with new wizard.step and no forbidden fields", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await linkMasterWithDraftId(user);
    await user.click(screen.getByTestId("rt-wiz-link-done"));
    await user.click(screen.getByTestId("rt-wiz-next"));
    await waitFor(() => expect(putRepairProjectWizardDraft).toHaveBeenCalled());
    const [projectId, input] = putRepairProjectWizardDraft.mock.calls.at(-1)!;
    expect(projectId).toBe("dr-link");
    expect(input.wizard.step).toBe(4);
    const wire = buildWizardDraftPutWireBody(input);
    expect(wire).not.toHaveProperty("draftProjectId");
    expect(wire).not.toHaveProperty("linkMaster");
    expect(wire).not.toHaveProperty("sees");
  });

  it("who dialog save sends PUT with workAssignees in wizard answers", async () => {
    fetchNavigatorRef.mockResolvedValue(navigatorTwoWorks);
    postWizardWorkerLinkFromMaster.mockResolvedValue({
      projectId: "dr-two-save",
      memberId: "mem-a",
      name: "Сергей",
      workerUrl: "/api/public/repair-projects/worker/t-a",
    });
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await assignLinkMasterOnStep3(user, { navigator: navigatorTwoWorks });
    await waitFor(() => expect(screen.getByTestId("rt-wiz-link-dialog")).toBeTruthy());
    await assignSecondLinkOnStage(user, "Борис", 1);
    await waitFor(() => expect(putRepairProjectWizardDraft).toHaveBeenCalled());
    const input = putRepairProjectWizardDraft.mock.calls.at(-1)?.[1] as {
      wizard: { answers: { workAssignees?: Record<string, unknown> } };
    };
    expect(input.wizard.answers.workAssignees?.electric).toBeTruthy();
    expect(input.wizard.answers.workAssignees?.paint).toBeTruthy();
  });

  it("leaves to projects list after PUT flush", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await linkMasterWithDraftId(user);
    await user.click(screen.getByRole("link", { name: /Проекты/i }));
    await waitFor(() => expect(putRepairProjectWizardDraft).toHaveBeenCalled());
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/projects"));
  });

  it("projects link ctrl-click with draft does not intercept navigation or PUT", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await linkMasterWithDraftId(user);
    putRepairProjectWizardDraft.mockClear();
    const link = screen.getByRole("link", { name: /Проекты/i });
    fireEvent.click(link, { ctrlKey: true });
    expect(putRepairProjectWizardDraft).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("projects link without draftProjectId uses normal navigation", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    const link = screen.getByRole("link", { name: /Проекты/i });
    await user.click(link);
    expect(putRepairProjectWizardDraft).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("queues rapid saves and last PUT sees latest step", async () => {
    let release!: () => void;
    putRepairProjectWizardDraft.mockImplementation(
      () =>
        new Promise((resolve) => {
          release = () => resolve({ projectId: "dr-link", wizard: { step: 3, answers: {} } });
        }),
    );
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await linkMasterWithDraftId(user);
    await user.click(screen.getByTestId("rt-wiz-link-done"));
    await user.click(screen.getByTestId("rt-wiz-next"));
    await user.click(screen.getByRole("button", { name: "Назад" }));
    expect(putRepairProjectWizardDraft).toHaveBeenCalledTimes(1);
    release();
    await waitFor(() => expect(putRepairProjectWizardDraft.mock.calls.length).toBeGreaterThan(1));
    const last = putRepairProjectWizardDraft.mock.calls.at(-1)?.[1] as { wizard: { step: number } };
    expect(last.wizard.step).toBe(3);
  });

  it("PUT failure shows draft save error and success clears it", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await linkMasterWithDraftId(user);
    await user.click(screen.getByTestId("rt-wiz-link-done"));
    await waitFor(() => expect(putRepairProjectWizardDraft).toHaveBeenCalled());
    putRepairProjectWizardDraft.mockClear();
    putRepairProjectWizardDraft.mockRejectedValueOnce(new RemcardApiError(500, "server"));
    await user.click(screen.getByTestId("rt-wiz-next"));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(WIZARD_DRAFT_SAVE_ERROR),
    );
    putRepairProjectWizardDraft.mockResolvedValue({
      projectId: "dr-link",
      wizard: { step: 3, answers: {} as never },
    });
    await user.click(screen.getByRole("button", { name: "Назад" }));
    await waitFor(() =>
      expect(screen.queryByText(WIZARD_DRAFT_SAVE_ERROR)).toBeNull(),
    );
  });

  it("PUT 404 clears draftProjectId without message", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await linkMasterWithDraftId(user);
    await user.click(screen.getByTestId("rt-wiz-link-done"));
    await waitFor(() => expect(putRepairProjectWizardDraft).toHaveBeenCalled());
    putRepairProjectWizardDraft.mockClear();
    putRepairProjectWizardDraft.mockRejectedValueOnce(new RemcardApiError(404, "missing"));
    await user.click(screen.getByTestId("rt-wiz-next"));
    await waitFor(() => expect(putRepairProjectWizardDraft).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(WIZARD_DRAFT_SAVE_ERROR)).toBeNull();
    await waitFor(() => expect(screen.getByTestId("rt-finish-field")).toBeTruthy());
    putRepairProjectWizardDraft.mockClear();
    await user.click(screen.getByRole("button", { name: "Назад" }));
    await waitFor(() => expect(screen.getByTestId("rt-wiz-est")).toBeTruthy());
    expect(putRepairProjectWizardDraft).not.toHaveBeenCalled();
  });

  it("create project does not call PUT on create click", async () => {
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    const user = userEvent.setup();
    await screen.findByTestId("rt-wizard");
    await linkMasterWithDraftId(user, "dr-create-link");
    await user.click(screen.getByTestId("rt-wiz-link-done"));
    await user.click(screen.getByTestId("rt-wiz-next"));
    await waitFor(() => expect(screen.getByTestId("rt-finish-field")).toBeTruthy());
    putRepairProjectWizardDraft.mockClear();
    await waitFor(() => expect(screen.getByTestId("rt-cli")).toBeTruthy());
    await selectWizardCliClient(user, "a1");
    await user.click(screen.getByTestId("rt-wiz-create"));
    await waitFor(() => expect(createRepairProject).toHaveBeenCalledTimes(1));
    expect(putRepairProjectWizardDraft).not.toHaveBeenCalled();
  });

  it("redirects staff without canCreateProjects away from wizard", async () => {
    fetchRepairProjects.mockResolvedValue({
      viewerMode: "staff",
      canCreateProjects: false,
      projects: [],
      counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
    });
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/projects"));
    expect(screen.queryByTestId("rt-wizard")).toBeNull();
  });

  it("opens wizard for staff with canCreateProjects", async () => {
    fetchRepairProjects.mockResolvedValue({
      viewerMode: "staff",
      canCreateProjects: true,
      projects: [],
      counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
    });
    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    expect(await screen.findByTestId("rt-wizard")).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();
  });

});