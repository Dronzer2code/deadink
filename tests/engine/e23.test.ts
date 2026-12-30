import { expect, test } from "vitest";
import { changed, integer, pick, random, repeat, TestBook } from "./helpers.ts";

test.each([
  [400, 200, 300],
  [10_000, 30, 900],
])("E23: one copy finds and restores every change in a book of %i (%i runs)", async (size, runs, most) => {
  const r = random(`E23-${size}`);
  const set = await Promise.all([1, 2, 3].map(() => TestBook.large(size, r)));
  const copies = await Promise.all(set.map((book) => book.copy()));
  await repeat(runs, async (i) => {
    const book = set[i % set.length];
    const targets = pick(r, 1, size, i % 3 === 0 ? integer(r, 1, 5) : integer(r, 1, most));
    const deleted = new Set(targets.filter(() => r() < 0.5));
    const list = book.edited(r, targets).filter((entry) => !deleted.has(entry.n));
    const findings = changed(await book.audit(list, [], [copies[i % set.length]]));
    expect(findings.map((f) => f.n)).toEqual(targets);
    for (const { n, kind, current, receipts, copies: held } of findings) {
      expect([kind, receipts, held]).toEqual([deleted.has(n) ? "missing" : "edited", 0, 1]);
      expect(current).toBe(list.find((entry) => entry.n === n) ?? null);
    }
    book.expectGenuine(findings);
  }, 2);
});

test("E23: a change to any single field is found", async () => {
  const r = random("E23-fields");
  const book = await TestBook.large(50, r);
  const copy = await book.copy();
  for (const change of [{ time: 5 }, { member: 12_345 }, { type: 2 }, { paise: 1 }, { label: "Someone" }]) {
    const list = book.entries.map((entry) => (entry.n === 9 ? { ...entry, ...change } : entry));
    const findings = changed(await book.audit(list, [], [copy]));
    expect(findings).toMatchObject([{ n: 9, kind: "edited", original: book.entries[8], current: change }]);
  }
});
