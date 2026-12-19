/**
 * Сквозные сценарии черновика на реальных компонентах (мастер, КП, список).
 */
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectOfferDraftPanel } from "@/components/repair-projects/offer/RepairProjectOfferDraftPanel";
import { RepairProjectsNewWorkspace } from "@/components/repair-projects/RepairProjectsNewWorkspace";
import { RepairProjectsListWorkspace } from "@/components/repair-projects/RepairProjectsListWorkspace";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import {
  restoreWizardStateFromSnapshot,
  wizardSnapshotFromState,
  wizardStateAfterOfferContinue,
} from "@/lib/repair-projects/wizard-draft-serialize";
import type {
  RepairCalculatorRef,
  RepairEstimateResponse,
  RepairNavigatorRef,
} from "@/lib/repair-projects/wizard-types";
import { Suspense } from "react";
import {
  selectWizardCliClient,
  wizardCliTestRow,
  wizardCliWorkspaceResult,
} from "@/components/repair-projects/wizard/wizard-cli-test-support";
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
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => mockSearchParams,
}));

const fetchCalculatorRef = vi.fn();
const fetchNavigatorRef = vi.fn();
const fetchWizardClients = vi.fn();
const postRepairEstimate = vi.fn();
const createRepairProject = vi.fn();
const postWizardOfferFromMaster = vi.fn();
const fetchRepairProjectWizardDraft = vi.fn();
const fetchRepairProjects = vi.fn();
const deleteRepairProjectWizardDraft = vi.fn();

vi.mock("@/lib/repair-projects/draft-api", () => ({
  postWizardOfferFromMaster: (...args: unknown[]) => postWizardOfferFromMaster(...args),
  fetchRepairProjectWizardDraft: (...args: unknown[]) => fetchRepairProjectWizardDraft(...args),
  deleteRepairProjectWizardDraft: (...args: unknown[]) => deleteRepairProjectWizardDraft(...args),
}));

vi.mock("@/lib/repair-projects/api", () => ({
  fetchCalculatorRef: () => fetchCalculatorRef(),
  fetchNavigatorRef: () => fetchNavigatorRef(),
  fetchWizardClients: () => fetchWizardClients(),
  postRepairEstimate: (body: unknown) => postRepairEstimate(body),
  createRepairProject: (body: unknown) => createRepairProject(body),
  fetchRepairProjects: () => fetchRepairProjects(),
  fetchRepairProjectIncomingTransfers: vi.fn().mockResolvedValue({ items: [] }),
  postRepairProjectsBulk: vi.fn(),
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
  styles: [],
  options: [],
  furniture: [{ id: "none", label: "Не считаем", perM2: 0 }],
  appliances: [{ id: "none", label: "Не считаем", fixed: 0 }],
  rooms: [],
  reservePercent: 10,
  exclusions: [],
  priceConditions: [],
  kinds: { foreman: { label: "Прораб", whole: true, works: ["electric"] } },
  limits: { areaMin: 10, areaMax: 500, roomsMin: 1, roomsMax: 20 },
  locality: { enabled: false, regions: [] },
};

const navigatorRef: RepairNavigatorRef = {
  objectType: "apartment-new",
  roomType: null,
  stages: [
    {
      id: "L1-7",
      title: "Инженерия",
      icon: "zap",
      works: [{ id: "electric", name: "Электрика", calc: [] }],
    },
  ],
};

const estimateStub: RepairEstimateResponse = {
  displayTotal: 900_000,
  min: 800_000,
  max: 1_000_000,
  breakdown: [],
  summary: { reserve: 90_000, perM2: 15_000, turnkey: 900_000, durationLabel: "2–3 месяца" },
  defaultName: "Квартира 64 м² · Краснодар",
  objectSummary: "Квартира · 64 м² · 2 комнаты · Краснодар",
  placeLabel: "Краснодар",
};

async function completeObjectQuestions(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /Квартира/i }));
  await user.click(screen.getByRole("button", { name: /Весь объект/i }));
  await user.click(screen.getByRole("button", { name: /Краснодар/i }));
  await user.click(screen.getByTestId("rt-wq-next"));
  await user.click(screen.getByRole("button", { name: "2" }));
  await user.click(screen.getByRole("button", { name: /Без отделки/i }));
  await user.click(screen.getByRole("button", { name: /Комфорт/i }));
  await user.click(screen.getByTestId("rt-wq-skip-all"));
}

describe("repair-projects draft UI flow", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockSearchParams = new URLSearchParams();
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
    createRepairProject.mockReset();
    postWizardOfferFromMaster.mockReset();
    fetchRepairProjectWizardDraft.mockReset();
    fetchRepairProjects.mockReset();
    deleteRepairProjectWizardDraft.mockReset();
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });

  it("offer note → continue → master step 3 with same answers and draftProjectId → create uses draftProjectId", async () => {
    const user = userEvent.setup();
    render(<RepairProjectOfferDraftPanel projectId="dr-flow" />);
    await user.click(screen.getByTestId("rt-offer-continue"));
    expect(mockPush).toHaveBeenCalledWith("/projects/new?draft=dr-flow&continue=stages");
    cleanup();

    const saved = freshWizardState();
    saved.obj.objectType = "apartment-new";
    saved.obj.segment = "comfort";
    saved.obj.stage = "bare";
    saved.name = "Имя из черновика КП";
    saved.nameTouched = true;
    saved.step = 2;
    const snapshot = wizardSnapshotFromState(saved);

    mockSearchParams = new URLSearchParams("draft=dr-flow&continue=stages");
    fetchRepairProjectWizardDraft.mockResolvedValue({
      projectId: "dr-flow",
      wizardDraft: true,
      offer: {
        id: "off-flow",
        number: "КП-010",
        publicToken: "a".repeat(64),
        status: "draft",
        offerRepair: 900_000,
      },
      workerLinks: [],
      wizard: snapshot,
    });

    render(<RepairProjectsNewWorkspace pageEyebrow="Специалист" />);
    await waitFor(() => expect(fetchRepairProjectWizardDraft).toHaveBeenCalledWith("dr-flow"));
    expect(await screen.findByTestId("rt-wiz-est")).toBeTruthy();
    expect(screen.queryByTestId("rt-wiz-plan")).toBeNull();
    await waitFor(() => expect(postRepairEstimate).toHaveBeenCalled());
    const estBody = postRepairEstimate.mock.calls.at(-1)?.[0] as {
      calculatorAnswers?: { segment?: string };
    };
    expect(estBody?.calculatorAnswers?.segment).toBe("comfort");
    expect(window.scrollTo).toHaveBeenCalled();

    let restored = restoreWizardStateFromSnapshot(snapshot, "dr-flow");
    restored = wizardStateAfterOfferContinue(restored);
    expect(restored.step).toBe(3);
    expect(restored.draftProjectId).toBe("dr-flow");

    await user.click(screen.getByTestId("rt-wiz-next"));
    await waitFor(() => expect(screen.getByTestId("rt-finish-field")).toBeTruthy());
    await waitFor(() => expect(screen.getByTestId("rt-cli")).toBeTruthy());
    await selectWizardCliClient(user, "a1");
    createRepairProject.mockResolvedValue({ id: "dr-flow", name: "Имя из черновика КП" });
    await user.click(screen.getByTestId("rt-wiz-create"));
    await waitFor(() => expect(createRepairProject).toHaveBeenCalledTimes(1));
    expect(createRepairProject.mock.calls[0]?.[0]).toMatchObject({
      draftProjectId: "dr-flow",
    });
    expect(postWizardOfferFromMaster).not.toHaveBeenCalled();
  });

  it("list resume opens saved step; delete removes draft row", async () => {
    const user = userEvent.setup();
    const listWithDraft = {
      counts: { all: 1, action: 0, active: 1, done: 0, archive: 0, trash: 0 },
      projects: [
        {
          id: "pr-live",
          name: "Рабочий проект",
          state: "active",
          scope: "whole",
          viewerRole: "lead",
          roleLabel: "Веду весь проект",
          leadName: null,
          customerTitle: "Клиент",
          currentStage: null,
          progress: 0,
          total: 100,
          totalKind: "calcs",
          estimateRange: null,
          finishDate: null,
          finishLabel: null,
          doneAt: null,
          myMoves: 0,
          plan: 100,
          spent: 0,
        },
      ],
      drafts: [
        {
          id: "dr-list",
          title: "Черновик списка",
          offerId: "off-list",
          offerNumber: "КП-020",
          offerStatus: "draft",
          wizard: { step: 2 },
          updatedAt: "2026-12-11T12:00:00.000Z",
        },
      ],
    };
    fetchRepairProjects.mockResolvedValueOnce(listWithDraft);
    render(
      <Suspense fallback={null}>
        <RepairProjectsListWorkspace pageEyebrow="Специалист" />
      </Suspense>,
    );
    const row = await screen.findByTestId("rt-draft-row");
    expect(within(row).getByText(/Черновик списка/)).toBeTruthy();
    await user.click(screen.getByTestId("rt-draft-resume"));
    expect(mockPush).toHaveBeenCalledWith("/projects/new?draft=dr-list");

    fetchRepairProjects.mockResolvedValueOnce({
      ...listWithDraft,
      drafts: [],
    });
    deleteRepairProjectWizardDraft.mockResolvedValue({ ok: true });
    await user.click(screen.getByTestId("rt-draft-del"));
    await waitFor(() => expect(deleteRepairProjectWizardDraft).toHaveBeenCalledWith("dr-list"));
    await waitFor(() => expect(screen.queryByTestId("rt-draft-row")).toBeNull());
  });

  it("delete draft with worker links asks confirmation", async () => {
    const user = userEvent.setup();
    fetchRepairProjects.mockResolvedValueOnce({
      counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
      projects: [],
      drafts: [
        {
          id: "dr-links",
          title: "Со ссылками",
          offerId: null,
          wizard: { step: 3 },
          updatedAt: "2026-12-11T12:00:00.000Z",
          workerLinks: 2,
        },
      ],
    });
    render(
      <Suspense fallback={null}>
        <RepairProjectsListWorkspace pageEyebrow="Специалист" />
      </Suspense>,
    );
    await screen.findByTestId("rt-draft-row");
    await user.click(screen.getByTestId("rt-draft-del"));
    expect(screen.getByTestId("rt-draft-del-dialog")).toBeTruthy();
    expect(screen.getByText(/Ссылки мастерам \(2\) перестанут открываться/)).toBeTruthy();
    deleteRepairProjectWizardDraft.mockResolvedValue({ ok: true });
    fetchRepairProjects.mockResolvedValueOnce({
      counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
      projects: [],
      drafts: [],
    });
    await user.click(screen.getByTestId("rt-draft-del-yes"));
    await waitFor(() => expect(deleteRepairProjectWizardDraft).toHaveBeenCalledWith("dr-links"));
  });
});