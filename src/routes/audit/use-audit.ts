import { useCallback, useEffect, useRef, useState } from "react";
import type { Verdict } from "@/engine/audit";
import { toBase64 } from "@/engine/bytes";
import { readCopyInfo } from "@/engine/copy";
import { readReceipt, type RejectReason } from "@/engine/receipt";
import type { Demo } from "@/store/demo";
import { load, save } from "@/store/storage";
import { ask } from "@/worker/client";

/** Survives a reload. Kept outside the three demo stores. */
const KEY = "audit-table";
const SIGNATURE_BYTES = 64;

export type Kind = "receipt" | "copy";
/** `n`: a receipt's own number, or how many entries a copy holds. */
export type Loaded = { id: string; kind: Kind; n: number; bytes: Uint8Array };
export type Rejected = { kind: Kind; reason: RejectReason };
export type AuditState = {
  loaded: Loaded[];
  verdict: Verdict | null;
  progress: { done: number; total: number } | null;
  /** The newest rejected item, if any. The last verdict stays on screen. */
  rejected: Rejected | null;
  failed: boolean;
};

/** The signature is unique to the content, and short enough to compare. */
const idOf = (kind: Kind, bytes: Uint8Array) => `${kind} ${toBase64(bytes.subarray(-SIGNATURE_BYTES))}`;

function describe(kind: Kind, bytes: Uint8Array): Loaded | null {
  const n = kind === "receipt" ? readReceipt(bytes)?.entry.n : readCopyInfo(bytes)?.count;
  return n ? { id: idOf(kind, bytes), kind, n, bytes } : null;
}

const EMPTY: AuditState = { loaded: [], verdict: null, progress: null, rejected: null, failed: false };

/** Keeps the loaded receipts and copies and the newest verdict together. */
export function useAudit(demo: Demo) {
  const book = toBase64(demo.kit.officePublic);
  const books = demo.office?.books;
  const [state, setState] = useState<AuditState>(EMPTY);

  const lastRun = useRef(0);
  const loaded = useRef<Loaded[]>([]);
  const latest = useRef({ kit: demo.kit, books: books ?? [], book });
  latest.current = { kit: demo.kit, books: books ?? [], book };

  /** Audits `list`. Rejected items are dropped. Only the newest run is shown. */
  const run = useCallback(async (list: Loaded[]): Promise<Verdict | null> => {
    const id = ++lastRun.current;
    const current = () => id === lastRun.current;
    loaded.current = list;
    const { kit, books: entries, book: owner } = latest.current;
    if (list.length === 0) {
      void save(KEY, { book: owner, loaded: [] });
      setState(EMPTY);
      return null;
    }
    const byKind = { receipt: list.filter(({ kind }) => kind === "receipt"), copy: list.filter(({ kind }) => kind === "copy") };
    try {
      const { verdict, rejected } = await ask(
        "audit",
        { kit, books: entries, evidence: { receipts: byKind.receipt.map(({ bytes }) => bytes), copies: byKind.copy.map(({ bytes }) => bytes) } },
        (done, total) => current() && setState((old) => ({ ...old, progress: { done, total } })),
      );
      // The same item twice shares one id, so drop by position, not by id.
      const bad = new Set(rejected.map(({ kind, index }) => byKind[kind][index]));
      const kept = list.filter((item) => !bad.has(item));
      if (current()) {
        loaded.current = kept;
        void save(KEY, { book: owner, loaded: kept });
        setState((old) => ({
          loaded: kept,
          verdict: kept.length ? verdict : old.verdict,
          progress: null,
          rejected: rejected.at(-1) ?? null,
          failed: false,
        }));
      }
      return verdict;
    } catch {
      if (current()) setState((old) => ({ ...old, progress: null, failed: true }));
      return null;
    }
  }, []);

  // On arrival, bring back what was loaded before a reload. A reset starts a new
  // book, and nothing from the old one belongs to it.
  const shownBook = useRef(book);
  useEffect(() => {
    if (shownBook.current !== book) {
      shownBook.current = book;
      void run([]);
      return;
    }
    let gone = false;
    void load<{ book: string; loaded: Loaded[] }>(KEY).then((saved) => {
      if (!gone && saved?.book === book && saved.loaded.length && loaded.current.length === 0) void run(saved.loaded);
    });
    return () => void (gone = true);
  }, [book, run]);

  // An edit, a restore or an attack changes the books, so check them again.
  useEffect(() => {
    if (loaded.current.length) void run(loaded.current);
  }, [books, run]);

  const add = useCallback(
    (items: { kind: Kind; bytes: Uint8Array }[]): Promise<Verdict | null> => {
      const usable = items.map(({ kind, bytes }) => describe(kind, bytes)).filter((item) => item !== null);
      if (usable.length === 0) {
        setState((old) => ({ ...old, rejected: { kind: items[0]?.kind ?? "receipt", reason: "NOT_A_RECEIPT" } }));
        return Promise.resolve(null);
      }
      return run([...loaded.current, ...usable]);
    },
    [run],
  );
  const reject = useCallback((kind: Kind, reason: RejectReason) => setState((old) => ({ ...old, rejected: { kind, reason } })), []);
  const remove = useCallback((id: string) => run(loaded.current.filter((item) => item.id !== id)), [run]);
  const clear = useCallback(() => run([]), [run]);
  const has = useCallback((kind: Kind, bytes: Uint8Array) => loaded.current.some(({ id }) => id === idOf(kind, bytes)), []);

  return { ...state, add, reject, remove, clear, has };
}
