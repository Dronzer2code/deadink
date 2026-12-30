import { concat, randomBytes, type Bytes } from "./bytes.ts";
import { blendBlocks, chainNext, chainStart, coefficientSeed, fingerprintOf } from "./blend.ts";
import { chainNow, lockNow, nextKeyNow, startTicking, TICK_ENTRIES, type Progress } from "./bulk.ts";
import { encodeEntry, MAX_ENTRIES, type Entry } from "./entry.ts";
import { deriveFirstLockKey, newExchangeKey, newSigningKey, type KeyPair } from "./keys.ts";
import { LOCKED_BYTES, lockEntry, nextKey } from "./lock.ts";
import { BOOK_ID_BYTES, buildReceipt } from "./receipt.ts";

/** What the receipt software keeps. Only the newest lock key survives each entry. */
export type OfficeState = {
  bookId: Bytes;
  signingKey: KeyPair;
  lockKey: Bytes;
  chainHead: Bytes;
  /** The append-only log, packed: entry n starts at (n - 1) * 40. */
  locked: Bytes;
};

/** What the outside auditor keeps. */
export type AuditorKit = {
  bookId: Bytes;
  officePublic: Bytes;
  officeOneTimePublic: Bytes;
  auditorKey: KeyPair;
};

/** Sets up a new book. The one-time secret and first lock key are not returned. */
export async function openBook(): Promise<{ office: OfficeState; kit: AuditorKit }> {
  const bookId = randomBytes(BOOK_ID_BYTES);
  const [signingKey, auditorKey, oneTime] = await Promise.all([newSigningKey(), newExchangeKey(), newExchangeKey()]);
  const firstKey = await deriveFirstLockKey(oneTime, auditorKey.public, bookId);
  return {
    office: { bookId, signingKey, lockKey: await nextKey(firstKey), chainHead: chainStart(), locked: new Uint8Array(0) },
    kit: { bookId, officePublic: signingKey.public, officeOneTimePublic: oneTime.public, auditorKey },
  };
}

export const firstLockKey = (kit: AuditorKit): Promise<Bytes> =>
  deriveFirstLockKey(kit.auditorKey, kit.officeOneTimePublic, kit.bookId);

/**
 * Records one entry and issues its receipt. Blocks come from the append-only
 * locked log, never from the editable books. `office` is replaced, not changed.
 */
export async function issueReceipt(
  office: OfficeState,
  draft: Omit<Entry, "n">,
): Promise<{ office: OfficeState; entry: Entry; payload: Bytes }> {
  const n = office.locked.length / LOCKED_BYTES + 1;
  if (n > MAX_ENTRIES) throw new RangeError("This book is full");
  const entry: Entry = { ...draft, n };
  const entryBytes = encodeEntry(entry);

  const seed = await coefficientSeed(office.bookId);
  const blocks = await blendBlocks(seed, office.locked, n);
  const payload = await buildReceipt(
    office.signingKey,
    office.bookId,
    entryBytes,
    blocks,
    fingerprintOf(office.chainHead),
  );

  const locked = await lockEntry(office.lockKey, entryBytes);
  return {
    entry,
    payload,
    office: {
      ...office,
      lockKey: await nextKey(office.lockKey),
      chainHead: await chainNext(office.chainHead, locked),
      locked: concat(office.locked, locked),
    },
  };
}

/**
 * Records many entries without receipts. The log is copied once, not once per
 * entry. The result is the same as issuing them one by one.
 */
export async function recordMany(
  office: OfficeState,
  drafts: Omit<Entry, "n">[],
  onProgress?: Progress,
): Promise<{ office: OfficeState; entries: Entry[] }> {
  const before = office.locked.length / LOCKED_BYTES;
  if (before + drafts.length > MAX_ENTRIES) throw new RangeError("This book is full");
  const locked = new Uint8Array((before + drafts.length) * LOCKED_BYTES);
  locked.set(office.locked);
  const entries = drafts.map((draft, i): Entry => ({ ...draft, n: before + i + 1 }));

  let { lockKey, chainHead } = office;
  const tick = startTicking(entries.length, onProgress);
  for (const [i, entry] of entries.entries()) {
    const value = lockNow(lockKey, encodeEntry(entry));
    locked.set(value, (before + i) * LOCKED_BYTES);
    chainHead = chainNow(chainHead, value);
    lockKey = nextKeyNow(lockKey);
    if ((i + 1) % TICK_ENTRIES === 0) await tick(TICK_ENTRIES);
  }
  onProgress?.(entries.length, entries.length);
  return { office: { ...office, lockKey, chainHead, locked }, entries };
}
