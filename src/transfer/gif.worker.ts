import { makeGif } from "./gif.ts";

export type GifRequest = { copy: Uint8Array; origin: string };
export type GifReply =
  | { type: "progress"; done: number; total: number }
  | { type: "result"; gif: Uint8Array }
  | { type: "failed" };

self.onmessage = async ({ data }: MessageEvent<GifRequest>) => {
  const reply = (message: GifReply, move: Transferable[] = []) => self.postMessage(message, { transfer: move });
  try {
    const gif = await makeGif(data.copy, { origin: data.origin, onProgress: (done, total) => reply({ type: "progress", done, total }) });
    reply({ type: "result", gif }, [gif.buffer]);
  } catch {
    reply({ type: "failed" });
  }
};
