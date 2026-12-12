import { render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectDetailWorkspace } from "@/components/repair-projects/RepairProjectDetailWorkspace";
import {
  BACKEND_GET_DETAIL_WIRE_DRAFT,
  BACKEND_WIZARD_DRAFT_ID,
} from "@/lib/repair-projects/backend-draft-wire.fixtures";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";
import "@/components/repair-projects/repair-projects.global.css";

const mockReplace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const fetchRepairProjectWizardDraft = vi.fn();

vi.mock("@/lib/repair-projects/draft-api", () => ({
  fetchRepairProjectWizardDraft: (...args: unknown[]) => fetchRepairProjectWizardDraft(...args),
}));

const fetchRepairProjectDetail = vi.fn();
const fetchCalculatorRef = vi.fn();
const fetchNavigatorRef = vi.fn();

vi.mock("@/lib/repair-projects/api", () => ({
  fetchRepairProjectDetail: (...args: unknown[]) => fetchRepairProjectDetail(...args),
  fetchCalculatorRef: () => fetchCalculatorRef(),
  fetchNavigatorRef: () => fetchNavigatorRef(),
}));

describe("RepairProjectDetailWorkspace wizard draft", () => {
  beforeEach(() => {
    mockReplace.mockReset();
    fetchRepairProjectWizardDraft.mockReset();
    fetchRepairProjectDetail.mockResolvedValue(BACKEND_GET_DETAIL_WIRE_DRAFT);
    fetchCalculatorRef.mockResolvedValue({ kinds: { foreman: { works: [] } }, cities: [] });
    fetchNavigatorRef.mockResolvedValue({ stages: [] });
  });

  it("redirects to master when r.wizardIncomplete is true without GET drafts", async () => {
    render(<RepairProjectDetailWorkspace projectId={BACKEND_WIZARD_DRAFT_ID} />);
    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith(`/projects/new?draft=${BACKEND_WIZARD_DRAFT_ID}`),
    );
    expect(fetchRepairProjectWizardDraft).not.toHaveBeenCalled();
  });

  it("does not call GET drafts for a regular project", async () => {
    fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_ACTIVE);
    render(<RepairProjectDetailWorkspace projectId={DETAIL_FIXTURE_ACTIVE.r.id} />);
    await waitFor(() => expect(fetchRepairProjectDetail).toHaveBeenCalled());
    expect(fetchRepairProjectWizardDraft).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});