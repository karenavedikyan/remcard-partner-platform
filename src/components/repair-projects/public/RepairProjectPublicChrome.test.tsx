import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RepairProjectPublicChrome } from "@/components/repair-projects/public/RepairProjectPublicChrome";

describe("RepairProjectPublicChrome", () => {
  it("wraps public guest pages in rt-scope for design tokens", () => {
    render(
      <RepairProjectPublicChrome foot="footer">
        <p>body</p>
      </RepairProjectPublicChrome>,
    );
    const root = screen.getByTestId("pj-public");
    expect(root.className.split(/\s+/)).toContain("rt-scope");
    expect(root.className.split(/\s+/)).toContain("rt-worker-public");
  });
});