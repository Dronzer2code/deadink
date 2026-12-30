import { frameModules, QUIET_ZONE } from "@/qr/encode.ts";
import { frameLink } from "./link.ts";
import { FRAME_HEADER, planTransfer, usualChunkSize, type Plan } from "./split.ts";

/** Below this many CSS pixels per module, a phone camera has trouble with a phone screen. */
export const READABLE_MODULE = 3;
const CHUNK_SIZES = [1200, 1100, 1000, 900, 800, 700, 600, 500, 400, 300];

/** Modules across one frame, border included. All frames of one chunk size are equally large. */
export function frameSide(chunkSize: number, origin: string): number {
  const blank = new Uint8Array(FRAME_HEADER + chunkSize);
  return frameModules(frameLink(blank, origin)).size + 2 * QUIET_ZONE;
}

/** Whole device pixels per module in a square of `width` CSS pixels. */
export const modulePixels = (width: number, ratio: number, side: number): number =>
  Math.max(1, Math.floor((width * ratio) / side + 1e-6));

/** The usual plan, or one with smaller chunks where the usual frame is too fine for the space. */
export async function planToFit(copy: Uint8Array, width: number, ratio: number, origin: string): Promise<Plan> {
  const sizes = CHUNK_SIZES.filter((size) => size <= usualChunkSize(copy.length));
  const fits = (size: number) => modulePixels(width, ratio, frameSide(size, origin)) / ratio >= READABLE_MODULE;
  return planTransfer(copy, sizes.find(fits) ?? sizes.at(-1));
}
