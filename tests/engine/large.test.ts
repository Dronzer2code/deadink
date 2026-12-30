import { expect, test } from "vitest";
import { chainNext } from "@/engine/blend.ts";
import { chainNow, lockNow, nextKeyNow, openNow } from "@/engine/bulk.ts";
import { fromBase64, toBase64 } from "@/engine/bytes.ts";
import { encodeEntry, MAX_ENTRIES } from "@/engine/entry.ts";
import { lockEntry, nextKey, openEntry } from "@/engine/lock.ts";
import { issueReceipt, openBook, recordMany, type OfficeState } from "@/engine/office.ts";
import { changed, draft, integer, noise, pick, random, repeat, TestBook } from "./helpers.ts";

test("the quick lock and Web Crypto give identical bytes (2,000 entries)", async () => {
  const r = random("bulk");
  let key = await nextKey(noise(32, r));
  let head = await nextKey(noise(32, r));
  for (let n = 1; n <= 2000; n++) {
    const entry = encodeEntry({ ...draft(r), n });
    const locked = await lockEntry(key, entry);
    expect(Buffer.compare(lockNow(key, entry), locked)).toBe(0);
    expect(Buffer.compare(openNow(key, locked)!, entry)).toBe(0);
    const bad = locked.slice();
    bad[integer(r, 0, 39)] ^= 1 << integer(r, 0, 7);
    expect([openNow(key, bad), await openEntry(key, bad)]).toEqual([null, null]);
    const [nextHead, next] = await Promise.all([chainNext(head, locked), nextKey(key)]);
    expect(Buffer.compare(chainNow(head, locked), nextHead)).toBe(0);
    expect(Buffer.compare(nextKeyNow(key), next)).toBe(0);
    [head, key] = [nextHead, next];
  }
});

test("recording in bulk leaves the same state as issuing one by one", async () => {
  const r = random("recordMany");
  const { office } = await openBook();
  const drafts = Array.from({ length: 700 }, () => draft(r));
  let slow: OfficeState = office;
  const slowEntries = [];
  for (const one of drafts) {
    const step = await issueReceipt(slow, one);
    slow = step.office;
    slowEntries.push(step.entry);
  }
  const progress: [number, number][] = [];
  const first = await recordMany(office, drafts.slice(0, 300));
  const second = await recordMany(first.office, drafts.slice(300), (...step) => progress.push(step));
  expect(second.office).toEqual(slow);
  expect([...first.entries, ...second.entries]).toEqual(slowEntries);
  expect(progress.at(-1)).toEqual([400, 400]);
  expect(office.locked).toHaveLength(0);
  expect(await recordMany(slow, [])).toEqual({ office: slow, entries: [] });
});

test("a full book refuses more entries", async () => {
  const { office } = await openBook();
  const nearlyFull = { ...office, locked: new Uint8Array((MAX_ENTRIES - 1) * 40) };
  const one = draft(random("full"));
  await expect(recordMany(nearlyFull, [one, one])).rejects.toThrow(RangeError);
  await expect(issueReceipt({ ...office, locked: new Uint8Array(MAX_ENTRIES * 40) }, one)).rejects.toThrow(RangeError);
  expect((await recordMany(nearlyFull, [one])).entries[0].n).toBe(MAX_ENTRIES);
});

test("Base64 survives megabytes", () => {
  const bytes = noise(300_001, random("base64"));
  expect(toBase64(bytes)).toBe(Buffer.from(bytes).toString("base64"));
  expect(Buffer.compare(fromBase64(toBase64(bytes)), bytes)).toBe(0);
});

test.each([[10_000, 40], [100_000, 2]])("one receipt finds one edit among %i entries (%i runs)", async (size, runs) => {
  const r = random(`receipt-${size}`);
  const book = await TestBook.large(size, r);
  await repeat(runs, async (i) => {
    const n = i ? integer(r, size / 2, size) : size;
    const target = integer(r, 1, n - 1);
    const list = i % 2 ? book.without([target]) : book.edited(r, [target]);
    const findings = changed(await book.audit(list, [await book.receipt(n)]));
    expect(findings.map((f) => [f.n, f.receipts, f.copies])).toEqual([[target, 1, 0]]);
    book.expectGenuine(findings);
    expect((await book.audit(book.entries, [await book.receipt(n)])).verdict).toEqual({ code: "BALANCED", covered: n });
  }, 1);
});

test("overlapping audits with different copies, receipts and books do not disturb each other", async () => {
  const r = random("overlap-copies");
  const book = await TestBook.large(3000, r);
  const jobs = Array.from({ length: 24 }, async (_, i) => {
    const count = integer(r, 1000, 2000);
    const targets = pick(r, 1, count, 30);
    const beyond = integer(r, count + 1, 2999);
    const copies = i % 3 ? [await book.copy(count, i % 5)] : [];
    const receipts = i % 3 === 1 ? [] : [await book.receipt(3000)];
    const edits = copies.length ? targets : [];
    if (receipts.length) edits.push(beyond);
    const findings = changed(await book.audit(book.edited(r, edits), receipts, copies));
    expect(findings.map((f) => f.n)).toEqual(edits);
    book.expectGenuine(findings);
  });
  await Promise.all(jobs);
});
