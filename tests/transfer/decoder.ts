import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

/** Node has no web server to fetch the decoder from, so its address becomes the file itself. */
export function decoderAddress() {
  const file = createRequire(import.meta.url).resolve("zxing-wasm/reader/zxing_reader.wasm");
  return { default: `data:application/wasm;base64,${readFileSync(file).toString("base64")}` };
}
