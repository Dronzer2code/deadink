import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("after one visit, the app opens and audits with no network at all", async ({ page, context, browserName }) => {
  test.skip(browserName === "webkit", "Playwright's WebKit does not run service workers offline");
  await page.goto("/");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.goto("/audit");
  await page.getByRole("button", { name: "Take one phone copy" }).click();
  await expect(page.getByRole("region", { name: "Result" })).toContainText("The books balance. 30 entries checked.");
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Delete one here. It comes back.");
});

for (const path of ["/", "/counter", "/copy", "/receipt", "/books", "/audit"]) {
  test(`${path} has no serious accessibility faults and no sideways scroll`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    const serious = violations.filter(({ impact }) => impact === "serious" || impact === "critical");
    expect(serious.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(" ")).join(" | ")}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}
