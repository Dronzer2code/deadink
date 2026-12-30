import { equalBytes, type Bytes } from "@/engine/bytes.ts";
import { COPY_OVERHEAD, readCopyInfo } from "@/engine/copy.ts";
import { MAX_ENTRIES } from "@/engine/entry.ts";
import { addScaled, inverse, reduce } from "@/engine/gf256.ts";
import { LOCKED_BYTES, sha256 } from "@/engine/lock.ts";

export const FRAME_HEADER = 14;
export const MIN_CHUNK = 100;
/** A larger code is too fine for a phone camera. */
export const MAX_CHUNK = 1700;
const FRAME_TYPE = 2;
const ID_BYTES = 4;
/** Chunks in one segment, at most. */
const SEGMENT_CHUNKS = 64;
/** Different symbols of one segment: its chunks, then repair data. */
export const SYMBOLS = 256;
const LONGEST_COPY = COPY_OVERHEAD + LOCKED_BYTES * MAX_ENTRIES;

export type Plan = { id: Bytes; length: number; chunkSize: number; segments: number; chunks: number };

const isCopyLength = (length: number) =>
  length > COPY_OVERHEAD && length <= LONGEST_COPY && (length - COPY_OVERHEAD) % LOCKED_BYTES === 0;

const isChunkSize = (size: number) => Number.isInteger(size) && size >= MIN_CHUNK && size <= MAX_CHUNK;

export const usualChunkSize = (length: number): number => (length < 8000 ? 300 : length < 200_000 ? 800 : 1200);

/** Segment s holds chunks s, s + segments, s + 2 * segments and so on. This is how many. */
export const chunksIn = (plan: Pick<Plan, "chunks" | "segments">, segment: number): number =>
  Math.ceil((plan.chunks - segment) / plan.segments);

function layout(length: number, chunkSize: number) {
  const chunks = Math.ceil(length / chunkSize);
  return { length, chunkSize, chunks, segments: Math.ceil(chunks / SEGMENT_CHUNKS) };
}

const idOf = async (copy: Uint8Array): Promise<Bytes> => (await sha256(copy)).slice(0, ID_BYTES);

export async function planTransfer(copy: Uint8Array, chunkSize = usualChunkSize(copy.length)): Promise<Plan> {
  if (!isCopyLength(copy.length)) throw new RangeError("Not the length of a copy");
  if (!isChunkSize(chunkSize)) throw new RangeError("Chunk size out of range");
  return { id: await idOf(copy), ...layout(copy.length, chunkSize) };
}

/** Endless frames in playback order. Nothing is prepared ahead: each frame is made when asked for. */
export function createSender(copy: Uint8Array, plan: Plan): { frame(index: number): Bytes } {
  const { id, length, chunkSize, segments } = plan;
  if (copy.length !== length) throw new RangeError("The plan is for another copy");

  /** target += factor * chunk. The missing end of the last chunk counts as zeros. */
  function addChunk(target: Uint8Array, chunk: number, factor: number) {
    const from = chunk * chunkSize;
    addScaled(target, FRAME_HEADER, copy, from, Math.min(chunkSize, length - from), factor);
  }

  return {
    frame(index) {
      const segment = index % segments;
      const symbol = Math.floor(index / segments) % SYMBOLS;
      const frame = new Uint8Array(FRAME_HEADER + chunkSize);
      const view = new DataView(frame.buffer);
      frame[0] = FRAME_TYPE;
      frame.set(id, 1);
      view.setUint32(5, length);
      view.setUint16(9, chunkSize);
      view.setUint16(11, segment);
      frame[13] = symbol;
      const count = chunksIn(plan, segment);
      if (symbol < count) addChunk(frame, segment + symbol * segments, 1);
      else for (let j = 0; j < count; j++) addChunk(frame, segment + j * segments, inverse(symbol ^ j));
      return frame;
    },
  };
}

type Header = Plan & { segment: number; symbol: number };

/** Frames come from a camera, so nothing in them is trusted. Gives null unless every field fits. */
function readHeader(frame: Uint8Array): Header | null {
  if (frame.length < FRAME_HEADER + MIN_CHUNK || frame[0] !== FRAME_TYPE) return null;
  const view = new DataView(frame.buffer, frame.byteOffset, frame.length);
  const length = view.getUint32(5);
  const chunkSize = view.getUint16(9);
  if (!isCopyLength(length) || !isChunkSize(chunkSize) || frame.length !== FRAME_HEADER + chunkSize) return null;
  const plan = { id: frame.slice(1, 1 + ID_BYTES), ...layout(length, chunkSize) };
  const segment = view.getUint16(11);
  return segment < plan.segments ? { ...plan, segment, symbol: frame[13] } : null;
}

/** `rows` holds the symbols heard so far. `data` holds the chunks, one after another, once there are enough. */
type Segment = { count: number; rows: Map<number, Uint8Array>; data: Uint8Array | null };

/** Rebuilds the chunks of one segment from any `count` different symbols. */
function solve({ count, rows }: Segment, chunkSize: number): Uint8Array {
  const data = new Uint8Array(count * chunkSize);
  const missing: number[] = [];
  for (let j = 0; j < count; j++) {
    const chunk = rows.get(j);
    if (chunk) data.set(chunk, j * chunkSize);
    else missing.push(j);
  }
  if (missing.length === 0) return data;

  // Each repair symbol, less the chunks already here, is one equation in the missing ones.
  const equations = [...rows].filter(([symbol]) => symbol >= count).map(([symbol, repair]) => {
    const row = new Uint8Array(missing.length + chunkSize);
    missing.forEach((j, column) => (row[column] = inverse(symbol ^ j)));
    row.set(repair, missing.length);
    for (let j = 0; j < count; j++) {
      if (rows.has(j)) addScaled(row, missing.length, data, j * chunkSize, chunkSize, inverse(symbol ^ j));
    }
    return row;
  });
  reduce(equations, missing.length);
  missing.forEach((j, i) => data.set(equations[i].subarray(missing.length), j * chunkSize));
  return data;
}

type Transfer = { plan: Plan; segments: Segment[]; have: number };

const begin = ({ id, length, chunkSize, chunks, segments }: Header): Transfer => ({
  plan: { id, length, chunkSize, chunks, segments },
  segments: Array.from({ length: segments }, (_, s) => ({ count: chunksIn({ chunks, segments }, s), rows: new Map(), data: null })),
  have: 0,
});

const sameTransfer = ({ plan }: Transfer, header: Header) =>
  equalBytes(plan.id, header.id) && plan.length === header.length && plan.chunkSize === header.chunkSize;

export type Receiver = {
  /** "restarted": a different Copy, or the same one cut differently, began. Its first frame is kept. */
  add(frame: Uint8Array): "new" | "repeat" | "ignored" | "restarted";
  progress(): { have: number; need: number; length: number } | null;
  /** Null until complete. If the finished bytes fail the check, collecting starts again from nothing. */
  finish(): Promise<Bytes | null>;
};

export function createReceiver(): Receiver {
  let current: Transfer | null = null;

  return {
    add(frame) {
      const header = readHeader(frame);
      if (!header) return "ignored";
      const restarted = current !== null && !sameTransfer(current, header);
      if (!current || restarted) current = begin(header);

      const segment = current.segments[header.segment];
      if (segment.data || segment.rows.has(header.symbol)) return "repeat";
      segment.rows.set(header.symbol, frame.slice(FRAME_HEADER));
      current.have++;
      if (segment.rows.size === segment.count) {
        // Solved at once, so the work is spread over the transfer.
        segment.data = solve(segment, header.chunkSize);
        segment.rows.clear();
      }
      return restarted ? "restarted" : "new";
    },

    progress: () => current && { have: current.have, need: current.plan.chunks, length: current.plan.length },

    async finish() {
      const taken = current;
      if (!taken || taken.have < taken.plan.chunks) return null;
      const { id, length, chunkSize, chunks, segments } = taken.plan;
      const padded = new Uint8Array(chunks * chunkSize);
      for (let c = 0; c < chunks; c++) {
        const from = Math.floor(c / segments) * chunkSize;
        padded.set(taken.segments[c % segments].data!.subarray(from, from + chunkSize), c * chunkSize);
      }
      const copy = padded.slice(0, length);
      if (equalBytes(await idOf(copy), id) && readCopyInfo(copy)) return copy;
      if (current === taken) current = null;
      return null;
    },
  };
}
