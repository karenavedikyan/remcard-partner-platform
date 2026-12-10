import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectLinkShareBlock } from "@/components/repair-projects/shared/RepairProjectLinkShareBlock";

describe("RepairProjectLinkShareBlock", () => {
  it("calls onEnsureUrl before copy when publicUrl is empty", async () => {
    const user = userEvent.setup();
    const onEnsureUrl = vi.fn().mockResolvedValue("https://remcard.ru/p/abc123");

    render(
      <RepairProjectLinkShareBlock
        publicUrl=""
        onEnsureUrl={onEnsureUrl}
        testIdCopy="rt-link-copy-test"
      />,
    );

    await user.click(screen.getByTestId("rt-link-copy-test"));

    await waitFor(() => expect(onEnsureUrl).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByTestId("rt-link-copy-test")).toHaveTextContent("Скопировано"),
    );
  });
});