import { expect } from "vitest";
import { books, changed, integer, random, repeat } from "./helpers.ts";

/** One entry edited among 400: one later receipt must find and restore it. */
export async function oneEdit(name: string, runs: number) {
  const r = random(name);
  const set = await books(8, 400, r);
  await repeat(runs, async (i) => {
    const book = set[i % set.length];
    const n = integer(r, 2, 400);
    const target = integer(r, 1, n - 1);
    const findings = changed(await book.audit(book.edited(r, [target]), [await book.receipt(n)]));
    expect(findings.map((f) => [f.n, f.kind, f.receipts, f.copies])).toEqual([[target, "edited", 1, 0]]);
    book.expectGenuine(findings);
  });
}
