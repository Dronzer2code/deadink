import type { GifReply, GifRequest } from "./gif.worker";
import GifWorker from "./gif.worker?worker";

/** Makes the GIF in its own worker, which ends with the job and gives its memory back. */
export function requestGif(copy: Uint8Array, onProgress?: (done: number, total: number) => void): Promise<Uint8Array> {
  return new Promise<Uint8Array>((resolve, reject) => {
    const worker = new GifWorker();
    const fail = () => {
      worker.terminate();
      reject(new Error("The GIF could not be made"));
    };
    worker.onerror = fail;
    worker.onmessage = ({ data }: MessageEvent<GifReply>) => {
      if (data.type === "progress") return onProgress?.(data.done, data.total);
      if (data.type === "failed") return fail();
      worker.terminate();
      resolve(data.gif);
    };
    worker.postMessage({ copy, origin: location.origin } satisfies GifRequest);
  });
}
