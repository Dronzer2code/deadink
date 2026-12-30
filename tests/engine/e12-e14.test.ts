import { expect, test } from "vitest";
import { chooseTen } from "@/engine/audit.ts";
import { changed, integer, random, repeat, TestBook } from "./helpers.ts";

test.each([31, 36, 40, 50, 60])("E12: ten chosen receipts rebuild all %i entries (40 of 40)", async (size) => {
  const r = random(`E12-${size}`);
  await repeat(40, async () => {
    const book = await TestBook.create(size, r);
    expect(chooseTen(size)).toHaveLength(10);
    const { verdict } = await book.audit([], await book.receipts(chooseTen(size)));
    expect(verdict).toMatchObject({ code: "REBUILT", recovered: size, total: size, stillMissing: [] });
    if (verdict?.code === "REBUILT") book.expectGenuine(verdict.findings);
  }, 4);
});

test("E13: receipts issued after an edit still carry the original", async () => {
  const r = random("E13");
  await repeat(100, async () => {
    const book = await TestBook.create(30, r);
    const before = await book.issue(r);
    const target = integer(r, 1, 30);
    const list = book.edited(r, [target]);
    const after = [await book.issue(r), await book.issue(r)];
    const all = [...list, ...book.entries.slice(list.length)];
    for (const payloads of [[before], after, [before, ...after]]) {
      const findings = changed(await book.audit(all, payloads));
      expect(findings.map((f) => f.n)).toEqual([target]);
      book.expectGenuine(findings);
    }
  }, 4);
});

test("E14: the changed entry's own receipt also exposes it", async () => {
  const r = random("E14");
  await repeat(100, async () => {
    const book = await TestBook.create(36, r);
    const target = integer(r, 2, 35);
    for (const list of [book.edited(r, [target]), book.without([target])]) {
      for (const numbers of [[target], [target, 36], [target, target + 1, 36]]) {
        const unique = [...new Set(numbers)];
        const findings = changed(await book.audit(list, await book.receipts(unique)));
        expect(findings.map((f) => [f.n, f.receipts, f.copies])).toEqual([[target, unique.length, 0]]);
        book.expectGenuine(findings);
      }
    }
  }, 4);
});
