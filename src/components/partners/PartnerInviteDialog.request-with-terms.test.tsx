import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PartnerInviteDialog } from "./PartnerInviteDialog";
import type { PartnerSearchResult, ProProfileResponse } from "@/lib/types";
import { RemcardApiError } from "@/lib/api-client";
import { REQUEST_WITH_TERMS_HINT } from "@/lib/partner-directions/request-with-terms";
import { buildPartnershipRequestTermsShareText } from "@/lib/partner-directions/invite-share-text";
import { NO_WORKING_DIRECTIONS_MESSAGE } from "@/lib/partnership-rules";

const api = vi.hoisted(() => vi.fn());
const routerPush = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPush }),
}));
vi.mock("@/lib/api-client", () => {
  class RemcardApiError extends Error {
    status: number;
    body: unknown;
    constructor(status: number, message: string, body: unknown = null) {
      super(message);
      this.status = status;
      this.body = body;
    }
  }
  return { remcardFetch: api, RemcardApiError };
});

const company = {
  id: "t-company",
  displayName: "Опт Групп",
  partnerType: "COMPANY",
  city: "Казань",
  storeCategories: ["doors", "flooring"],
  specializations: [],
  organizationName: null,
  canReceiveCertificates: true,
} as unknown as PartnerSearchResult;

function profile() {
  return {
    user: {
      id: "me",
      partnerType: "STORE",
      partnerActivities: ["STORE"],
      displayName: "Мой магазин",
      storeCategories: ["doors"],
      specializations: [],
    },
    organization: { id: "org", name: "Мы", catalogStatus: "APPROVED" },
    programs: [],
  } as unknown as ProProfileResponse;
}

const workspace = {
  general: {
    effective: {
      validityDays: 30,
      purchaseLimit: 4,
      minimumPurchaseAmount: null,
      promotionsCompatible: false,
      exclusionsText: null,
    },
  },
};

beforeEach(() => {
  delete process.env.NEXT_PUBLIC_REQUEST_WITH_TERMS_ENABLED;
  process.env.NEXT_PUBLIC_APP_URL = "https://prof.example";
  routerPush.mockReset();
  api.mockReset().mockImplementation(async (url: string) => {
    if (String(url).includes("certificate-policy")) return workspace;
    if (url === "/api/partnership/invite") {
      return { ok: true, partnershipId: "p-req-1" };
    }
    return { ok: true };
  });
});

function mount(target: PartnerSearchResult = company) {
  const onClose = vi.fn();
  const onSent = vi.fn();
  render(
    <PartnerInviteDialog
      target={target}
      meProfile={profile()}
      busy={false}
      onClose={onClose}
      onSent={onSent}
      showSentState
      audience="business-store-r04"
      initialDirection="INVITER_ISSUES"
    />,
  );
  return { onClose, onSent };
}

/** Specialist like «Рафаэль»: search card labels come from serviceSpecializationIds. */
const specialistFromSearch = {
  id: "t-rafael",
  displayName: "Рафаэль",
  partnerType: "MASTER",
  city: "Краснодар",
  storeCategories: [],
  specializations: [],
  productCategoryIds: [],
  serviceSpecializationIds: ["tiles", "flooring", "doors"],
  workingProductLabels: [],
  workingServiceLabels: ["🧱 Плитка", "🪵 Напольные покрытия", "🚪 Двери"],
  organizationName: null,
  canReceiveCertificates: true,
} as unknown as PartnerSearchResult;

const specialistProductIds = {
  id: "t-products",
  displayName: "Мастер с товарами",
  partnerType: "MASTER",
  city: "Краснодар",
  storeCategories: [],
  specializations: [],
  productCategoryIds: ["tiles", "flooring", "doors"],
  serviceSpecializationIds: [],
  workingProductLabels: ["Плитка", "Напольные покрытия", "Двери"],
  organizationName: null,
  canReceiveCertificates: true,
} as unknown as PartnerSearchResult;

function inviteCall() {
  return api.mock.calls.find(([url]) => url === "/api/partnership/invite");
}

describe("PartnerInviteDialog request-with-terms", () => {
  it("opens the terms form for «Рекомендовать» with validation and context", async () => {
    mount();
    expect(screen.getByRole("heading", { name: "Запросить условия" })).toBeInTheDocument();
    const context = screen.getByTestId("partner-invite-direction-context");
    expect(context).toHaveTextContent('Ваши клиенты → «Опт Групп» · вы предлагаете свои условия');
    expect(context).toHaveTextContent(REQUEST_WITH_TERMS_HINT);
    expect(screen.getByTestId("partner-invite-offer-tiles")).toBeInTheDocument();
    expect(screen.getByTestId("partner-invite-published-terms")).toBeInTheDocument();
    expect(screen.getByTestId("partner-invite-restrictions")).toBeInTheDocument();

    await waitFor(() => expect(screen.getByLabelText("Срок скидки, дней")).toHaveValue(30));
    for (const name of ["Двери: Исключить", "Напольные покрытия: Исключить"]) {
      await userEvent.click(screen.getByRole("checkbox", { name }));
    }
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Отметьте хотя бы одну категорию без исключения",
    );
    expect(inviteCall()).toBeUndefined();

    // Custom validation for out-of-range percent (bypass native max by setting via change).
    await userEvent.click(screen.getByRole("checkbox", { name: "Двери: Исключить" }));
    const doors = screen.getByLabelText("Процент: Двери");
    fireEvent.change(doors, { target: { value: "150" } });
    const form = doors.closest("form");
    form?.setAttribute("novalidate", "true");
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Процент должен быть от 0 до 100/);
    expect(inviteCall()).toBeUndefined();

    fireEvent.change(doors, { target: { value: "12" } });
    fireEvent.change(screen.getByLabelText("Срок скидки, дней"), { target: { value: "0" } });
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Срок скидки/);
    expect(inviteCall()).toBeUndefined();

    fireEvent.change(screen.getByLabelText("Срок скидки, дней"), { target: { value: "14" } });
    fireEvent.change(screen.getByLabelText("Количество покупок"), { target: { value: "0" } });
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Число покупок/);
    expect(inviteCall()).toBeUndefined();
  });

  it("sends INVITER_ISSUES body with terms without NEXT_PUBLIC_REQUEST_WITH_TERMS_ENABLED", async () => {
    expect(process.env.NEXT_PUBLIC_REQUEST_WITH_TERMS_ENABLED).toBeUndefined();
    mount();
    await waitFor(() => expect(screen.getByLabelText("Количество покупок")).toHaveValue(4));
    const doors = screen.getByLabelText("Процент: Двери");
    await userEvent.clear(doors);
    await userEvent.type(doors, "12");
    const flooring = screen.getByLabelText("Процент: Напольные покрытия");
    await userEvent.clear(flooring);
    await userEvent.type(flooring, "8");
    fireEvent.change(screen.getByLabelText("Срок скидки, дней"), { target: { value: "14" } });
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    await waitFor(() => expect(inviteCall()).toBeTruthy());
    const body = inviteCall()![1].body;
    expect(body).toMatchObject({
      targetUserId: "t-company",
      direction: "INVITER_ISSUES",
      cooperationRequest: true,
      certificatePolicy: {
        validityDays: 14,
        purchaseLimit: 4,
      },
    });
    expect(body.terms).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ category: "doors", storePercent: 12 }),
        expect.objectContaining({ category: "flooring", storePercent: 8 }),
      ]),
    );
  });

  it("shows the share block with terms link after send", async () => {
    mount();
    await waitFor(() => expect(screen.getByLabelText("Процент: Двери")).toBeInTheDocument());
    await userEvent.clear(screen.getByLabelText("Процент: Двери"));
    await userEvent.type(screen.getByLabelText("Процент: Двери"), "10");
    await userEvent.clear(screen.getByLabelText("Процент: Напольные покрытия"));
    await userEvent.type(screen.getByLabelText("Процент: Напольные покрытия"), "5");
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));

    const ready = await screen.findByTestId("partner-direct-invite-ready");
    expect(ready).toHaveTextContent("Ваш запрос отправлен с вашими условиями");
    expect(within(ready).getByText("Отправьте ссылку сами")).toBeInTheDocument();
    expect(screen.getByTestId("partner-direct-invite-share")).toBeInTheDocument();
    const field = screen.getByTestId("partner-direct-invite-share-text") as HTMLTextAreaElement;
    const expected = buildPartnershipRequestTermsShareText({
      inviterName: "Мы",
      terms: [
        { category: "doors", storePercent: 10 },
        { category: "flooring", storePercent: 5 },
      ],
      restrictions: { validityDays: 30, purchaseLimit: 4 },
      cabinetUrl: "https://prof.example/partners?terms=p-req-1",
    });
    expect(field.value).toBe(expected);
    expect(field.value).toContain("/partners?terms=p-req-1");
  });

  it("maps search serviceSpecializationIds into term rows for a specialist target", async () => {
    mount(specialistFromSearch);
    expect(screen.getByRole("heading", { name: "Запросить условия" })).toBeInTheDocument();
    expect(screen.queryByText(NO_WORKING_DIRECTIONS_MESSAGE)).toBeNull();
    expect(screen.getByLabelText("Процент: Плитка")).toBeInTheDocument();
    expect(screen.getByLabelText("Процент: Напольные покрытия")).toBeInTheDocument();
    expect(screen.getByLabelText("Процент: Двери")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Отправить запрос" })).toBeEnabled();
    await waitFor(() => expect(screen.getByLabelText("Количество покупок")).toHaveValue(4));
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    await waitFor(() => expect(inviteCall()).toBeTruthy());
    const body = inviteCall()![1].body;
    expect(body.terms).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ category: "tiles" }),
        expect.objectContaining({ category: "flooring" }),
        expect.objectContaining({ category: "doors" }),
      ]),
    );
    expect(body).toMatchObject({
      direction: "INVITER_ISSUES",
      cooperationRequest: true,
      certificatePolicy: expect.objectContaining({ purchaseLimit: 4 }),
    });
  });

  it("maps search productCategoryIds into term rows when products are set", async () => {
    mount(specialistProductIds);
    expect(screen.queryByText(NO_WORKING_DIRECTIONS_MESSAGE)).toBeNull();
    expect(screen.getByLabelText("Процент: Плитка")).toBeInTheDocument();
    expect(screen.getByLabelText("Процент: Двери")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Количество покупок")).toHaveValue(4));
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    await waitFor(() => expect(inviteCall()).toBeTruthy());
    expect(inviteCall()![1].body.terms).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ category: "tiles" }),
        expect.objectContaining({ category: "flooring" }),
        expect.objectContaining({ category: "doors" }),
      ]),
    );
  });

  it("shows API send errors next to the submit button with focus and live region", async () => {
    const backendMessage = "Условия получения задаёт принимающая сторона";
    api.mockImplementation(async (url: string) => {
      if (String(url).includes("certificate-policy")) return workspace;
      if (url === "/api/partnership/invite") {
        throw new RemcardApiError(400, backendMessage, { error: backendMessage });
      }
      return { ok: true };
    });
    mount();
    await waitFor(() => expect(screen.getByLabelText("Количество покупок")).toHaveValue(4));
    const submit = screen.getByRole("button", { name: "Отправить запрос" });
    const scrollSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy;
    await userEvent.click(submit);
    const alert = await screen.findByTestId("partner-invite-error");
    expect(alert).toHaveTextContent(backendMessage);
    expect(alert).toHaveAttribute("role", "alert");
    expect(alert).toHaveAttribute("aria-live", "assertive");
    expect(
      Boolean(alert.compareDocumentPosition(submit) & Node.DOCUMENT_POSITION_FOLLOWING),
    ).toBe(true);
    await waitFor(() => expect(alert).toHaveFocus());
    expect(scrollSpy).toHaveBeenCalled();
    expect(inviteCall()).toBeTruthy();
    expect(inviteCall()![1].body).toMatchObject({
      direction: "INVITER_ISSUES",
      cooperationRequest: true,
      terms: expect.any(Array),
      certificatePolicy: expect.objectContaining({ purchaseLimit: 4 }),
    });
  });
});
