import { concat, equalBytes, utf8, type Bytes } from "./bytes.ts";
import { ENTRY_BYTES } from "./entry.ts";

export const TAG_BYTES = 8;
export const LOCKED_BYTES = ENTRY_BYTES + TAG_BYTES;

const ZERO_COUNTER = new Uint8Array(16);
const RATCHET = utf8("r");
const ENC = utf8("DEADINK-v1-enc");
const MAC = utf8("DEADINK-v1-mac");

export const sha256 = async (...parts: Uint8Array[]): Promise<Bytes> =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", concat(...parts)));

/** One-way step: k_i = SHA-256("r" || k_(i-1)). */
export const nextKey = (key: Uint8Array): Promise<Bytes> => sha256(RATCHET, key);

export async function aesCtr(key: Uint8Array, counter: Uint8Array, data: Uint8Array): Promise<Bytes> {
  const imported = await crypto.subtle.importKey("raw", key as Bytes, "AES-CTR", false, ["encrypt"]);
  const params = { name: "AES-CTR", counter: counter as Bytes, length: 64 };
  return new Uint8Array(await crypto.subtle.encrypt(params, imported, data as Bytes));
}

async function tagFor(key: Uint8Array, entry: Uint8Array): Promise<Bytes> {
  const macKey = await sha256(MAC, key);
  const imported = await crypto.subtle.importKey("raw", macKey, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", imported, entry as Bytes)).slice(0, TAG_BYTES);
}

/** Encrypts one encoded entry with its own key. Same input, same output. */
export async function lockEntry(key: Uint8Array, entry: Uint8Array): Promise<Bytes> {
  const [tag, encKey] = await Promise.all([tagFor(key, entry), sha256(ENC, key)]);
  return aesCtr(encKey, ZERO_COUNTER, concat(entry, tag));
}

/** Returns the encoded entry, or null when the tag does not match. */
export async function openEntry(key: Uint8Array, locked: Uint8Array): Promise<Bytes | null> {
  const plain = await aesCtr(await sha256(ENC, key), ZERO_COUNTER, locked);
  const entry = plain.slice(0, ENTRY_BYTES);
  return equalBytes(await tagFor(key, entry), plain.subarray(ENTRY_BYTES)) ? entry : null;
}
