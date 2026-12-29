import { chromium, expect, test, type Page } from "@playwright/test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test.skip(({ browserName, viewport }) => browserName !== "chromium" || viewport!.width < 1000, "Chromium only: fake camera and PDF");

async function issue(page: Page) {
  await page.goto("/counter");
  await page.getByLabel("Amount in rupees").fill("5000");
  await page.getByRole("button", { name: "Issue receipt" }).click();
  const href = await page.getByRole("link", { name: "View receipt" }).getAttribute("href");
  return href!;
}

/** One camera frame, tilted and dimmed, in the raw format Chromium's fake camera reads. */
async function cameraFrame(page: Page, href: string): Promise<Buffer> {
  await page.goto(href);
  const shot = (await page.getByRole("article").screenshot()).toString("base64");
  const luma = await page.evaluate(async (source) => {
    const image = new Image();
    image.src = `data:image/png;base64,${source}`;
    await image.decode();
    const canvas = new OffscreenCanvas(1280, 720);
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#6b6257";
    context.fillRect(0, 0, 1280, 720);
    context.translate(640, 360);
    context.rotate(0.09);
    context.filter = "blur(0.6px) brightness(0.8)";
    const scale = 700 / image.height;
    context.drawImage(image, (-image.width * scale) / 2, -350, image.width * scale, 700);
    const { data } = context.getImageData(0, 0, 1280, 720);
    let text = "";
    for (let i = 0; i < data.length; i += 4) text += String.fromCharCode(Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]));
    return btoa(text);
  }, shot);
  const frame = Buffer.concat([Buffer.from("FRAME\n"), Buffer.from(luma, "base64"), Buffer.alloc(1280 * 720 / 2, 128)]);
  return Buffer.concat([Buffer.from("YUV4MPEG2 W1280 H720 F10:1 Ip A1:1 C420jpeg\n"), frame, frame]);
}

test("S2, simulated: the camera reads a tilted receipt and the audit reports it", async ({ page, baseURL }) => {
  const folder = mkdtempSync(join(tmpdir(), "deadink-camera-"));
  const video = join(folder, "receipt.y4m");
  const href = await issue(page);
  writeFileSync(video, await cameraFrame(page, href));
  const state = await page.context().storageState();
  const browser = await chromium.launch({
    executablePath: process.env.E2E_CHROMIUM,
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${video}`],
  });
  try {
    const context = await browser.newContext({ baseURL, storageState: state, permissions: ["camera"] });
    const audit = await context.newPage();
    await audit.goto("/audit");
    await audit.getByRole("button", { name: "Start the camera" }).click();
    const result = audit.getByRole("region", { name: "Result" });
    await expect(result).toContainText("The books balance. 31 entries checked.", { timeout: 10_000 });
    await expect(audit.getByRole("button", { name: "Remove receipt 31" })).toHaveCount(1);
    await audit.getByRole("button", { name: "Stop the camera" }).click();
    await expect(audit.getByRole("button", { name: "Start the camera" })).toBeVisible();
  } finally {
    await browser.close();
    rmSync(folder, { recursive: true, force: true });
  }
});

for (const [paper, codeWidth] of [[80, 66.8], [58, 44.5]] as const) {
  test(`${paper} mm receipt prints on one page with a ${codeWidth} mm code`, async ({ page }) => {
    await page.goto(await issue(page));
    await page.getByLabel(`${paper} mm paper`).check();
    await page.emulateMedia({ media: "print" });
    const perMm = 96 / 25.4;
    await page.setViewportSize({ width: Math.round(paper * perMm), height: 700 });
    const code = (await page.getByRole("img", { name: "QR code of receipt 31" }).boundingBox())!;
    expect(code.width / perMm).toBeCloseTo(codeWidth, 0);
    expect(code.x).toBeGreaterThanOrEqual(0);
    await expect(page.getByRole("button", { name: "Print" })).toBeHidden();
    const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
    expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
    const [, width] = pdf.match(/\/MediaBox\s*\[\s*0 0 ([\d.]+)/)!;
    expect((Number(width) / 72) * 25.4).toBeCloseTo(paper, 0);
  });
}

test("the differences print on their own sheet", async ({ page }) => {
  await issue(page);
  await page.goto("/books");
  await page.getByRole("button", { name: "Delete entry 17" }).click();
  await page.goto("/audit");
  await page.getByRole("button", { name: "Take one from the Pocket" }).click();
  await expect(page.getByRole("button", { name: "Print differences" })).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { name: "DeadInk audit: differences found" })).toBeVisible();
  await expect(page.getByRole("row", { name: /^17 1017 Missing ₹5,000 1$/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Check The Books" })).toBeHidden();
});
