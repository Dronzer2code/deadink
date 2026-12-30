import { concat, equalBytes, type Bytes } from "./bytes.ts";
import { BLEND_BYTES, FINGERPRINT_BYTES } from "./blend.ts";
import { decodeEntry, ENTRY_BYTES, MAX_ENTRIES, type Entry } from "./entry.ts";
import { sign, verify, type KeyPair } from "./keys.ts";

export const RECEIPT_VERSION = 1;
export const BOOK_ID_BYTES = 4;
const SIGNATURE_BYTES = 64;

const ENTRY_AT = 1 + BOOK_ID_BYTES;
const BLOCKS_AT = ENTRY_AT + ENTRY_BYTES;
const FINGERPRINT_AT = BLOCKS_AT + BLEND_BYTES;
const SIGNATURE_AT = FINGERPRINT_AT + FINGERPRINT_BYTES;
export const RECEIPT_BYTES = SIGNATURE_AT + SIGNATURE_BYTES;

export type Receipt = {
  bookId: Bytes;
  entry: Entry;
  entryBytes: Bytes;
  blocks: Bytes;
  fingerprint: Bytes;
  payload: Bytes;
};

/** DAMAGED_COPY is for whole-book copies only: signed by the office, but wrong inside. */
export type RejectReason = "NOT_A_RECEIPT" | "WRONG_BOOK" | "BAD_SIGNATURE" | "DUPLICATE" | "DAMAGED_COPY";

export async function buildReceipt(
  key: KeyPair,
  bookId: Uint8Array,
  entryBytes: Uint8Array,
  blocks: Uint8Array,
  fingerprint: Uint8Array,
): Promise<Bytes> {
  const body = concat(Uint8Array.of(RECEIPT_VERSION), bookId, entryBytes, blocks, fingerprint);
  return concat(body, await sign(key, body));
}

/** Checks shape only. The signature needs the auditor kit: see `checkReceipt`. */
export function readReceipt(payload: Uint8Array): Receipt | null {
  if (payload.length !== RECEIPT_BYTES || payload[0] !== RECEIPT_VERSION) return null;
  const entryBytes = payload.slice(ENTRY_AT, BLOCKS_AT) as Bytes;
  const entry = decodeEntry(entryBytes);
  if (entry.n < 1 || entry.n > MAX_ENTRIES) return null;
  return {
    bookId: payload.slice(1, ENTRY_AT) as Bytes,
    entry,
    entryBytes,
    blocks: payload.slice(BLOCKS_AT, FINGERPRINT_AT) as Bytes,
    fingerprint: payload.slice(FINGERPRINT_AT, SIGNATURE_AT) as Bytes,
    payload: payload.slice() as Bytes,
  };
}

export async function checkReceipt(
  payload: Uint8Array,
  bookId: Uint8Array,
  officePublic: Uint8Array,
): Promise<Receipt | Exclude<RejectReason, "DUPLICATE" | "DAMAGED_COPY">> {
  const receipt = readReceipt(payload);
  if (!receipt) return "NOT_A_RECEIPT";
  if (!equalBytes(receipt.bookId, bookId)) return "WRONG_BOOK";
  const signed = payload.subarray(0, SIGNATURE_AT);
  return (await verify(officePublic, payload.subarray(SIGNATURE_AT), signed)) ? receipt : "BAD_SIGNATURE";
}
