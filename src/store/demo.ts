import { useSyncExternalStore } from "react";
import type { Finding } from "@/engine/audit.ts";
import { randomBytes, type Bytes } from "@/engine/bytes.ts";
import { BLEND_BYTES, FINGERPRINT_BYTES } from "@/engine/blend.ts";
import { makeCopy, readCopyInfo } from "@/engine/copy.ts";
import { decodeEntry, encodeEntry, ENTRY_BYTES, MAX_ENTRIES, type Entry } from "@/engine/entry.ts";
import { LOCKED_BYTES } from "@/engine/lock.ts";
import { issueReceipt, openBook, type AuditorKit, type OfficeState } from "@/engine/office.ts";
import { buildReceipt } from "@/engine/receipt.ts";
import { ask } from "@/worker/client.ts";
import { fiveCustomers, manyCustomers, seedEntries } from "./seed.ts";
import { erase, load, save } from "./storage.ts";

/**
 * Three stores, kept apart on purpose. ATTACK reaches only the first one.
 * office: the books people can edit, and the receipt software's own state.
 * pocket: receipts and phone copies the public already holds.
 * auditor: the outside auditor's kit.
 */
const KEYS = { office: "office", pocket: "pocket", auditor: "auditor" } as const;
const COPIES_KEPT = 3;

type Office = {
  books: Entry[];
  /** Null once the office database has been wiped: its keys are gone for good. */
  software: OfficeState | null;
};
type Pocket = {
  /** Paper receipts by entry number. Bulk entries have none. */
  receipts: Map<number, Bytes>;
  /** Phone copies, newest first. */
  copies: Bytes[];
  forged: { badSignature: Bytes; falseContent: Bytes };
};

export type Demo = {
  /** Null after ATTACK, until the register is put back. */
  office: Office | null;
  pocket: Pocket;
  kit: AuditorKit;
};

/** Entries ever recorded, including any the manager deleted since. */
export function recorded({ office, pocket }: Demo): number {
  if (office?.software) return office.software.locked.length / LOCKED_BYTES;
  const [newest] = pocket.copies;
  return (newest && readCopyInfo(newest)?.count) ?? 0;
}

let current: Demo | null = null;
let starting: Promise<void> | null = null;
let stale = false;
const listeners = new Set<() => void>();
const otherTabs = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("deadink");

const now = () => Math.floor(Date.now() / 1000);

function packBooks(books: Entry[]): Bytes {
  const packed = new Uint8Array(books.length * ENTRY_BYTES);
  books.forEach((entry, i) => packed.set(encodeEntry(entry), i * ENTRY_BYTES));
  return packed;
}
const unpackBooks = (packed: Bytes): Entry[] =>
  Array.from({ length: packed.length / ENTRY_BYTES }, (_, i) => decodeEntry(packed.subarray(i * ENTRY_BYTES, (i + 1) * ENTRY_BYTES)));

async function read(): Promise<Demo | null> {
  const [office, pocket, kit] = await Promise.all([
    load<{ books: Bytes; software: OfficeState | null }>(KEYS.office), load<Pocket>(KEYS.pocket), load<AuditorKit>(KEYS.auditor),
  ]);
  if (!pocket || !kit) return null;
  return { office: office && { books: unpackBooks(office.books), software: office.software }, pocket, kit };
}

/** Writes only the stores that changed. */
async function write(next: Demo): Promise<void> {
  const before = current;
  const jobs: Promise<void>[] = [];
  if (next.pocket !== before?.pocket) jobs.push(save(KEYS.pocket, next.pocket));
  if (next.kit !== before?.kit) jobs.push(save(KEYS.auditor, next.kit));
  if (!next.office) jobs.push(erase(KEYS.office));
  else if (next.office !== before?.office) {
    jobs.push(save(KEYS.office, { books: packBooks(next.office.books), software: next.office.software }));
  }
  await Promise.all(jobs);
  publish(next);
  otherTabs?.postMessage("changed");
}

function publish(next: Demo | null): void {
  current = next;
  listeners.forEach((listener) => listener());
}

/** One change at a time, across tabs where the browser supports locks. */
let queue: Promise<unknown> = Promise.resolve();
function exclusive<T>(job: () => Promise<T>): Promise<T> {
  const locked = () => (navigator.locks ? navigator.locks.request("deadink", job) : job()) as Promise<T>;
  const result = queue.then(locked, locked);
  queue = result.catch(() => undefined);
  return result;
}

async function refresh(): Promise<void> {
  if (!stale) return;
  stale = false;
  const saved = await read();
  if (saved) publish(saved);
}
otherTabs?.addEventListener("message", () => {
  stale = true;
  if (current) void exclusive(refresh);
});

/** Adds a phone copy of the book as it stands: somebody just saved one. */
async function withCopy(demo: Demo): Promise<{ demo: Demo; copy: Bytes }> {
  const copy = await makeCopy(demo.office!.software!, now());
  const pocket = { ...demo.pocket, copies: [copy, ...demo.pocket.copies].slice(0, COPIES_KEPT) };
  return { demo: { ...demo, pocket }, copy };
}

async function record(demo: Demo, drafts: Omit<Entry, "n">[]): Promise<{ demo: Demo; issued: Bytes[]; copy: Bytes }> {
  if (!demo.office?.software) throw new Error("The office database is gone");
  let software = demo.office.software;
  const books = [...demo.office.books];
  const receipts = new Map(demo.pocket.receipts);
  const issued: Bytes[] = [];
  for (const draft of drafts) {
    const step = await issueReceipt(software, draft);
    software = step.office;
    books.push(step.entry);
    receipts.set(step.entry.n, step.payload);
    issued.push(step.payload);
  }
  const saved = await withCopy({ ...demo, office: { books, software }, pocket: { ...demo.pocket, receipts } });
  return { ...saved, issued };
}

/** Forgeries are made while the office key exists. See docs/TRD.md, "Demo receipts". */
async function forge(demo: Demo): Promise<Pocket["forged"]> {
  const { books, software } = demo.office!;
  const badSignature = demo.pocket.receipts.get(30)!.slice();
  badSignature[badSignature.length - 1] ^= 1;
  const claim = encodeEntry({ ...books[19], paise: 50_000_00 });
  const falseContent = await buildReceipt(
    software!.signingKey, software!.bookId, claim, randomBytes(BLEND_BYTES), randomBytes(FINGERPRINT_BYTES),
  );
  return { badSignature, falseContent };
}

async function setUp(): Promise<void> {
  const { office, kit } = await openBook();
  const empty = new Uint8Array(0);
  const blank: Demo = {
    office: { books: [], software: office },
    pocket: { receipts: new Map(), copies: [], forged: { badSignature: empty, falseContent: empty } },
    kit,
  };
  const { demo } = await record(blank, seedEntries(now()));
  await write({ ...demo, pocket: { ...demo.pocket, forged: await forge(demo) } });
}

/** Loads the saved demo, or sets up a new one on the first visit. */
export function startDemo(): Promise<void> {
  starting ??= exclusive(async () => {
    const saved = await read();
    if (saved) publish(saved);
    else await setUp();
  }).catch((error) => {
    starting = null;
    throw error;
  });
  return starting;
}

const change = <T>(job: (demo: Demo) => Promise<{ demo: Demo; result: T }>) =>
  exclusive(async () => {
    await refresh();
    if (!current) throw new Error("The demo has not started");
    const { demo, result } = await job(current);
    await write(demo);
    return result;
  });

const changeBooks = (update: (books: Entry[]) => Entry[]) =>
  change(async (demo) => {
    if (!demo.office) throw new Error("The office database is gone");
    return { demo: { ...demo, office: { ...demo.office, books: update(demo.office.books) } }, result: undefined };
  });

export type Deposit = { member: number; rupees: number; label: string };
/** What one customer walks away with. */
export type Issued = { payload: Bytes; copy: Bytes };

export const deposit = ({ member, rupees, label }: Deposit): Promise<Issued> =>
  change(async (demo) => {
    const draft = { member, label, type: 1, paise: Math.round(rupees * 100), time: now() };
    const { demo: next, issued, copy } = await record(demo, [draft]);
    return { demo: next, result: { payload: issued[0], copy } };
  });

export const addFiveCustomers = (): Promise<void> =>
  change(async (demo) => {
    const soFar = recorded(demo);
    const { demo: next } = await record(demo, fiveCustomers(now(), soFar).slice(0, MAX_ENTRIES - soFar));
    return { demo: next, result: undefined };
  });

/** Bulk entries, to show a book of real size. They get no paper receipts, only one phone copy at the end. */
export const addMany = (amount: number, onProgress: (done: number, total: number) => void): Promise<void> =>
  change(async (demo) => {
    if (!demo.office?.software) throw new Error("The office database is gone");
    const soFar = recorded(demo);
    const drafts = manyCustomers(now(), soFar, Math.min(amount, MAX_ENTRIES - soFar));
    const { office: software, entries } = await ask("record", { office: demo.office.software, drafts }, onProgress);
    const saved = await withCopy({ ...demo, office: { books: demo.office.books.concat(entries), software } });
    return { demo: saved.demo, result: undefined };
  });

/** The crooked manager's tools. They touch the books only, never the locked log. */
export const editAmount = (n: number, paise: number) =>
  changeBooks((books) => books.map((entry) => (entry.n === n ? { ...entry, paise } : entry)));

export const deleteEntry = (n: number) => changeBooks((books) => books.filter((entry) => entry.n !== n));

/** Erases the whole office store: books, locked log and keys. */
export const attack = () =>
  change(async (demo) => ({ demo: { ...demo, office: null }, result: undefined }));

/** Writes audited originals back into the books, after the user has confirmed. */
export const restore = (findings: Finding[]) =>
  change(async (demo) => {
    const books = new Map((demo.office?.books ?? []).map((entry) => [entry.n, entry]));
    for (const { n, original } of findings) books.set(n, original);
    const sorted = [...books.values()].sort((a, b) => a.n - b.n);
    return { demo: { ...demo, office: { books: sorted, software: demo.office?.software ?? null } }, result: undefined };
  });

export const resetDemo = () =>
  exclusive(async () => {
    await Promise.all(Object.values(KEYS).map(erase));
    current = null;
    await setUp();
  });

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** Null until the demo has loaded. */
export const useDemo = (): Demo | null => useSyncExternalStore(subscribe, () => current);
