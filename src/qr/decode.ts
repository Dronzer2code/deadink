import { prepareZXingModule, readBarcodes, type ReaderOptions } from "zxing-wasm/reader";
import wasmUrl from "zxing-wasm/reader/zxing_reader.wasm?url";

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
