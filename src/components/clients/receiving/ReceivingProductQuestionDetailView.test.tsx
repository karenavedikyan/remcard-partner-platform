import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DEMO_PRODUCT_QUESTION_NEW } from "@/lib/clients-parity/product-question-demo-fixtures";
import { ReceivingProductQuestionDetailView } from "./ReceivingProductQuestionDetailView";

describe("ReceivingProductQuestionDetailView", () => {
  it("renders thread, answer field, and product link", async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(
      <ReceivingProductQuestionDetailView
        clientName="Ольга"
        productQuestion={DEMO_PRODUCT_QUESTION_NEW}
        history={[]}
        canAnswer
        onBack={vi.fn()}
        onSubmitAnswer={onSubmit}
      />,
    );
    expect(screen.getByTestId("ca-pq-status-pill")).toHaveTextContent("Новый вопрос");
    expect(screen.getByTestId("ca-pq-msg-client")).toBeInTheDocument();
    expect(screen.getByTestId("ca-pq-product-link")).toHaveAttribute(
      "href",
      DEMO_PRODUCT_QUESTION_NEW.productPublicUrl,
    );
    const user = userEvent.setup();
    await user.type(screen.getByTestId("ca-pq-answer-input"), "Тестовый ответ");
    await user.click(screen.getByTestId("ca-pq-answer-submit"));
    expect(onSubmit).toHaveBeenCalledWith("Тестовый ответ");
  });

  it("read-only shows denial instead of answer field", () => {
    render(
      <ReceivingProductQuestionDetailView
        clientName="Ольга"
        productQuestion={DEMO_PRODUCT_QUESTION_NEW}
        history={[]}
        readOnly
        canAnswer={false}
        onBack={vi.fn()}
      />,
    );
    expect(screen.getByText(/Только просмотр: отвечать нельзя/i)).toBeInTheDocument();
    expect(screen.queryByTestId("ca-pq-answer-input")).toBeNull();
  });
});