import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectOfferDraftCustomer } from "@/components/repair-projects/offer/RepairProjectOfferDraftCustomer";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import { wizardSnapshotFromState } from "@/lib/repair-projects/wizard-draft-serialize";
import "@/components/repair-projects/repair-projects.global.css";

const fetchRepairProjectWizardDraft = vi.fn();
const postWizardOfferFromMaster = vi.fn();

vi.mock("@/lib/repair-projects/draft-api", () => ({
  fetchRepairProjectWizardDraft: (...args: unknown[]) => fetchRepairProjectWizardDraft(...args),
  postWizardOfferFromMaster: (...args: unknown[]) => postWizardOfferFromMaster(...args),
}));

const fetchCalculatorRef = vi.fn();
const fetchNavigatorRef = vi.fn();
const fetchWizardClients = vi.fn();

vi.mock("@/lib/repair-projects/api", () => ({
  fetchCalculatorRef: () => fetchCalculatorRef(),
  fetchNavigatorRef: (...args: unknown[]) => fetchNavigatorRef(...args),
  fetchWizardClients: () => fetchWizardClients(),
}));

const calcStub = {
  cities: [{ id: "krasnodar", label: "Краснодар" }],
  kinds: { foreman: { works: ["w1"] } },
  locality: { otherCityId: "other" },
  reservePercent: 10,
};

const navigatorStub = { stages: [{ id: "s1", title: "Этап", l2: [] }] };

function wireWithCustomer(partial: Record<string, unknown>) {
  const state = freshWizardState();
  return {
    projectId: "dr-cust",
    wizard: wizardSnapshotFromState({
      ...state,
      draftProjectId: "dr-cust",
      obj: { ...state.obj, objectType: "apartment", stage: "cosmetic", segment: "comfort" },
      works: new Set(["w1"]),
      ...partial,
    }),
  };
}

describe("RepairProjectOfferDraftCustomer", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    postWizardOfferFromMaster.mockReset();
    postWizardOfferFromMaster.mockResolvedValue({ projectId: "dr-cust" });
    fetchCalculatorRef.mockResolvedValue(calcStub);
    fetchNavigatorRef.mockResolvedValue(navigatorStub);
    fetchWizardClients.mockResolvedValue([
      { appealId: "appeal-1", label: "Иван Петров" },
    ]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("posts customer.mode later for «Без имени»", async () => {
    fetchRepairProjectWizardDraft.mockResolvedValue(
      wireWithCustomer({ custMode: "existing", clientAppealId: "appeal-1" }),
    );
    const user = userEvent.setup();
    render(<RepairProjectOfferDraftCustomer projectId="dr-cust" onSaved={vi.fn()} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer-draft-cust")).toBeTruthy());
    await user.click(screen.getByTestId("rt-cust-mode-later"));
    await vi.runAllTimersAsync();
    await waitFor(() => expect(postWizardOfferFromMaster).toHaveBeenCalled());
    const body = postWizardOfferFromMaster.mock.calls.at(-1)?.[0] as {
      create: { customer?: { mode: string } };
    };
    expect(body.create.customer).toEqual({ mode: "later" });
  });

  it("posts existing client selection", async () => {
    fetchRepairProjectWizardDraft.mockResolvedValue(wireWithCustomer({ custMode: "later" }));
    const user = userEvent.setup();
    render(<RepairProjectOfferDraftCustomer projectId="dr-cust" onSaved={vi.fn()} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer-draft-cust")).toBeTruthy());
    await user.click(screen.getByTestId("rt-cust-mode-existing"));
    await waitFor(() => expect(screen.getByTestId("rt-cust-existing")).toBeTruthy());
    await user.selectOptions(screen.getByTestId("rt-cust-existing"), "appeal-1");
    await vi.runAllTimersAsync();
    await waitFor(() => expect(postWizardOfferFromMaster).toHaveBeenCalled());
    const body = postWizardOfferFromMaster.mock.calls.at(-1)?.[0] as {
      create: { customer?: { mode: string; title?: string } };
      draftProjectId: string;
    };
    expect(body.draftProjectId).toBe("dr-cust");
    expect(body.create.customer?.mode).toBe("existing");
    expect(body.create.customer?.title).toBe("Иван Петров");
  });

  it("posts new customer name", async () => {
    fetchRepairProjectWizardDraft.mockResolvedValue(wireWithCustomer({ custMode: "later" }));
    const user = userEvent.setup();
    render(<RepairProjectOfferDraftCustomer projectId="dr-cust" onSaved={vi.fn()} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer-draft-cust")).toBeTruthy());
    await user.click(screen.getByTestId("rt-cust-mode-new"));
    const nameInput = screen.getByTestId("rt-cust-member-0");
    await user.clear(nameInput);
    await user.type(nameInput, "Мария");
    await vi.runAllTimersAsync();
    await waitFor(() => expect(postWizardOfferFromMaster).toHaveBeenCalled());
    const body = postWizardOfferFromMaster.mock.calls.at(-1)?.[0] as {
      create: { customer?: { mode: string; title?: string } };
    };
    expect(body.create.customer?.mode).toBe("new");
    expect(body.create.customer?.title).toContain("Мария");
  });
});