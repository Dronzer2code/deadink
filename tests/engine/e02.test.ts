import { expect, test } from "vitest";
import { books, integer, random, repeat } from "./helpers.ts";

test("E2: untouched books give no false alarm (600 of 600)", async () => {
  const r = random("E2");
  const set = await books(12, 400, r);
  await repeat(600, async (i) => {
    const book = set[i % set.length];
    const n = integer(r, 1, 400);
    const { verdict } = await book.audit(book.entries, [await book.receipt(n)]);
    expect(verdict).toEqual({ code: "BALANCED", covered: n });
  });
});
