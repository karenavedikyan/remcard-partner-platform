import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = "/opt/cursor/artifacts/partner-terms-working-directions";
const base = "http://127.0.0.1:5221";

async function shot(page, name, width) {
  await page.setViewportSize({ width, height: 900 });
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
  await page.waitForTimeout(300);
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

await page.goto(`${base}/?mode=categories`, { waitUntil: "networkidle" });
await walkWizard(page);
await shot(page, "invite-with-categories", 390);
await shot(page, "invite-with-categories", 1280);

await page.goto(`${base}/?mode=blocked`, { waitUntil: "networkidle" });
await walkWizard(page);
await shot(page, "invite-directions-blocked", 390);
await shot(page, "invite-directions-blocked", 1280);

await browser.close();
console.log("screenshots written to", outDir);
