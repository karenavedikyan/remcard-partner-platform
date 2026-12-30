import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const cssPath = path.join(import.meta.dirname, "door-quotes-desk.module.css");
const css = readFileSync(cssPath, "utf8");

describe("door desk list tools CSS (door-wizard scope)", () => {
  it("resets input inside listSearch under embed so only the wrapper has a frame", () => {
    expect(css).not.toMatch(/!important/);
    const inputRule = css.match(/\.embed\s+\.listSearch\s+input\s*\{[\s\S]*?\}/)?.[0];
    expect(inputRule).toBeTruthy();
    expect(inputRule!).toMatch(/border:\s*0/);
    expect(inputRule!).toMatch(/padding:\s*0/);
    expect(inputRule!).toMatch(/min-height:\s*0/);
    expect(inputRule!).toMatch(/background:\s*none/);
    expect(css).toMatch(/\.embed\s+\.listSearch\s+input:focus[\s\S]*box-shadow:\s*none/);
  });

  it("scopes period select under embed with a single border and no wizard focus ring", () => {
    const selectRule = css.match(/\.embed\s+\.listTools\s+select\s*\{[\s\S]*?\}/)?.[0];
    expect(selectRule).toMatch(/border:\s*1px solid/);
    expect(css).toMatch(/\.embed\s+\.listTools\s+select:focus[\s\S]*box-shadow:\s*none/);
  });
});