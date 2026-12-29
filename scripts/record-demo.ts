/**
 * Records the demo as a silent, captioned video from the production build.
 * Start `npm run build && npx vite preview --port 4199` first, then:
 *   node scripts/record-demo.ts
 */
import { chromium, type Locator } from "@playwright/test";
import { copyFileSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = "http://localhost:4199";
const SIZE = { width: 1280, height: 720 };
const folder = mkdtempSync(join(tmpdir(), "deadink-video-"));
const browser = await chromium.launch({ executablePath: process.env.E2E_CHROMIUM });
const context = await browser.newContext({ viewport: SIZE, recordVideo: { dir: folder, size: SIZE } });
const page = await context.newPage();
const wait = (seconds: number) => page.waitForTimeout(seconds * 1000);

/** Caption bar and pointer, drawn over the app. */
await page.addInitScript(() => {
  addEventListener("DOMContentLoaded", () => {
    const bar = document.createElement("div");
    bar.id = "caption";
    bar.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:2147483646;padding:18px 40px;background:#000c13;color:#fff;font:400 26px/34px 'Segoe UI',sans-serif;display:none;pointer-events:none";
    const dot = document.createElement("div");
    dot.style.cssText = "position:fixed;left:-50px;top:-50px;width:26px;height:26px;margin:-13px;border-radius:50%;z-index:2147483647;background:rgb(255 84 0/.45);border:2px solid #ff5400;pointer-events:none;transition:transform .15s";
    document.documentElement.append(bar, dot);
    window.addEventListener("mousemove", (event) => { dot.style.left = `${event.clientX}px`; dot.style.top = `${event.clientY}px`; }, true);
    window.addEventListener("mousedown", () => (dot.style.transform = "scale(.6)"), true);
    window.addEventListener("mouseup", () => (dot.style.transform = ""), true);
    const text = sessionStorage.getItem("caption");
    if (text) { bar.textContent = text; bar.style.display = "block"; }
  });
});
async function say(text: string) {
  await page.evaluate((words) => {
    sessionStorage.setItem("caption", words);
    const bar = document.getElementById("caption")!;
    bar.textContent = words;
    bar.style.display = words ? "block" : "none";
  }, text);
}
async function card(title: string, lines: string[], seconds: number) {
  await say("");
  await page.evaluate(([heading, ...rest]) => {
    const cover = document.createElement("div");
    cover.id = "card";
    cover.style.cssText = "position:fixed;inset:0;z-index:2147483645;background:linear-gradient(180deg,#013cad,#2357bb);color:#fff;display:flex;flex-direction:column;justify-content:center;padding:0 110px;font-family:'Segoe UI',sans-serif";
    const head = document.createElement("div");
    head.textContent = heading;
    head.style.cssText = "font-size:58px;line-height:66px;margin-bottom:28px";
    cover.append(head, ...rest.map((line) => Object.assign(document.createElement("div"), { textContent: line, style: "font-size:27px;line-height:38px;margin-top:14px;max-width:980px" })));
    document.documentElement.append(cover);
  }, [title, ...lines]);
  await wait(seconds);
  await page.evaluate(() => document.getElementById("card")?.remove());
}
async function press(target: Locator) {
  await target.scrollIntoViewIfNeeded();
  const box = (await target.boundingBox())!;
  // Keep the target above the caption bar.
  if (box.y > 600) await page.mouse.wheel(0, box.y - 420);
  await wait(0.3);
  const now = (await target.boundingBox())!;
  await page.mouse.move(now.x + now.width / 2, now.y + now.height / 2, { steps: 22 });
  await wait(0.35);
  await target.click();
}
const button = (name: string) => page.getByRole("button", { name }).first();
const go = (name: string) => press(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name }));
const toResult = async () => { await page.getByRole("region", { name: "Result" }).evaluate((node) => scrollTo({ top: node.getBoundingClientRect().top + scrollY - 40, behavior: "smooth" })); };

await page.goto(BASE);
await page.evaluate(() => document.fonts.ready);
await wait(1);
await card("DeadInk", ["Every receipt secretly carries a piece of everyone else's record.", "Delete one person's deposit, and a stranger's receipt brings it back."], 6);
await card("One office keeps the record", ["On 24 December 2026, according to BESCOM's police complaint, ransomware encrypted the database behind its rooftop-solar applications.", "In Nagpur, the president of a credit society is accused of giving receipts and leaving the money out of the books."], 10);
await say("A receipt in someone's pocket is out of reach of both.");
await wait(4);

await say("1. Deposit ₹5,000 at the counter. Every name and amount is made up.");
await go("Counter");
await press(page.getByLabel("Amount in rupees"));
await page.keyboard.type("5000", { delay: 120 });
await press(button("Issue receipt"));
await page.getByText("Receipt 31 issued.").waitFor();
await wait(2);
await say("The QR code holds this payment, and six blocks blended from every earlier entry.");
await page.mouse.wheel(0, 260);
await wait(4.5);
await say("Five more made-up customers pay in after it.");
await press(button("Add five customers"));
await page.getByText("Carried by 5 later receipts.").waitFor();
await wait(2.5);

await page.evaluate(() => scrollTo({ top: 0, behavior: "smooth" }));
await say("2. Now be the crooked manager. Change ₹5,000 to ₹500.");
await wait(0.8);
await go("Books");
await press(button("Edit entry 31"));
await page.keyboard.type("500", { delay: 140 });
await page.keyboard.press("Enter");
await wait(1);
await say("On the office's own screen, everything looks normal.");
await wait(3);

await page.evaluate(() => scrollTo({ top: 0 }));
await say("3. The auditor takes one stranger's receipt.");
await go("Audit");
await press(button("Take one from the Pocket"));
await page.getByText("Entry 31 was changed.").waitFor();
await toResult();
await say("It names the entry, the member and the original amount.");
await wait(5);

await page.evaluate(() => scrollTo({ top: 0 }));
await say("4. Now wipe the whole office database.");
await go("Books");
await press(button("ATTACK"));
await wait(1.2);
await press(button("Wipe everything"));
await page.getByText("0 entries left.").waitFor();
await wait(2.5);
await say("Collect ten receipts. This set was chosen and tested beforehand.");
await go("Audit");
await press(button("Collect ten receipts"));
await toResult();
await page.getByText("36 of 36 entries rebuilt from 10 receipts.").waitFor();
await say("All 36 entries are back, including the original ₹5,000.");
await wait(5);

await say("5. A forged receipt that carries a real signature.");
await press(button("Signed, but false"));
await page.getByText("These receipts contradict each other. Refused.").waitFor();
await toResult();
await wait(4);

await card("Simulated results", ["1 entry edited: 600 of 600 found and restored from one receipt.", "Everything wiped: with 30% of receipts, 99% came back on average, 86% in the worst of 3,000 runs.", "Made-up books of 400 entries. No customer has used DeadInk yet."], 9);
await card("What it cannot do", ["It misses handwritten receipts and the newest entry until someone else pays in.", "When only one receipt covers an entry, it shows the dispute, not who is honest."], 8);
await card("DeadInk", ["A missing deposit has to be proved, not predicted.", "Runs in the browser. No server, no AI."], 5);

const video = page.video()!;
await context.close();
copyFileSync(await video.path(), "submission/deadink-demo.webm");
await browser.close();
rmSync(folder, { recursive: true, force: true });
console.log(`submission/deadink-demo.webm, ${(statSync("submission/deadink-demo.webm").size / 1e6).toFixed(1)} MB`);
process.exit(0);
