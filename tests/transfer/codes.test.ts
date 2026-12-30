import { expect, test, vi } from "vitest";
import { readCodes } from "@/qr/decode.ts";
import { frameModules } from "@/qr/encode.ts";
import { frameFromLink, frameLink } from "@/transfer/link.ts";
import { createReceiver, createSender, planTransfer } from "@/transfer/split.ts";
import { random } from "../engine/helpers.ts";
import { fakeCopy, isFull, ORIGIN, photograph } from "./helpers.ts";

vi.mock("zxing-wasm/reader/zxing_reader.wasm?url", async () => (await import("./decoder.ts")).decoderAddress());

/** Camera pixels per module, edge softness and grain. */
const VIEWS = {
  clean: [3, 0, 0],
  "mild blur and noise": [4.3, 1.1, 40],
} as const;

for (const [chunkSize, count] of [[300, 36], [800, 400], [1200, 400]] as const) {
  for (const [view, [scale, blur, noise]] of Object.entries(VIEWS)) {
    test(`${chunkSize}-byte frames read back from pixels: ${view}`, async () => {
      const r = random(`${chunkSize} ${view}`);
      const copy = fakeCopy(count);
      const plan = await planTransfer(copy, chunkSize);
      const sender = createSender(copy, plan);
      const receiver = createReceiver();
      let read = 0;
      let decoding = 0;
      let making = 0;
      // Every chunk, and as many repair frames, so both kinds are seen.
      const total = plan.chunks * 2;
      for (let i = 0; i < total; i++) {
        const frame = sender.frame(i);
        const started = performance.now();
        const modules = frameModules(frameLink(frame, ORIGIN));
        making += performance.now() - started;
        const picture = photograph(modules, scale, r, blur, noise);
        const at = performance.now();
        const [text] = await readCodes(picture);
        decoding += performance.now() - at;
        const back = text ? frameFromLink(text) : null;
        if (!back) continue;
        expect(back).toEqual(frame);
        read++;
        receiver.add(back);
      }
      console.info(`${chunkSize} ${view}: ${read}/${total} read, encode ${(making / total).toFixed(1)} ms, decode ${(decoding / total).toFixed(1)} ms`);
      expect(read / total).toBeGreaterThanOrEqual(0.95);
      expect(isFull(receiver)).toBe(true);
      expect(await receiver.finish()).toEqual(copy);
    });
  }
}
