import { expect } from "vitest";
import { random, TestBook } from "./helpers.ts";

/** Empty books and one copy: everything must come back, exactly. */
export async function rebuildFromCopy(size: number, runs: number) {
  const r = random(`E22-${size}`);
  for (let run = 0; run < runs; run++) {
    const book = await TestBook.large(size, r);
    const copy = await book.copy();
    expect(copy).toHaveLength(113 + 40 * size);
    const progress: number[] = [];
    const { verdict, accepted, rejected } = await book.auditor.audit([], { receipts: [], copies: [copy] }, (done, total) => {
      expect(total).toBe(size);
      progress.push(done);
    });
    expect(accepted).toEqual({ receipts: [], copies: [size] });
    expect(rejected).toEqual([]);
    expect(verdict).toMatchObject({ code: "REBUILT", covered: size, recovered: size, total: size, stillMissing: [] });
    if (verdict?.code !== "REBUILT") return;
    expect(verdict.findings.length).toBe(size);
    expect(verdict.findings.every((f, i) => f.n === i + 1 && f.kind === "missing" && f.receipts === 0 && f.copies === 1)).toBe(true);
    book.expectGenuine(verdict.findings);
    expect(progress.at(-1)).toBe(size);
    expect(progress.every((done, i) => i === 0 || done >= progress[i - 1])).toBe(true);
    // Untouched books are balanced, also when the checked copy is used a second time.
    for (const _ of [1, 2]) {
      expect((await book.audit(book.entries, [], [copy])).verdict).toEqual({ code: "BALANCED", covered: size });
    }
  }
}
