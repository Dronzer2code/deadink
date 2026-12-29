import { expect, test } from "vitest";
import { books, changed, pick, random, repeat } from "./helpers.ts";

const deletions = async (name: string, gone: number, held: number, runs: number) => {
  const r = random(name);
  const set = await books(10, 400, r);
  await repeat(runs, async (i) => {
    const book = set[i % set.length];
    const numbers = pick(r, 200, 400, held);
    const targets = pick(r, 1, numbers[0] - 1, gone);
    const findings = changed(await book.audit(book.without(targets), await book.receipts(numbers)));
    expect(findings.map((f) => f.n)).toEqual(targets);
    expect(findings.every((f) => f.kind === "missing" && f.current === null)).toBe(true);
    book.expectGenuine(findings);
  });
};

test("E3: 5 deleted, 1 receipt (150 of 150)", () => deletions("E3", 5, 1, 150));
test("E4: 20 deleted, 4 receipts (150 of 150)", () => deletions("E4", 20, 4, 150));

test("E16: 8 deleted, 1 receipt asks for more and restores nothing wrong", async () => {
  const r = random("E16");
  const set = await books(5, 400, r);
  await repeat(100, async (i) => {
    const book = set[i % set.length];
    const [n] = pick(r, 200, 400, 1);
    const { verdict } = await book.audit(book.without(pick(r, 1, n - 1, 8)), [await book.receipt(n)]);
    expect(verdict?.code).toBe("NEED_MORE_RECEIPTS");
    if (verdict?.code === "NEED_MORE_RECEIPTS") book.expectGenuine(verdict.findings);
  });
});
