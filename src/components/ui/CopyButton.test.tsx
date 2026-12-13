import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRef, useState } from "react";
import { CopyButton, COMPACT_COPY_FAILED_LABEL } from "./CopyButton";
import styles from "./CopyButton.module.css";
import {
  COPY_SUCCESS_HOLD_MS,
  DEFAULT_COPY_ERROR_MESSAGE,
  DEFAULT_COPY_ERROR_MESSAGE_NO_SELECTION,
  resolveCopyErrorMessage,
} from "./useCopyToClipboard";

function stubClipboard(clipboard: { writeText: (text: string) => Promise<void> } | undefined) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: clipboard,
  });
}

function HostWithFallback() {
  const ref = useRef<HTMLTextAreaElement>(null);
  return (
    <div>
      <textarea ref={ref} defaultValue="fallback-text" data-testid="fallback-field" />
      <CopyButton
        value="hello"
        label="Скопировать"
        fallbackTarget={ref}
        successMessage="Скопировано. Можно вставить в сообщение."
        statusTestId="copy-status"
        data-testid="copy-btn"
      />
    </div>
  );
}

describe("resolveCopyErrorMessage", () => {
  it("picks the selected-text wording when a fallback field exists", () => {
    const ref = { current: document.createElement("textarea") };
    expect(resolveCopyErrorMessage(ref)).toBe(DEFAULT_COPY_ERROR_MESSAGE);
  });

  it("picks the manual-select wording when there is no fallback field", () => {
    expect(resolveCopyErrorMessage(undefined)).toBe(DEFAULT_COPY_ERROR_MESSAGE_NO_SELECTION);
    expect(resolveCopyErrorMessage({ current: null })).toBe(DEFAULT_COPY_ERROR_MESSAGE_NO_SELECTION);
  });

  it("keeps an explicit override", () => {
    expect(resolveCopyErrorMessage(undefined, "custom")).toBe("custom");
  });
});

describe("CopyButton", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("goes idle → copied → idle on the hold timer", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard({ writeText });
    render(
      <CopyButton
        value="payload"
        label="Скопировать"
        copiedLabel="Скопировано"
        successMessage="Скопировано. Можно вставить в сообщение."
        statusTestId="copy-status"
        data-testid="copy-btn"
      />,
    );

    const btn = screen.getByTestId("copy-btn");
    expect(btn).toHaveTextContent("Скопировать");
    await user.click(btn);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("payload");
      expect(btn).toHaveTextContent("Скопировано");
      expect(screen.getByTestId("copy-status")).toHaveTextContent(
        "Скопировано. Можно вставить в сообщение.",
      );
    });

    await act(async () => {
      vi.advanceTimersByTime(COPY_SUCCESS_HOLD_MS);
    });

    await waitFor(() => {
      expect(btn).toHaveTextContent("Скопировать");
      expect(screen.getByTestId("copy-status")).toHaveTextContent("");
    });
  });

  it("shows selected-text error guidance and selects fallback when clipboard fails", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    stubClipboard({ writeText: vi.fn().mockRejectedValue(new Error("denied")) });
    vi.spyOn(document, "execCommand").mockReturnValue(false);

    render(<HostWithFallback />);

    const field = screen.getByTestId("fallback-field") as HTMLTextAreaElement;
    const selectSpy = vi.spyOn(field, "select");
    await user.click(screen.getByTestId("copy-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("copy-status")).toHaveTextContent(DEFAULT_COPY_ERROR_MESSAGE);
    });
    expect(selectSpy).toHaveBeenCalled();
    expect(document.activeElement).toBe(field);
    expect(screen.getByTestId("copy-btn")).toHaveTextContent("Скопировать");
  });

  it("shows manual-select error guidance when no fallbackTarget is passed", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    stubClipboard({ writeText: vi.fn().mockRejectedValue(new Error("denied")) });
    vi.spyOn(document, "execCommand").mockReturnValue(false);

    render(
      <CopyButton value="payload" data-testid="copy-btn" statusTestId="copy-status" />,
    );
    await user.click(screen.getByTestId("copy-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("copy-status")).toHaveTextContent(
        DEFAULT_COPY_ERROR_MESSAGE_NO_SELECTION,
      );
    });
  });

  it("calls onCopyFailed with the text and shows resolver error messages", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    stubClipboard({ writeText: vi.fn().mockRejectedValue(new Error("denied")) });
    vi.spyOn(document, "execCommand").mockReturnValue(false);
    const onCopyFailed = vi.fn();

    const { rerender } = render(
      <CopyButton value="payload" onCopyFailed={onCopyFailed} data-testid="copy-btn" statusTestId="copy-status" />,
    );
    await user.click(screen.getByTestId("copy-btn"));
    await waitFor(() => expect(onCopyFailed).toHaveBeenCalledWith("payload"));

    rerender(
      <CopyButton
        value=""
        resolveValue={async () => {
          throw new Error("Не удалось загрузить");
        }}
        data-testid="copy-btn"
        statusTestId="copy-status"
      />,
    );
    await user.click(screen.getByTestId("copy-btn"));
    await waitFor(() =>
      expect(screen.getByTestId("copy-status")).toHaveTextContent("Не удалось загрузить"),
    );
  });

  it("shows «Скопировано» when host copyFn fails but execCommand succeeds", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    stubClipboard({ writeText: vi.fn().mockRejectedValue(new Error("denied")) });
    const copyFn = vi.fn().mockResolvedValue(false);
    vi.spyOn(document, "execCommand").mockReturnValue(true);

    render(
      <CopyButton
        value="android-fallback"
        copyFn={copyFn}
        successMessage="Скопировано. Можно вставить в сообщение."
        data-testid="copy-btn"
        statusTestId="copy-status"
      />,
    );
    await user.click(screen.getByTestId("copy-btn"));

    await waitFor(() => {
      expect(copyFn).toHaveBeenCalledWith("android-fallback");
      expect(screen.getByTestId("copy-btn")).toHaveTextContent("Скопировано");
      expect(screen.getByTestId("copy-status")).toHaveTextContent(
        "Скопировано. Можно вставить в сообщение.",
      );
    });
  });

  it("uses execCommand fallback when Clipboard API is missing", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    stubClipboard(undefined);
    const exec = vi.spyOn(document, "execCommand").mockReturnValue(true);

    render(
      <CopyButton
        value="via-exec"
        data-testid="copy-btn"
        statusTestId="copy-status"
        successMessage="ok"
      />,
    );
    await user.click(screen.getByTestId("copy-btn"));

    await waitFor(() => {
      expect(exec).toHaveBeenCalledWith("copy");
      expect(screen.getByTestId("copy-btn")).toHaveTextContent("Скопировано");
    });
  });

  it("copies again when pressed during the copied hold", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard({ writeText });
    render(<CopyButton value="again" data-testid="copy-btn" />);

    await user.click(screen.getByTestId("copy-btn"));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByTestId("copy-btn")).toHaveTextContent("Скопировано"));

    await user.click(screen.getByTestId("copy-btn"));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(2));
  });

  it("supports resolveValue for async payloads", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard({ writeText });
    render(
      <CopyButton
        value=""
        resolveValue={async () => "async-payload"}
        data-testid="copy-btn"
      />,
    );
    await user.click(screen.getByTestId("copy-btn"));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("async-payload"));
  });

  it("compact variant shows check feedback label", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard({ writeText });
    render(
      <CopyButton compact value="x" label="Копировать" data-testid="copy-btn" hideStatus />,
    );
    await user.click(screen.getByTestId("copy-btn"));
    await waitFor(() => expect(screen.getByTestId("copy-btn")).toHaveTextContent("Скопировано"));
  });

  it("compact hideStatus shows «Не скопировано» for 3s and keeps full text for screen readers", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    stubClipboard({ writeText: vi.fn().mockRejectedValue(new Error("denied")) });
    vi.spyOn(document, "execCommand").mockReturnValue(false);

    render(
      <CopyButton
        compact
        hideStatus
        value="payload"
        label=""
        data-testid="copy-btn"
        statusTestId="copy-status"
      />,
    );

    await user.click(screen.getByTestId("copy-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("copy-btn")).toHaveTextContent(COMPACT_COPY_FAILED_LABEL);
      expect(screen.getByTestId("copy-compact-failed")).toBeVisible();
      expect(screen.getByTestId("copy-status")).toHaveTextContent(
        DEFAULT_COPY_ERROR_MESSAGE_NO_SELECTION,
      );
      expect(screen.getByTestId("copy-status")).toHaveClass(styles.srOnly);
    });

    await act(async () => {
      vi.advanceTimersByTime(COPY_SUCCESS_HOLD_MS);
    });

    await waitFor(() => {
      expect(screen.getByTestId("copy-btn")).not.toHaveTextContent(COMPACT_COPY_FAILED_LABEL);
      expect(screen.queryByTestId("copy-compact-failed")).not.toBeInTheDocument();
    });
  });
});

describe("CopyButton controlled re-render smoke", () => {
  it("reads getter value on each click", async () => {
    const user = userEvent.setup();
    vi.useRealTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard({ writeText });

    function Probe() {
      const [n, setN] = useState(1);
      return (
        <>
          <button type="button" data-testid="bump" onClick={() => setN((v) => v + 1)}>
            bump
          </button>
          <CopyButton value={() => `v${n}`} data-testid="copy-btn" hideStatus />
        </>
      );
    }

    render(<Probe />);
    await user.click(screen.getByTestId("copy-btn"));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("v1"));
    await user.click(screen.getByTestId("bump"));
    await user.click(screen.getByTestId("copy-btn"));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("v2"));
  });
});
