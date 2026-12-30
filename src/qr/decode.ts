import { prepareZXingModule, readBarcodes, type ReaderOptions } from "zxing-wasm/reader";
import wasmUrl from "zxing-wasm/reader/zxing_reader.wasm?url";
import { gifFrameCount, readGifFrames } from "@/transfer/gif.ts";

/** The decoder comes from this app's own address, never from a CDN. */
const locateFile = (path: string, prefix: string) => (path.endsWith(".wasm") ? wasmUrl : prefix + path);

export const loadDecoder = () =>
  prepareZXingModule({ overrides: { locateFile }, fireImmediately: true }) as Promise<unknown>;

const OPTIONS: ReaderOptions = { formats: ["QRCode"], tryHarder: true };

/** Text of every QR code found. Works on photos, screenshots and camera frames. */
export async function readCodes(source: Blob | ImageData, most = 1): Promise<string[]> {
  await loadDecoder();
  const results = await readBarcodes(source, { ...OPTIONS, maxNumberOfSymbols: most });
  return results.filter((result) => result.isValid).map((result) => result.text);
}

/** Long enough to keep the page usable, short enough not to slow the reading. */
const BREAK_EVERY_MS = 40;

/** Reports the text of each code in a GIF, in order. Stops early once `onText` returns true. */
export async function readGifCodes(
  bytes: Uint8Array,
  onText: (text: string) => void | boolean,
  onProgress?: (done: number, total: number) => void,
): Promise<void> {
  const total = gifFrameCount(bytes);
  let done = 0;
  let rested = performance.now();
  for (const picture of readGifFrames(bytes)) {
    const texts = await readCodes(picture as ImageData).catch(() => []);
    onProgress?.(++done, total);
    if (texts.some((text) => onText(text) === true)) return;
    if (performance.now() - rested > BREAK_EVERY_MS) {
      await new Promise((resolve) => setTimeout(resolve));
      rested = performance.now();
    }
  }
}
