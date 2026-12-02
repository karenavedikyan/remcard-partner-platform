import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = "/opt/cursor/artifacts/invite-review-prototype";
const base = "http://127.0.0.1:5221";

fs.mkdirSync(outDir, { recursive: true });

async function shot(page, name, width) {
  await page.setViewportSize({ width, height: 1100 });
  await page.waitForTimeout(400);
  await page.screenshot({
    path: path.join(outDir, `${name}-${width}.png`),
    fullPage: true,
  });
}

async function walkWizard(page) {
  await page.getByLabel(/Имя или название партнёра/i).fill("Партнёр Тест");
  await page.getByRole("combobox", { name: /Предполагаемый тип партнёра/i }).selectOption("MASTER");
  await page.getByRole("button", { name: /Далее: сообщение/i }).click();
  await page.getByRole("button", { name: /Далее: проверить/i }).click();
  await page.getByTestId("link-invite-review").waitFor({ timeout: 5000 });
  await page.waitForTimeout(300);
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

for (const theme of ["light", "dark"]) {
  await page.goto(`${base}/?mode=categories&theme=${theme}`, { waitUntil: "networkidle" });
  await walkWizard(page);
  // Leave one direction off to show «не участвует»
  const flooring = page.getByRole("checkbox", { name: "Напольные покрытия" });
  if (await flooring.isChecked()) {
    await flooring.click();
  }
  await shot(page, `invite-review-${theme}`, 390);
  await shot(page, `invite-review-${theme}`, 1280);
}

await browser.close();
console.log("screenshots written to", outDir);
