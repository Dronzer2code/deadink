import { fromBase32, toBase32 } from "@/engine/bytes.ts";
import { FRAME_HEADER, MAX_CHUNK, MIN_CHUNK } from "./split.ts";

const letters = (bytes: number) => Math.ceil((bytes * 8) / 5);
const SHORTEST = letters(FRAME_HEADER + MIN_CHUNK);
const LONGEST = letters(FRAME_HEADER + MAX_CHUNK);

/** A link, so that a phone's normal camera opens the page that collects the rest. */
export const frameLink = (frame: Uint8Array, origin = location.origin): string => `${origin}/copy#${toBase32(frame)}`;

/** Reads a scanned link or a page's own "#..." part. Gives null for anything else, paper receipts too. */
export function frameFromLink(text: string): Uint8Array | null {
  const at = text.indexOf("#");
  if (at < 0 || text.length - at - 1 > LONGEST + 8) return null;
  const encoded = text.slice(at + 1).trim();
  if (encoded.length < SHORTEST || encoded.length > LONGEST) return null;
  const frame = fromBase32(encoded);
  return frame?.[0] === 2 ? frame : null;
}
