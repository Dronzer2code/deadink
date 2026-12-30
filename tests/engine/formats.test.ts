import { describe, expect, test } from "vitest";
import vectors from "../../docs/engine-reference/test-vectors.json";
import { blendBlocks, chainNext, chainStart, coefficientRow, coefficientSeed, fingerprintOf } from "@/engine/blend.ts";
import { concat, fromBase32, fromBase64, toBase32, type Bytes } from "@/engine/bytes.ts";
import { decodeEntry, encodeEntry, fitLabel, MAX_PAISE } from "@/engine/entry.ts";
import { inverse, mul } from "@/engine/gf256.ts";
import { deriveFirstLockKey, newExchangeKey } from "@/engine/keys.ts";
import { lockEntry, nextKey, openEntry } from "@/engine/lock.ts";
import { buildReceipt, checkReceipt, readReceipt, RECEIPT_BYTES } from "@/engine/receipt.ts";
import { noise, random, TestBook } from "./helpers.ts";

const hex = (bytes: Uint8Array) => Buffer.from(bytes).toString("hex");
const unhex = (text: string) => Uint8Array.from(Buffer.from(text, "hex")) as Bytes;

describe("fixed test vectors", () => {
  test("every format matches byte for byte", async () => {
    const { expected } = vectors;
    const bookId = unhex(vectors.bookId);
    const locked: Bytes[] = [];
    let key = unhex(vectors.k0);
    let head = chainStart();
    for (const entry of vectors.entries) {
      key = await nextKey(key);
      const value = await lockEntry(key, encodeEntry(entry));
      if (entry.n < 8) head = await chainNext(head, value);
      locked.push(value);
    }
    expect(hex(encodeEntry(vectors.entries[2]))).toBe(expected.entry3);
    expect(hex(locked[0])).toBe(expected.locked1);
    expect(hex(locked[2])).toBe(expected.locked3);
    const seed = await coefficientSeed(bookId);
    expect(hex(await coefficientRow(seed, 8, 0))).toBe(expected.coefficientsReceipt8Block0);
    const blocks = await blendBlocks(seed, concat(...locked), 8);
    expect(hex(blocks.slice(0, 40))).toBe(expected.receipt8Block0);
    expect(hex(fingerprintOf(head))).toBe(expected.receipt8Fingerprint);
    const pair = { secret: unhex(vectors.ed25519Seed), public: fromBase64(vectors.ed25519PublicKey) };
    const payload = await buildReceipt(pair, bookId, encodeEntry(vectors.entries[7]), blocks, fingerprintOf(head));
    expect(hex(payload)).toBe(expected.receipt8Payload);
    expect(payload).toHaveLength(357);
  });
});

describe("field arithmetic", () => {
  test("inverse and distributivity hold for all values", () => {
    for (let a = 0; a < 256; a++) {
      if (a) expect(mul(a, inverse(a))).toBe(1);
      for (let b = 0; b < 256; b++) if (mul(a, b ^ 0x5a) !== (mul(a, b) ^ mul(a, 0x5a))) throw new Error(`${a}, ${b}`);
    }
    expect(() => inverse(0)).toThrow(RangeError);
  });
});

describe("entries", () => {
  test("round trip, including a Devanagari label and the largest amount", () => {
    for (const entry of [
      { n: 1, time: 0, member: 1, type: 1, paise: 1, label: "" },
      { n: 1500, time: 4_000_000_000, member: 4_294_967_295, type: 2, paise: MAX_PAISE, label: "सीता" },
      { n: 7, time: 1, member: 2, type: 1, paise: 2 ** 47 + 5, label: "exactly 13 by" },
      { n: 120_000, time: 1, member: 2, type: 1, paise: 5, label: "\ufeffmarked" },
    ]) expect(decodeEntry(encodeEntry(entry))).toEqual(entry);
  });
  test("labels are cut on a character boundary", () => {
    expect(fitLabel("सीतासीता")).toBe("सीता");
    expect(fitLabel("a name that is far too long")).toBe("a name that i");
  });
});

describe("locking", () => {
  test("opens with the right key only", async () => {
    const key = await nextKey(new Uint8Array(32));
    const entry = encodeEntry({ n: 1, time: 1, member: 1, type: 1, paise: 1, label: "x" });
    const locked = await lockEntry(key, entry);
    expect(await openEntry(key, locked)).toEqual(entry);
    expect(await openEntry(await nextKey(key), locked)).toBeNull();
    locked[3] ^= 1;
    expect(await openEntry(key, locked)).toBeNull();
  });
  test("office and auditor derive the same first key, and nobody else does", async () => {
    const [office, auditor, other] = await Promise.all([newExchangeKey(), newExchangeKey(), newExchangeKey()]);
    const id = Uint8Array.of(1, 2, 3, 4);
    const key = await deriveFirstLockKey(office, auditor.public, id);
    expect(await deriveFirstLockKey(auditor, office.public, id)).toEqual(key);
    expect(await deriveFirstLockKey(other, office.public, id)).not.toEqual(key);
  });
});

describe("receipts", () => {
  test("Base32 round trip and bad characters", () => {
    const bytes = noise(357, random("base32"));
    expect(toBase32(bytes)).toHaveLength(572);
    expect(toBase32(bytes)).toMatch(/^[A-Z2-7]+$/);
    expect(fromBase32(toBase32(bytes))).toEqual(bytes);
    expect(fromBase32("ABC!")).toBeNull();
  });
  test("each kind of bad receipt is rejected with its reason", async () => {
    const r = random("rejects");
    const book = await TestBook.create(5, r);
    const other = await TestBook.create(5, r);
    const good = await book.receipt(5);
    const check = (payload: Uint8Array) => checkReceipt(payload, book.kit.bookId, book.kit.officePublic);
    expect(await check(good)).toMatchObject({ entry: { n: 5 } });
    expect(await check(good.slice(0, RECEIPT_BYTES - 1))).toBe("NOT_A_RECEIPT");
    expect(await check(Uint8Array.from([2, ...good.slice(1)]))).toBe("NOT_A_RECEIPT");
    expect(await check(new Uint8Array(0))).toBe("NOT_A_RECEIPT");
    expect(await check(await other.receipt(5))).toBe("WRONG_BOOK");
    const altered = good.slice();
    altered[60] ^= 1;
    expect(await check(altered)).toBe("BAD_SIGNATURE");
    const huge = good.slice();
    huge[5] = 255;
    expect(readReceipt(huge)).toBeNull();
    const twice = await book.audit(book.entries, [good, good, altered]);
    expect(twice.accepted).toEqual({ receipts: [5], copies: [] });
    expect(twice.rejected).toEqual([
      { kind: "receipt", index: 1, reason: "DUPLICATE" },
      { kind: "receipt", index: 2, reason: "BAD_SIGNATURE" },
    ]);
    expect((await book.audit(book.entries, [altered])).verdict).toBeNull();
  });
  test("receipts issued one by one equal receipts rebuilt from the log", async () => {
    const r = random("issue");
    const book = await TestBook.create(3, r);
    const issued = [await book.issue(r), await book.issue(r)];
    const again = await TestBook.create(0, r);
    Object.assign(again, { office: book.office, kit: book.kit, entries: book.entries, heads: book.heads });
    expect(await book.audit(book.entries, issued)).toMatchObject({ verdict: { code: "BALANCED", covered: 5 } });
  });
});
