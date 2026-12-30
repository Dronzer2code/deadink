import { fromUtf8, utf8, type Bytes } from "./bytes.ts";

export const ENTRY_BYTES = 32;
export const LABEL_BYTES = 13;
export const MAX_ENTRIES = 120_000;
/** ₹1,00,00,000 in paise. */
export const MAX_PAISE = 1_00_00_000 * 100;

export const ENTRY_TYPE = { deposit: 1, correction: 2 } as const;

export type Entry = {
  /** Entry number, from 1, never reused. */
  n: number;
  /** Unix seconds. */
  time: number;
  member: number;
  type: number;
  paise: number;
  label: string;
};

/** Cuts a label to 13 bytes without splitting a character. */
export function fitLabel(label: string): string {
  if (/^[\x01-\x7f]*$/.test(label)) return label.slice(0, LABEL_BYTES);
  let out = "";
  let used = 0;
  for (const char of label.replace(/\0/g, "")) {
    const size = utf8(char).length;
    if (used + size > LABEL_BYTES) break;
    out += char;
    used += size;
  }
  return out;
}

export function encodeEntry(entry: Entry): Bytes {
  const bytes = new Uint8Array(ENTRY_BYTES);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, entry.n);
  view.setUint32(4, entry.time);
  view.setUint32(8, entry.member);
  view.setUint8(12, entry.type);
  view.setUint16(13, Math.floor(entry.paise / 2 ** 32));
  view.setUint32(15, entry.paise % 2 ** 32);
  bytes.set(utf8(fitLabel(entry.label)), 19);
  return bytes;
}

export function decodeEntry(bytes: Uint8Array): Entry {
  const view = new DataView(bytes.buffer, bytes.byteOffset, ENTRY_BYTES);
  let end = ENTRY_BYTES;
  while (end > 19 && bytes[end - 1] === 0) end--;
  return {
    n: view.getUint32(0),
    time: view.getUint32(4),
    member: view.getUint32(8),
    type: view.getUint8(12),
    paise: view.getUint16(13) * 2 ** 32 + view.getUint32(15),
    label: fromUtf8(bytes.subarray(19, end)),
  };
}
