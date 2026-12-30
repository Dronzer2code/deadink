import { GifReader, GifWriter, type Frame } from "omggif";
import { concat, type Bytes } from "@/engine/bytes.ts";
import { frameModules, QUIET_ZONE, type QrModules } from "@/qr/encode.ts";
import { frameLink } from "./link.ts";
import { chunksIn, createSender, planTransfer, usualChunkSize, type Plan } from "./split.ts";

/** In hundredths of a second: 10 frames per second. */
const DELAY = 10;
const REPAIR = 0.3;
const LEAST_SCALE = 3;
/** About this many image pixels across, so small codes are not shown tiny. */
const WIDTH = 480;

/** Playback numbers of the frames that go into a GIF: all chunks, then 30% repair data per segment. */
function* frameNumbers(plan: Pick<Plan, "chunks" | "segments">): Generator<number> {
  const symbols = (segment: number) => Math.ceil(chunksIn(plan, segment) * (1 + REPAIR));
  // Segment 0 is never shorter than the others.
  for (let index = 0; index < symbols(0) * plan.segments; index++) {
    if (Math.floor(index / plan.segments) < symbols(index % plan.segments)) yield index;
  }
}

/** Palette numbers, one per pixel: 0 is white, 1 is black. */
function drawPixels({ size, dark }: QrModules, scale: number): Uint8Array {
  const side = (size + 2 * QUIET_ZONE) * scale;
  const pixels = new Uint8Array(side * side);
  for (let y = 0; y < size; y++) {
    const row = (y + QUIET_ZONE) * scale * side;
    for (let x = 0; x < size; x++) {
      const from = row + (x + QUIET_ZONE) * scale;
      if (dark[y * size + x]) pixels.fill(1, from, from + scale);
    }
    for (let copy = 1; copy < scale; copy++) pixels.copyWithin(row + copy * side, row, row + side);
  }
  return pixels;
}

/** Slow for a large Copy, so the page runs it through gif-client.ts. */
export async function makeGif(
  copy: Uint8Array,
  { origin, onProgress }: { origin: string; onProgress?: (done: number, total: number) => void },
): Promise<Bytes> {
  const plan = await planTransfer(copy);
  const sender = createSender(copy, plan);
  const numbers = [...frameNumbers(plan)];
  const first = frameModules(frameLink(sender.frame(0), origin));
  const scale = Math.max(LEAST_SCALE, Math.floor(WIDTH / (first.size + 2 * QUIET_ZONE)));
  const side = (first.size + 2 * QUIET_ZONE) * scale;

  // The library writes to a buffer of fixed size, so each frame gets the same one and is copied out.
  // A pixel takes 12 bits at the very most.
  const scratch = new Uint8Array(side * side * 2 + 1024);
  const writer = new GifWriter(scratch, side, side, { palette: [0xffffff, 0x000000], loop: 0 });
  const parts: Uint8Array[] = [];
  const take = (end: number) => {
    parts.push(scratch.slice(0, end));
    writer.setOutputBufferPosition(0);
  };
  numbers.forEach((number, done) => {
    const pixels = drawPixels(frameModules(frameLink(sender.frame(number), origin)), scale);
    take(writer.addFrame(0, 0, side, side, pixels as unknown as number[], { delay: DELAY }));
    onProgress?.(done + 1, numbers.length);
  });
  take(writer.end());
  return concat(...parts);
}

/** Bytes of one GIF frame, measured, by chunk size. */
const FRAME_BYTES: Record<number, number> = { 300: 10_200, 800: 12_500, 1200: 11_400 };

export function estimateGifBytes(length: number): number {
  const chunkSize = usualChunkSize(length);
  return Math.round(Math.ceil(length / chunkSize) * (1 + REPAIR) * FRAME_BYTES[chunkSize]);
}

/** Limits for GIFs from elsewhere. The longest Copy needs about 5,300 frames of 0.2 million pixels. */
const MOST_FRAMES = 20_000;
const MOST_PIXELS = 4_000_000;

function openGif(bytes: Uint8Array): { width: number; height: number; frames: Frame[] } | null {
  try {
    const reader = new GifReader(bytes);
    const { width, height } = reader;
    const count = reader.numFrames();
    if (!width || !height || width * height > MOST_PIXELS || count > MOST_FRAMES) return null;
    return { width, height, frames: Array.from({ length: count }, (_, i) => reader.frameInfo(i)) };
  } catch {
    return null;
  }
}

export const gifFrameCount = (bytes: Uint8Array): number => openGif(bytes)?.frames.length ?? 0;

/**
 * Unpacks the LZW data of one frame into palette numbers. The library's own reader
 * can be sent into an endless loop by a damaged file, so it only finds the frames.
 */
function unpack(bytes: Uint8Array, { data_offset, data_length, width, height }: Frame): Uint8Array {
  const out = new Uint8Array(width * height);
  const end = Math.min(bytes.length, data_offset + data_length);
  let at = data_offset;
  const start = bytes[at++];
  if (!(start >= 1 && start <= 8)) return out;
  const clear = 1 << start;
  // Entry c is entry before[c] plus the byte last[c]. `before` is always an earlier entry, so walks end.
  const before = new Uint16Array(4096);
  const last = new Uint8Array(4096);
  const lengths = new Uint32Array(4096);
  for (let c = 0; c < clear; c++) {
    last[c] = c;
    lengths[c] = 1;
  }
  let next = clear + 2;
  let bitsPerCode = start + 1;
  let previous = -1;
  let block = 0;
  let held = 0;
  let bits = 0;
  let filled = 0;

  /** Writes one entry, back to front, and returns its first byte. */
  const write = (code: number): number => {
    const length = lengths[code];
    let c = code;
    for (let i = length - 1; i > 0; i--) {
      if (filled + i < out.length) out[filled + i] = last[c];
      c = before[c];
    }
    if (filled < out.length) out[filled] = last[c];
    filled += length;
    return last[c];
  };

  while (filled < out.length) {
    while (bits < bitsPerCode) {
      if (block === 0) block = at < end ? bytes[at++] : 0;
      if (block === 0 || at >= end) return out;
      held |= bytes[at++] << bits;
      bits += 8;
      block--;
    }
    const code = held & ((1 << bitsPerCode) - 1);
    held >>>= bitsPerCode;
    bits -= bitsPerCode;

    if (code === clear) {
      next = clear + 2;
      bitsPerCode = start + 1;
      previous = -1;
      continue;
    }
    if (code === clear + 1) break;
    if (previous < 0) {
      if (code > clear) break;
      write(code);
    } else {
      if (code > next || (code === next && next === 4096)) break;
      const from = filled;
      // The entry being made right now starts and ends with the first byte of the previous one.
      const firstByte = write(code < next ? code : previous);
      if (code === next) {
        if (filled < out.length) out[filled] = firstByte;
        filled = from + lengths[previous] + 1;
      }
      if (next < 4096) {
        before[next] = previous;
        last[next] = firstByte;
        lengths[next] = lengths[previous] + 1;
        next++;
        if (next === 1 << bitsPerCode && bitsPerCode < 12) bitsPerCode++;
      }
    }
    previous = code;
  }
  return out;
}

export type Picture = { data: Uint8ClampedArray<ArrayBuffer>; width: number; height: number };

/** Rows of an interlaced frame arrive in four passes. */
function* rowOrder(height: number, interlaced: boolean): Generator<number> {
  const passes = interlaced ? [[0, 8], [4, 8], [2, 4], [1, 2]] : [[0, 1]];
  for (const [from, step] of passes) for (let y = from; y < height; y += step) yield y;
}

/** Every picture of a GIF, as the viewer would see it. Mail apps may have re-made the file. Not a GIF: none. */
export function* readGifFrames(bytes: Uint8Array): Generator<Picture> {
  const gif = openGif(bytes);
  if (!gif) return;
  const { width, height } = gif;
  const canvas = new Uint8ClampedArray(width * height * 4).fill(255);
  for (const frame of gif.frames) {
    if (frame.palette_offset === null || frame.x + frame.width > width || frame.y + frame.height > height) continue;
    const under = frame.disposal === 3 ? canvas.slice() : null;
    const numbers = unpack(bytes, frame);
    let i = 0;
    for (const y of rowOrder(frame.height, frame.interlaced)) {
      let to = ((frame.y + y) * width + frame.x) * 4;
      for (let x = 0; x < frame.width; x++, i++, to += 4) {
        if (numbers[i] === frame.transparent_index) continue;
        const colour = frame.palette_offset + numbers[i] * 3;
        canvas[to] = bytes[colour];
        canvas[to + 1] = bytes[colour + 1];
        canvas[to + 2] = bytes[colour + 2];
      }
    }
    yield { data: canvas.slice(), width, height };
    if (under) canvas.set(under);
    if (frame.disposal === 2) {
      for (let y = frame.y; y < frame.y + frame.height; y++) {
        canvas.fill(255, (y * width + frame.x) * 4, (y * width + frame.x + frame.width) * 4);
      }
    }
  }
}
