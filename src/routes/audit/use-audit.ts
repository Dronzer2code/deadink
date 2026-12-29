import { useCallback, useEffect, useRef, useState } from "react";
import type { Verdict } from "@/engine/audit";
import { fromBase64, toBase64 } from "@/engine/bytes";
import type { RejectReason } from "@/engine/receipt";
import { readReceipt } from "@/engine/receipt";
import type { Demo } from "@/store/demo";
import { requestAudit } from "@/worker/client";

const SESSION = "deadink.audit.v1";

export type Loaded = { id: string; n: number; payload: Uint8Array };
export type AuditState = {
  loaded: Loaded[];
  verdict: Verdict | null;
  progress: { done: number; total: number } | null;
  /** The newest rejected receipt, if any. The last verdict stays on screen. */
  rejected: RejectReason | null;
  failed: boolean;
};

const toLoaded = (payload: Uint8Array): Loaded | null => {
  const receipt = readReceipt(payload);
  return receipt && { id: toBase64(payload), n: receipt.entry.n, payload };
};

/** Loaded receipts survive a reload, but belong to one book only. */
function restoreSession(book: string): Loaded[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION) ?? "null") as { book: string; ids: string[] } | null;
    return saved?.book === book ? saved.ids.map((id) => toLoaded(fromBase64(id))).filter((item) => item !== null) : [];
  } catch {
    return [];
  }
}

function saveSession(book: string, loaded: Loaded[]) {
  try {
    sessionStorage.setItem(SESSION, JSON.stringify({ book, ids: loaded.map(({ id }) => id) }));
  } catch {
    // Private mode: the receipts simply do not survive a reload.
  }
}

/** Keeps the worker, the loaded receipts and the newest verdict together. */
export function useAudit(demo: Demo) {
  const book = toBase64(demo.kit.officePublic);
  const books = demo.office?.books;
  const [state, setState] = useState<AuditState>(() => ({
    loaded: restoreSession(book), verdict: null, progress: null, rejected: null, failed: false,
  }));

  const lastRun = useRef(0);
  const loaded = useRef(state.loaded);
  const latest = useRef({ kit: demo.kit, books: books ?? [], book });
  latest.current = { kit: demo.kit, books: books ?? [], book };

  /** Audits `list`. Rejected receipts are dropped. Only the newest run is shown. */
  const run = useCallback((list: Loaded[]): Promise<Verdict | null> => {
    const id = ++lastRun.current;
    loaded.current = list;
    const { kit, books: entries, book: owner } = latest.current;
    if (list.length === 0) {
      saveSession(owner, []);
      setState({ loaded: [], verdict: null, progress: null, rejected: null, failed: false });
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      const request = { kit, books: entries, payloads: list.map(({ payload }) => payload) };
      requestAudit(request, (reply) => {
        const current = id === lastRun.current;
        if (reply.type === "progress") {
          if (current) setState((old) => ({ ...old, progress: { done: reply.done, total: reply.total } }));
          return;
        }
        if (reply.type === "failed") {
          if (current) setState((old) => ({ ...old, progress: null, failed: true }));
          return resolve(null);
        }
        const { verdict, rejected } = reply.result;
        const bad = new Set(rejected.map(({ index }) => index));
        const kept = list.filter((_, index) => !bad.has(index));
        if (current) {
          loaded.current = kept;
          saveSession(owner, kept);
          setState((old) => ({
            loaded: kept,
            verdict: kept.length ? verdict : old.verdict,
            progress: null,
            rejected: rejected.at(-1)?.reason ?? null,
            failed: false,
          }));
        }
        resolve(verdict);
      });
    });
  }, []);

  // A changed book, a restore or a reset means a new check of what is loaded.
  const previousBook = useRef(book);
  useEffect(() => {
    const sameBook = previousBook.current === book;
    previousBook.current = book;
    void run(sameBook ? loaded.current : []);
  }, [book, books, run]);

  const add = useCallback(
    (payloads: Uint8Array[]): Promise<Verdict | null> => {
      const next = payloads.map(toLoaded);
      const usable = next.filter((item) => item !== null);
      if (usable.length === 0) {
        setState((old) => ({ ...old, rejected: "NOT_A_RECEIPT" }));
        return Promise.resolve(null);
      }
      return run([...loaded.current, ...usable]);
    },
    [run],
  );
  const reject = useCallback((reason: RejectReason) => setState((old) => ({ ...old, rejected: reason })), []);
  const remove = useCallback((id: string) => run(loaded.current.filter((item) => item.id !== id)), [run]);
  const clear = useCallback(() => run([]), [run]);
  const has = useCallback((payload: Uint8Array) => loaded.current.some(({ id }) => id === toBase64(payload)), []);

  return { ...state, add, reject, remove, clear, has };
}
