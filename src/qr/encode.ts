import QRCode, { type QRCodeMaskPattern } from "qrcode";
import { fromBase32, toBase32, utf8 } from "@/engine/bytes.ts";

export const QUIET_ZONE = 4;

/** The payload sits after "#", so the web host never receives it. */
export const receiptPath = (payload: Uint8Array) => `/receipt#${toBase32(payload)}`;
export const receiptLink = (payload: Uint8Array, origin = location.origin) => origin + receiptPath(payload);

/** Reads a scanned link or a page address. Anything else gives null. */
export function payloadFromLink(text: string): Uint8Array | null {
  const at = text.indexOf("#");
  if (at < 0) return null;
  const encoded = text.slice(at + 1).trim();
  return encoded.length > 0 && encoded.length <= 700 ? fromBase32(encoded) : null;
}

/** One byte per module, row by row: 1 is dark. No border. */
export type QrModules = { size: number; dark: Uint8Array };

/**
 * Address in byte mode, the part after "#" in alphanumeric mode.
 * Without a fixed mask the library tries all eight, which takes six times as long.
 */
export function qrModules(link: string, level: "L" | "M", mask?: QRCodeMaskPattern): QrModules {
  const at = link.indexOf("#") + 1;
  const { modules } = QRCode.create(
    [
      { data: utf8(link.slice(0, at)), mode: "byte" },
      { data: link.slice(at), mode: "alphanumeric" },
    ],
    { errorCorrectionLevel: level, maskPattern: mask },
  );
  return { size: modules.size, dark: modules.data };
}

/** One frame of an animated code. Level L, because the next frame replaces a missed one. */
export const frameModules = (link: string): QrModules => qrModules(link, "L", 0);

export type QrMatrix = { size: number; path: string };

/** The still code of a receipt. Level M: version 16. */
export function qrMatrix(link: string): QrMatrix {
  const { size, dark } = qrModules(link, "M");
  let path = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!dark[y * size + x]) continue;
      const from = x;
      while (x + 1 < size && dark[y * size + x + 1]) x++;
      path += `M${from + QUIET_ZONE} ${y + QUIET_ZONE}h${x - from + 1}v1h-${x - from + 1}z`;
    }
  }
  return { size: size + 2 * QUIET_ZONE, path };
}
