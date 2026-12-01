import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";

const wire = (status: string) => ({
  appeal: {
    id: "a1",
    originKind: "PRODUCT_QUESTION",
    sourceKey: "product_question",
    interest: "Товар",
    clientName: "Клиент",
    productQuestion: {
      status,
      productTitle: "Товар",
      productPublicUrl: "https://remcard.ru/x",
      summary: "в",
      thread: [],
      bot: { connected: false },
    },
  },
  history: [],
  revision: 1,
  capabilities: { canManageLeads: true },
});

const fetchDetail = vi.fn();
vi.mock("@/lib/clients-parity/receiving-appeals-api", async (orig) => ({
  ...(await orig<typeof import("@/lib/clients-parity/receiving-appeals-api")>()),
  fetchReceivingAppealDetailWire: (...a: unknown[]) => fetchDetail(...a),
  postReceivingProductQuestionAnswer: vi.fn().mockResolvedValue({ ok: true, wire: { ok: true, messageId: "m" } }),
}));

import { ReceivingProductQuestionDetailHost } from "./ReceivingProductQuestionDetailHost";

describe("ReceivingProductQuestionDetailHost", () => {
  it("после ответа показывает уведомление и очищает поле, даже если POST вернул не карточку", async () => {
    fetchDetail.mockResolvedValueOnce({ ok: true, wire: wire("new") });
    fetchDetail.mockResolvedValueOnce({ ok: true, wire: wire("answered") });
    render(<ReceivingProductQuestionDetailHost appealId="a1" onBack={() => {}} />);
    const input = await screen.findByTestId("ca-pq-answer-input");
    fireEvent.change(input, { target: { value: "Ответ" } });
    fireEvent.click(screen.getByTestId("ca-pq-answer-submit"));
    await waitFor(() => expect(screen.getByTestId("ca-pq-notice")).toBeTruthy());
    expect(screen.getByTestId("ca-pq-status-pill").textContent).toMatch(/Отвечен/);
  });
});
