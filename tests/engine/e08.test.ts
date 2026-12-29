import { expect, test } from "vitest";
import { books, changed, pick, random, repeat } from "./helpers.ts";

test.each([2, 3])("E8: %i edited, 1 receipt (300 of 300)", async (count) => {
  const r = random(`E8-${count}`);
  const set = await books(10, 400, r);
  await repeat(300, async (i) => {
    const book = set[i % set.length];
    const [n] = pick(r, 200, 400, 1);
    const targets = pick(r, 1, n - 1, count);
    const findings = changed(await book.audit(book.edited(r, targets), [await book.receipt(n)]));
    expect(findings.map((f) => f.n)).toEqual(targets);
    book.expectGenuine(findings);
  });
});
