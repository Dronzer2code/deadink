import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const result = (page: Page) => page.getByRole("region", { name: "Result" });
const isPhone = (page: Page) => page.viewportSize()!.width < 768;
const row = (page: Page, n: number) =>
  isPhone(page) ? page.locator("li", { hasText: new RegExp(`^Entry ${n}\\b`) }) : page.locator("tbody tr", { has: page.getByRole("cell", { name: String(n), exact: true }) });

async function depositFiveThousand(page: Page) {
  await page.goto("/counter");
  await page.getByLabel("Member number").fill("2026");
  await page.getByLabel("Amount in rupees").fill("5000");
  await page.getByLabel("Label (optional)").fill("Judge");
  await button(page, "Issue receipt").click();
  await expect(page.getByRole("heading", { name: "Receipt 31 issued." })).toBeVisible();
}
async function demoBook(page: Page) {
  await depositFiveThousand(page);
  await expect(page.getByText("Not protected yet.")).toBeVisible();
  await button(page, "Add five customers").click();
  await expect(page.getByText("Carried by 5 later receipts.")).toBeVisible();
}
async function editTo500(page: Page) {
  await page.goto("/books");
  await button(page, "Edit entry 31").click();
  const input = page.getByLabel("New amount for entry 31, in rupees");
  await input.fill("500");
  await input.press("Enter");
  await expect(row(page, 31)).toContainText("₹500");
  await expect(page.getByText("Saved.")).toBeVisible();
}
async function attack(page: Page) {
  await page.goto("/books");
  await button(page, "ATTACK").click();
  await button(page, "Wipe everything").click();
  await expect(page.getByRole("heading", { name: "0 entries left." })).toBeVisible();
}
const takeOne = (page: Page) => button(page, "Take one from the Pocket").click();

test.beforeEach(async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  page.on("pageerror", (error) => problems.push(String(error)));
  page.on("request", (request) => {
    const { protocol, hostname } = new URL(request.url());
    if (protocol.startsWith("http") && hostname !== "localhost") problems.push(`Request left the app: ${request.url()}`);
  });
  (page as Page & { problems?: string[] }).problems = problems;
});
test.afterEach(({ page }) => expect((page as Page & { problems?: string[] }).problems).toEqual([]));

test("1 to 3: deposit, five customers, a secret edit, and one stranger's receipt", async ({ page }) => {
  await demoBook(page);
  await editTo500(page);
  await page.goto("/audit");
  await expect(result(page)).toContainText("Scan one receipt to start.");
  await takeOne(page);
  await expect(result(page).getByRole("heading")).toHaveText("Entry 31 was changed.Original: ₹5,000.");
  await expect(result(page)).toContainText("Member 2026. The books now say ₹500.");
  await expect(result(page)).toContainText("1 receipt covers this entry.");
  await takeOne(page);
  await expect(result(page)).toContainText("2 receipts cover this entry.");
  await button(page, "Restore the entry").click();
  await button(page, "Restore").last().click();
  await expect(result(page)).toContainText("The books balance. 36 entries checked.");
  await expect(result(page)).toContainText("Entry 31 is back in the books.");
  await page.goto("/books");
  await expect(row(page, 31)).toContainText("₹5,000");
});

test("4: a deleted entry is restored", async ({ page }) => {
  await demoBook(page);
  await page.goto("/books");
  await button(page, "Delete entry 31").click();
  await expect(row(page, 31)).toHaveCount(0);
  await page.goto("/audit");
  await takeOne(page);
  await expect(result(page).getByRole("heading")).toHaveText("Entry 31 was deleted.Original: ₹5,000.");
  await expect(result(page)).toContainText("It is missing from the books.");
});

test("5: ATTACK wipes the office, ten receipts rebuild everything", async ({ page }) => {
  await demoBook(page);
  await editTo500(page);
  await attack(page);
  await page.goto("/counter");
  await expect(page.getByText("The office database is gone.")).toBeVisible();
  await expect(button(page, "Issue receipt")).toHaveCount(0);
  await page.goto("/audit");
  await button(page, "Collect ten receipts").click();
  await expect(result(page).getByRole("heading")).toHaveText("36 of 36 entries rebuilt from 10 receipts.", { timeout: 15_000 });
  await expect(result(page).getByRole("row", { name: "31 2026" })).toContainText("₹5,000");
  await button(page, "Put the register back").click();
  await button(page, "Put it back").click();
  await expect(result(page)).toContainText("The books balance. 36 entries checked.");
  await page.goto("/books");
  await expect(row(page, 31)).toContainText("₹5,000");
  await page.goto("/counter");
  await expect(page.getByText("The books are back, but this office's keys were wiped.")).toBeVisible();
});

test("6: forged receipts are refused and nothing is restored", async ({ page }) => {
  await demoBook(page);
  await page.goto("/audit");
  await takeOne(page);
  await expect(result(page)).toContainText("The books balance.");
  await button(page, "Bad signature").click();
  await expect(result(page)).toContainText("Refused. The office did not sign this receipt.");
  await expect(result(page)).toContainText("The books balance.");
  await button(page, "Signed, but false").click();
  await expect(result(page).getByRole("alert")).toHaveText("These receipts contradict each other. Refused.");
  await expect(button(page, /Restore|Put the register/)).toHaveCount(0);
  await button(page, "Clear receipts").first().click();
  await attack(page);
  await page.goto("/audit");
  await button(page, "Signed, but false").click();
  await expect(result(page)).toContainText("These receipts contradict each other. Refused.");
});

test("7: without a camera, a saved receipt image completes the audit", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("no", "NotAllowedError"));
  });
  await demoBook(page);
  const [receipt] = await Promise.all([page.waitForEvent("popup"), page.getByRole("link", { name: "View receipt" }).click()]);
  await expect(receipt.getByRole("heading", { name: "Receipt 31" })).toBeVisible();
  const [saved] = await Promise.all([receipt.waitForEvent("download"), button(receipt, "Save image").click()]);
  const picture = await saved.path();
  const shot = await receipt.getByRole("article").screenshot();
  await receipt.close();
  await editTo500(page);
  await page.goto("/audit");
  await button(page, "Start the camera").click();
  await expect(result(page)).toContainText("The camera is blocked.");
  const input = page.getByLabel("Receipt images");
  await input.setInputFiles({ name: "saved.png", mimeType: "image/png", buffer: (await import("node:fs")).readFileSync(picture) });
  await expect(result(page).getByRole("heading")).toHaveText("Entry 31 was changed.Original: ₹5,000.");
  await button(page, "Clear receipts").click();
  await input.setInputFiles({ name: "screenshot.png", mimeType: "image/png", buffer: shot });
  await expect(result(page).getByRole("heading")).toHaveText("Entry 31 was changed.Original: ₹5,000.");
  await input.setInputFiles({ name: "blank.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'/>") });
  await expect(result(page)).toContainText("No receipt found in this picture.");
});

test("8: a reload keeps the state, and a reset starts over", async ({ page }) => {
  await demoBook(page);
  await editTo500(page);
  await page.reload();
  await expect(row(page, 31)).toContainText("₹500");
  await page.goto("/audit");
  await takeOne(page);
  await expect(result(page)).toContainText("Entry 31 was changed.");
  await page.reload();
  await expect(result(page)).toContainText("Entry 31 was changed.");
  await button(page, "Start again").click();
  await page.getByRole("dialog").getByRole("button", { name: "Start again" }).click();
  await expect(result(page)).toContainText("Scan one receipt to start.");
  await page.goto("/books");
  await expect(page.getByText("30 entries", { exact: true })).toBeVisible();
});

test("9: the whole demo runs with the network off after the first load", async ({ page, context }) => {
  await page.goto("/counter");
  await expect(page.getByLabel("Member number")).toBeVisible();
  await page.waitForTimeout(3000); // the other screens load after 1.5 s
  await context.setOffline(true);
  const go = async (name: string) => {
    await button(page, "Open menu").click();
    await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name }).click();
  };
  await page.getByLabel("Amount in rupees").fill("5000");
  await button(page, "Issue receipt").click();
  await button(page, "Add five customers").click();
  await expect(page.getByText("Carried by 5 later receipts.")).toBeVisible();
  await go("Books");
  await button(page, "Delete entry 31").click();
  await go("Audit");
  await takeOne(page);
  await expect(result(page)).toContainText("Entry 31 was deleted.");
  await context.setOffline(false);
});

test("wrong input is explained, and damaged links are handled", async ({ page }) => {
  await page.goto("/counter");
  await page.getByLabel("Member number").fill("");
  await button(page, "Issue receipt").click();
  await expect(page.getByText("Enter a member number.")).toBeVisible();
  await expect(page.getByText("Enter an amount above ₹0 and up to ₹1,00,00,000.")).toBeVisible();
  await expect(page.getByLabel("Member number")).toBeFocused();
  await page.goto("/receipt");
  await expect(page.getByText("No receipt here yet.")).toBeVisible();
  await page.goto("/receipt#ABCDEF");
  await expect(page.getByText("This receipt could not be read.")).toBeVisible();
});
