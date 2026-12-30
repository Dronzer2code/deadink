import type { Jobs, Reply } from "./engine.worker";
import EngineWorker from "./engine.worker?worker";

type Waiting = { onReply: (reply: Reply) => void };

let worker: Worker | null = null;
let lastId = 0;
const waiting = new Map<number, Waiting>();

/** One worker for the whole visit. Starting it early means it is there if the network drops. */
export function startEngineWorker(): Worker {
  if (!worker) {
    worker = new EngineWorker();
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      const job = waiting.get(data.id);
      if (data.type !== "progress") waiting.delete(data.id);
      job?.onReply(data);
    };
    worker.onerror = () => {
      const pending = [...waiting];
      waiting.clear();
      worker?.terminate();
      worker = null;
      for (const [id, { onReply }] of pending) onReply({ id, type: "failed" });
    };
  }
  return worker;
}

/** Runs one job in the worker. Rejects if the engine fails. */
export function ask<K extends keyof Jobs>(
  job: K,
  question: Jobs[K]["ask"],
  onProgress?: (done: number, total: number) => void,
): Promise<Jobs[K]["answer"]> {
  const id = ++lastId;
  return new Promise((resolve, reject) => {
    waiting.set(id, {
      onReply(reply) {
        if (reply.type === "progress") onProgress?.(reply.done, reply.total);
        else if (reply.type === "answer") resolve(reply.answer as Jobs[K]["answer"]);
        else reject(new Error("The engine stopped"));
      },
    });
    startEngineWorker().postMessage({ id, job, ask: question });
  });
}
