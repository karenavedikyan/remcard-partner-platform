import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PartnerLinkInvitePanel } from "./PartnerLinkInvitePanel";
import type { ProProfileResponse } from "@/lib/types";

const fetchMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api-client", () => ({
  RemcardApiError: class extends Error {},
  remcardFetch: fetchMock,
}));
vi.mock("@/lib/config", () => ({ getAppUrl: () => "http://127.0.0.1:4312" }));

function profile(): ProProfileResponse {
  return {
    user: {
      id: "sender",
      displayName: "Проверка",
      partnerType: "COMPANY",
      partnerActivities: ["SERVICE"],
      storeCategories: ["doors"],
      specializations: [],
    },
    organization: null,
  } as unknown as ProProfileResponse;
}

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (_path, options) =>
    options?.method === "POST"
      ? {
          token: "dir-token",
          previewPath: "/invite/dir-token",
          expiresAt: "2099-01-01T00:00:00Z",
        }
      : {
          active: { items: [], nextCursor: null },
          archive: { items: [], nextCursor: null },
          activeLimit: 50,
        },
  );
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
});

describe("PartnerLinkInvitePanel direction switcher", () => {
  it("defaults to incoming and shows the cabinet hint under the partner fields", async () => {
    const user = userEvent.setup();
    render(<PartnerLinkInvitePanel meProfile={profile()} wizard />);
    await user.type(screen.getByRole("textbox", { name: /^Имя или название/ }), "Дом материалов");
    expect(screen.getByTestId("link-invite-direction")).toHaveAttribute("data-dir", "incoming");
    expect(screen.getByTestId("link-invite-direction-hint")).toHaveTextContent(
      /Проценты на последнем шаге — условия, которые вы для него задаёте/,
    );
    expect(screen.getByTestId("link-invite-direction-incoming")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Предполагаемый тип партнёра" }),
      "STORE",
    );
    expect(screen.getByTestId("link-invite-direction")).toHaveAttribute("data-dir", "incoming");
  });

  it("hides the direction block outside the terms wizard and in agent discussion invite", async () => {
    render(<PartnerLinkInvitePanel meProfile={profile()} />);
    expect(screen.queryByTestId("link-invite-direction")).toBeNull();
    expect(screen.queryByTestId("link-invite-direction-incoming")).toBeNull();

    const { AgentDiscussionInviteWizard } = await import("./AgentDiscussionInviteWizard");
    const { unmount } = render(
      <AgentDiscussionInviteWizard
        recipientLabel=""
        cooperationSubject=""
        onRecipientLabelChange={() => undefined}
        onCooperationSubjectChange={() => undefined}
        creating={false}
        error=""
        onCreate={() => undefined}
      />,
    );
    expect(screen.getByTestId("agent-discussion-invite-wizard")).toBeInTheDocument();
    expect(screen.queryByTestId("link-invite-direction")).toBeNull();
    expect(screen.queryByText("Кто кого рекомендует")).toBeNull();
    unmount();
  });

  it("sends outgoing in the create body and shows the review line", async () => {
    const user = userEvent.setup();
    render(<PartnerLinkInvitePanel meProfile={profile()} wizard />);
    await user.type(screen.getByRole("textbox", { name: /^Имя или название/ }), "Партнёр");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Предполагаемый тип партнёра" }),
      "MASTER",
    );
    await user.click(screen.getByTestId("link-invite-direction-outgoing"));
    expect(screen.getByTestId("link-invite-direction")).toHaveAttribute("data-dir", "outgoing");
    expect(screen.getByTestId("link-invite-direction-hint")).toHaveTextContent(
      /Проценты на последнем шаге — условия для ваших клиентов/,
    );

    await user.click(screen.getByRole("button", { name: "Далее: сообщение" }));
    fireEvent.change(screen.getByRole("textbox", { name: /^Текст приглашения/ }), {
      target: { value: "Текст с направлением" },
    });
    await user.click(screen.getByRole("button", { name: "Далее: проверить" }));

    expect(screen.getByTestId("invite-review-direction")).toHaveAttribute("data-dir", "outgoing");
    expect(screen.getByTestId("invite-review-direction")).toHaveTextContent(
      /Мы рекомендуем · ваши клиенты → партнёр/,
    );

    await user.click(screen.getByRole("button", { name: "Создать приглашение" }));
    await screen.findByTestId("partner-link-invite-ready");

    const post = fetchMock.mock.calls.find((call) => call[1]?.method === "POST");
    expect(post?.[1]?.body).toEqual(
      expect.objectContaining({
        intendedPartnerType: "MASTER",
        direction: "outgoing",
      }),
    );
    expect(screen.getByTestId("invite-ready-direction")).toHaveAttribute("data-dir", "outgoing");
  });

  it("survives a create response without direction and keeps the submitted review line", async () => {
    fetchMock.mockImplementation(async (_path, options) =>
      options?.method === "POST"
        ? {
            token: "nodir-tok",
            previewPath: "/invite/nodir-tok",
            expiresAt: "2099-01-01T00:00:00Z",
            // no direction field from backend
          }
        : {
            active: { items: [], nextCursor: null },
            archive: { items: [], nextCursor: null },
            activeLimit: 50,
          },
    );
    const user = userEvent.setup();
    render(<PartnerLinkInvitePanel meProfile={profile()} wizard />);
    await user.type(screen.getByRole("textbox", { name: /^Имя или название/ }), "Партнёр");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Предполагаемый тип партнёра" }),
      "COMPANY",
    );
    await user.click(screen.getByTestId("link-invite-direction-outgoing"));
    await user.click(screen.getByRole("button", { name: "Далее: сообщение" }));
    fireEvent.change(screen.getByRole("textbox", { name: /^Текст приглашения/ }), {
      target: { value: "Без echo direction" },
    });
    await user.click(screen.getByRole("button", { name: "Далее: проверить" }));
    expect(screen.getByTestId("invite-review-direction")).toHaveTextContent(/Мы рекомендуем/);
    await user.click(screen.getByRole("button", { name: "Создать приглашение" }));
    expect(await screen.findByTestId("partner-link-invite-ready")).toBeInTheDocument();
    expect(screen.getByTestId("invite-ready-direction")).toHaveAttribute("data-dir", "outgoing");
  });

  it("keeps incoming as the default when creating for a store", async () => {
    const user = userEvent.setup();
    render(<PartnerLinkInvitePanel meProfile={profile()} wizard />);
    await user.type(screen.getByRole("textbox", { name: /^Имя или название/ }), "Магазин");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Предполагаемый тип партнёра" }),
      "COMPANY",
    );
    await user.click(screen.getByRole("button", { name: "Далее: сообщение" }));
    fireEvent.change(screen.getByRole("textbox", { name: /^Текст приглашения/ }), {
      target: { value: "Входящее направление" },
    });
    await user.click(screen.getByRole("button", { name: "Далее: проверить" }));
    expect(screen.getByTestId("invite-review-direction")).toHaveTextContent(
      /Нас рекомендуют · клиенты партнёра → вы/,
    );
    await user.click(screen.getByRole("button", { name: "Создать приглашение" }));
    await screen.findByTestId("partner-link-invite-ready");
    const post = fetchMock.mock.calls.find((call) => call[1]?.method === "POST");
    expect(post?.[1]?.body.direction).toBe("incoming");
  });
});
