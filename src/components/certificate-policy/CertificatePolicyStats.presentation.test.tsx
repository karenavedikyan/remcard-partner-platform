import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CertificatePolicyStats } from "./CertificatePolicyStats";

const css = readFileSync(
  resolve(__dirname, "./certificate-policy.module.css"),
  "utf8",
);

describe("CertificatePolicyStats presentation", () => {
  it("stacks purchase mode under the number without mid-word break styles", () => {
    render(
      <CertificatePolicyStats
        terms={{ validityDays: 90, purchaseLimit: 3, promotionsCompatible: false }}
      />,
    );
    const stats = screen.getByTestId("cp-stats");
    const purchases = within(stats).getByText("Покупок").closest("div");
    expect(purchases).toBeTruthy();
    expect(within(purchases as HTMLElement).getByText("3")).toBeInTheDocument();
    expect(within(purchases as HTMLElement).getByText("многоразовый")).toBeInTheDocument();
    expect(within(purchases as HTMLElement).getByText("многоразовый").tagName).toBe("SMALL");

    const value = within(purchases as HTMLElement).getByText("3").closest("strong");
    expect(value?.className).toMatch(/cpStatValue/);
    expect(within(purchases as HTMLElement).getByText("3").className).toMatch(/cpStatNumber/);
  });

  it("keeps recipient-tile wrap rules at word boundaries and content height", () => {
    expect(css).toMatch(/\.cpStatValue\s*\{[^}]*overflow-wrap:\s*normal/s);
    expect(css).toMatch(/\.cpStatValue\s*\{[^}]*word-break:\s*normal/s);
    expect(css).toMatch(/\.cpRecipientTiles\s*\{[^}]*align-items:\s*start/s);
    expect(css).toMatch(/\.cpRecipientTiles\s+\.cpStat\s*\{[^}]*height:\s*auto/s);
    expect(css).toMatch(/\.cpRecipientTiles\s+\.cpStat\s*\{[^}]*overflow-wrap:\s*normal/s);
    expect(css).toMatch(/\.cpRecipientTiles\s+\.cpStat\s*\{[^}]*word-break:\s*normal/s);
    expect(css).not.toMatch(/\.cpRecipientTiles\s+\.cpStat\s*\{[^}]*overflow-wrap:\s*anywhere/s);
    expect(css).not.toMatch(/\.cpRecipientTiles\s+\.cpStat\s*\{[^}]*word-break:\s*break-word/s);
  });
});
