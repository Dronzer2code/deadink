import QRCode from "qrcode";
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

export type QrMatrix = { size: number; path: string };

/** Level M, address in byte mode and payload in alphanumeric mode: version 16. */
export function qrMatrix(link: string): QrMatrix {
  const at = link.indexOf("#") + 1;
  const { modules } = QRCode.create(
    [
      { data: utf8(link.slice(0, at)), mode: "byte" },
      { data: link.slice(at), mode: "alphanumeric" },
    ],
    { errorCorrectionLevel: "M" },
  );
  let path = "";
  for (let y = 0; y < modules.size; y++) {
    for (let x = 0; x < modules.size; x++) {
      if (!modules.get(y, x)) continue;
      const from = x;
      while (x + 1 < modules.size && modules.get(y, x + 1)) x++;
      path += `M${from + QUIET_ZONE} ${y + QUIET_ZONE}h${x - from + 1}v1h-${x - from + 1}z`;
    }
  }
  return { size: modules.size + 2 * QUIET_ZONE, path };
}
