import { expect, test } from "vitest";
import { chooseTen } from "@/engine/audit.ts";
import { books, changed, pick, random, repeat, TestBook } from "./helpers.ts";

test("E10: 2 edited and 2 deleted, 2 receipts (200 of 200)", async () => {
  const r = random("E10");
  const set = await books(10, 400, r);
  await repeat(200, async (i) => {
    const book = set[i % set.length];
    const numbers = pick(r, 200, 400, 2);
    const [a, b, c, d] = pick(r, 1, numbers[0] - 1, 4);
    const list = book.edited(r, [a, c]).filter((entry) => entry.n !== b && entry.n !== d);
    const findings = changed(await book.audit(list, await book.receipts(numbers)));
    expect(findings.map((f) => [f.n, f.kind])).toEqual([[a, "edited"], [b, "missing"], [c, "edited"], [d, "missing"]]);
    book.expectGenuine(findings);
  });
});

test("E19: more edits than one block can separate never blames the receipts", async () => {
  const r = random("E19");
  const set = await books(4, 400, r);
  await repeat(40, async (i) => {
    const book = set[i % set.length];
    const numbers = pick(r, 200, 400, 10);
    const { verdict } = await book.audit(book.edited(r, pick(r, 1, 199, 12 + i * 3)), await book.receipts(numbers));
    expect(verdict).toMatchObject({ code: "NEED_MORE_RECEIPTS", findings: [] });
  });
});

test("E20: many edits are all restored when enough receipts are loaded", async () => {
  const r = random("E20");
  await repeat(40, async (i) => {
    const book = await TestBook.create(36, r);
    const targets = pick(r, 1, 36, 10 + (i % 20));
    const findings = changed(await book.audit(book.edited(r, targets), await book.receipts(chooseTen(36))));
    expect(findings.map((f) => f.n)).toEqual(targets);
    book.expectGenuine(findings);
  }, 4);
});
