import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RepairProjectWorkerLinkDialog } from "@/components/repair-projects/worker/RepairProjectWorkerLinkDialog";

describe("RepairProjectWorkerLinkDialog", () => {
  it("auto-issues link on open when URL is empty and not revoked", async () => {
    const onEnsureUrl = vi.fn().mockResolvedValue("https://remcard.ru/w/tok");
    render(
      <RepairProjectWorkerLinkDialog
        open
        memberName="Кристина"
        publicUrl=""
        autoEnsureOnOpen
        linkRevoked={false}
        onClose={() => {}}
        onEnsureUrl={onEnsureUrl}
      />,
    );

    await waitFor(() => expect(onEnsureUrl).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(/Ссылка отозвана/)).not.toBeInTheDocument();
    expect(screen.getByTestId("rt-worker-link-dialog")).toBeInTheDocument();
  });

  it("shows revoked message only when link was explicitly revoked", () => {
    const onEnsureUrl = vi.fn();
    render(
      <RepairProjectWorkerLinkDialog
        open
        memberName="Кристина"
        publicUrl=""
        autoEnsureOnOpen
        linkRevoked
        onClose={() => {}}
        onEnsureUrl={onEnsureUrl}
      />,
    );

    expect(screen.getByText(/Ссылка отозвана/)).toBeInTheDocument();
    expect(onEnsureUrl).not.toHaveBeenCalled();
  });

  it("shows assign banner when provided", () => {
    render(
      <RepairProjectWorkerLinkDialog
        open
        memberName="Сергей"
        publicUrl="https://remcard.ru/w/tok"
        banner="Задачи поручены. Отправьте ссылку мастеру - без неё он не попадёт в проект."
        onClose={() => {}}
        onEnsureUrl={async () => null}
      />,
    );
    expect(screen.getByText(/Задачи поручены/)).toBeInTheDocument();
    expect(screen.getByText(/Ссылка для мастера: Сергей/)).toBeInTheDocument();
  });
});