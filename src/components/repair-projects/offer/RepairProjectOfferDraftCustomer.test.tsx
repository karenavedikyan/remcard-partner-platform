import { useState } from "react";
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
    fetchRepairProjectWizardDraft.mockResolvedValue(wireWithCustomer({ custMode: "later" }));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not POST wizard/offer on mount after idle", async () => {
    render(<RepairProjectOfferDraftCustomer projectId="dr-cust" onSaved={vi.fn()} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer-draft-cust")).toBeTruthy());
    await vi.advanceTimersByTimeAsync(2000);
    expect(postWizardOfferFromMaster).not.toHaveBeenCalled();
  });

  it("POSTs exactly once on mode change and not again after onSaved updates parent", async () => {
    fetchRepairProjectWizardDraft.mockResolvedValue(
      wireWithCustomer({ custMode: "existing", clientAppealId: "appeal-1" }),
    );
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    function ParentWithTick() {
      const [tick, setTick] = useState(0);
      return (
        <>
          <span data-testid="parent-tick">{tick}</span>
          <RepairProjectOfferDraftCustomer
            projectId="dr-cust"
            onSaved={async () => {
              setTick((t) => t + 1);
            }}
          />
        </>
      );
    }
    render(<ParentWithTick />);
    await waitFor(() => expect(screen.getByTestId("rt-offer-draft-cust")).toBeTruthy());
    await user.click(screen.getByTestId("rt-cust-mode-later"));
    await vi.advanceTimersByTimeAsync(400);
    await waitFor(() => expect(postWizardOfferFromMaster).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByTestId("parent-tick").textContent).toBe("1"));
    await vi.advanceTimersByTimeAsync(3000);
    expect(postWizardOfferFromMaster).toHaveBeenCalledTimes(1);
  });

  it("POSTs once after debounce when typing a new customer name", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<RepairProjectOfferDraftCustomer projectId="dr-cust" onSaved={vi.fn()} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer-draft-cust")).toBeTruthy());
    await user.click(screen.getByTestId("rt-cust-mode-new"));
    const nameInput = screen.getByTestId("rt-cust-member-0");
    await user.type(nameInput, "Пётр");
    await vi.advanceTimersByTimeAsync(400);
    await waitFor(() => expect(postWizardOfferFromMaster).toHaveBeenCalledTimes(1));
    await vi.advanceTimersByTimeAsync(3000);
    expect(postWizardOfferFromMaster).toHaveBeenCalledTimes(1);
    const body = postWizardOfferFromMaster.mock.calls[0]?.[0] as {
      create: { customer?: { mode: string; title?: string } };
    };
    expect(body.create.customer?.mode).toBe("new");
    expect(body.create.customer?.title).toContain("Пётр");
  });

  it("hides master hints on offer draft customer block", async () => {
    render(<RepairProjectOfferDraftCustomer projectId="dr-cust" onSaved={vi.fn()} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer-draft-cust")).toBeTruthy());
    expect(screen.queryByTestId("rt-cust-hint-later")).toBeNull();
    expect(screen.getByTestId("rt-offer-draft-cust-hint")).toBeTruthy();
  });

  it("posts customer.mode later for «Без имени» when user changes from existing", async () => {
    fetchRepairProjectWizardDraft.mockResolvedValue(
      wireWithCustomer({ custMode: "existing", clientAppealId: "appeal-1" }),
    );
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<RepairProjectOfferDraftCustomer projectId="dr-cust" onSaved={vi.fn()} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer-draft-cust")).toBeTruthy());
    await user.click(screen.getByTestId("rt-cust-mode-later"));
    await vi.advanceTimersByTimeAsync(400);
    await waitFor(() => expect(postWizardOfferFromMaster).toHaveBeenCalledTimes(1));
    const body = postWizardOfferFromMaster.mock.calls[0]?.[0] as {
      create: { customer?: { mode: string } };
    };
    expect(body.create.customer).toEqual({ mode: "later" });
  });
});