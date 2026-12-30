import { describe, expect, test } from "vitest";
import { concat, randomBytes } from "@/engine/bytes.ts";
import { chunksIn, createReceiver, createSender, planTransfer, SYMBOLS } from "@/transfer/split.ts";
import { integer, random } from "../engine/helpers.ts";
import { fakeCopy, isFull, shuffle } from "./helpers.ts";

const same = (a: Uint8Array | null, b: Uint8Array) => a !== null && Buffer.compare(a, b) === 0;

describe("plan", () => {
  test("follows the contract for size, segments and id", async () => {
    const small = await planTransfer(fakeCopy(36));
    expect([small.length, small.chunkSize, small.chunks, small.segments]).toEqual([1553, 300, 6, 1]);
    const middle = await planTransfer(fakeCopy(400));
    expect([middle.chunkSize, middle.chunks, middle.segments]).toEqual([800, 21, 1]);
    const large = await planTransfer(fakeCopy(10_000));
    expect([large.chunkSize, large.chunks, large.segments]).toEqual([1200, 334, 6]);
    const counts = Array.from({ length: large.segments }, (_, s) => chunksIn(large, s));
    expect(counts.reduce((a, b) => a + b)).toBe(large.chunks);
    expect(Math.max(...counts)).toBeLessThanOrEqual(64);
  });

  test("the whole range of entry counts keeps segments at 1 to 64 chunks", async () => {
    for (const count of [1, 4, 5, 196, 197, 4997, 4998, 99_999, 120_000]) {
      const plan = await planTransfer(fakeCopy(count));
      for (let s = 0; s < plan.segments; s++) {
        expect(chunksIn(plan, s)).toBeGreaterThanOrEqual(1);
        expect(chunksIn(plan, s)).toBeLessThanOrEqual(64);
      }
    }
  });

  test("refuses what is not a copy", async () => {
    await expect(planTransfer(new Uint8Array(1000))).rejects.toThrow(RangeError);
    await expect(planTransfer(fakeCopy(36), 5000)).rejects.toThrow(RangeError);
  });
});

test("a frame matches the byte layout and the Cauchy formula", async () => {
  const copy = fakeCopy(36);
  const plan = await planTransfer(copy);
  const sender = createSender(copy, plan);
  const first = sender.frame(0);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", copy)).slice(0, 4);
  expect([...first.slice(0, 14)]).toEqual([2, ...digest, 0, 0, 0x06, 0x11, 0x01, 0x2c, 0, 0, 0]);
  expect(first.slice(14)).toEqual(copy.slice(0, 300));
  const slowMul = (a: number, b: number) => {
    let out = 0;
    for (; b; b >>= 1, a = (a << 1) ^ (a & 128 ? 0x11d : 0)) if (b & 1) out ^= a;
    return out;
  };
  const slowInverse = (a: number) => Array.from({ length: 256 }, (_, i) => i).find((b) => slowMul(a, b) === 1)!;
  const padded = concat(copy, new Uint8Array(6 * 300 - copy.length));
  const repair = sender.frame(200);
  expect(repair[13]).toBe(200);
  for (const at of [0, 57, 299]) {
    let sum = 0;
    for (let j = 0; j < 6; j++) sum ^= slowMul(padded[j * 300 + at], slowInverse(200 ^ j));
    expect(repair[14 + at]).toBe(sum);
  }
  expect(sender.frame(256)).toEqual(first);
});

for (const [name, count] of [["1.6 KB", 36], ["16 KB", 400], ["400 KB", 10_000], ["4 MB", 100_000]] as const) {
  test(`${name}: identical after 0%, 30% and 60% loss from a random start`, async () => {
    const r = random(name);
    const copy = fakeCopy(count);
    const plan = await planTransfer(copy);
    const sender = createSender(copy, plan);
    for (const loss of [0, 0.3, 0.6]) {
      const receiver = createReceiver();
      let index = integer(r, 0, plan.segments * SYMBOLS - 1);
      let shown = 0;
      let heard = 0;
      while (!isFull(receiver)) {
        shown++;
        const lost = r() < loss;
        if (!lost) {
          heard++;
          receiver.add(sender.frame(index));
        }
        index++;
        if (shown > plan.chunks * 20) throw new Error("Never finished");
      }
      expect(same(await receiver.finish(), copy)).toBe(true);
      const ideal = Math.round(plan.chunks / (1 - loss));
      console.info(`${name}, ${loss * 100}% lost: ${shown} shown (ideal ${ideal}), ${heard} read, ${plan.chunks} needed`);
    }
  });

  test(`${name}: identical in shuffled order with duplicates`, async () => {
    const r = random(`${name} shuffled`);
    const copy = fakeCopy(count);
    const plan = await planTransfer(copy);
    const sender = createSender(copy, plan);
    // Twice as many symbols as needed, in any order, some of them again.
    const order = shuffle(r, Array.from({ length: plan.chunks * 2 }, (_, i) => i));
    const receiver = createReceiver();
    for (const index of order) {
      const frame = sender.frame(index);
      receiver.add(frame);
      if (r() < 0.2) expect(receiver.add(frame)).toBe("repeat");
      if (isFull(receiver)) break;
    }
    expect(same(await receiver.finish(), copy)).toBe(true);
  });
}

test("any K of the 256 symbols rebuild a segment, repair symbols alone too", async () => {
  const r = random("any K");
  const copy = fakeCopy(477); // 64 chunks of 300 bytes: one full segment
  const plan = await planTransfer(copy, 300);
  expect([plan.chunks, plan.segments]).toEqual([64, 1]);
  const sender = createSender(copy, plan);
  const all = Array.from({ length: SYMBOLS }, (_, i) => i);
  const sets = [all.slice(64, 128), all.slice(192), ...Array.from({ length: 40 }, () => shuffle(r, [...all]).slice(0, 64))];
  for (const symbols of sets) {
    const receiver = createReceiver();
    for (const symbol of symbols) expect(receiver.add(sender.frame(symbol))).toBe("new");
    expect(same(await receiver.finish(), copy)).toBe(true);
  }
});

describe("frames that do not belong", () => {
  test("wrong fields, lengths and noise are ignored", async () => {
    const r = random("noise");
    const copy = fakeCopy(400);
    const plan = await planTransfer(copy);
    const sender = createSender(copy, plan);
    const receiver = createReceiver();
    const good = sender.frame(3);
    const changed = (edit: (view: DataView) => void) => {
      const frame = good.slice();
      edit(new DataView(frame.buffer));
      return frame;
    };
    const bad = [
      new Uint8Array(0),
      good.slice(0, 13),
      good.slice(0, -1),
      concat(good, new Uint8Array(1)),
      changed((v) => v.setUint8(0, 1)),
      changed((v) => v.setUint32(5, 0)),
      changed((v) => v.setUint32(5, 0xffffffff)),
      changed((v) => v.setUint32(5, 113 + 40 * 120_001)),
      changed((v) => v.setUint32(5, copy.length + 1)),
      changed((v) => v.setUint16(9, 0)),
      changed((v) => v.setUint16(9, 65535)),
      changed((v) => v.setUint16(11, 1)),
      ...Array.from({ length: 2000 }, () => {
        const frame = randomBytes(integer(r, 0, 1500));
        if (frame.length) frame[0] = 2;
        return frame;
      }),
    ];
    for (const frame of bad) expect(receiver.add(frame)).toBe("ignored");
    expect(receiver.progress()).toBeNull();
    expect(await receiver.finish()).toBeNull();
    for (let i = 0; !isFull(receiver); i++) {
      receiver.add(bad[i]);
      receiver.add(sender.frame(i));
    }
    expect(same(await receiver.finish(), copy)).toBe(true);
  });

  test("a second copy that starts midway takes over", async () => {
    const [old, fresh] = [fakeCopy(400), fakeCopy(401)];
    const oldSender = createSender(old, await planTransfer(old));
    const freshSender = createSender(fresh, await planTransfer(fresh));
    const receiver = createReceiver();
    for (let i = 0; i < 10; i++) receiver.add(oldSender.frame(i));
    expect(await receiver.finish()).toBeNull();
    expect(receiver.add(freshSender.frame(7))).toBe("restarted");
    expect(receiver.progress()).toMatchObject({ have: 1, length: fresh.length });
    for (let i = 8; !isFull(receiver); i++) expect(receiver.add(freshSender.frame(i))).toBe("new");
    expect(same(await receiver.finish(), fresh)).toBe(true);
  });

  test("altered data with a good header is caught, and collecting starts again", async () => {
    const copy = fakeCopy(36);
    const sender = createSender(copy, await planTransfer(copy));
    const receiver = createReceiver();
    const altered = sender.frame(0);
    altered[100] ^= 1;
    receiver.add(altered);
    for (let i = 1; i < 6; i++) receiver.add(sender.frame(i));
    expect(await receiver.finish()).toBeNull();
    expect(receiver.progress()).toBeNull();
    for (let i = 0; i < 6; i++) expect(receiver.add(sender.frame(i))).toBe("new");
    expect(same(await receiver.finish(), copy)).toBe(true);
  });
});
