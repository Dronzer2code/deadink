import { expect, test } from "vitest";
import { books, integer, noise, pick, random, repeat } from "./helpers.ts";

test("E5: a garbled receipt with a valid signature, among 3, is never accepted (300 of 300)", async () => {
  const r = random("E5");
  const set = await books(10, 400, r);
  const codes: Record<string, number> = {};
  await repeat(300, async (i) => {
    const book = set[i % set.length];
    const numbers = pick(r, 2, 400, 3);
    const payloads = await book.receipts(numbers);
    const fake = integer(r, 0, 2);
    payloads[fake] = await book.signed(book.entries[numbers[fake] - 1], noise(240, r), noise(16, r));
    const { verdict } = await book.audit(book.entries, payloads);
    codes[verdict!.code] = (codes[verdict!.code] ?? 0) + 1;
    expect(["CONTRADICTION", "NEED_MORE_RECEIPTS"]).toContain(verdict?.code);
    if (verdict?.code === "NEED_MORE_RECEIPTS") expect(verdict.findings).toEqual([]);
  });
  console.info("E5 verdicts", codes);
});
