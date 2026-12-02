import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PartnerLinkInvitePanel } from "./PartnerLinkInvitePanel";
import type { ProProfileResponse } from "@/lib/types";

const fetchMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api-client", () => ({
  RemcardApiError: class extends Error {},
  remcardFetch: fetchMock,
}));

function profile(): ProProfileResponse {
  return {
    user: {
      id: "sender",
      displayName: "Проверка",
      partnerType: "COMPANY",
      partnerActivities: ["SERVICE"],
      storeCategories: ["doors", "flooring"],
      specializations: [],
    },
    organization: null,
  } as unknown as ProProfileResponse;
}

async function goToReview() {
  fireEvent.change(screen.getByRole("textbox", { name: /^Имя или название/ }), {
    target: { value: "Партнёр" },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Предполагаемый тип партнёра" }), {
    target: { value: "STORE" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Далее: сообщение" }));
  fireEvent.click(screen.getByRole("button", { name: "Далее: проверить" }));
  await screen.findByTestId("link-invite-review");
}

describe("PartnerLinkInvitePanel include-checkbox terms", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (_path, options) =>
      options?.method === "POST"
        ? {
            token: "qa-token",
            previewPath: "/invite/qa-token",
            expiresAt: "2026-11-16T12:00:00Z",
          }
        : {
            active: { items: [], nextCursor: null },
            archive: { items: [], nextCursor: null },
            activeLimit: 50,
          },
    );
  });

  it("toggles include checkbox, percent field, and recipient preview label", async () => {
    const user = userEvent.setup();
    render(<PartnerLinkInvitePanel meProfile={profile()} wizard />);
    await goToReview();

    const doorsRow = screen.getByTestId("link-invite-category-doors");
    const doorsToggle = within(doorsRow).getByRole("checkbox", { name: "Двери" }) as HTMLInputElement;
    expect(doorsToggle.checked).toBe(true);
    expect(within(doorsRow).getByLabelText("Общий процент по категории")).toBeInTheDocument();

    await user.click(doorsToggle);
    expect(doorsToggle.checked).toBe(false);
    expect(within(doorsRow).queryByLabelText("Общий процент по категории")).toBeNull();
    expect(within(doorsRow).getByText("не участвует")).toBeInTheDocument();
    expect(screen.getByText("Двери: не участвует")).toBeInTheDocument();

    await user.click(doorsToggle);
    expect(doorsToggle.checked).toBe(true);
    expect(within(doorsRow).getByLabelText("Общий процент по категории")).toBeInTheDocument();
  });

  it("posts isExcluded for a turned-off direction and keeps the review edit links", async () => {
    const user = userEvent.setup();
    render(<PartnerLinkInvitePanel meProfile={profile()} wizard />);
    await goToReview();

    expect(screen.getByRole("button", { name: "Изменить имя партнёра" })).toHaveTextContent("Изменить");
    expect(screen.getByRole("button", { name: "Изменить сообщение" })).toHaveTextContent("Изменить");

    await user.click(screen.getByRole("checkbox", { name: "Напольные покрытия" }));
    await user.click(screen.getByRole("button", { name: "Создать приглашение" }));
    await screen.findByTestId("link-invite-created");

    const post = fetchMock.mock.calls.find((call) => call[1]?.method === "POST");
    expect(post?.[1]?.body.terms).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ category: "doors", isExcluded: false }),
        expect.objectContaining({ category: "flooring", isExcluded: true }),
      ]),
    );
  });

  it("keeps the all-off validation message", async () => {
    const user = userEvent.setup();
    render(<PartnerLinkInvitePanel meProfile={profile()} wizard />);
    await goToReview();

    await user.click(screen.getByRole("checkbox", { name: "Двери" }));
    await user.click(screen.getByRole("checkbox", { name: "Напольные покрытия" }));
    await user.click(screen.getByRole("button", { name: "Создать приглашение" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Отметьте хотя бы одну категорию без исключения",
    );
    expect(fetchMock.mock.calls.some(([, options]) => options?.method === "POST")).toBe(false);
  });

  it("uses include checkboxes in the non-wizard panel too", async () => {
    render(<PartnerLinkInvitePanel meProfile={profile()} />);
    fireEvent.change(screen.getByLabelText("Предполагаемый тип партнёра"), {
      target: { value: "AGENT" },
    });
    const doors = await screen.findByRole("checkbox", { name: "Двери" });
    expect(doors).toBeChecked();
    fireEvent.click(doors);
    expect(doors).not.toBeChecked();
    await waitFor(() => expect(screen.getByText("не участвует")).toBeInTheDocument());
  });
});
