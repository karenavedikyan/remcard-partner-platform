import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { copyToClipboard } from "./copyToClipboard";

function stubClipboard(impl: { writeText: (text: string) => Promise<void> } | undefined) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: impl,
  });
}

describe("copyToClipboard", () => {
  beforeEach(() => {
    stubClipboard(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns "ok" when copyFn resolves true', async () => {
    stubClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
    const copyFn = vi.fn().mockResolvedValue(true);
    await expect(copyToClipboard("hello", { copyFn })).resolves.toBe("ok");
    expect(copyFn).toHaveBeenCalledWith("hello");
  });

  it('returns "fallback" when copyFn is false, clipboard missing, execCommand succeeds', async () => {
    stubClipboard(undefined);
    const copyFn = vi.fn().mockResolvedValue(false);
    vi.spyOn(document, "execCommand").mockReturnValue(true);
    await expect(copyToClipboard("payload", { copyFn })).resolves.toBe("fallback");
    expect(copyFn).toHaveBeenCalledWith("payload");
  });

  it('returns "error" when copyFn throws, clipboard rejects, execCommand fails', async () => {
    stubClipboard({ writeText: vi.fn().mockRejectedValue(new Error("denied")) });
    const copyFn = vi.fn().mockRejectedValue(new Error("host"));
    vi.spyOn(document, "execCommand").mockReturnValue(false);
    await expect(copyToClipboard("x", { copyFn })).resolves.toBe("error");
  });

  it('falls back to clipboard when copyFn returns false', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard({ writeText });
    const copyFn = vi.fn().mockResolvedValue(false);
    await expect(copyToClipboard("via-api", { copyFn })).resolves.toBe("ok");
    expect(writeText).toHaveBeenCalledWith("via-api");
  });
});