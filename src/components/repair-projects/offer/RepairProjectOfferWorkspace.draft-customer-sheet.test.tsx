import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectOfferWorkspace } from "@/components/repair-projects/offer/RepairProjectOfferWorkspace";
import {
  BACKEND_GET_DETAIL_WIRE_DRAFT,
  BACKEND_GET_OFFER_WIRE_DRAFT,
  BACKEND_WIZARD_DRAFT_ID,
} from "@/lib/repair-projects/backend-draft-wire.fixtures";
import type {
  RepairProjectOfferProfile,
  RepairProjectOfferResponse,
  RepairProjectOfferSheet,
} from "@/lib/repair-projects/offer-types";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import { wizardSnapshotFromState } from "@/lib/repair-projects/wizard-draft-serialize";
import "@/components/repair-projects/repair-projects.global.css";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: ReactNode;
    className?: string;
    "data-testid"?: string;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/ui/CopyButton", () => ({
  CopyButton: () => null,
}));

const fetchRepairProjectWizardDraft = vi.fn();
const postWizardOfferFromMaster = vi.fn();

vi.mock("@/lib/repair-projects/draft-api", () => ({
  fetchRepairProjectWizardDraft: (...args: unknown[]) => fetchRepairProjectWizardDraft(...args),
  postWizardOfferFromMaster: (...args: unknown[]) => postWizardOfferFromMaster(...args),
}));

const fetchRepairProjectDetail = vi.fn();
const fetchRepairProjectOffer = vi.fn();
const fetchRepairProjectOfferProfile = vi.fn();
const postRepairEstimate = vi.fn();
const patchRepairProjectOffer = vi.fn();
const remcardFetch = vi.fn();

const fetchCalculatorRef = vi.fn();
const fetchNavigatorRef = vi.fn();
const fetchWizardClients = vi.fn();

vi.mock("@/lib/repair-projects/api", () => ({
  fetchRepairProjectDetail: (...args: unknown[]) => fetchRepairProjectDetail(...args),
  fetchRepairProjectOffer: (...args: unknown[]) => fetchRepairProjectOffer(...args),
  fetchRepairProjectOfferProfile: (...args: unknown[]) => fetchRepairProjectOfferProfile(...args),
  postRepairEstimate: (...args: unknown[]) => postRepairEstimate(...args),
  fetchCalculatorRef: () => fetchCalculatorRef(),
  fetchNavigatorRef: (...args: unknown[]) => fetchNavigatorRef(...args),
  fetchWizardClients: () => fetchWizardClients(),
  patchRepairProjectOffer: (...args: unknown[]) => patchRepairProjectOffer(...args),
  patchRepairProjectOfferProfile: vi.fn(),
  postRepairProjectOfferSend: vi.fn(),
  postRepairProjectOfferRevoke: vi.fn(),
  postRepairProjectOfferContact: vi.fn(),
  deleteRepairProjectOfferContact: vi.fn(),
  postRepairProjectOfferStaff: vi.fn(),
  uploadRepairProjectOfferLogo: vi.fn(),
  deleteRepairProjectOfferLogo: vi.fn(),
}));

vi.mock("@/lib/api-client", () => ({
  remcardFetch: (...args: unknown[]) => remcardFetch(...args),
  RemcardApiError: class RemcardApiError extends Error {},
}));

const profileStub: RepairProjectOfferProfile = {
  execLegal: "",
  inn: null,
  logoUrl: null,
  contacts: [],
  staff: [],
  defaultResponsibleKey: null,
  offerAckVersion: "1",
  offerAckAt: "2026-12-01T00:00:00.000Z",
  offerAckText: "Я отвечаю за расчёт.",
  offerTermsVersion: "1",
  nextOfferSeq: 15,
  updatedAt: "2026-12-08T00:00:00.000Z",
};

function wireDraft() {
  const state = freshWizardState();
  return {
    projectId: BACKEND_WIZARD_DRAFT_ID,
    wizard: wizardSnapshotFromState({
      ...state,
      draftProjectId: BACKEND_WIZARD_DRAFT_ID,
      custMode: "later",
      obj: { ...state.obj, objectType: "apartment", stage: "cosmetic", segment: "comfort" },
      works: new Set(["electric"]),
    }),
  };
}

function offerWithSheetRecipient(
  recipientName: string | null,
  offerRecipientName: string | null = null,
): RepairProjectOfferResponse {
  const base = JSON.parse(JSON.stringify(BACKEND_GET_OFFER_WIRE_DRAFT)) as RepairProjectOfferResponse;
  const sheet: RepairProjectOfferSheet = {
    ...base.sheet,
    recipientName,
  };
  return {
    offer: { ...base.offer, recipientName: offerRecipientName },
    sheet,
  };
}

describe("RepairProjectOfferWorkspace draft customer sheet refresh", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    postWizardOfferFromMaster.mockReset();
    postWizardOfferFromMaster.mockResolvedValue({ projectId: BACKEND_WIZARD_DRAFT_ID });
    patchRepairProjectOffer.mockImplementation(async (_id, body) => {
      const current = offerWithSheetRecipient("Старое имя", "Ручное имя");
      if (body && typeof body === "object" && "recipientName" in body) {
        return offerWithSheetRecipient("Старое имя", body.recipientName as string | null);
      }
      return current;
    });
    fetchRepairProjectDetail.mockResolvedValue(BACKEND_GET_DETAIL_WIRE_DRAFT);
    fetchRepairProjectOffer.mockResolvedValue(offerWithSheetRecipient(null));
    fetchRepairProjectOfferProfile.mockResolvedValue(profileStub);
    postRepairEstimate.mockResolvedValue({ objectSummary: "Квартира, 64 м²" });
    remcardFetch.mockResolvedValue({
      user: { displayName: "Мастер", publicId: "pub", partnerType: "MASTER" },
    });
    fetchCalculatorRef.mockResolvedValue({
      cities: [{ id: "krasnodar", label: "Краснодар" }],
      kinds: { foreman: { works: ["electric"] } },
      locality: { otherCityId: "other" },
      reservePercent: 10,
    });
    fetchNavigatorRef.mockResolvedValue({ stages: [] });
    fetchWizardClients.mockResolvedValue([{ appealId: "appeal-1", label: "Иван Петров" }]);
    fetchRepairProjectWizardDraft.mockResolvedValue(wireDraft());
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function renderDraftOffer() {
    render(<RepairProjectOfferWorkspace projectId={BACKEND_WIZARD_DRAFT_ID} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer-draft-cust")).toBeTruthy());
  }

  it("shows recipient on sheet after customer save without reload", async () => {
    let offerGeneration = 0;
    fetchRepairProjectOffer.mockImplementation(async () => {
      offerGeneration += 1;
      if (offerGeneration === 1) return offerWithSheetRecipient(null);
      return offerWithSheetRecipient("Мария Новая");
    });

    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await renderDraftOffer();
    expect(screen.queryByText(/Для:/)).toBeNull();

    await user.click(screen.getByTestId("rt-cust-mode-new"));
    await user.type(screen.getByTestId("rt-cust-member-0"), "Мария Новая");
    await vi.advanceTimersByTimeAsync(400);
    await waitFor(() => expect(postWizardOfferFromMaster).toHaveBeenCalledTimes(1));

    await waitFor(() => expect(screen.getByText(/Для:/)).toBeTruthy());
    expect(screen.getByText("Мария Новая")).toBeTruthy();
  });

  it("updates sheet when recipient name changes again", async () => {
    const names = [null, "Первое", "Второе"] as const;
    let idx = 0;
    fetchRepairProjectOffer.mockImplementation(async () => {
      const name = names[Math.min(idx, names.length - 1)] ?? null;
      idx += 1;
      return offerWithSheetRecipient(name);
    });

    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await renderDraftOffer();

    await user.click(screen.getByTestId("rt-cust-mode-new"));
    await user.type(screen.getByTestId("rt-cust-member-0"), "Первое");
    await vi.advanceTimersByTimeAsync(400);
    await waitFor(() => expect(screen.getByText("Первое")).toBeTruthy());

    const input = screen.getByTestId("rt-cust-member-0");
    await user.clear(input);
    await user.type(input, "Второе");
    await vi.advanceTimersByTimeAsync(400);
    await waitFor(() => expect(screen.getByText("Второе")).toBeTruthy());
    expect(screen.queryByText("Первое")).toBeNull();
  });

  it("removes «Для:» line in «Без имени» mode", async () => {
    let offerGeneration = 0;
    fetchRepairProjectOffer.mockImplementation(async () => {
      offerGeneration += 1;
      return offerWithSheetRecipient(offerGeneration === 1 ? "Было" : null);
    });
    fetchRepairProjectWizardDraft.mockResolvedValue({
      ...wireDraft(),
      wizard: wizardSnapshotFromState({
        ...freshWizardState(),
        draftProjectId: BACKEND_WIZARD_DRAFT_ID,
        custMode: "existing",
        clientAppealId: "appeal-1",
        works: new Set(["electric"]),
      }),
    });

    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await renderDraftOffer();
    await waitFor(() => expect(screen.getByText(/Для:/)).toBeTruthy());
    await user.click(screen.getByTestId("rt-cust-mode-later"));
    await vi.advanceTimersByTimeAsync(400);
    await waitFor(() => expect(screen.queryByText(/Для:/)).toBeNull());
  });

  it("keeps manual «Имя на листе» over refreshed sheet recipient", async () => {
    fetchRepairProjectOffer.mockImplementation(async () =>
      offerWithSheetRecipient("С сервера", "Ручное имя"),
    );

    await renderDraftOffer();
    await waitFor(() => expect(screen.getByDisplayValue("Ручное имя")).toBeTruthy());
    expect(screen.getByText("Ручное имя")).toBeTruthy();

    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(screen.getByTestId("rt-cust-mode-new"));
    await user.type(screen.getByTestId("rt-cust-member-0"), "Клиент");
    await vi.advanceTimersByTimeAsync(400);
    await waitFor(() => expect(postWizardOfferFromMaster).toHaveBeenCalled());
    expect(screen.getByText("Ручное имя")).toBeTruthy();
    expect(screen.queryByText("Другое с сервера")).toBeNull();
  });

  it("does not apply stale offer refresh after a newer save", async () => {
    let resolveSlow: (() => void) | undefined;
    const slowGate = new Promise<void>((r) => {
      resolveSlow = r;
    });
    let offerGeneration = 0;
    fetchRepairProjectOffer.mockImplementation(async () => {
      offerGeneration += 1;
      const gen = offerGeneration;
      if (gen === 2) {
        await slowGate;
        return offerWithSheetRecipient("Устаревшее");
      }
      if (gen >= 3) return offerWithSheetRecipient("Актуальное");
      return offerWithSheetRecipient(null);
    });

    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await renderDraftOffer();

    await user.click(screen.getByTestId("rt-cust-mode-new"));
    await user.type(screen.getByTestId("rt-cust-member-0"), "А");
    await vi.advanceTimersByTimeAsync(400);

    const input = screen.getByTestId("rt-cust-member-0");
    await user.clear(input);
    await user.type(input, "Актуальное");
    await vi.advanceTimersByTimeAsync(400);
    await waitFor(() => expect(screen.getByText("Актуальное")).toBeTruthy());

    resolveSlow?.();
    await vi.advanceTimersByTimeAsync(100);
    expect(screen.queryByText("Устаревшее")).toBeNull();
    expect(screen.getByText("Актуальное")).toBeTruthy();
  });

  it("does not apply stale PATCH after newer customer refresh", async () => {
    let releasePatch: (() => void) | undefined;
    const patchGate = new Promise<void>((resolve) => {
      releasePatch = resolve;
    });
    patchRepairProjectOffer.mockImplementation(async (_id, body) => {
      await patchGate;
      const name = (body as { recipientName?: string | null })?.recipientName ?? "Ручное";
      return offerWithSheetRecipient("С сервера", name);
    });

    let fetchGen = 0;
    fetchRepairProjectOffer.mockImplementation(async () => {
      fetchGen += 1;
      if (fetchGen === 1) return offerWithSheetRecipient(null);
      return offerWithSheetRecipient("С листа свежее");
    });

    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await renderDraftOffer();
    fireEvent.change(screen.getByPlaceholderText("Как подписать заказчика"), {
      target: { value: "Ручное" },
    });

    await user.click(screen.getByTestId("rt-cust-mode-new"));
    await user.type(screen.getByTestId("rt-cust-member-0"), "С листа свежее");
    await vi.advanceTimersByTimeAsync(400);
    await waitFor(() => expect(screen.getByText("С листа свежее")).toBeTruthy());

    releasePatch?.();
    await vi.advanceTimersByTimeAsync(100);
    expect(screen.getByText("С листа свежее")).toBeTruthy();
    const toLine = document.querySelector("[data-rt-kp-to]")?.textContent ?? "";
    expect(toLine).not.toContain("Ручное");
  });

  it("does not apply stale customer refresh after newer PATCH", async () => {
    let releaseFetch: (() => void) | undefined;
    const fetchGate = new Promise<void>((resolve) => {
      releaseFetch = resolve;
    });
    let fetchGen = 0;
    fetchRepairProjectOffer.mockImplementation(async () => {
      fetchGen += 1;
      if (fetchGen === 1) return offerWithSheetRecipient(null);
      if (fetchGen === 2) {
        await fetchGate;
        return offerWithSheetRecipient("Устаревшее");
      }
      return offerWithSheetRecipient(null);
    });
    patchRepairProjectOffer.mockImplementation(async (_id, body) => {
      const name = (body as { recipientName?: string | null })?.recipientName ?? null;
      return offerWithSheetRecipient("игнор", name);
    });

    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await renderDraftOffer();

    await user.click(screen.getByTestId("rt-cust-mode-new"));
    await user.type(screen.getByTestId("rt-cust-member-0"), "Клиент");
    await vi.advanceTimersByTimeAsync(400);

    fireEvent.change(screen.getByPlaceholderText("Как подписать заказчика"), {
      target: { value: "Патчим" },
    });
    await waitFor(() => expect(screen.getByDisplayValue("Патчим")).toBeTruthy());

    releaseFetch?.();
    await vi.advanceTimersByTimeAsync(100);
    expect(screen.getByDisplayValue("Патчим")).toBeTruthy();
    expect(screen.queryByText("Устаревшее")).toBeNull();
  });

  it("sends no mutating requests while idle after load", async () => {
    patchRepairProjectOffer.mockClear();
    postWizardOfferFromMaster.mockClear();
    await renderDraftOffer();
    await vi.advanceTimersByTimeAsync(5000);
    expect(postWizardOfferFromMaster).not.toHaveBeenCalled();
    expect(patchRepairProjectOffer).not.toHaveBeenCalled();
  });
});