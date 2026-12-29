import { expect, test } from "vitest";
import { blendBlocks, chainNext, chainStart, coefficientSeed, fingerprintOf } from "@/engine/blend.ts";
import { chooseTen } from "@/engine/audit.ts";
import { encodeEntry } from "@/engine/entry.ts";
import { lockEntry } from "@/engine/lock.ts";
import { books, integer, noise, pick, random, repeat, TestBook } from "./helpers.ts";

/** Receipts as tampered software would print them: blended from an altered entry. */
async function fromAlteredLog(book: TestBook, target: number, numbers: number[]) {
  const altered = { ...book.entries[target - 1], paise: 100 };
  const locked = [...book.office.locked];
  locked[target - 1] = await lockEntry(book.lockKeys[target - 1], encodeEntry(altered));
  const heads = [chainStart()];
  for (const value of locked) heads.push(await chainNext(heads.at(-1)!, value));
  const seed = await coefficientSeed(book.kit.bookId);
  const payloads = await Promise.all(
    numbers.map(async (n) => book.signed(book.entries[n - 1], await blendBlocks(seed, locked, n), fingerprintOf(heads[n - 1]))),
  );
  return { altered, payloads };
}

test("E17: the victim's receipt against later altered receipts is refused", async () => {
  const r = random("E17");
  const set = await books(5, 100, r);
  await repeat(100, async (i) => {
    const book = set[i % set.length];
    const target = integer(r, 1, 50);
    const { altered, payloads } = await fromAlteredLog(book, target, pick(r, 51, 100, 2));
    const shown = book.entries.map((entry) => (entry.n === target ? altered : entry));
    for (const list of [shown, book.entries, book.without([target])]) {
      const { verdict } = await book.audit(list, [await book.receipt(target), ...payloads]);
      expect(verdict?.code).toBe("CONTRADICTION");
    }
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
