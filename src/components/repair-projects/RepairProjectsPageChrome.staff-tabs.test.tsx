import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RepairProjectsPageChrome } from "@/components/repair-projects/RepairProjectsPageChrome";
import {
  publishRepairProjectsListMeta,
  resetRepairProjectsListMetaForTests,
} from "@/lib/repair-projects/repair-projects-viewer-mode";

vi.mock("@/lib/repair-projects/useRepairProjectsSectionScroll", () => ({
  useRepairProjectsSectionScroll: () => {},
}));

const staffListMeta = {
  projects: [],
  counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
  viewerMode: "staff" as const,
};

describe("RepairProjectsPageChrome staff tabs", () => {
  it("hides lead-only tabs on tasks view for staff", () => {
    resetRepairProjectsListMetaForTests();
    render(
      <RepairProjectsPageChrome
        pageEyebrow="Специалист"
        activeTopTab="tasks"
        listMeta={staffListMeta}
        view="tasks"
      >
        <p>content</p>
      </RepairProjectsPageChrome>,
    );
    expect(screen.getByTestId("rt-top-tasks")).toBeTruthy();
    expect(screen.getByTestId("rt-top-buys")).toBeTruthy();
    expect(screen.queryByTestId("rt-top-rates")).toBeNull();
    expect(screen.queryByTestId("rt-top-people")).toBeNull();
  });

  it("keeps staff tabs hidden via hint while listMeta loads", () => {
    resetRepairProjectsListMetaForTests();
    publishRepairProjectsListMeta(staffListMeta);
    render(
      <RepairProjectsPageChrome
        pageEyebrow="Специалист"
        activeTopTab="tasks"
        listMeta={null}
        listMetaLoading
        view="tasks"
      >
        <p>content</p>
      </RepairProjectsPageChrome>,
    );
    expect(screen.queryByTestId("rt-top-rates")).toBeNull();
  });

  it("hides lead-only tabs on purchases view for staff", () => {
    resetRepairProjectsListMetaForTests();
    render(
      <RepairProjectsPageChrome
        pageEyebrow="Специалист"
        activeTopTab="buys"
        listMeta={staffListMeta}
        view="buys"
      >
        <p>content</p>
      </RepairProjectsPageChrome>,
    );
    expect(screen.queryByTestId("rt-top-rates")).toBeNull();
    expect(screen.queryByTestId("rt-top-people")).toBeNull();
  });
});