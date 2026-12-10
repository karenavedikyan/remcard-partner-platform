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
      /@container rt-kp-host \(max-width:920px\)\{[\s\S]*?\}\n@media \(max-width:640px\)/,
    );
    expect(block).toBeTruthy();
    expect(block![0]).toMatch(/\.rt-kp-hero\{[^}]*grid-template-columns:\s*1fr/);
    expect(block![0]).toMatch(/\.rt-kp-table \.s\{[^}]*white-space:\s*normal/);
  });

  it("stacks RemCard bar in narrow hosts without widening the sheet", () => {
    const block = css.match(
      /@container rt-kp-host \(max-width:920px\)\{[\s\S]*?\}\n@media \(max-width:640px\)/,
    );
    expect(block).toBeTruthy();
    expect(block![0]).toMatch(/\.rt-kp-rc\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    expect(block![0]).toMatch(/\.rt-kp-rc>p\{[^}]*overflow-wrap:\s*anywhere/);
    expect(block![0]).toMatch(/\.rt-kp-rc-qr\{[^}]*flex-wrap:\s*wrap/);
  });

  it("uses row RemCard layout only in wide KP hosts", () => {
    expect(css).toMatch(
      /@container rt-kp-host \(min-width:921px\)\{[\s\S]*?\.rt-kp-rc\{[^}]*grid-template-columns:\s*auto minmax\(0,\s*1fr\) auto/,
    );
  });

  it("keeps KP sheet text on --kp-* tokens (not cabinet dark-theme muted/good)", () => {
    const kpBlock = css.match(/\.rt-kp\{--kp-ink:[^}]+\}/);
    expect(kpBlock).toBeTruthy();
    expect(kpBlock![0]).toMatch(/--kp-good:#2f7a55/);
    expect(css).toMatch(/\.rt-kp-note p\{[^}]*color:var\(--kp-ink\)/);
    expect(css).toMatch(/\.rt-kp \.rt-kp-stamp\{[^}]*color:var\(--kp-good\)/);
    expect(css).toMatch(
      /\.rt-worker-public \.rt-kp-public-sheet>\.rt-kp-stamp\{[^}]*color:var\(--good\)/,
    );
    expect(css).not.toMatch(/\.rt-worker-public \.rt-kp-stamp\{[^}]*color:var\(--good\)/);
  });
});