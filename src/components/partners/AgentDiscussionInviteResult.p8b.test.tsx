import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AgentDiscussionInviteResult,
  buildDiscussionInviteShareText,
} from "./AgentDiscussionInviteResult";
import { detectMiniAppHost } from "@/lib/mini-app/host";

const css = readFileSync(path.join(__dirname, "AgentDiscussionInviteResult.module.css"), "utf8");

const snapshot = {
  recipientLabel: "Студия света",
  cooperationSubject: "Обсудим свет для клиентов",
  url: "https://app.test/invite/discussion/tok-1",
  expiresAt: "2026-12-01T00:00:00.000Z",
};

const requiredHandlers = {
  onToggleShare: vi.fn(),
  onOpenInviteCard: vi.fn(),
  formatExpiry: () => "1 декабря 2026 г.",
};

describe("AgentDiscussionInviteResult P8b / P12 ready composition", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete (window as { WebApp?: unknown }).WebApp;
  });

  it("builds share text from snapshot message + actual URL", () => {
    expect(buildDiscussionInviteShareText(snapshot)).toBe(
      "Обсудим свет для клиентов\n\nhttps://app.test/invite/discussion/tok-1",
    );
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("overflow-wrap: anywhere");
  });

  it("renders R1 ready order: message, share, open-card; URL only inside share", async () => {
    const onToggleShare = vi.fn();
    const onOpenInviteCard = vi.fn();
    render(
      <AgentDiscussionInviteResult
        snapshot={snapshot}
        shareOpen={false}
        status=""
        proposedTerms={null}
        {...requiredHandlers}
        onToggleShare={onToggleShare}
        onOpenInviteCard={onOpenInviteCard}
      />,
    );

    expect(screen.getByTestId("agent-discussion-invite-ready")).toHaveAttribute(
      "data-ready-composition",
      "r1",
    );
    expect(screen.getByRole("heading", { name: /Теперь передайте приглашение/i })).toHaveFocus();
    expect(screen.getByTestId("agent-discussion-invite-ready-message")).toHaveTextContent(
      "Обсудим свет для клиентов",
    );
    expect(screen.queryByTestId("agent-discussion-invite-ready-terms")).not.toBeInTheDocument();
    expect(screen.queryByTestId("discussion-invite-created-url")).not.toBeInTheDocument();
    expect(screen.queryByTestId("agent-discussion-invite-share-panel")).not.toBeInTheDocument();
    expect(screen.queryByText(/отправлено/i)).not.toBeInTheDocument();

    await userEvent.click(screen.getByTestId("agent-discussion-invite-share"));
    expect(onToggleShare).toHaveBeenCalled();
    await userEvent.click(screen.getByTestId("agent-discussion-invite-open-card"));
    expect(onOpenInviteCard).toHaveBeenCalled();
    // P16: frozen R1 ready has no «Создать ещё» on this surface.
    expect(screen.queryByTestId("agent-discussion-invite-create-another")).not.toBeInTheDocument();
  });

  it("omits proposed-terms card when API provides none (no invented terms)", () => {
    render(
      <AgentDiscussionInviteResult
        snapshot={snapshot}
        shareOpen={false}
        status=""
        proposedTerms={null}
        {...requiredHandlers}
      />,
    );
    expect(screen.queryByTestId("agent-discussion-invite-ready-terms")).not.toBeInTheDocument();
  });

  it("shows proposed-terms only when a real value is supplied", () => {
    render(
      <AgentDiscussionInviteResult
        snapshot={snapshot}
        shareOpen={false}
        status=""
        proposedTerms="Предлагаю рекомендовать товары своим клиентам."
        {...requiredHandlers}
      />,
    );
    expect(screen.getByTestId("agent-discussion-invite-ready-terms")).toHaveTextContent(
      "Предлагаю рекомендовать товары своим клиентам.",
    );
  });

  it("resets hub modal scrollport so ready hero is not clipped after wizard create", () => {
    const port = document.createElement("div");
    Object.defineProperty(port, "scrollHeight", { configurable: true, get: () => 2000 });
    Object.defineProperty(port, "clientHeight", { configurable: true, get: () => 400 });
    port.style.overflowY = "auto";
    port.scrollTop = 480;
    document.body.appendChild(port);

    const { unmount } = render(
      <AgentDiscussionInviteResult
        snapshot={snapshot}
        shareOpen={false}
        status=""
        {...requiredHandlers}
      />,
      { container: port },
    );

    expect(port.scrollTop).toBeLessThan(480);
    expect(screen.getByRole("heading", { name: /Теперь передайте приглашение/i })).toBeVisible();
    unmount();
    port.remove();
  });

  it("shows share textarea + URL field when share is open", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(
      <AgentDiscussionInviteResult
        snapshot={snapshot}
        shareOpen
        status="Приглашение передано"
        {...requiredHandlers}
      />,
    );
    expect(screen.getByTestId("agent-discussion-invite-share-text")).toHaveValue(
      buildDiscussionInviteShareText(snapshot),
    );
    expect(screen.getByTestId("discussion-invite-created-url")).toHaveValue(snapshot.url);
    expect(screen.getByTestId("agent-discussion-invite-share-status")).toHaveTextContent(
      "Приглашение передано",
    );
    await userEvent.click(screen.getByTestId("agent-discussion-invite-copy-message"));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(buildDiscussionInviteShareText(snapshot));
      expect(screen.getByTestId("agent-discussion-invite-copy-message-status")).toHaveTextContent(
        "Скопировано. Можно вставить в сообщение.",
      );
    });
  });

  it("copies only the URL through the link copy button", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<AgentDiscussionInviteResult snapshot={snapshot} shareOpen {...requiredHandlers} />);
    await userEvent.click(screen.getByTestId("agent-discussion-invite-copy-url"));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(snapshot.url);
      expect(screen.getByTestId("agent-discussion-invite-copy-url-status")).toHaveTextContent(
        "Ссылка скопирована",
      );
    });
  });

  it("prefers host copyFn over navigator.clipboard", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    const copyFn = vi.fn().mockResolvedValue(true);
    render(
      <AgentDiscussionInviteResult
        snapshot={snapshot}
        shareOpen
        copyFn={copyFn}
        {...requiredHandlers}
      />,
    );
    await userEvent.click(screen.getByTestId("agent-discussion-invite-copy-message"));
    await waitFor(() => {
      expect(copyFn).toHaveBeenCalledWith(buildDiscussionInviteShareText(snapshot));
    });
    expect(writeText).not.toHaveBeenCalled();
  });

  it("uses execCommand after MAX host adapter rejects navigator.clipboard (Android WebView)", async () => {
    window.WebApp = {
      initData: "auth_date=1",
      ready: () => undefined,
    };
    const hostCopyFn = detectMiniAppHost("max")?.copyToClipboard;
    expect(hostCopyFn).toBeTypeOf("function");

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    vi.spyOn(document, "execCommand").mockReturnValue(true);

    render(
      <AgentDiscussionInviteResult
        snapshot={snapshot}
        shareOpen
        copyFn={hostCopyFn}
        {...requiredHandlers}
      />,
    );
    await userEvent.click(screen.getByTestId("agent-discussion-invite-copy-message"));
    await waitFor(() => {
      expect(screen.getByTestId("agent-discussion-invite-copy-message-status")).toHaveTextContent(
        "Скопировано. Можно вставить в сообщение.",
      );
    });
    expect(document.execCommand).toHaveBeenCalledWith("copy");
  });

  it("shows manual-copy guidance when clipboard and execCommand both fail", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    vi.spyOn(document, "execCommand").mockReturnValue(false);
    render(<AgentDiscussionInviteResult snapshot={snapshot} shareOpen {...requiredHandlers} />);
    await userEvent.click(screen.getByTestId("agent-discussion-invite-copy-message"));
    await waitFor(() => {
      expect(screen.getByTestId("agent-discussion-invite-copy-message-status")).toHaveTextContent(
        "Не удалось скопировать автоматически. Текст выделен: скопируйте его вручную.",
      );
    });
    expect(document.activeElement).toBe(screen.getByTestId("agent-discussion-invite-share-text"));
  });
});
