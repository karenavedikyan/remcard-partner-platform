import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectsPeopleWorkspace } from "@/components/repair-projects/RepairProjectsPeopleWorkspace";
import { RepairProjectsPersonWorkspace } from "@/components/repair-projects/RepairProjectsPersonWorkspace";
import { RepairProjectsRatesWorkspace } from "@/components/repair-projects/RepairProjectsRatesWorkspace";
import { RemcardApiError } from "@/lib/api-client";
import { REPAIR_PROJECTS_HREF } from "@/lib/repair-projects/routes";
import { resetRepairProjectsListMetaForTests } from "@/lib/repair-projects/repair-projects-viewer-mode";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";
import {
  REPAIR_PROJECTS_PEOPLE_LOAD_ERROR,
} from "@/lib/repair-projects/useRepairProjectsPeopleSection";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace }),
}));

vi.mock("@/lib/repair-projects/useRepairProjectsSectionScroll", () => ({
  useRepairProjectsSectionScroll: () => {},
}));

const fetchRepairProjects = vi.fn();
const fetchRepairProjectsPeople = vi.fn();
const fetchRepairProjectRates = vi.fn();

vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return {
    ...orig,
    fetchRepairProjects: (...args: unknown[]) => fetchRepairProjects(...args),
    fetchRepairProjectsPeople: (...args: unknown[]) => fetchRepairProjectsPeople(...args),
    fetchRepairProjectRates: (...args: unknown[]) => fetchRepairProjectRates(...args),
  };
});

const leadReject = () => new RemcardApiError(403, "Forbidden", { message: "Forbidden" });

function listMeta(viewerMode: RepairProjectListResponse["viewerMode"]): RepairProjectListResponse {
  return {
    viewerMode,
    projects: [],
    counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
  };
}

const RATES_LOAD_ERROR = "Не удалось загрузить расценки. Повторите позже.";

describe("staff redirect when list succeeds and lead endpoint fails", () => {
  beforeEach(() => {
    resetRepairProjectsListMetaForTests();
    replace.mockReset();
    fetchRepairProjects.mockReset();
    fetchRepairProjectsPeople.mockReset();
    fetchRepairProjectRates.mockReset();
    fetchRepairProjects.mockResolvedValue(listMeta("staff"));
    fetchRepairProjectsPeople.mockRejectedValue(leadReject());
    fetchRepairProjectRates.mockRejectedValue(leadReject());
  });

  it("RepairProjectsPeopleWorkspace", async () => {
    render(<RepairProjectsPeopleWorkspace pageEyebrow="Специалист" />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith(REPAIR_PROJECTS_HREF));
    expect(screen.queryByText(REPAIR_PROJECTS_PEOPLE_LOAD_ERROR)).toBeNull();
    expect(screen.queryByTestId("routes-section")).toBeNull();
  });

  it("RepairProjectsPersonWorkspace", async () => {
    render(<RepairProjectsPersonWorkspace pageEyebrow="Специалист" personKey="p:1" />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith(REPAIR_PROJECTS_HREF));
    expect(screen.queryByText(REPAIR_PROJECTS_PEOPLE_LOAD_ERROR)).toBeNull();
    expect(screen.queryByTestId("routes-section")).toBeNull();
  });

  it("RepairProjectsRatesWorkspace", async () => {
    render(<RepairProjectsRatesWorkspace pageEyebrow="Специалист" />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith(REPAIR_PROJECTS_HREF));
    expect(screen.queryByText(RATES_LOAD_ERROR)).toBeNull();
    expect(screen.queryByTestId("rt-top-rates")).toBeNull();
    expect(screen.queryByTestId("rt-rates")).toBeNull();
  });
});

describe("lead error when list succeeds and lead endpoint fails", () => {
  beforeEach(() => {
    resetRepairProjectsListMetaForTests();
    replace.mockReset();
    fetchRepairProjects.mockReset();
    fetchRepairProjectsPeople.mockReset();
    fetchRepairProjectRates.mockReset();
    fetchRepairProjects.mockResolvedValue(listMeta("lead"));
    fetchRepairProjectsPeople.mockRejectedValue(leadReject());
    fetchRepairProjectRates.mockRejectedValue(leadReject());
  });

  it("RepairProjectsPeopleWorkspace", async () => {
    render(<RepairProjectsPeopleWorkspace pageEyebrow="Специалист" />);
    await waitFor(() => expect(screen.getByText(REPAIR_PROJECTS_PEOPLE_LOAD_ERROR)).toBeTruthy());
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByTestId("routes-section")).toBeTruthy();
    expect(screen.getByTestId("rt-top")).toBeTruthy();
  });

  it("RepairProjectsPersonWorkspace", async () => {
    render(<RepairProjectsPersonWorkspace pageEyebrow="Специалист" personKey="p:1" />);
    await waitFor(() => expect(screen.getByText(REPAIR_PROJECTS_PEOPLE_LOAD_ERROR)).toBeTruthy());
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByTestId("rt-top")).toBeTruthy();
  });

  it("RepairProjectsRatesWorkspace", async () => {
    render(<RepairProjectsRatesWorkspace pageEyebrow="Специалист" />);
    await waitFor(() => expect(screen.getByText(RATES_LOAD_ERROR)).toBeTruthy());
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByTestId("routes-section")).toBeTruthy();
    expect(screen.getByTestId("rt-top-rates")).toBeTruthy();
    expect(screen.getByTestId("rt-rates")).toBeTruthy();
  });
});