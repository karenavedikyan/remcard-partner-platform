import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  LUCIDE_ICON_PATHS,
  RT_LUCIDE_VIEW_BOX,
  RtIconByName,
} from "@/components/repair-projects/RepairProjectIcons";

function renderedPathDs(name: string): string[] {
  const { container } = render(<RtIconByName name={name} />);
  const svg = container.querySelector("svg");
  expect(svg?.getAttribute("viewBox")).toBe(RT_LUCIDE_VIEW_BOX);
  return [...container.querySelectorAll("path")].map((p) => p.getAttribute("d") ?? "");
}

describe("RepairProjectIcons lucide draft contours", () => {
  it("file-pen-line uses exact lucide paths", () => {
    expect(renderedPathDs("file-pen-line")).toEqual([...LUCIDE_ICON_PATHS["file-pen-line"]]);
  });

  it("save uses exact lucide paths", () => {
    expect(renderedPathDs("save")).toEqual([...LUCIDE_ICON_PATHS.save]);
  });

  it.each(["user", "user-check", "circle-dot"] as const)(
    "renders svg for %s, not rt-icon-missing",
    (name) => {
      const { container } = render(<RtIconByName name={name} />);
      expect(container.querySelector("svg")).toBeTruthy();
      expect(container.querySelector(".rt-icon-missing")).toBeFalsy();
    },
  );
});