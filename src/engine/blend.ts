import { utf8, type Bytes } from "./bytes.ts";
import { addScaled } from "./gf256.ts";
import { aesCtr, LOCKED_BYTES, sha256 } from "./lock.ts";

export const BLOCKS = 6;
export const BLEND_BYTES = BLOCKS * LOCKED_BYTES;
export const FINGERPRINT_BYTES = 16;

/** Coefficients are public: anyone can derive them from the bookId. */
export const coefficientSeed = (bookId: Uint8Array): Promise<Bytes> =>
  sha256(utf8("DEADINK-v1-coef"), bookId);

/** Row for block b of receipt n. Index j-1 holds the coefficient of entry j, for j < n. */
export function coefficientRow(seed: Uint8Array, n: number, b: number): Promise<Bytes> {
  const counter = new Uint8Array(16);
  new DataView(counter.buffer).setUint32(0, n);
  counter[4] = b;
  return aesCtr(seed, counter, new Uint8Array(Math.max(0, n - 1)));
}

export const coefficientRows = (seed: Uint8Array, n: number): Promise<Bytes[]> =>
  Promise.all(Array.from({ length: BLOCKS }, (_, b) => coefficientRow(seed, n, b)));

/** Six blends of locked entries 1 to n-1. `locked` is packed: entry j starts at (j - 1) * 40. */
export async function blendBlocks(seed: Uint8Array, locked: Uint8Array, n: number): Promise<Bytes> {
  const rows = await coefficientRows(seed, n);
  const blocks = new Uint8Array(BLEND_BYTES);
  rows.forEach((row, b) => {
    for (let j = 1; j < n; j++) {
      addScaled(blocks, b * LOCKED_BYTES, locked, (j - 1) * LOCKED_BYTES, LOCKED_BYTES, row[j - 1]);
    }
  });
  return blocks;
}

/** Start of the hash chain over locked entries. */
export const chainStart = (): Bytes => new Uint8Array(32);
export const chainNext = (head: Uint8Array, locked: Uint8Array): Promise<Bytes> => sha256(head, locked);
export const fingerprintOf = (head: Uint8Array): Bytes => head.slice(0, FINGERPRINT_BYTES) as Bytes;
