import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PartnerInviteDialog } from "./PartnerInviteDialog";
import type { PartnerSearchResult, ProProfileResponse } from "@/lib/types";
import { PARTNERSHIP_ALREADY_EXISTS_GUIDANCE } from "@/lib/mini-app/mini-cert-blocked";
import { RemcardApiError } from "@/lib/api-client";
import { INVITE_DIRECTION_ONLY_HINT } from "@/lib/partner-directions/cooperation-lines";
import { REQUEST_WITH_TERMS_HINT } from "@/lib/partner-directions/request-with-terms";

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
  id: "t-company", displayName: "Опт Групп", partnerType: "COMPANY",
  city: "Казань", storeCategories: ["doors"], specializations: [], organizationName: null,
} as unknown as PartnerSearchResult;
const agentTarget = {
  id: "t-agent", displayName: "Дизайнер Ирина", partnerType: "SPECIALIST",
  city: null, storeCategories: [], specializations: [], organizationName: null,
  canReceiveCertificates: false,
} as unknown as PartnerSearchResult;

function profile(partnerType: string, activities: string[]) {
  return {
    user: { id: "me", partnerType, partnerActivities: activities, displayName: "Мой магазин",
      storeCategories: ["doors", "flooring"], specializations: [] },
    organization: { id: "org", name: "Мы", catalogStatus: "APPROVED" }, programs: [],
  } as unknown as ProProfileResponse;
}

const workspace = {
  general: { effective: { validityDays: 30, purchaseLimit: 4, minimumPurchaseAmount: 500,
    promotionsCompatible: true, exclusionsText: "Сантехника" } },
};

beforeEach(() => {
  routerPush.mockReset();
  api.mockReset().mockImplementation(async (url: string) => {
    if (String(url).includes("certificate-policy")) return workspace;
    return { ok: true };
  });
});

function mount(opts: {
  me?: ProProfileResponse;
  target?: PartnerSearchResult;
  audience?: "business-store-r04" | "business-company-r04" | "specialist-r04";
  initialDirection?: "INVITER_RECEIVES" | "INVITER_ISSUES";
} = {}) {
  const onClose = vi.fn();
  const onSent = vi.fn();
  render(
    <PartnerInviteDialog
      target={opts.target ?? company}
      meProfile={opts.me ?? profile("STORE", ["STORE"])}
      busy={false}
      onClose={onClose}
      onSent={onSent}
      showSentState
      audience={opts.audience ?? "business-store-r04"}
      initialDirection={opts.initialDirection ?? "INVITER_RECEIVES"}
    />,
  );
  return { onClose, onSent };
}

function inviteCall() {
  return api.mock.calls.find(([url]) => url === "/api/partnership/invite");
}

describe("PartnerInviteDialog directions", () => {
  it("has no direction switcher and shows the invite context from the chosen row", () => {
    mount({ initialDirection: "INVITER_RECEIVES" });
    expect(screen.queryByTestId("partner-invite-direction")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByText("Кто кого рекомендует")).toBeNull();
    expect(screen.getByRole("heading", { name: "Пригласить рекомендовать нас" })).toBeInTheDocument();
    const context = screen.getByTestId("partner-invite-direction-context");
    expect(context).toHaveTextContent('Клиенты «Опт Групп» → «Мы»');
    expect(context).toHaveTextContent(INVITE_DIRECTION_ONLY_HINT);
    expect(screen.queryByTestId("partner-direct-invite-target")).toBeNull();
    expect(screen.queryByText(/Партнёр уже в RemCard/)).toBeNull();
  });

  it("shows the issuing context when opened from «Мы рекомендуем»", () => {
    mount({ initialDirection: "INVITER_ISSUES" });
    expect(screen.getByRole("heading", { name: "Запросить условия" })).toBeInTheDocument();
    const context = screen.getByTestId("partner-invite-direction-context");
    expect(context).toHaveTextContent('Ваши клиенты → «Опт Групп» · вы предлагаете свои условия');
    expect(context).toHaveTextContent(REQUEST_WITH_TERMS_HINT);
  });

  it("orders blocks like the prototype: tiles, rates with Исключить, collapsed Ограничения, comment", () => {
    mount();
    const dialog = screen.getByTestId("partner-direct-invite-dialog");
    const order = [
      screen.getByRole("heading", { name: "Пригласить рекомендовать нас" }),
      screen.getByTestId("partner-invite-direction-context"),
      screen.getByTestId("partner-invite-offer-tiles"),
      screen.getByTestId("partner-invite-published-terms"),
      screen.getByTestId("partner-invite-restrictions"),
      screen.getByLabelText(/Комментарий к приглашению/),
      screen.getByRole("button", { name: "Отправить запрос" }),
      screen.getByRole("button", { name: "Отмена" }),
    ];
    for (let i = 1; i < order.length; i += 1) {
      expect(
        Boolean(order[i - 1]!.compareDocumentPosition(order[i]!) & Node.DOCUMENT_POSITION_FOLLOWING),
      ).toBe(true);
    }
    expect(dialog).toHaveTextContent("скидка клиенту + бонус партнёру");
    expect(screen.getByText("Срок, дней")).toBeInTheDocument();
    expect(screen.getByText("Покупок")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Двери: Исключить" })).not.toBeChecked();
    expect(screen.getAllByText("Исключить").length).toBeGreaterThanOrEqual(1);
    const restrictions = screen.getByTestId("partner-invite-restrictions");
    expect(restrictions).not.toHaveAttribute("open");
    expect(within(restrictions).getByText("Ограничения")).toBeInTheDocument();
    expect(screen.queryByText("Условия сертификата для этого приглашения")).toBeNull();
  });

  it("sends the receiving offer with exact per-category percents, 0% kept distinct from exclusion, and restrictions", async () => {
    mount();
    await waitFor(() => expect(screen.getByLabelText("Количество покупок")).toHaveValue(4));
    const doorsToggle = screen.getByRole("checkbox", { name: "Двери: Исключить" }) as HTMLInputElement;
    const flooringToggle = screen.getByRole("checkbox", {
      name: "Напольные покрытия: Исключить",
    }) as HTMLInputElement;
    expect(doorsToggle.checked).toBe(false);
    expect(flooringToggle.checked).toBe(false);
    const doorsPercent = screen.getByLabelText("Процент: Двери");
    await userEvent.clear(doorsPercent);
    await userEvent.type(doorsPercent, "0");
    await userEvent.click(flooringToggle);
    expect(flooringToggle.checked).toBe(true);
    expect(screen.queryByLabelText("Процент: Напольные покрытия")).toBeNull();
    expect(screen.getByText("Категория не участвует")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Срок скидки, дней"), { target: { value: "14" } });
    await userEvent.type(screen.getByLabelText(/Комментарий к приглашению/), "Первая строка{enter}Вторая строка");
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    await waitFor(() => expect(inviteCall()).toBeTruthy());
    const body = inviteCall()![1].body;
    expect(body).toMatchObject({
      targetUserId: "t-company",
      direction: "INVITER_RECEIVES",
      note: "Первая строка\nВторая строка",
      certificatePolicy: {
        validityDays: 14, purchaseLimit: 4, minimumPurchaseAmount: 500,
        promotionsCompatible: true, exclusionsText: "Сантехника",
      },
    });
    const doors = body.terms.find((t: { category: string }) => t.category === "doors");
    const flooring = body.terms.find((t: { category: string }) => t.category === "flooring");
    expect(doors).toMatchObject({ storePercent: 0 });
    expect(doors.isExcluded).toBeFalsy();
    expect(flooring).toMatchObject({ isExcluded: true });
    expect(await screen.findByTestId("partner-direct-invite-ready")).toBeInTheDocument();
  });

  it("blocks send when every category is excluded", async () => {
    mount();
    await waitFor(() =>
      expect(screen.getByRole("checkbox", { name: "Двери: Исключить" })).toBeInTheDocument(),
    );
    for (const name of ["Двери: Исключить", "Напольные покрытия: Исключить"]) {
      await userEvent.click(screen.getByRole("checkbox", { name }));
    }
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Отметьте хотя бы одну категорию без исключения",
    );
    expect(inviteCall()).toBeUndefined();
  });

  it("gives every per-category percent input a unique id and an accessible name carrying its category", () => {
    mount();
    const inputs = screen.getAllByLabelText(/^Процент: /) as HTMLInputElement[];
    expect(inputs.length).toBeGreaterThanOrEqual(2);
    expect(new Set(inputs.map((input) => input.id)).size).toBe(inputs.length);
    const names = inputs.map((input) => input.getAttribute("aria-label"));
    expect(new Set(names).size).toBe(inputs.length);
    expect(names.every((name) => name?.startsWith("Процент: "))).toBe(true);
    expect(screen.getByRole("spinbutton", { name: "Процент: Двери" })).toBe(inputs[0]);
    for (const input of inputs) {
      expect(input.labels).toHaveLength(1);
    }
  });

  it("prefills restrictions from general terms but keeps what the user already edited", async () => {
    mount();
    const validity = screen.getByLabelText("Срок скидки, дней");
    await userEvent.clear(validity);
    await userEvent.type(validity, "9");
    await waitFor(() => expect(api).toHaveBeenCalled());
    expect(validity).toHaveValue(9);
  });

  it("keeps Ограничения collapsed until opened and exposes nested fields", async () => {
    mount();
    const restrictions = screen.getByTestId("partner-invite-restrictions") as HTMLDetailsElement;
    expect(restrictions.open).toBe(false);
    await userEvent.click(within(restrictions).getByText("Ограничения"));
    expect(restrictions.open).toBe(true);
    expect(within(restrictions).getByLabelText("Покупка от, ₽")).toBeInTheDocument();
    expect(within(restrictions).getByText("Суммируется с другими скидками")).toBeInTheDocument();
    expect(within(restrictions).getByLabelText("Исключения")).toBeInTheDocument();
  });

  it("sends a request with own terms when the inviter will recommend", async () => {
    mount({ initialDirection: "INVITER_ISSUES" });
    expect(screen.getByTestId("partner-invite-offer-tiles")).toBeInTheDocument();
    expect(screen.getByTestId("partner-invite-published-terms")).toBeInTheDocument();
    expect(screen.getByTestId("partner-invite-restrictions")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Количество покупок")).toHaveValue(4));
    const doors = screen.getByLabelText("Процент: Двери");
    await userEvent.clear(doors);
    await userEvent.type(doors, "12");
    fireEvent.change(screen.getByLabelText("Срок скидки, дней"), { target: { value: "14" } });
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    await waitFor(() => expect(inviteCall()).toBeTruthy());
    const body = inviteCall()![1].body;
    expect(body).toMatchObject({
      targetUserId: "t-company",
      direction: "INVITER_ISSUES",
      cooperationRequest: true,
      note: null,
      certificatePolicy: {
        validityDays: 14,
        purchaseLimit: 4,
      },
    });
    expect(body.terms).toEqual(
      expect.arrayContaining([expect.objectContaining({ category: "doors", storePercent: 12 })]),
    );
  });

  it("limits the note to 1000 characters", () => {
    mount();
    expect(screen.getByLabelText(/Комментарий к приглашению/)).toHaveAttribute("maxlength", "1000");
  });

  it("fixes receiving when the target cannot receive recommendations", () => {
    mount({ target: agentTarget, initialDirection: "INVITER_RECEIVES" });
    expect(screen.getByTestId("partner-invite-direction-context")).toHaveTextContent(
      'Клиенты «Дизайнер Ирина» → «Мы»',
    );
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("keeps the draft and shows the server error with a retry on failure", async () => {
    api.mockImplementation(async (url: string) => {
      if (String(url).includes("certificate-policy")) return workspace;
      throw new Error("boom");
    });
    mount();
    await userEvent.type(screen.getByLabelText(/Комментарий к приглашению/), "Черновик");
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Не удалось отправить приглашение");
    expect(screen.getByLabelText(/Комментарий к приглашению/)).toHaveValue("Черновик");
    expect(screen.getByRole("button", { name: "Отправить запрос" })).toBeEnabled();
  });

  it("replaces «Партнёрство уже существует» with guidance and action buttons", async () => {
    const { onClose } = mount({
      target: {
        ...company,
        partnershipDirections: {
          outgoing: null,
          incoming: null,
        },
      } as PartnerSearchResult,
      initialDirection: "INVITER_RECEIVES",
    });
    api.mockImplementation(async (url: string) => {
      if (String(url).includes("certificate-policy")) return workspace;
      throw new RemcardApiError(409, "Партнёрство уже существует", {
        error: "Партнёрство уже существует",
        partnershipId: "ps-existing",
      });
    });
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    const alert = await screen.findByTestId("partner-invite-error");
    expect(alert).toHaveTextContent(PARTNERSHIP_ALREADY_EXISTS_GUIDANCE);
    expect(screen.queryByText("Партнёрство уже существует")).toBeNull();
    expect(screen.getByTestId("partner-invite-already-exists-actions")).toBeVisible();

    await userEvent.click(screen.getByTestId("partner-invite-open-partnership"));
    expect(onClose).toHaveBeenCalled();
    expect(routerPush).toHaveBeenCalledWith("/partners?terms=ps-existing");
  });

  it("switches to the other open direction from the already-exists actions", async () => {
    mount({ initialDirection: "INVITER_RECEIVES" });
    api.mockImplementation(async (url: string) => {
      if (String(url).includes("certificate-policy")) return workspace;
      throw new RemcardApiError(409, "Партнёрство уже существует", {
        error: "Партнёрство уже существует",
        partnershipId: "ps-existing",
      });
    });
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    await screen.findByTestId("partner-invite-already-exists-actions");
    await userEvent.click(screen.getByTestId("partner-invite-pick-other-direction"));
    expect(screen.getByTestId("partner-invite-direction-context")).toHaveTextContent(
      'Ваши клиенты → «Опт Групп»',
    );
    expect(screen.queryByTestId("partner-invite-error")).toBeNull();
  });

  it("opens the existing partnership after a 409 without showing the raw error", async () => {
    const { onClose } = mount({
      target: {
        ...company,
        partnershipDirections: {
          outgoing: null,
          incoming: { partnershipId: "ps-existing", status: "ACTIVE" },
        },
      } as PartnerSearchResult,
      // Force the dialog onto the already-existing direction (server race).
      initialDirection: "INVITER_RECEIVES",
    });
    // Existing incoming is filtered out of openDirections — dialog lands on ISSUES.
    expect(screen.getByTestId("partner-invite-direction-context")).toHaveTextContent(
      'Ваши клиенты → «Опт Групп»',
    );
    api.mockImplementation(async (url: string) => {
      if (String(url).includes("certificate-policy")) return workspace;
      throw new RemcardApiError(409, "Партнёрство уже существует", {
        error: "Партнёрство уже существует",
        partnershipId: "ps-existing",
      });
    });
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    await screen.findByTestId("partner-invite-already-exists-actions");
    await userEvent.click(screen.getByTestId("partner-invite-open-partnership"));
    expect(onClose).toHaveBeenCalled();
    expect(routerPush).toHaveBeenCalledWith("/partners?terms=ps-existing");
  });

  it("does not double-submit", async () => {
    let resolve!: (v: unknown) => void;
    api.mockImplementation((url: string) =>
      String(url).includes("certificate-policy") ? Promise.resolve(workspace) : new Promise((r) => { resolve = r; }),
    );
    mount();
    const button = screen.getByRole("button", { name: "Отправить запрос" });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(api.mock.calls.filter(([u]) => u === "/api/partnership/invite")).toHaveLength(1);
    resolve({ ok: true });
  });

  it("keeps the legacy single-direction flow when no audience is given", async () => {
    const onClose = vi.fn();
    render(
      <PartnerInviteDialog target={company} meProfile={profile("STORE", ["STORE"])} busy={false} onClose={onClose} onSent={vi.fn()} />,
    );
    expect(screen.queryByTestId("partner-invite-direction-context")).not.toBeInTheDocument();
    expect(screen.queryByTestId("partner-invite-restrictions")).not.toBeInTheDocument();
    expect(screen.getByTestId("partner-direct-invite-target")).toBeInTheDocument();
  });

  it("uses «Пригласить рекомендовать меня» for the specialist audience", () => {
    mount({
      audience: "specialist-r04",
      me: {
        ...profile("MASTER", ["SERVICE"]),
        organization: null,
        user: {
          ...profile("MASTER", ["SERVICE"]).user,
          displayName: "Мастер Иван",
          storeCategories: [],
          specializations: ["L1-9"],
        },
      },
    });
    expect(screen.getByRole("heading", { name: "Пригласить рекомендовать меня" })).toBeInTheDocument();
  });

  describe("draft protection on Cancel / Escape", () => {
    it("closes at once when nothing was edited", async () => {
      const { onClose } = mount();
      await userEvent.click(screen.getByRole("button", { name: "Отмена" }));
      expect(screen.queryByTestId("partner-invite-discard-confirm")).toBeNull();
      expect(onClose).toHaveBeenCalledOnce();
    });

    it("asks before discarding an edited comment, then Stay keeps every field", async () => {
      const { onClose } = mount();
      await userEvent.type(screen.getByLabelText(/Комментарий к приглашению/), "Строка 1{enter}Строка 2");
      await userEvent.click(screen.getByRole("button", { name: "Отмена" }));
      const confirm = await screen.findByTestId("partner-invite-discard-confirm");
      expect(confirm).toHaveTextContent("Закрыть без сохранения?");
      expect(onClose).not.toHaveBeenCalled();
      await userEvent.click(screen.getByRole("button", { name: "Продолжить редактирование" }));
      expect(screen.queryByTestId("partner-invite-discard-confirm")).toBeNull();
      expect(onClose).not.toHaveBeenCalled();
      expect(screen.getByLabelText(/Комментарий к приглашению/)).toHaveValue("Строка 1\nСтрока 2");
    });

    it("guards the per-invitation restriction fields", async () => {
      const { onClose } = mount();
      const validity = await screen.findByLabelText(/Срок скидки, дней/);
      await waitFor(() => expect(validity).toHaveValue(30));
      await userEvent.clear(validity);
      await userEvent.type(validity, "60");
      await userEvent.click(screen.getByRole("button", { name: "Отмена" }));
      expect(await screen.findByTestId("partner-invite-discard-confirm")).toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();
    });


    it("Discard closes the dialog and sends nothing", async () => {
      const { onClose, onSent } = mount();
      await userEvent.type(screen.getByLabelText(/Комментарий к приглашению/), "Черновик");
      await userEvent.click(screen.getByRole("button", { name: "Отмена" }));
      const confirm = await screen.findByTestId("partner-invite-discard-confirm");
      await userEvent.click(screen.getByRole("button", { name: "Закрыть без сохранения" }));
      expect(onClose).toHaveBeenCalledOnce();
      expect(onSent).not.toHaveBeenCalled();
      expect(api.mock.calls.some(([u]) => u === "/api/partnership/invite")).toBe(false);
    });

    it("Escape asks first when edited and Escape on the confirm keeps the draft", async () => {
      const { onClose } = mount();
      await userEvent.type(screen.getByLabelText(/Комментарий к приглашению/), "x");
      await userEvent.keyboard("{Escape}");
      expect(await screen.findByTestId("partner-invite-discard-confirm")).toBeInTheDocument();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByTestId("partner-invite-discard-confirm")).toBeNull());
      expect(onClose).not.toHaveBeenCalled();
      expect(screen.getByLabelText(/Комментарий к приглашению/)).toHaveValue("x");
    });

    it("a clean Escape closes at once", async () => {
      const { onClose } = mount();
      await userEvent.keyboard("{Escape}");
      expect(onClose).toHaveBeenCalledOnce();
    });
  });
});
