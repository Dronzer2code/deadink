import { GifReader, GifWriter } from "omggif";
import { describe, expect, test, vi } from "vitest";
import { randomBytes, utf8 } from "@/engine/bytes.ts";
import { readGifCodes } from "@/qr/decode.ts";
import { estimateGifBytes, gifFrameCount, makeGif, readGifFrames } from "@/transfer/gif.ts";
import { frameFromLink } from "@/transfer/link.ts";
import { createReceiver } from "@/transfer/split.ts";
import { integer, random } from "../engine/helpers.ts";
import { fakeCopy, isFull, ORIGIN } from "./helpers.ts";

vi.mock("zxing-wasm/reader/zxing_reader.wasm?url", async () => (await import("./decoder.ts")).decoderAddress());

for (const count of [36, 400]) {
  test(`${count} entries: every code in the GIF reads back, and the copy is identical`, async () => {
    const copy = fakeCopy(count);
    const steps: number[] = [];
    const gif = await makeGif(copy, { origin: ORIGIN, onProgress: (done, total) => steps.push(done / total) });
    const frames = gifFrameCount(gif);
    const chunks = Math.ceil(copy.length / (count === 36 ? 300 : 800));
    expect(frames).toBe(Math.ceil(chunks * 1.3));
    expect([steps.length, steps.at(-1)]).toEqual([frames, 1]);
    const reader = new GifReader(gif);
    expect([reader.loopCount(), reader.frameInfo(0).delay]).toEqual([0, 10]);

    const receiver = createReceiver();
    const heard: string[] = [];
    let repairOnly = 0;
    await readGifCodes(gif, (text) => {
      heard.push(frameFromLink(text) ? receiver.add(frameFromLink(text)!) : "unread");
      if (frameFromLink(text)![13] >= chunks) repairOnly++;
    });
    expect(heard).toHaveLength(frames);
    expect(heard.slice(0, chunks)).toEqual(Array(chunks).fill("new"));
    expect(repairOnly).toBe(frames - chunks);
    expect(await receiver.finish()).toEqual(copy);

    // A reader that is told to stop does stop.
    let seen = 0;
    await readGifCodes(gif, () => ++seen === 2);
    expect(seen).toBe(2);
    const estimate = estimateGifBytes(copy.length);
    console.info(`GIF of ${count}: ${gif.length} bytes, estimate ${estimate}, ${reader.width} px, ${frames} frames`);
    expect(Math.abs(estimate / gif.length - 1)).toBeLessThan(0.25);
  });
}

test("10,000 entries: size, time and the estimate for 100,000", async () => {
  const copy = fakeCopy(10_000);
  const started = performance.now();
  const gif = await makeGif(copy, { origin: ORIGIN });
  const making = performance.now() - started;
  const frames = gifFrameCount(gif);
  const estimate = estimateGifBytes(copy.length);
  const receiver = createReceiver();
  const read = performance.now();
  await readGifCodes(gif, (text) => {
    receiver.add(frameFromLink(text)!);
    return isFull(receiver);
  });
  const reading = performance.now() - read;
  expect(Buffer.compare((await receiver.finish())!, copy)).toBe(0);
  expect(Math.abs(estimate / gif.length - 1)).toBeLessThan(0.1);
  const large = estimateGifBytes(113 + 40 * 100_000);
  const mb = (bytes: number) => `${(bytes / 1e6).toFixed(1)} MB`;
  console.info(
    `GIF of 10,000: ${mb(gif.length)} (estimate ${mb(estimate)}), ${new GifReader(gif).width} px, ${frames} frames, made in ${(making / 1000).toFixed(1)} s, read in ${(reading / 1000).toFixed(1)} s. ` +
      `100,000: about ${mb(large)} and ${((making / gif.length) * large / 1000).toFixed(0)} s`,
  );
});

describe("GIFs from elsewhere", () => {
  const drawn = (bytes: Uint8Array) => [...readGifFrames(bytes)];

  test("the reader agrees with omggif on pictures of many colours", () => {
    const r = random("gif pictures");
    for (let round = 0; round < 40; round++) {
      const [w, h, colours] = [integer(r, 1, 90), integer(r, 1, 90), 2 ** integer(r, 1, 8)];
      const palette = Array.from({ length: colours }, () => integer(r, 0, 0xffffff));
      const pixels = Array.from({ length: w * h }, () => (r() < 0.6 ? 0 : integer(r, 0, colours - 1)));
      const buffer = new Uint8Array(w * h * 2 + 2000);
      const writer = new GifWriter(buffer, w, h, { palette });
      writer.addFrame(0, 0, w, h, pixels);
      const gif = buffer.slice(0, writer.end());
      const expected = new Uint8ClampedArray(w * h * 4);
      new GifReader(gif).decodeAndBlitFrameRGBA(0, expected);
      expect(drawn(gif)[0].data).toEqual(expected);
    }
  });

  test("small updates over an earlier picture are put together", () => {
    const buffer = new Uint8Array(1000);
    const writer = new GifWriter(buffer, 4, 2, { palette: [0xffffff, 0x000000, 0xff0000, 0] });
    writer.addFrame(0, 0, 4, 2, [1, 1, 1, 1, 1, 1, 1, 1]);
    writer.addFrame(1, 0, 2, 1, [3, 0], { transparent: 3, disposal: 2 });
    writer.addFrame(3, 1, 1, 1, [2]);
    const reds = drawn(buffer.slice(0, writer.end())).map(({ data }) => Array.from({ length: 8 }, (_, i) => data[i * 4]));
    expect(reds).toEqual([[0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 255, 0, 0, 0, 0, 0], [0, 255, 255, 0, 0, 0, 0, 255]]);
  });

  test("damaged, huge and foreign files end quickly and never throw", async () => {
    const r = random("gif damage");
    const gif = await makeGif(fakeCopy(36), { origin: ORIGIN });
    const huge = gif.slice();
    huge.set([255, 255, 255, 255], 6);
    for (const bytes of [new Uint8Array(0), utf8("hello"), utf8("GIF89a"), randomBytes(5000), huge]) expect(drawn(bytes)).toEqual([]);
    for (let round = 0; round < 60; round++) {
      const bytes = gif.slice(0, 12_000);
      bytes[bytes.length - 1] = 0x3b;
      for (let i = 0; i < 20; i++) bytes[integer(r, 13, bytes.length - 1)] = integer(r, 0, 255);
      drawn(bytes);
      const spoiled = gif.slice();
      for (let i = 0; i < 5; i++) spoiled[integer(r, 60, 9000)] = integer(r, 0, 255);
      drawn(spoiled);
    }
  }, 30_000);
});
