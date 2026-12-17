import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RepairProjectDraftRow } from "@/components/repair-projects/lifecycle/RepairProjectDraftRow";
import "@/components/repair-projects/repair-projects.global.css";

const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

const draft = {
  id: "dr-1",
  title: "Квартира 60 м²",
  offerId: "off-1",
  wizard: { step: 3 },
  updatedAt: "2026-12-11T12:00:00Z",
  offerNumber: "КП-014",
  offerStatus: "draft",
};

describe("RepairProjectDraftRow", () => {
  it.each([390, 1386])("shows prototype row at %ipx", (width) => {
    Object.defineProperty(window, "innerWidth", { value: width, configurable: true });
    render(
      <RepairProjectDraftRow draft={draft} onResume={vi.fn()} onDelete={vi.fn()} />,
    );
    expect(screen.getByTestId("rt-draft-row")).toBeTruthy();
    expect(screen.getByText(/Черновик: Квартира 60 м²/)).toBeTruthy();
    expect(screen.getByTestId("rt-draft-resume")).toHaveTextContent("Продолжить");
    expect(screen.getByTestId("rt-draft-del")).toHaveTextContent("Удалить черновик");
  });

  it("shows localized offer status for sent without latin slug", () => {
    render(
      <RepairProjectDraftRow
        draft={{ ...draft, offerNumber: "КП-004", offerStatus: "sent" }}
        onResume={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText(/КП № КП-004, отправлено на согласование/)).toBeTruthy();
    expect(screen.queryByText(/, sent/)).toBeNull();
  });

  it("omits unknown offer status label", () => {
    render(
      <RepairProjectDraftRow
        draft={{ ...draft, offerNumber: "КП-099", offerStatus: "unknown" }}
        onResume={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText(/КП № КП-099\./)).toBeTruthy();
    expect(screen.queryByText(/unknown/)).toBeNull();
  });

  it("shows worker links suffix", () => {
    render(
      <RepairProjectDraftRow
        draft={{ ...draft, offerId: null, offerNumber: null, workerLinks: 2 }}
        onResume={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText(/ссылки мастерам: 2/)).toBeTruthy();
  });

  it("fires resume and delete", async () => {
    const user = userEvent.setup();
    const onResume = vi.fn();
    const onDelete = vi.fn();
    render(<RepairProjectDraftRow draft={draft} onResume={onResume} onDelete={onDelete} />);
    await user.click(screen.getByTestId("rt-draft-resume"));
    await user.click(screen.getByTestId("rt-draft-del"));
    expect(onResume).toHaveBeenCalledWith("dr-1");
    expect(onDelete).toHaveBeenCalledWith("dr-1");
  });
});

describe("RepairProjectDraftRow layout (playwright)", () => {
  let browser: Browser;
  let fixturePath = "";
  const longTitleDraft = {
    ...draft,
    title: "Квартира 64 м² на ул. Красной, д. 12",
  };

  beforeAll(async () => {
    browser = await chromium.launch();
    const body = renderToStaticMarkup(
      createElement(RepairProjectDraftRow, {
        draft: longTitleDraft,
        onResume: () => {},
        onDelete: () => {},
      }),
    );
    const html = `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope"><div class="panel" style="padding:20px;max-width:980px">${body}</div></body></html>`;
    const dir = mkdtempSync(path.join(tmpdir(), "rt-draft-row-"));
    fixturePath = path.join(dir, "index.html");
    writeFileSync(fixturePath, html, "utf8");
  });

  afterAll(async () => {
    await browser.close();
    if (fixturePath) rmSync(path.dirname(fixturePath), { recursive: true, force: true });
  });

  it.each([
    { width: 390, label: "390" },
    { width: 1386, label: "1386" },
  ])("text and actions at $label px", async ({ width, label }) => {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(`file://${fixturePath}`);
    const row = page.getByTestId("rt-draft-row");
    const textBox = await row.locator("span").nth(0).boundingBox();
    const btnRow = await row.locator(".row").boundingBox();
    expect(textBox).toBeTruthy();
    expect(btnRow).toBeTruthy();
    if (width >= 1386) {
      expect(Math.abs(textBox!.y - btnRow!.y)).toBeLessThan(8);
      expect(btnRow!.x).toBeGreaterThan(textBox!.x + 120);
    } else {
      expect(btnRow!.y).toBeGreaterThanOrEqual(textBox!.y);
      expect(textBox!.width).toBeGreaterThan(200);
    }
    await page.close();
  });
});