import { blendBlocks, coefficientSeed, fingerprintOf, chainNext, chainStart } from "@/engine/blend.ts";
import { createAuditor, type AuditResult, type Auditor, type Finding } from "@/engine/audit.ts";
import { encodeEntry, type Entry } from "@/engine/entry.ts";
import { firstLockKey, issueReceipt, openBook, type AuditorKit, type OfficeState } from "@/engine/office.ts";
import { lockEntry, nextKey } from "@/engine/lock.ts";
import { buildReceipt } from "@/engine/receipt.ts";
import type { Bytes } from "@/engine/bytes.ts";
import { expect } from "vitest";

export type Random = () => number;

/** Repeatable randomness. Set DEADINK_SEED to replay a failure. */
export function random(name: string): Random {
  const seed = Number(process.env.DEADINK_SEED ?? Date.now() % 1e9);
  console.info(`${name}: DEADINK_SEED=${seed}`);
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

export const integer = (r: Random, low: number, high: number) => low + Math.floor(r() * (high - low + 1));

export function pick(r: Random, low: number, high: number, count: number): number[] {
  const pool = Array.from({ length: high - low + 1 }, (_, i) => low + i);
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(r() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count).sort((a, b) => a - b);
}

const LABELS = ["Asha", "Ravi", "Meena", "सीता", "Imran", ""];
export const draft = (r: Random): Omit<Entry, "n"> => ({
  time: 1_798_000_000 + integer(r, 0, 1e7),
  member: integer(r, 1, 9999),
  type: 1,
  paise: integer(r, 1, 10_000) * 100,
  label: LABELS[integer(r, 0, LABELS.length - 1)],
});

/** A book that can issue any of its receipts on demand. */
export class TestBook {
  entries: Entry[] = [];
  lockKeys: Bytes[] = [];
  heads: Bytes[] = [chainStart()];
  office!: OfficeState;
  kit!: AuditorKit;
  auditor!: Auditor;
  private seed!: Bytes;
  private issued = new Map<number, Bytes>();

  static async create(size: number, r: Random): Promise<TestBook> {
    const book = new TestBook();
    ({ office: book.office, kit: book.kit } = await openBook());
    book.seed = await coefficientSeed(book.kit.bookId);
    book.auditor = createAuditor({ ...book.kit, firstKey: await firstLockKey(book.kit) });
    // Appends directly: building every receipt of a large book is not needed here.
    for (let n = 1; n <= size; n++) {
      const entry = { ...draft(r), n };
      const locked = await lockEntry(book.office.lockKey, encodeEntry(entry));
      book.entries.push(entry);
      book.lockKeys.push(book.office.lockKey);
      book.heads.push(await chainNext(book.heads[n - 1], locked));
      book.office = {
        ...book.office,
        lockKey: await nextKey(book.office.lockKey),
        chainHead: book.heads[n],
        locked: [...book.office.locked, locked],
      };
    }
    return book;
  }

  async issue(r: Random): Promise<Bytes> {
    const { office, entry, payload } = await issueReceipt(this.office, draft(r));
    this.lockKeys.push(this.office.lockKey);
    this.office = office;
    this.entries.push(entry);
    this.heads.push(office.chainHead);
    this.issued.set(entry.n, payload);
    return payload;
  }

  async receipt(n: number): Promise<Bytes> {
    const cached = this.issued.get(n);
    if (cached) return cached;
    const blocks = await blendBlocks(this.seed, this.office.locked, n);
    const payload = await this.signed(this.entries[n - 1], blocks, fingerprintOf(this.heads[n - 1]));
    this.issued.set(n, payload);
    return payload;
  }

  receipts = (numbers: number[]) => Promise.all(numbers.map((n) => this.receipt(n)));

  /** Any content under the office's real signature. */
  signed = (entry: Entry, blocks: Uint8Array, fingerprint: Uint8Array) =>
    buildReceipt(this.office.signingKey, this.kit.bookId, encodeEntry(entry), blocks, fingerprint);

  audit = (books: Entry[], payloads: Uint8Array[]): Promise<AuditResult> => this.auditor.audit(books, payloads);

  edited(r: Random, numbers: number[]): Entry[] {
    const change = new Set(numbers);
    return this.entries.map((entry) => (change.has(entry.n) ? { ...entry, paise: entry.paise + integer(r, 1, 5000) * 100 } : entry));
  }

  without(numbers: number[]): Entry[] {
    const gone = new Set(numbers);
    return this.entries.filter((entry) => !gone.has(entry.n));
  }

  /** Restored values must be exact. One wrong value is a release blocker. */
  expectGenuine(findings: Finding[]) {
    for (const finding of findings) expect(finding.original).toEqual(this.entries[finding.n - 1]);
  }
}

export const books = (count: number, size: number, r: Random) =>
  Promise.all(Array.from({ length: count }, () => TestBook.create(size, r)));

export const noise = (length: number, r: Random) => Uint8Array.from({ length }, () => integer(r, 0, 255));

/** Runs jobs a few at a time so one file does not flood the crypto thread pool. */
export async function repeat(count: number, job: (index: number) => Promise<void>, width = 8) {
  let next = 0;
  await Promise.all(
    Array.from({ length: width }, async () => {
      while (next < count) await job(next++);
    }),
  );
}

export function changed(result: AuditResult): Finding[] {
  expect(result.verdict?.code).toBe("CHANGED");
  return result.verdict?.code === "CHANGED" ? result.verdict.findings : [];
}
