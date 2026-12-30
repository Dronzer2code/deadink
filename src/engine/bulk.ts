import { ctr } from "@noble/ciphers/aes.js";
import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { concat, equalAt, utf8, type Bytes } from "./bytes.ts";
import { ENTRY_BYTES } from "./entry.ts";
import { LOCKED_BYTES, TAG_BYTES } from "./lock.ts";

/**
 * The same formats as lock.ts and the hash chain, without waiting. One entry
 * needs seven small operations, and Web Crypto spends most of its time on the
 * round trip of each: measured in Node, this is about ten times faster.
 */
const ZERO_COUNTER = new Uint8Array(16);
const RATCHET = utf8("r");
const ENC = utf8("DEADINK-v1-enc");
const MAC = utf8("DEADINK-v1-mac");

export const nextKeyNow = (key: Uint8Array): Bytes => sha256(concat(RATCHET, key));
export const chainNow = (head: Uint8Array, locked: Uint8Array): Bytes => sha256(concat(head, locked));

const tagNow = (key: Uint8Array, entry: Uint8Array) =>
  hmac(sha256, sha256(concat(MAC, key)), entry).subarray(0, TAG_BYTES);
const cipherNow = (key: Uint8Array) => ctr(sha256(concat(ENC, key)), ZERO_COUNTER);

export const lockNow = (key: Uint8Array, entry: Uint8Array): Uint8Array =>
  cipherNow(key).encrypt(concat(entry, tagNow(key, entry)));

/** Returns the encoded entry, or null when the tag does not match. */
export function openNow(key: Uint8Array, locked: Uint8Array): Uint8Array | null {
  const plain = cipherNow(key).decrypt(locked);
  const entry = plain.subarray(0, ENTRY_BYTES);
  return equalAt(plain, ENTRY_BYTES, tagNow(key, entry), 0, TAG_BYTES) ? entry : null;
}

export type Progress = (done: number, total: number) => void;
export type Tick = (count: number) => Promise<void> | void;

/** Entries handled between two looks at the clock. */
export const TICK_ENTRIES = 256;
const BREATH_MS = 50;

/** Counts work, reports it, and pauses now and then so the page can draw and messages can arrive. */
export function startTicking(total: number, onProgress?: Progress): Tick {
  let done = 0;
  let last = performance.now();
  return (count) => {
    done = Math.min(total, done + count);
    if (performance.now() - last < BREATH_MS) return;
    onProgress?.(done, total);
    return new Promise<void>((resume) => setTimeout(resume)).then(() => void (last = performance.now()));
  };
}

/**
 * Locks and opens numbered entries for the auditor. Packed arrays hold entry n
 * at n - 1. Nothing here waits, so overlapping audits can share one locker.
 */
export type Locker = ReturnType<typeof createLocker>;

export function createLocker(firstKey: Bytes) {
  let room = 0;
  let keys = new Uint8Array(0);
  let keyCount = 0;
  let newestKey = firstKey;
  // The last genuine pair seen for each number. Equal input needs no second lock.
  let entries = new Uint8Array(0);
  let locks = new Uint8Array(0);
  let seen = new Uint8Array(0);

  function makeRoom(n: number) {
    if (n <= room) return;
    room = Math.max(n, room * 2, 64);
    const grow = (old: Uint8Array, size: number) => {
      const next = new Uint8Array(room * size);
      next.set(old);
      return next;
    };
    keys = grow(keys, firstKey.length);
    entries = grow(entries, ENTRY_BYTES);
    locks = grow(locks, LOCKED_BYTES);
    seen = grow(seen, 1);
  }

  function keyFor(n: number): Uint8Array {
    makeRoom(n);
    for (; keyCount < n; keyCount++) {
      newestKey = nextKeyNow(newestKey);
      keys.set(newestKey, keyCount * newestKey.length);
    }
    return keys.subarray((n - 1) * firstKey.length, n * firstKey.length);
  }

  function remember(n: number, entry: Uint8Array, locked: Uint8Array) {
    entries.set(entry, (n - 1) * ENTRY_BYTES);
    locks.set(locked, (n - 1) * LOCKED_BYTES);
    seen[n - 1] = 1;
  }

  return {
    lock(n: number, entry: Uint8Array): Bytes {
      const key = keyFor(n);
      const at = (n - 1) * LOCKED_BYTES;
      if (!seen[n - 1] || !equalAt(entries, (n - 1) * ENTRY_BYTES, entry, 0, ENTRY_BYTES)) {
        remember(n, entry, lockNow(key, entry));
      }
      return locks.slice(at, at + LOCKED_BYTES);
    },
    /** The encoded entry, or null when it is not genuine. */
    open(n: number, locked: Uint8Array): Bytes | null {
      const key = keyFor(n);
      const at = (n - 1) * ENTRY_BYTES;
      if (!seen[n - 1] || !equalAt(locks, (n - 1) * LOCKED_BYTES, locked, 0, LOCKED_BYTES)) {
        const entry = openNow(key, locked);
        if (!entry) return null;
        remember(n, entry, locked);
      }
      return entries.slice(at, at + ENTRY_BYTES);
    },
  };
}
