import { randomBytes, type Bytes } from "@/engine/bytes.ts";
import { COPY_OVERHEAD } from "@/engine/copy.ts";
import { LOCKED_BYTES } from "@/engine/lock.ts";
import type { createReceiver } from "@/transfer/split.ts";
import { QUIET_ZONE, type QrModules } from "@/qr/encode.ts";
import type { Random } from "../engine/helpers.ts";

export const ORIGIN = "https://deadink.vercel.app";

/** The right shape and length, with noise for entries: they are locked, so they look like noise anyway. */
export function fakeCopy(count: number): Bytes {
  const copy = new Uint8Array(COPY_OVERHEAD + LOCKED_BYTES * count);
  for (let at = 0; at < copy.length; at += 65536) copy.set(randomBytes(Math.min(65536, copy.length - at)), at);
  copy.set([0x44, 0x4b, 0x43, 0x50, 1]);
  new DataView(copy.buffer).setUint32(9, count);
  return copy;
}

export const isFull = (receiver: ReturnType<typeof createReceiver>) => {
  const progress = receiver.progress();
  return progress !== null && progress.have === progress.need;
};

export function shuffle<T>(r: Random, list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** What a camera would see: grey levels, a soft edge of `blur` pixels and `noise` levels of grain. */
export function photograph({ size, dark }: QrModules, scale: number, r: Random, blur = 0, noise = 0) {
  const side = Math.round((size + 2 * QUIET_ZONE) * scale);
  const low = blur || noise ? 45 : 0;
  const high = blur || noise ? 215 : 255;
  let grey = new Float32Array(side * side);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const my = Math.floor(y / scale) - QUIET_ZONE;
      const mx = Math.floor(x / scale) - QUIET_ZONE;
      const inside = mx >= 0 && my >= 0 && mx < size && my < size;
      grey[y * side + x] = inside && dark[my * size + mx] ? low : high;
    }
  }
  for (const step of blur ? [1, side] : []) {
    const soft = new Float32Array(grey.length);
    for (let i = 0; i < grey.length; i++) {
      let sum = 0;
      let weight = 0;
      for (let d = -3; d <= 3; d++) {
        const w = Math.exp((-d * d) / (2 * blur * blur));
        const value = grey[i + d * step];
        if (value === undefined) continue;
        sum += w * value;
        weight += w;
      }
      soft[i] = sum / weight;
    }
    grey = soft;
  }
  const data = new Uint8ClampedArray(side * side * 4);
  grey.forEach((value, i) => {
    const level = value + (r() + r() - 1) * noise;
    data.fill(level, i * 4, i * 4 + 3);
    data[i * 4 + 3] = 255;
  });
  return { data, width: side, height: side } as unknown as ImageData;
}
