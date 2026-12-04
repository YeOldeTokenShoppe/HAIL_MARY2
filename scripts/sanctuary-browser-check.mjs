import { chromium } from "playwright";
import { mkdtempSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const output = mkdtempSync(join(tmpdir(), "sanctuary-browser-"));
const executablePath =
  process.env.CHROMIUM_PATH ||
  (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
import assert from "node:assert/strict";
(async () => {
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1100 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(
    process.env.SANCTUARY_URL || "http://localhost:3000/sanctuary",
    { waitUntil: "networkidle" },
  );
  await page
    .getByRole("button", { name: "Create demo vault", exact: true })
    .waitFor();
  await page.screenshot({ path: join(output, "desktop.png"), fullPage: true });
  await page
    .getByRole("button", { name: "Create demo vault", exact: true })
    .click();
  await page.getByRole("button", { name: "Continue to backup" }).click();
  assert.equal(
    await page
      .getByRole("button", { name: "Create my demo vault" })
      .isDisabled(),
    true,
  );
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page
      .getByRole("button", { name: "Download demo backup", exact: true })
      .click(),
  ]);
  await download.saveAs(join(output, "initial.json"));
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create my demo vault" }).click();
  await page.getByRole("button", { name: "Back to my Sanctuary" }).click();
  await page.getByRole("button", { name: "Deposit", exact: true }).click();
  await page.getByLabel("Amount (whole demo RL80)").fill("10001");
  await page.getByRole("button", { name: "Review deposit" }).click();
  assert.match(
    await page.locator("dialog").getByRole("alert").innerText(),
    /exceeds/,
  );
  await page.getByLabel("Amount (whole demo RL80)").fill("1500");
  await page.getByRole("button", { name: "Review deposit" }).click();
  await page.getByRole("button", { name: "Confirm simulated deposit" }).click();
  await page.getByRole("button", { name: "Back to my Sanctuary" }).click();
  await page.getByRole("button", { name: "Withdraw", exact: true }).click();
  await page.getByLabel("Amount (whole demo RL80)").fill("500");
  await page
    .getByLabel("Recipient address (simulation only)")
    .fill("not-an-address");
  await page.getByRole("button", { name: "Review withdrawal" }).click();
  assert.match(
    await page.locator("dialog").getByRole("alert").innerText(),
    /nonzero/,
  );
  await page.getByRole("button", { name: "Use example recipient" }).click();
  await page.getByRole("button", { name: "Review withdrawal" }).click();
  await page
    .getByRole("button", { name: "Confirm simulated withdrawal" })
    .click();
  await page.getByRole("button", { name: "Back to my Sanctuary" }).click();
  let state = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("rl80:sanctuary:demo:v1")),
  );
  assert.equal(state.balance, 1000);
  assert.equal(state.available, 9000);
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(
    await page
      .getByRole("button", { name: "Withdraw", exact: true })
      .isDisabled(),
    false,
  );
  await page.getByRole("button", { name: "Export demo backup" }).click();
  const [saved] = await Promise.all([
    page.waitForEvent("download"),
    page
      .getByRole("button", { name: "Download demo backup", exact: true })
      .click(),
  ]);
  await saved.saveAs(join(output, "saved.json"));
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.getByRole("button", { name: "Reset demo", exact: true }).click();
  await page
    .getByRole("button", { name: "Reset this demo", exact: true })
    .click();
  await page.getByRole("button", { name: "Restore demo", exact: true }).click();
  await page
    .locator("#backup-file")
    .setInputFiles({
      name: "wrong.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"privateKey":"never-upload-this"}'),
    });
  assert.match(
    await page.locator("dialog").getByRole("alert").innerText(),
    /Invalid demo backup/,
  );
  await page.locator("#backup-file").setInputFiles(join(output, "saved.json"));
  await page.getByRole("button", { name: "Restore demo progress" }).click();
  await page.getByRole("button", { name: "Back to my Sanctuary" }).click();
  state = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("rl80:sanctuary:demo:v1")),
  );
  assert.equal(state.balance, 1000);
  await page.getByRole("button", { name: "Deposit", exact: true }).click();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("dialog").evaluate((d) => d.open), false);
  await page.screenshot({
    path: join(output, "active-desktop.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: join(output, "mobile.png"), fullPage: true });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  await page.getByRole("button", { name: "Withdraw", exact: true }).click();
  await page.screenshot({ path: join(output, "mobile-dialog.png") });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  assert.deepEqual(errors, []);
  console.log("Screenshots and disposable demo backups:", output);
  console.log(
    "PASS desktop/mobile creation, backup, deposit, amount validation, withdrawal, recipient validation, reload, reset, invalid import, restore, Escape, overflow and browser errors",
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
