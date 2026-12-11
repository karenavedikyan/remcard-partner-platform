import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  RepairProjectCopyDialog,
  RepairProjectImportDialog,
  RepairProjectTransferDialog,
  RepairProjectTransferIncomingDialog,
  RepairProjectTransferInvalidDialog,
  RepairProjectTransferLinkDialog,
  buildRepairProjectHeadMoreItems,
} from "@/components/repair-projects/lifecycle/RepairProjectM9Dialogs";
import "@/components/repair-projects/repair-projects.global.css";

describe("RepairProject M9 dialogs", () => {
  it("copy dialog shows scope notices and confirm", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <RepairProjectCopyDialog
        open
        projectName="Тест"
        onClose={() => {}}
        onConfirm={onConfirm}
      />,
    );
    expect(screen.getByTestId("rt-copy-dialog")).toBeTruthy();
    expect(screen.getByText(/Перенесём/)).toBeTruthy();
    await user.click(screen.getByTestId("rt-copy-yes"));
    expect(onConfirm).toHaveBeenCalled();
  });

  it("import dialog disables upload until file", () => {
    render(<RepairProjectImportDialog open onClose={() => {}} onImport={() => {}} />);
    expect(screen.getByTestId("rt-import-yes")).toBeDisabled();
    expect(screen.getByText(/ZIP-архив проекта/)).toBeTruthy();
  });

  it("import dialog shows server error notice", () => {
    render(
      <RepairProjectImportDialog
        open
        errorMessage="Файл больше 50 МБ."
        onClose={() => {}}
        onImport={() => {}}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Файл больше 50 МБ.");
  });

  it("transfer dialog has team and link picks", () => {
    render(
      <RepairProjectTransferDialog
        open
        mates={[
          {
            id: "m1",
            userId: "u1",
            role: "executor",
            status: "active",
            name: "Коллега",
            roleLabel: "Сантехник",
            scopeLabel: "Часть",
            scopeStageL1Ids: [],
            access: "in_remcard",
            accessLabel: "В RemCard",
          },
        ]}
        onClose={() => {}}
        onSubmit={() => {}}
      />,
    );
    expect(screen.getByTestId("rt-xfer-team")).toBeTruthy();
    expect(screen.getByTestId("rt-xfer-link")).toBeTruthy();
    expect(screen.getByTestId("rt-xfer-mate")).toBeTruthy();
  });

  it("transfer link dialog uses share block", () => {
    render(
      <RepairProjectTransferLinkDialog
        open
        projectName="Дом"
        transferUrl="https://prof.remcard.ru/projects?transfer=tok"
        onClose={() => {}}
      />,
    );
    expect(screen.getByTestId("rt-xfer-link-dialog")).toBeTruthy();
    expect(screen.getByTestId("rt-share-url")).toHaveValue(
      "https://prof.remcard.ru/projects?transfer=tok",
    );
  });

  it("incoming transfer dialog actions", () => {
    render(
      <RepairProjectTransferIncomingDialog
        open
        fromName="Анна"
        projectName="Квартира"
        onClose={() => {}}
        onDecline={() => {}}
        onAccept={() => {}}
      />,
    );
    expect(screen.getByTestId("rt-xfer-in-yes")).toBeTruthy();
    expect(screen.getByTestId("rt-xfer-in-no")).toBeTruthy();
  });

  it("invalid link dialog", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <RepairProjectTransferInvalidDialog
        open
        message="Срок ссылки истёк. Попросите ведущего создать новую."
        onClose={onClose}
      />,
    );
    await user.click(screen.getByTestId("rt-xfer-invalid-ok"));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("buildRepairProjectHeadMoreItems", () => {
  const noop = () => {};

  it("lead active menu order", () => {
    const items = buildRepairProjectHeadMoreItems({
      archived: false,
      inTrash: false,
      pendingTransfer: null,
      onCopy: noop,
      onTransferLink: noop,
      onTransfer: noop,
      onTransferCancel: noop,
      onArchive: noop,
      onRestore: noop,
      onDelete: noop,
    });
    expect(items.map((i) => i.testId)).toEqual([
      "rt-copy",
      "rt-xfer",
      "rt-archive",
      "rt-delete",
    ]);
  });

  it("pending link transfer shows link open and cancel", () => {
    const items = buildRepairProjectHeadMoreItems({
      archived: false,
      inTrash: false,
      pendingTransfer: { kind: "link" },
      onCopy: noop,
      onTransferLink: noop,
      onTransfer: noop,
      onTransferCancel: noop,
      onArchive: noop,
      onRestore: noop,
      onDelete: noop,
    });
    expect(items.map((i) => i.testId)).toContain("rt-xfer-link-open");
    expect(items.map((i) => i.testId)).toContain("rt-xfer-cancel");
    expect(items.map((i) => i.testId)).not.toContain("rt-xfer");
  });

  it("trash project has no more-menu delete (purge is separate)", () => {
    const items = buildRepairProjectHeadMoreItems({
      archived: false,
      inTrash: true,
      pendingTransfer: null,
      onCopy: noop,
      onTransferLink: noop,
      onTransfer: noop,
      onTransferCancel: noop,
      onArchive: noop,
      onRestore: noop,
      onDelete: noop,
    });
    expect(items.map((i) => i.testId)).toEqual([]);
  });

  it("archived project has no copy or transfer", () => {
    const items = buildRepairProjectHeadMoreItems({
      archived: true,
      inTrash: false,
      pendingTransfer: null,
      onCopy: noop,
      onTransferLink: noop,
      onTransfer: noop,
      onTransferCancel: noop,
      onArchive: noop,
      onRestore: noop,
      onDelete: noop,
    });
    expect(items.map((i) => i.testId)).toEqual(["rt-restore", "rt-delete"]);
  });
});