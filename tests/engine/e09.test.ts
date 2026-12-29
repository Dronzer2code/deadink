import { expect, test } from "vitest";
import { books, pick, random, repeat } from "./helpers.ts";

test.each([5, 8])("E9: %i edited, 1 receipt asks for more (300 of 300)", async (count) => {
  const r = random(`E9-${count}`);
  const set = await books(10, 400, r);
  await repeat(300, async (i) => {
    const book = set[i % set.length];
    const [n] = pick(r, 200, 400, 1);
    const { verdict } = await book.audit(book.edited(r, pick(r, 1, n - 1, count)), [await book.receipt(n)]);
    expect(verdict).toMatchObject({ code: "NEED_MORE_RECEIPTS", findings: [] });
  });
});
