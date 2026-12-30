import { afterEach, describe, expect, test, vi } from "vitest";
import { concat, fromUtf8, utf8 } from "@/engine/bytes.ts";
import { receiptLink } from "@/qr/encode.ts";
import { copyFileName, copyFromFile, copyToText } from "@/transfer/file.ts";
import { frameSide, modulePixels, planToFit, READABLE_MODULE } from "@/transfer/fit.ts";
import { frameFromLink, frameLink } from "@/transfer/link.ts";
import { canShareFiles, shareCopy } from "@/transfer/share.ts";
import { createSender, planTransfer } from "@/transfer/split.ts";
import { fakeCopy, ORIGIN } from "./helpers.ts";

describe("files", () => {
  const copy = fakeCopy(400);

  test("binary and text forms round trip", () => {
    expect(copyFromFile(copy)).toEqual(copy);
    const text = copyToText(copy);
    expect(text.split("\n")[0]).toBe("DEADINK COPY 1");
    expect(copyFromFile(utf8(text))).toEqual(copy);
    const large = fakeCopy(120_000);
    expect(Buffer.compare(copyFromFile(utf8(copyToText(large)))!, large)).toBe(0);
  });

  test("text survives a byte order mark, Windows line ends and wrapped lines", () => {
    const wrapped = copyToText(copy).replace(/(.{76})/g, "$1\r\n").replace(/\n$/, "\r\n\r\n");
    expect(copyFromFile(concat(new Uint8Array([0xef, 0xbb, 0xbf]), utf8(wrapped)))).toEqual(copy);
  });

  test("other files give null", () => {
    const text = copyToText(copy);
    const wrong = [
      new Uint8Array(0), copy.slice(0, -1), concat(copy, new Uint8Array(1)), copy.slice(1), utf8("hello"), utf8("DEADINK COPY 1"),
      utf8("DEADINK COPY 1\n%%%%"), utf8(text.slice(0, -40)), utf8(text.replace("COPY 1", "COPY 2")), new Uint8Array(9_000_000),
      utf8("GIF89a"),
    ];
    for (const bytes of wrong) expect(copyFromFile(bytes)).toBeNull();
  });

  test("names", () => {
    expect(copyFileName(36, "binary")).toBe("deadink-copy-36.deadink");
    expect(copyFileName(36, "text")).toBe("deadink-copy-36.txt");
    expect(copyFileName(36, "gif")).toBe("deadink-copy-36.gif");
  });
});

describe("links", () => {
  test("a frame round trips, with or without the address", async () => {
    const copy = fakeCopy(36);
    const frame = createSender(copy, await planTransfer(copy)).frame(9);
    const link = frameLink(frame, ORIGIN);
    expect(link).toMatch(/^https:\/\/deadink\.vercel\.app\/copy#[A-Z2-7]+$/);
    expect(frameFromLink(link)).toEqual(frame);
    expect(frameFromLink(link.slice(link.indexOf("#")))).toEqual(frame);
  });

  test("anything else gives null", () => {
    const receipt = new Uint8Array(330);
    receipt[0] = 1;
    for (const text of ["", "hello", "https://x/copy#", "https://x/copy#abc", `#${"A".repeat(400)}`, `#${"1".repeat(400)}`, `#${"E".repeat(1e6)}`, receiptLink(receipt, ORIGIN)]) {
      expect(frameFromLink(text)).toBeNull();
    }
  });
});

test("frames stay readable on a phone 390 px wide", async () => {
  const large = fakeCopy(10_000);
  for (const chunk of [300, 800, 900, 1000, 1100, 1200]) {
    const side = frameSide(chunk, ORIGIN);
    const at = (width: number, ratio: number) => (modulePixels(width, ratio, side) / ratio).toFixed(2);
    console.info(`chunk ${chunk}: ${side} modules; CSS px per module at 358 wide x3: ${at(358, 3)}, x2: ${at(358, 2)}; at 390 x3: ${at(390, 3)}; at 480 x1: ${at(480, 1)}, x2: ${at(480, 2)}`);
  }
  for (const ratio of [2, 2.625, 3]) {
    for (const width of [326, 342, 358, 390]) {
      const plan = await planToFit(large, width, ratio, ORIGIN);
      const css = modulePixels(width, ratio, frameSide(plan.chunkSize, ORIGIN)) / ratio;
      console.info(`width ${width} x${ratio}: chunk ${plan.chunkSize}, ${css.toFixed(2)} px, ${plan.chunks} chunks`);
      expect(css).toBeGreaterThanOrEqual(READABLE_MODULE);
    }
  }
  expect((await planToFit(large, 480, 1, ORIGIN)).chunkSize).toBe(1200);
  expect((await planToFit(large, 100, 1, ORIGIN)).chunkSize).toBe(300);
});

describe("sharing", () => {
  afterEach(() => vi.unstubAllGlobals());
  const copy = fakeCopy(36);

  test("no share function: unsupported, no crash", async () => {
    vi.stubGlobal("navigator", {});
    expect(canShareFiles()).toBe(false);
    expect(await shareCopy(copy, 36)).toBe("unsupported");
  });

  test("shares the text form, and a closed sheet is not an error", async () => {
    let shared: File | undefined;
    const share = vi.fn(async ({ files }: ShareData) => void (shared = files![0]));
    vi.stubGlobal("navigator", { canShare: () => true, share });
    expect(await shareCopy(copy, 36)).toBe("shared");
    expect([shared!.name, shared!.type]).toEqual(["deadink-copy-36.txt", "text/plain"]);
    expect(copyFromFile(new Uint8Array(await shared!.arrayBuffer()))).toEqual(copy);
    expect(fromUtf8(copy.slice(0, 4))).toBe("DKCP");
    share.mockRejectedValueOnce(new DOMException("", "AbortError"));
    expect(await shareCopy(copy, 36)).toBe("cancelled");
    share.mockRejectedValueOnce(new DOMException("", "NotAllowedError"));
    expect(await shareCopy(copy, 36)).toBe("unsupported");
  });
});
