import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const CSS_PATH = join(
  process.cwd(),
  "src/components/repair-projects/repair-projects.global.css",
);

describe("offer KP sheet layout (no horizontal clip in narrow hosts)", () => {
  const css = readFileSync(CSS_PATH, "utf8");

  it("uses a container query host on offer and public KP wrappers", () => {
    expect(css).toMatch(/\.rt-offer-sheet\{[^}]*container-type:\s*inline-size/);
    expect(css).toMatch(
      /\.rt-worker-public \.rt-kp-public-sheet\{[^}]*container-type:\s*inline-size/,
    );
    expect(css).toMatch(/@container rt-kp-host \(max-width:\s*920px\)/);
  });

  it("does not clip the KP article with overflow:hidden", () => {
    const kpDecor = css.match(/\/\* Лист КП: оформление[\s\S]*?\.rt-kp\{[^}]+\}/);
    expect(kpDecor).toBeTruthy();
    expect(kpDecor![0]).not.toMatch(/overflow:\s*hidden/);
    expect(kpDecor![0]).toMatch(/overflow:\s*visible/);
  });

  it("stacks hero and price column inside narrow KP hosts", () => {
    const block = css.match(
      /@container rt-kp-host \(max-width:920px\)\{[\s\S]*?\}\n@container rt-kp-host \(max-width:480px\)/,
    );
    expect(block).toBeTruthy();
    expect(block![0]).toMatch(/\.rt-kp-hero\{[^}]*grid-template-columns:\s*1fr/);
    expect(block![0]).toMatch(/\.rt-kp-table \.s\{[^}]*white-space:\s*normal/);
  });

  it("keeps RemCard promo bar in one row on medium hosts (public /kp width)", () => {
    const block = css.match(
      /@container rt-kp-host \(max-width:920px\)\{[\s\S]*?\}\n@container rt-kp-host \(max-width:480px\)/,
    );
    expect(block).toBeTruthy();
    expect(block![0]).toMatch(
      /\.rt-kp-rc\{[^}]*grid-template-columns:\s*auto minmax\(0,\s*1fr\) auto/,
    );
    expect(block![0]).toMatch(/\.rt-kp-rc-qr\{[^}]*display:\s*flex/);
  });
});