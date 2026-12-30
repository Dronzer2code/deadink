import { chainStart, FINGERPRINT_BYTES } from "./blend.ts";
import { chainNow, TICK_ENTRIES, type Locker, type Tick } from "./bulk.ts";
import { concat, equalBytes, utf8, type Bytes } from "./bytes.ts";
import { ENTRY_BYTES, MAX_ENTRIES } from "./entry.ts";
import { sign, verify } from "./keys.ts";
import { LOCKED_BYTES } from "./lock.ts";
import type { OfficeState } from "./office.ts";
import { BOOK_ID_BYTES, type RejectReason } from "./receipt.ts";

const MAGIC = utf8("DKCP");
const COPY_VERSION = 1;
const SIGNATURE_BYTES = 64;

const BOOK_ID_AT = MAGIC.length + 1;
const COUNT_AT = BOOK_ID_AT + BOOK_ID_BYTES;
const TIME_AT = COUNT_AT + 4;
const HEAD_AT = TIME_AT + 4;
const LOCKED_AT = HEAD_AT + 32;
/** Everything in a copy that is not a locked entry. */
export const COPY_OVERHEAD = LOCKED_AT + SIGNATURE_BYTES;

/**
 * The whole locked log, signed. It comes from the append-only log, never from
 * the editable books. `time` is in Unix seconds.
 */
export async function makeCopy(office: OfficeState, time: number): Promise<Bytes> {
  const count = office.locked.length / LOCKED_BYTES;
  if (count < 1) throw new RangeError("This book has no entries yet");
  const header = new Uint8Array(LOCKED_AT);
  const view = new DataView(header.buffer);
  header.set(MAGIC);
  header[MAGIC.length] = COPY_VERSION;
  header.set(office.bookId, BOOK_ID_AT);
  view.setUint32(COUNT_AT, count);
  view.setUint32(TIME_AT, time);
  header.set(office.chainHead, HEAD_AT);
  const body = concat(header, office.locked);
  return concat(body, await sign(office.signingKey, body));
}

export type CopyInfo = { bookId: Bytes; count: number; time: number; chainHead: Bytes };

/** Checks shape and length only. The rest needs the auditor kit: see `checkCopy`. */
export function readCopyInfo(bytes: Uint8Array): CopyInfo | null {
  if (bytes.length < COPY_OVERHEAD + LOCKED_BYTES) return null;
  if (!equalBytes(bytes.subarray(0, MAGIC.length), MAGIC) || bytes[MAGIC.length] !== COPY_VERSION) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, LOCKED_AT);
  const count = view.getUint32(COUNT_AT);
  if (count < 1 || count > MAX_ENTRIES || bytes.length !== COPY_OVERHEAD + count * LOCKED_BYTES) return null;
  return {
    bookId: bytes.slice(BOOK_ID_AT, COUNT_AT) as Bytes,
    count,
    time: view.getUint32(TIME_AT),
    chainHead: bytes.slice(HEAD_AT, LOCKED_AT) as Bytes,
  };
}

/** A copy that passed every check. Packed arrays hold entry n at n - 1. */
export type CheckedCopy = CopyInfo & {
  locked: Bytes;
  entries: Bytes;
  /** The fingerprint a receipt for entry n + 1 must carry. */
  fingerprints: Bytes;
};

/** Signature, hash chain, every tag and every entry number. `bytes` must not change afterwards. */
export async function checkCopy(
  bytes: Bytes,
  bookId: Uint8Array,
  officePublic: Uint8Array,
  locker: Locker,
  tick: Tick,
): Promise<CheckedCopy | Exclude<RejectReason, "DUPLICATE">> {
  const info = readCopyInfo(bytes);
  if (!info) return "NOT_A_RECEIPT";
  if (!equalBytes(info.bookId, bookId)) return "WRONG_BOOK";
  const end = bytes.length - SIGNATURE_BYTES;
  if (!(await verify(officePublic, bytes.subarray(end), bytes.subarray(0, end)))) return "BAD_SIGNATURE";

  const locked = bytes.subarray(LOCKED_AT, end);
  const entries = new Uint8Array(info.count * ENTRY_BYTES);
  const fingerprints = new Uint8Array(info.count * FINGERPRINT_BYTES);
  const numbers = new DataView(entries.buffer);
  let head = chainStart();
  for (let i = 0; i < info.count; i++) {
    const value = locked.subarray(i * LOCKED_BYTES, (i + 1) * LOCKED_BYTES);
    const entry = locker.open(i + 1, value);
    if (!entry) return "DAMAGED_COPY";
    entries.set(entry, i * ENTRY_BYTES);
    if (numbers.getUint32(i * ENTRY_BYTES) !== i + 1) return "DAMAGED_COPY";
    head = chainNow(head, value);
    fingerprints.set(head.subarray(0, FINGERPRINT_BYTES), i * FINGERPRINT_BYTES);
    if ((i + 1) % TICK_ENTRIES === 0) await tick(TICK_ENTRIES);
  }
  if (!equalBytes(head, info.chainHead)) return "DAMAGED_COPY";
  return { ...info, locked, entries, fingerprints };
}
