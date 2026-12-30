import { expect, test } from "vitest";
import { coefficientRows, coefficientSeed } from "@/engine/blend.ts";
import { encodeEntry, type Entry } from "@/engine/entry.ts";
import { mul } from "@/engine/gf256.ts";
import { lockEntry } from "@/engine/lock.ts";
import { integer, random, TestBook } from "./helpers.ts";

/**
 * A crooked office that knows which single receipt will be audited picks a set
 * of edits whose effects cancel in all six blocks. The fingerprint must catch it.
 */
async function cancellingEdits(book: TestBook, auditedReceipt: number, r: () => number): Promise<Entry[]> {
  const count = auditedReceipt - 1;
  const altered = book.entries.slice(0, count).map((entry) => ({ ...entry, paise: entry.paise ^ integer(r, 1, 0xffff) }));
  const locked = await Promise.all(altered.map((entry, i) => lockEntry(book.lockKeys[i], encodeEntry(entry))));
  const rows = await coefficientRows(await coefficientSeed(book.kit.bookId), auditedReceipt);
  const bytes = [17, 18, 32, 33, 34, 35, 36, 37, 38, 39]; // low amount bytes and the tag
  const words = Math.ceil(count / 32);
  const matrix = Array.from({ length: rows.length * bytes.length * 8 }, () => new Uint32Array(words));
  rows.forEach((row, b) =>
    bytes.forEach((byte, k) => {
      for (let j = 0; j < count; j++) {
        const value = mul(row[j], locked[j][byte] ^ book.office.locked[j * 40 + byte]);
        for (let bit = 0; bit < 8; bit++) {
          if ((value >> bit) & 1) matrix[(b * bytes.length + k) * 8 + bit][j >> 5] |= 1 << (j & 31);
        }
      }
    }),
  );
  const has = (row: Uint32Array, j: number) => (row[j >> 5] >>> (j & 31)) & 1;
  const pivots: number[] = [];
  for (let j = 0; j < count && pivots.length < matrix.length; j++) {
    const top = pivots.length;
    const found = matrix.findIndex((row, i) => i >= top && has(row, j));
    if (found < 0) continue;
    [matrix[top], matrix[found]] = [matrix[found], matrix[top]];
    matrix.forEach((row, i) => {
      if (i !== top && has(row, j)) for (let w = 0; w < words; w++) row[w] ^= matrix[top][w];
    });
    pivots.push(j);
  }
  const free = Array.from({ length: count }, (_, j) => j).find((j) => !pivots.includes(j))!;
  const chosen = new Set([free, ...pivots.filter((_, i) => has(matrix[i], free))]);
  return book.entries.map((entry, j) => (chosen.has(j) ? altered[j] : entry));
}

test("E11: hundreds of cancelling edits are never reported as balanced", async () => {
  const r = random("E11");
  for (let run = 0; run < 5; run++) {
    const book = await TestBook.create(600, r);
    const list = await cancellingEdits(book, 600, r);
    expect(list.filter((entry, i) => entry !== book.entries[i]).length).toBeGreaterThan(100);
    const { verdict } = await book.audit(list, [await book.receipt(600)]);
    // The exact reason proves that the blocks alone were fooled.
    expect(verdict).toMatchObject({ code: "NEED_MORE_RECEIPTS", reason: "FINGERPRINT_MISMATCH" });
  }
});
