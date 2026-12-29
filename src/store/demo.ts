import { useSyncExternalStore } from "react";
import type { Finding } from "@/engine/audit.ts";
import { randomBytes, type Bytes } from "@/engine/bytes.ts";
import { BLEND_BYTES, FINGERPRINT_BYTES } from "@/engine/blend.ts";
import { encodeEntry, MAX_ENTRIES, type Entry } from "@/engine/entry.ts";
import { issueReceipt, openBook, type AuditorKit, type OfficeState } from "@/engine/office.ts";
import { buildReceipt } from "@/engine/receipt.ts";
import { fiveCustomers, seedEntries } from "./seed.ts";
import { erase, load, save } from "./storage.ts";

/**
 * Three stores, kept apart on purpose. ATTACK reaches only the first one.
 * office: the books people can edit, and the receipt software's own state.
 * pocket: receipts the public already holds.
 * auditor: the outside auditor's kit.
 */
const KEYS = { office: "deadink.office.v1", pocket: "deadink.pocket.v1", auditor: "deadink.auditor.v1" } as const;

type Office = {
  books: Entry[];
  /** Null once the office database has been wiped: its keys are gone for good. */
  software: OfficeState | null;
};
type Pocket = { receipts: Bytes[]; forged: { badSignature: Bytes; falseContent: Bytes } };

export type Demo = {
  /** Null after ATTACK, until the register is put back. */
  office: Office | null;
  pocket: Pocket;
  kit: AuditorKit;
};

let current: Demo | null = null;
let starting: Promise<void> | null = null;
const listeners = new Set<() => void>();

const now = () => Math.floor(Date.now() / 1000);

function read(): Demo | null {
  const pocket = load<Pocket>(KEYS.pocket);
  const kit = load<AuditorKit>(KEYS.auditor);
  return pocket && kit ? { office: load<Office>(KEYS.office), pocket, kit } : null;
}

function write(next: Demo): void {
  save(KEYS.pocket, next.pocket);
  save(KEYS.auditor, next.kit);
  if (next.office) save(KEYS.office, next.office);
  else erase(KEYS.office);
  publish(next);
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

async function record(demo: Demo, drafts: Omit<Entry, "n">[]): Promise<{ demo: Demo; issued: Bytes[] }> {
  if (!demo.office?.software) throw new Error("The office database is gone");
  let software = demo.office.software;
  const books = [...demo.office.books];
  const issued: Bytes[] = [];
  for (const draft of drafts) {
    const step = await issueReceipt(software, draft);
    software = step.office;
    books.push(step.entry);
    issued.push(step.payload);
  }
  const pocket = { ...demo.pocket, receipts: [...demo.pocket.receipts, ...issued] };
  return { demo: { ...demo, office: { books, software }, pocket }, issued };
}

/** Forgeries are made while the office key exists. See docs/TRD.md, "Demo receipts". */
async function forge(demo: Demo): Promise<Pocket["forged"]> {
  const { books, software } = demo.office!;
  const badSignature = demo.pocket.receipts[29].slice();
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
    pocket: { receipts: [], forged: { badSignature: empty, falseContent: empty } },
    kit,
  };
  const { demo } = await record(blank, seedEntries(now()));
  write({ ...demo, pocket: { ...demo.pocket, forged: await forge(demo) } });
}

/** Loads the saved demo, or sets up a new one on the first visit. */
export function startDemo(): Promise<void> {
  starting ??= exclusive(async () => {
    const saved = read();
    if (saved) publish(saved);
    else await setUp();
  }).catch((error) => {
    starting = null;
    throw error;
  });
  return starting;
}

/** Applies a change to the newest saved state, so a second tab is not overwritten. */
const change = <T>(job: (demo: Demo) => Promise<{ demo: Demo; result: T }>) =>
  exclusive(async () => {
    const latest = read() ?? current;
    if (!latest) throw new Error("The demo has not started");
    const { demo, result } = await job(latest);
    write(demo);
    return result;
  });

const changeBooks = (update: (books: Entry[]) => Entry[]) =>
  change(async (demo) => {
    if (!demo.office) throw new Error("The office database is gone");
    return { demo: { ...demo, office: { ...demo.office, books: update(demo.office.books) } }, result: undefined };
  });

export type Deposit = { member: number; rupees: number; label: string };

export const deposit = ({ member, rupees, label }: Deposit): Promise<Bytes> =>
  change(async (demo) => {
    const draft = { member, label, type: 1, paise: Math.round(rupees * 100), time: now() };
    const { demo: next, issued } = await record(demo, [draft]);
    return { demo: next, result: issued[0] };
  });

export const addFiveCustomers = (): Promise<void> =>
  change(async (demo) => {
    const soFar = demo.pocket.receipts.length;
    const room = MAX_ENTRIES - soFar;
    const { demo: next } = await record(demo, fiveCustomers(now(), soFar).slice(0, room));
    return { demo: next, result: undefined };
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
    Object.values(KEYS).forEach(erase);
    await setUp();
  });

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key?.startsWith("deadink.") && current) {
      const saved = read();
      if (saved) publish(saved);
    }
  });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** Null until the demo has loaded. */
export const useDemo = (): Demo | null => useSyncExternalStore(subscribe, () => current);
