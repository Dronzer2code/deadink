import type { AuditReply, AuditRequest } from "./audit.worker";
import AuditWorker from "./audit.worker?worker";

type Listener = (reply: AuditReply) => void;

let worker: Worker | null = null;
let lastId = 0;
const waiting = new Map<number, Listener>();

/** One worker for the whole visit. Starting it early means it is there if the network drops. */
export function startAuditWorker(): Worker {
  if (!worker) {
    worker = new AuditWorker();
    worker.onmessage = ({ data }: MessageEvent<AuditReply>) => {
      const listener = waiting.get(data.id);
      if (data.type !== "progress") waiting.delete(data.id);
      listener?.(data);
    };
    worker.onerror = () => {
      const pending = [...waiting];
      waiting.clear();
      worker = null;
      for (const [id, listener] of pending) listener({ id, type: "failed" });
    };
  }
  return worker;
}

/** Sends one audit. Replies arrive at `listener`: progress first, then a result or a failure. */
export function requestAudit(request: Omit<AuditRequest, "id">, listener: Listener): void {
  const id = ++lastId;
  waiting.set(id, listener);
  startAuditWorker().postMessage({ id, ...request } satisfies AuditRequest);
}
