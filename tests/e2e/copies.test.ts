import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const result = (page: Page) => page.getByRole("region", { name: "Result" });
const files = (page: Page) => page.getByLabel("Receipt images or copy files");

async function depositAs(page: Page, label: string, rupees: string) {
  await page.goto("/counter");
  await page.getByLabel("Amount in rupees").fill(rupees);
  await page.getByLabel("Label (optional)").fill(label);
  await button(page, "Issue receipt").click();
  await expect(page.getByText("Receipt 31 issued.")).toBeVisible();
}
async function save(page: Page, name: string) {
  const [download] = await Promise.all([page.waitForEvent("download"), button(page, name).click()]);
  return { name: download.suggestedFilename(), buffer: readFileSync(await download.path()) };
}
async function attack(page: Page) {
  await page.goto("/books");
  await button(page, "ATTACK").click();
  await button(page, "Wipe everything").click();
  await expect(page.getByRole("heading", { name: "0 entries left." })).toBeVisible();
}
async function putBack(page: Page) {
  await button(page, "Put the register back").click();
  await button(page, "Put it back").click();
  await expect(result(page)).toContainText("The books balance.");
}

test("the moving code always shows after a deposit, the still code only in print", async ({ page, context }) => {
  await depositAs(page, "Subarna", "1499");
  await expect(page.getByLabel("Moving code with all 31 locked entries")).toBeVisible();
  await expect(page.getByRole("img", { name: /QR code of receipt/ })).toHaveCount(0);
  const [print] = await Promise.all([context.waitForEvent("page"), page.getByRole("link", { name: "Print receipt" }).click()]);
  await expect(print.getByRole("img", { name: "QR code of receipt 31" })).toBeVisible();
});

test("after a full wipe, one customer's saved file brings everything back", async ({ page }) => {
  await depositAs(page, "Subarna", "1499");
  const file = await save(page, "Save file");
  expect(file.name).toBe("deadink-copy-31.deadink");
  await attack(page);
  await page.goto("/audit");
  await files(page).setInputFiles({ name: file.name, mimeType: "application/octet-stream", buffer: file.buffer });
  await expect(result(page).getByRole("heading")).toHaveText("31 of 31 entries rebuilt from 1 phone copy.");
  await putBack(page);
  await page.goto("/books");
  await expect(page.getByText("31 entries", { exact: true })).toBeVisible();
  await expect(page.getByText("₹1,499")).toBeVisible();
});

test("one paper receipt after a full wipe says plainly what it cannot do", async ({ page }) => {
  await depositAs(page, "Subarna", "1499");
  await attack(page);
  await page.goto("/audit");
  await button(page, "Take one paper receipt").click();
  await expect(result(page).getByRole("heading")).toHaveText("1 of 31 entries rebuilt from 1 receipt.");
  await expect(result(page)).toContainText("30 entries are still missing. One paper receipt can work out about six missing entries.");
  await button(page, "Put back this entry").click();
  await expect(page.getByRole("dialog", { name: "Put back only part of the register?" })).toBeVisible();
  await button(page, "Cancel").click();
  await button(page, "Take one phone copy").click();
  await expect(result(page).getByRole("heading")).toHaveText("31 of 31 entries rebuilt from 1 phone copy and 1 receipt.");
});

test("a copy also finds a secret edit, and an edit never gets into a later copy", async ({ page }) => {
  await depositAs(page, "Judge", "5000");
  await page.goto("/books");
  await button(page, "Edit entry 31").click();
  await page.getByLabel("New amount for entry 31, in rupees").fill("500");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.goto("/counter");
  await button(page, "Add five customers").click();
  await expect(page.getByText("The book has 36 entries.")).toBeVisible();
  await page.goto("/audit");
  await button(page, "Take one phone copy").click();
  await expect(result(page).getByRole("heading")).toHaveText("Entry 31 was changed.Original: ₹5,000.");
  await expect(result(page)).toContainText("1 phone copy covers this entry.");
});

test("a saved GIF brings everything back too", async ({ page }) => {
  await depositAs(page, "Judge", "5000");
  const gif = await save(page, "Save GIF");
  expect(gif.name).toBe("deadink-copy-31.gif");
  await attack(page);
  await page.goto("/audit");
  await files(page).setInputFiles({ name: gif.name, mimeType: "image/gif", buffer: gif.buffer });
  await expect(result(page).getByRole("heading")).toHaveText("31 of 31 entries rebuilt from 1 phone copy.", { timeout: 15_000 });
});

test("a customer's phone keeps the copy and plays it back", async ({ page }) => {
  await depositAs(page, "Judge", "5000");
  const file = await save(page, "Save file");
  await page.goto("/copy");
  await files(page).setInputFiles({ name: file.name, mimeType: "application/octet-stream", buffer: file.buffer });
  await expect(page.getByRole("heading", { name: "31 entries saved. They are locked." })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "31 entries saved. They are locked." })).toBeVisible();
  await button(page, "Show it to the auditor").click();
  await expect(page.getByLabel("Moving code with 31 locked entries")).toBeVisible();
  await files(page).waitFor({ state: "detached" });
});

test("a damaged or foreign copy is refused", async ({ page }) => {
  await depositAs(page, "Judge", "5000");
  const { buffer } = await save(page, "Save file");
  await page.goto("/audit");
  const altered = Buffer.from(buffer);
  altered[200] ^= 1;
  await files(page).setInputFiles({ name: "altered.deadink", mimeType: "application/octet-stream", buffer: altered });
  await expect(result(page)).toContainText("Refused. The office did not sign this copy.");
  await button(page, "Start again").click();
  await page.getByRole("dialog").getByRole("button", { name: "Start again" }).click();
  await expect(result(page)).toContainText("Scan a copy or a receipt.");
  await files(page).setInputFiles({ name: "old.deadink", mimeType: "application/octet-stream", buffer });
  await expect(result(page)).toContainText("This copy belongs to a different office.");
});

test("10,000 more entries are wiped and come back from one copy", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/counter");
  await button(page, "Add 10,000 entries").click();
  await expect(page.getByText("The book has 10,030 entries.")).toBeVisible({ timeout: 40_000 });
  await attack(page);
  await page.goto("/audit");
  await button(page, "Take one phone copy").click();
  await expect(result(page).getByRole("heading")).toHaveText("10,030 of 10,030 entries rebuilt from 1 phone copy.", { timeout: 40_000 });
  await putBack(page);
  await page.goto("/books");
  await expect(page.getByText("10,030 entries", { exact: true })).toBeVisible();
});
