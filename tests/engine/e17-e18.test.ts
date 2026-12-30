import { expect, test } from "vitest";
import { blendBlocks, chainNext, chainStart, coefficientSeed, fingerprintOf } from "@/engine/blend.ts";
import { chooseTen } from "@/engine/audit.ts";
import { encodeEntry } from "@/engine/entry.ts";
import { lockEntry } from "@/engine/lock.ts";
import { books, integer, noise, pick, random, repeat, TestBook } from "./helpers.ts";

/** Receipts as tampered software would print them: blended from an altered entry. */
async function fromAlteredLog(book: TestBook, target: number, numbers: number[]) {
  // Always a real change: a fixed new amount could equal the old one.
  const altered = { ...book.entries[target - 1], paise: book.entries[target - 1].paise + 100 };
  const locked = book.office.locked.slice();
  locked.set(await lockEntry(book.lockKeys[target - 1], encodeEntry(altered)), (target - 1) * 40);
  const heads = [chainStart()];
  for (let at = 0; at < locked.length; at += 40) heads.push(await chainNext(heads.at(-1)!, locked.subarray(at, at + 40)));
  const seed = await coefficientSeed(book.kit.bookId);
  const payloads = await Promise.all(
    numbers.map(async (n) => book.signed(book.entries[n - 1], await blendBlocks(seed, locked, n), fingerprintOf(heads[n - 1]))),
  );
  return { altered, payloads };
}

test("E17: later receipts that carry an altered entry are exposed, never believed", async () => {
  const r = random("E17");
  const set = await books(5, 100, r);
  await repeat(100, async (i) => {
    const book = set[i % set.length];
    const target = integer(r, 1, 50);
    const { altered, payloads } = await fromAlteredLog(book, target, pick(r, 61, 100, 2));
    const shown = book.entries.map((entry) => (entry.n === target ? altered : entry));
    const honest = [await book.receipt(target), await book.receipt(60)];
    for (const list of [shown, book.entries, book.without([target])]) {
      for (const older of [honest, honest.slice(0, 1), honest.slice(1)]) {
        const { verdict } = await book.audit(list, [...older, ...payloads]);
        // One split only: the signed original on one side, the altered entry on the other.
        expect(verdict).toMatchObject({ code: "TWO_VERSIONS", versions: [{ n: target, older: book.entries[target - 1], newer: altered }] });
      }
    }
  });
});

test("E21: honest receipts are never described as two histories", async () => {
  const r = random("E21");
  const set = await books(5, 100, r);
  await repeat(100, async (i) => {
    const book = set[i % set.length];
    const list = book.edited(r, pick(r, 1, 50, 2)).filter((entry) => entry.n !== 7);
    const { verdict } = await book.audit(list, await book.receipts(pick(r, 51, 100, 4)));
    expect(verdict?.code).toBe("CHANGED");
  });
});

test("E18: the demo's forged receipt is refused in every situation", async () => {
  const r = random("E18");
  await repeat(50, async () => {
    const book = await TestBook.create(36, r);
    const forged = await book.signed({ ...book.entries[19], paise: 50_000_00 }, noise(240, r), noise(16, r));
    const pair = await book.receipts([28, 30]);
    const ten = await book.receipts(chooseTen(36));
    for (const [list, payloads] of [
      [book.entries, pair],
      [book.edited(r, [31]), pair],
      [book.without([31]), pair],
      [[], ten],
      [book.entries, ten],
    ] as const) {
      expect((await book.audit([...list], [...payloads, forged])).verdict?.code).toBe("CONTRADICTION");
    }
  }, 4);
});

test("overlapping audits of one book do not disturb each other", async () => {
  const r = random("overlap");
  const book = await TestBook.create(120, r);
  const results = await Promise.all(
    pick(r, 60, 120, 20).map(async (n) => book.audit(book.edited(r, [40]), [await book.receipt(n)])),
  );
  for (const { verdict } of results) expect(verdict).toMatchObject({ code: "CHANGED", findings: [{ n: 40 }] });
});
