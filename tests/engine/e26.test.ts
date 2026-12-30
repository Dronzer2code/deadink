import { expect, test } from "vitest";
import { blendBlocks, chainNext, chainStart, coefficientSeed, fingerprintOf } from "@/engine/blend.ts";
import { concat, type Bytes } from "@/engine/bytes.ts";
import { makeCopy, readCopyInfo } from "@/engine/copy.ts";
import { encodeEntry, type Entry } from "@/engine/entry.ts";
import { sign } from "@/engine/keys.ts";
import { lockEntry } from "@/engine/lock.ts";
import { integer, noise, random, repeat, TestBook } from "./helpers.ts";

const SIZE = 60;
const without = (copy: Uint8Array) => copy.slice(0, copy.length - 64);
const signAgain = async (book: TestBook, body: Uint8Array) => concat(body, await sign(book.office.signingKey, body));

/** The log as tampered software would keep it, with a chain that fits. */
async function otherLog(book: TestBook, change: (locked: Bytes) => Promise<void> | void) {
  const locked = book.office.locked.slice();
  await change(locked);
  const heads = [chainStart()];
  for (let at = 0; at < locked.length; at += 40) heads.push(await chainNext(heads.at(-1)!, locked.subarray(at, at + 40)));
  const copy = (count = SIZE) => makeCopy({ ...book.office, locked: locked.slice(0, count * 40), chainHead: heads[count] }, 5);
  return { locked, heads, copy };
}

const replaceEntry = (book: TestBook, target: number, entry: Entry) => async (locked: Bytes) =>
  locked.set(await lockEntry(book.lockKeys[target - 1], encodeEntry(entry)), (target - 1) * 40);

test("E26: one flipped bit anywhere is refused", async () => {
  const r = random("E26-flip");
  const book = await TestBook.create(SIZE, r);
  const good = await book.copy();
  const reasonAt = (at: number) =>
    at < 5 || (at >= 9 && at < 13) ? "NOT_A_RECEIPT" : at < 9 ? "WRONG_BOOK" : "BAD_SIGNATURE";
  await repeat(good.length, async (at) => {
    const bad = good.slice();
    bad[at] ^= 1 << integer(r, 0, 7);
    expect(await book.audit([], [], [bad])).toEqual({
      verdict: null,
      accepted: { receipts: [], copies: [] },
      rejected: [{ kind: "copy", index: 0, reason: reasonAt(at) }],
    });
  });
});

test("E26: cut, padded, foreign and empty input is refused, and good evidence still counts", async () => {
  const r = random("E26-shape");
  const book = await TestBook.create(SIZE, r);
  const other = await TestBook.create(SIZE, r);
  const good = await book.copy();
  const bad = [
    good.slice(0, -1), good.slice(0, 113), good.slice(0, good.length - 40), concat(good, new Uint8Array(40)), new Uint8Array(0),
    await book.receipt(9), noise(good.length, r), await other.copy(),
  ];
  const { verdict, accepted, rejected } = await book.audit([], [good], [...bad, good]);
  expect(verdict).toMatchObject({ code: "REBUILT", recovered: SIZE });
  if (verdict?.code === "REBUILT") book.expectGenuine(verdict.findings);
  expect(accepted).toEqual({ receipts: [], copies: [SIZE] });
  expect(rejected).toEqual([
    { kind: "receipt", index: 0, reason: "NOT_A_RECEIPT" },
    ...bad.map((_, index) => ({ kind: "copy", index, reason: index === 7 ? "WRONG_BOOK" : "NOT_A_RECEIPT" })),
  ]);
});

test("E26: a signed copy that is wrong inside is a damaged copy", async () => {
  const r = random("E26-damaged");
  await repeat(40, async () => {
    const book = await TestBook.create(SIZE, r);
    const good = await book.copy();
    const n = integer(r, 1, SIZE - 1);
    const at = (n - 1) * 40;
    const wrongHead = without(good);
    wrongHead[17 + integer(r, 0, 31)] ^= 1;
    const oldChain = without(good);
    oldChain[49 + at + integer(r, 0, 39)] ^= 1;
    const flipped = await otherLog(book, (locked) => void (locked[at + integer(r, 0, 39)] ^= 1));
    const swapped = await otherLog(book, (locked) => {
      const first = locked.slice(at, at + 40);
      locked.copyWithin(at, at + 40, at + 80);
      locked.set(first, at + 40);
    });
    // Genuinely locked, but it carries another number.
    const misnumbered = await otherLog(book, replaceEntry(book, n, { ...book.entries[n - 1], n: n + 1 }));
    const damaged = [
      await signAgain(book, wrongHead), await signAgain(book, oldChain),
      await flipped.copy(), await swapped.copy(), await misnumbered.copy(),
    ];
    for (const copy of damaged) {
      expect(await book.audit([], [], [copy])).toMatchObject({ verdict: null, rejected: [{ kind: "copy", index: 0, reason: "DAMAGED_COPY" }] });
    }
    // The good copy still works beside them, and after them.
    const { verdict, rejected } = await book.audit([], [], [...damaged, good]);
    expect(rejected.map(({ reason }) => reason)).toEqual(damaged.map(() => "DAMAGED_COPY"));
    expect(verdict).toMatchObject({ code: "REBUILT", recovered: SIZE });
    if (verdict?.code === "REBUILT") book.expectGenuine(verdict.findings);
  }, 4);
});

test("E26: the same copy twice counts once", async () => {
  const r = random("E26-twice");
  const book = await TestBook.create(SIZE, r);
  const [copy, later] = [await book.copy(SIZE, 1), await book.copy(SIZE, 2)];
  const { verdict, accepted, rejected } = await book.audit(book.without([4]), [], [copy, copy.slice(), later]);
  expect(accepted.copies).toEqual([SIZE, SIZE]);
  expect(rejected).toEqual([{ kind: "copy", index: 1, reason: "DUPLICATE" }]);
  expect(verdict).toMatchObject({ code: "CHANGED", findings: [{ n: 4, copies: 2 }] });
});

test("E26: two signed copies with different histories contradict each other", async () => {
  const r = random("E26-histories");
  await repeat(60, async () => {
    const book = await TestBook.create(SIZE, r);
    const target = integer(r, 1, 40);
    const altered = { ...book.entries[target - 1], paise: 100 + integer(r, 1, 99) };
    const other = await otherLog(book, replaceEntry(book, target, altered));
    const [a, b] = [integer(r, target, SIZE), integer(r, target, SIZE)];
    const shown = book.entries.map((entry) => (entry.n === target ? altered : entry));
    for (const list of [[], book.entries, shown]) {
      for (const copies of [[await book.copy(a), await other.copy(b)], [await other.copy(b), await book.copy(a)]]) {
        expect(await book.audit(list, [], copies)).toEqual({
          verdict: { code: "CONTRADICTION", receipts: [], copies: [a, b].sort((x, y) => x - y) },
          accepted: { receipts: [], copies: [a, b].sort((x, y) => x - y) },
          rejected: [],
        });
      }
    }
  }, 4);
});

test("E26: a copy and a receipt that disagree contradict each other", async () => {
  const r = random("E26-receipt");
  await repeat(60, async () => {
    const book = await TestBook.create(SIZE, r);
    const seed = await coefficientSeed(book.kit.bookId);
    const target = integer(r, 1, 30);
    const altered = { ...book.entries[target - 1], paise: 100 + integer(r, 1, 99) };
    const other = await otherLog(book, replaceEntry(book, target, altered));
    const fromOther = async (n: number, print = true) =>
      book.signed(book.entries[n - 1], await blendBlocks(seed, other.locked, n), fingerprintOf((print ? other.heads : book.heads)[n - 1]));
    const honest = await book.receipt(target);
    const count = integer(r, 35, 50);
    const liars = [
      await book.signed(altered, honest.slice(37, 277), honest.slice(277, 293)), // its own entry
      await fromOther(integer(r, target + 1, count)), // inside the copy
      await fromOther(integer(r, target + 1, count), false), // blocks only
      await fromOther(count + 1), // the first entry after the copy
      await fromOther(integer(r, count + 2, SIZE)), // beyond the copy
      await book.signed(book.entries[39], honest.slice(37, 277), book.heads[39].slice(0, 16)), // blocks of another receipt
    ];
    const copy = await book.copy(count);
    for (const liar of liars) {
      for (const list of [book.entries, book.edited(r, [2, 9])]) {
        const { verdict } = await book.audit(list, [liar], [copy]);
        expect(verdict).toMatchObject({ code: "CONTRADICTION", copies: [count] });
        expect(verdict).not.toHaveProperty("findings");
      }
    }
  }, 4);
});

test("readCopyInfo reads the header without keys, also from part of a larger array", async () => {
  const r = random("info");
  const book = await TestBook.create(3, r);
  const copy = await book.copy(3, 1_798_800_123);
  const info = { bookId: book.kit.bookId, count: 3, time: 1_798_800_123, chainHead: book.heads[3] };
  expect(readCopyInfo(copy)).toEqual(info);
  expect(readCopyInfo(concat(noise(7, r), copy).subarray(7))).toEqual(info);
  await expect(makeCopy({ ...book.office, locked: new Uint8Array(0) }, 1)).rejects.toThrow(RangeError);
});
