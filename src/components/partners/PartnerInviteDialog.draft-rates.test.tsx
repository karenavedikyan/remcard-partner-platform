import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PartnerInviteDialog } from "./PartnerInviteDialog";
import type { PartnerSearchResult, ProProfileResponse } from "@/lib/types";

const api = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/api-client", () => ({
  remcardFetch: api,
  RemcardApiError: class RemcardApiError extends Error {},
}));

const target = (id: string) =>
  ({
    id,
    displayName: `Партнёр ${id}`,
    partnerType: "COMPANY",
    city: "Казань",
    storeCategories: ["doors"],
    specializations: [],
    organizationName: null,
  }) as unknown as PartnerSearchResult;

const me = {
  user: {
    id: "me",
    partnerType: "COMPANY",
    partnerActivities: ["SERVICE", "STORE"],
    storeCategories: ["doors", "flooring", "paint"],
    specializations: [],
    displayName: "Я",
  },
  organization: { id: "org", name: "Мы", catalogStatus: "APPROVED" },
  programs: [],
} as unknown as ProProfileResponse;

const workspace = {
  general: {
    effective: {
      validityDays: 30,
      purchaseLimit: 2,
      minimumPurchaseAmount: null,
      promotionsCompatible: true,
      exclusionsText: null,
    },
  },
};

beforeEach(() => {
  api.mockReset().mockImplementation(async (url: string) =>
    String(url).includes("certificate-policy") ? workspace : { ok: true },
  );
});

function dialog(
  t: PartnerSearchResult,
  initialDirection: "INVITER_RECEIVES" | "INVITER_ISSUES" = "INVITER_RECEIVES",
) {
  return (
    <PartnerInviteDialog
      target={t}
      meProfile={me}
      busy={false}
      onClose={() => undefined}
      onSent={() => undefined}
      showSentState
      audience="business-company-r04"
      initialDirection={initialDirection}
    />
  );
}

const percent = (label: string) => screen.getByLabelText(`Процент: ${label}`) as HTMLInputElement;

async function setPercent(label: string, value: string) {
  const input = percent(label);
  await userEvent.clear(input);
  await userEvent.type(input, value);
}

async function fillDraft() {
  await waitFor(() => expect(screen.getByLabelText("Количество покупок")).toHaveValue(2));
  await setPercent("Двери", "5");
  await setPercent("Напольные покрытия", "0");
  await setPercent("Краска / ЛКМ", "7");
  fireEvent.change(screen.getByLabelText("Срок скидки, дней"), { target: { value: "30" } });
  await userEvent.type(screen.getByLabelText(/Комментарий к приглашению/), "Строка 1{enter}Строка 2");
}

const invitePosts = () => api.mock.calls.filter(([url]) => url === "/api/partnership/invite");

describe("PartnerInviteDialog receiving draft (direction fixed from the card row)", () => {
  it("keeps 5/0/7, limits and the multiline comment with no switcher", async () => {
    render(dialog(target("t-1")));
    expect(screen.queryByRole("radio")).toBeNull();
    await fillDraft();
    expect(percent("Двери").value).toBe("5");
    expect(percent("Напольные покрытия").value).toBe("0");
    expect(percent("Краска / ЛКМ").value).toBe("7");
    expect(screen.getByLabelText("Срок скидки, дней")).toHaveValue(30);
    expect(screen.getByLabelText("Количество покупок")).toHaveValue(2);
    expect((screen.getByLabelText(/Комментарий к приглашению/) as HTMLTextAreaElement).value).toBe(
      "Строка 1\nСтрока 2",
    );
    expect(invitePosts()).toHaveLength(0);
  });

  it("keeps an excluded category excluded, distinct from 0%, and sends exactly the draft", async () => {
    render(dialog(target("t-1")));
    await fillDraft();
    await userEvent.click(screen.getByRole("checkbox", { name: "Краска / ЛКМ: Исключить" }));

    const doors = screen.getByRole("checkbox", { name: "Двери: Исключить" }) as HTMLInputElement;
    const flooring = screen.getByRole("checkbox", {
      name: "Напольные покрытия: Исключить",
    }) as HTMLInputElement;
    const paint = screen.getByRole("checkbox", { name: "Краска / ЛКМ: Исключить" }) as HTMLInputElement;
    expect([doors.checked, flooring.checked, paint.checked]).toEqual([false, false, true]);
    expect(percent("Напольные покрытия").value).toBe("0");
    expect(screen.getByText("Категория не участвует")).toBeInTheDocument();
    expect(screen.queryByLabelText("Процент: Краска / ЛКМ")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    await waitFor(() => expect(invitePosts()).toHaveLength(1));
    const body = invitePosts()[0]![1].body;
    expect(body.direction).toBe("INVITER_RECEIVES");
    const byCategory = (key: string) => body.terms.find((t: { category: string }) => t.category === key);
    expect(byCategory("doors")).toMatchObject({ storePercent: 5 });
    expect(byCategory("doors").isExcluded).toBeFalsy();
    expect(byCategory("flooring")).toMatchObject({ storePercent: 0 });
    expect(byCategory("flooring").isExcluded).toBeFalsy();
    expect(byCategory("paint")).toMatchObject({ isExcluded: true });
    expect(body.note).toBe("Строка 1\nСтрока 2");
  });

  it("guards dirty cancel without a direction switch", async () => {
    render(dialog(target("t-1")));
    await fillDraft();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(await screen.findByRole("button", { name: "Продолжить редактирование" }));
    expect(percent("Двери").value).toBe("5");
    expect(percent("Напольные покрытия").value).toBe("0");
    expect(percent("Краска / ЛКМ").value).toBe("7");
  });

  it("lets the issuer direction author and send own terms for the partner categories", async () => {
    render(dialog(target("t-1"), "INVITER_ISSUES"));
    expect(screen.getByRole("heading", { name: "Запросить условия" })).toBeInTheDocument();
    // Partner (receiver) categories only — not the inviter's full store catalog.
    expect(screen.getByLabelText("Процент: Двери")).toBeInTheDocument();
    expect(screen.queryByLabelText("Процент: Напольные покрытия")).toBeNull();
    expect(screen.queryByLabelText("Процент: Краска / ЛКМ")).toBeNull();
    await waitFor(() => expect(screen.getByLabelText("Количество покупок")).toHaveValue(2));
    await setPercent("Двери", "9");
    fireEvent.change(screen.getByLabelText("Срок скидки, дней"), { target: { value: "21" } });
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    await waitFor(() => expect(invitePosts()).toHaveLength(1));
    const body = invitePosts()[0]![1].body;
    expect(body.direction).toBe("INVITER_ISSUES");
    expect(body.cooperationRequest).toBe(true);
    expect(body.terms).toEqual(
      expect.arrayContaining([expect.objectContaining({ category: "doors", storePercent: 9 })]),
    );
    expect(body.certificatePolicy).toMatchObject({
      validityDays: 21,
      purchaseLimit: 2,
    });
  });

  it("does not reuse the draft for a different target", async () => {
    const { rerender } = render(dialog(target("t-1")));
    await fillDraft();
    rerender(dialog(target("t-2")));
    expect(percent("Двери").value).toBe("10");
    expect(percent("Напольные покрытия").value).toBe("10");
    expect(percent("Краска / ЛКМ").value).toBe("10");
  });

  it("starts from defaults in a new invitation after a successful send", async () => {
    const first = render(dialog(target("t-1")));
    await fillDraft();
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    await waitFor(() => expect(invitePosts()).toHaveLength(1));
    first.unmount();
    render(dialog(target("t-1")));
    expect(percent("Двери").value).toBe("10");
    expect(percent("Краска / ЛКМ").value).toBe("10");
  });
});
