import { expect, test } from "vitest";
import { makeCopy } from "@/engine/copy.ts";
import { books, changed, integer, pick, random, repeat, TestBook } from "./helpers.ts";

test("E24: a copy made after a secret edit of Books still carries the original", async () => {
  const r = random("E24");
  await repeat(100, async () => {
    const book = await TestBook.create(30, r);
    const target = integer(r, 1, 30);
    const list = book.edited(r, [target]);
    await book.issue(r);
    await book.issue(r);
    const copy = await makeCopy(book.office, 1);
    const findings = changed(await book.audit([...list, ...book.entries.slice(30)], [], [copy]));
    expect(findings.map((f) => f.n)).toEqual([target]);
    book.expectGenuine(findings);
  }, 4);
});

test("E25: later receipts protect the entries beyond the copy", async () => {
  const r = random("E25");
  const set = await books(6, 400, r);
  await repeat(200, async (i) => {
    const book = set[i % set.length];
    const count = integer(r, 100, 380);
    const inside = pick(r, 1, count, integer(r, 0, 60));
    const outside = pick(r, count + 1, 399, integer(r, 1, 2));
    const deleted = new Set([...inside, ...outside].filter(() => r() < 0.5));
    const list = book.edited(r, [...inside, ...outside]).filter((entry) => !deleted.has(entry.n));
    // One receipt inside the copy, one right after it, and the newest.
    const numbers = [integer(r, 1, count), count + 1, 400];
    const findings = changed(await book.audit(list, await book.receipts(numbers), [await book.copy(count)]));
    expect(findings.map((f) => f.n)).toEqual([...inside, ...outside]);
    for (const f of findings) {
      expect([f.receipts, f.copies]).toEqual([numbers.filter((n) => n >= f.n).length, f.n <= count ? 1 : 0]);
    }
    book.expectGenuine(findings);
  });
});

test("E25: after a wipe, a copy and a few later receipts bring back everything", async () => {
  const r = random("E25-wipe");
  const set = await books(6, 400, r);
  let complete = 0;
  await repeat(100, async (i) => {
    const book = set[i % set.length];
    const count = integer(r, 380, 390);
    const numbers = [400, 398, 396, 394, 392, count];
    const { verdict } = await book.audit([], await book.receipts(numbers), [await book.copy(count)]);
    if (verdict?.code !== "REBUILT") throw new Error(`Got ${verdict?.code}`);
    expect(verdict.total).toBe(400);
    expect(verdict.recovered + verdict.stillMissing.length).toBe(400);
    book.expectGenuine(verdict.findings);
    if (verdict.recovered === 400) complete++;
  });
  expect(complete).toBeGreaterThanOrEqual(98);
});

test("E25: too many changes beyond the copy ask for more, and what the copy knows is kept", async () => {
  const r = random("E25-more");
  const set = await books(4, 400, r);
  await repeat(100, async (i) => {
    const book = set[i % set.length];
    const inside = pick(r, 1, 200, 5);
    const list = book.edited(r, [...inside, ...pick(r, 201, 399, 8)]);
    const { verdict } = await book.audit(list, [await book.receipt(400)], [await book.copy(200)]);
    expect(verdict?.code).toBe("NEED_MORE_RECEIPTS");
    if (verdict?.code !== "NEED_MORE_RECEIPTS") return;
    expect(verdict.findings.map((f) => f.n)).toEqual(inside);
    book.expectGenuine(verdict.findings);
  });
});

test("E25: copies and receipts that agree strengthen each other", async () => {
  const r = random("E25-agree");
  const set = await books(4, 400, r);
  await repeat(100, async (i) => {
    const book = set[i % set.length];
    const counts = pick(r, 200, 400, 3);
    const numbers = pick(r, 1, 200, 5);
    const copies = await Promise.all(counts.map((count) => book.copy(count)));
    const receipts = await book.receipts(numbers);
    const all = await book.audit(book.entries, receipts, [copies[2], copies[0], copies[1]]);
    expect(all).toEqual({
      verdict: { code: "BALANCED", covered: counts[2] },
      accepted: { receipts: numbers, copies: counts },
      rejected: [],
    });
    const [target] = pick(r, 1, 200, 1);
    const findings = changed(await book.audit(book.without([target]), receipts, copies));
    expect(findings.map((f) => [f.n, f.receipts, f.copies])).toEqual([[target, numbers.filter((n) => n >= target).length, 3]]);
    book.expectGenuine(findings);
  });
});

test("E25: a copy older than the deletion restores what it holds and claims nothing about the rest", async () => {
  const r = random("E25-older");
  const book = await TestBook.large(300, r);
  const copy = await makeCopy(book.office, 7);
  await book.grow(100, r);
  for (let run = 0; run < 50; run++) {
    const targets = pick(r, 1, 300, 20);
    const { verdict } = await book.audit(book.without([...targets, 350]), [], [copy]);
    expect(verdict).toMatchObject({ code: "CHANGED", covered: 300 });
    const findings = verdict?.code === "CHANGED" ? verdict.findings : [];
    expect(findings.map((f) => f.n)).toEqual(targets);
    book.expectGenuine(findings);
  }
  expect((await book.audit(book.without([350]), [], [copy])).verdict).toEqual({ code: "BALANCED", covered: 300 });
});
