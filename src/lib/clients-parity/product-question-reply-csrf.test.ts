import { afterEach, describe, expect, it, vi } from "vitest";
import { CSRF_COOKIE, CSRF_HEADER } from "@/lib/csrf-constants";
import { postReceivingProductQuestionAnswer } from "./receiving-appeals-api";

describe("postReceivingProductQuestionAnswer CSRF", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.cookie = `${CSRF_COOKIE}=; Max-Age=0; path=/`;
  });

  it("sends the CSRF header from the cookie", async () => {
    document.cookie = `${CSRF_COOKIE}=tok-123; path=/`;
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ appeal: {} }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await postReceivingProductQuestionAnswer("a1", { text: "Ответ" });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect((init.headers as Record<string, string>)[CSRF_HEADER]).toBe("tok-123");
  });
});
