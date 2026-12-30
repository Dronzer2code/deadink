import { fromBase64, fromUtf8, toBase64 } from "@/engine/bytes.ts";
import { COPY_OVERHEAD, readCopyInfo } from "@/engine/copy.ts";
import { MAX_ENTRIES } from "@/engine/entry.ts";
import { LOCKED_BYTES } from "@/engine/lock.ts";

const FIRST_LINE = "DEADINK COPY 1";
/** Base64 of the longest copy, with room for line breaks added by a mail app. */
const LONGEST_TEXT = (COPY_OVERHEAD + LOCKED_BYTES * MAX_ENTRIES) * 1.5;
const ENDINGS = { binary: "deadink", text: "txt", gif: "gif" } as const;

export const copyToText = (copy: Uint8Array): string => `${FIRST_LINE}\n${toBase64(copy)}\n`;

/** Reads the binary or the text form. Any other file gives null. */
export function copyFromFile(bytes: Uint8Array): Uint8Array | null {
  if (readCopyInfo(bytes)) return bytes;
  if (bytes.length > LONGEST_TEXT) return null;
  const text = fromUtf8(bytes).trimStart();
  if (!text.startsWith(FIRST_LINE)) return null;
  try {
    const copy = fromBase64(text.slice(FIRST_LINE.length).replace(/\s+/g, ""));
    return readCopyInfo(copy) ? copy : null;
  } catch {
    return null;
  }
}

export const copyFileName = (count: number, form: keyof typeof ENDINGS): string => `deadink-copy-${count}.${ENDINGS[form]}`;
