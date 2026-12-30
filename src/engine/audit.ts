import { chainStart, coefficientRows, coefficientSeed, BLEND_BYTES, FINGERPRINT_BYTES, fingerprintOf } from "./blend.ts";
import { chainNow, createLocker, startTicking, TICK_ENTRIES, type Progress, type Tick } from "./bulk.ts";
import { equalAt, equalBytes, toBase64, type Bytes } from "./bytes.ts";
import { checkCopy, readCopyInfo, type CheckedCopy } from "./copy.ts";
import { decodeEntry, encodeEntry, ENTRY_BYTES, type Entry } from "./entry.ts";
import { addScaled, mul, reduce } from "./gf256.ts";
import { LOCKED_BYTES, sha256 } from "./lock.ts";
import { checkReceipt, readReceipt, type Receipt, type RejectReason } from "./receipt.ts";

export type { Progress } from "./bulk.ts";
export type { RejectReason } from "./receipt.ts";

export type Finding = {
  n: number;
  kind: "edited" | "missing";
  original: Entry;
  current: Entry | null;
  /** Loaded receipts that cover this entry, its own receipt included. */
  receipts: number;
  /** Loaded copies that hold this entry. */
  copies: number;
};

export type NeedMoreReason = "FINGERPRINT_MISMATCH" | "TOO_MANY_CHANGES" | "ENTRIES_UNRESOLVED";

export type Verdict =
  | { code: "BALANCED"; covered: number }
  | { code: "CHANGED"; covered: number; findings: Finding[] }
  | { code: "REBUILT"; covered: number; findings: Finding[]; recovered: number; total: number; stillMissing: number[] }
  | { code: "NEED_MORE_RECEIPTS"; covered: number; findings: Finding[]; reason: NeedMoreReason }
  /** Receipts up to `after` tell one history, those from `before` on another. */
  | { code: "TWO_VERSIONS"; covered: number; after: number; before: number; versions: Version[] }
  | { code: "CONTRADICTION"; receipts: number[]; copies: number[] };

/** One entry on which older and newer receipts disagree. Null: not in that history. */
export type Version = { n: number; older: Entry | null; newer: Entry | null };

/** Receipts and whole-book copies, as they were read. */
export type Evidence = { receipts: Uint8Array[]; copies: Uint8Array[] };

export type AuditResult = {
  /** Null when nothing usable was loaded. */
  verdict: Verdict | null;
  /** Receipts by entry number, copies by the number of entries they hold. */
  accepted: { receipts: number[]; copies: number[] };
  /** `index` counts within the receipts or within the copies. */
  rejected: { kind: "receipt" | "copy"; index: number; reason: RejectReason }[];
};

export type AuditKeys = { bookId: Bytes; officePublic: Bytes; firstKey: Bytes };
export type Auditor = {
  audit(books: Entry[], evidence: Evidence, onProgress?: Progress): Promise<AuditResult>;
};

/** Books, encoded once per audit. `bytes` is packed: entry n is at n - 1 where `has` is 1. */
type Shelf = { entries: Map<number, Entry>; bytes: Bytes; has: Uint8Array };

/** Locked entries 1 to `has.length`, packed. Entry n is known where `has[n - 1]` is 1. */
type Log = { locked: Bytes; has: Uint8Array };

/** What every step of one audit starts from: the longest copy, and Books beyond it. */
type Ground = Log & { remainders: Map<Receipt, Bytes> };

/** One blend equation: coefficients of entries 1 to n-1, and what is left over. */
type Equation = { coefficients: Bytes; remainder: Bytes };

/** Coefficients of a receipt late in a large book take 600 KB, so old ones are let go. */
const MOST_ROW_BYTES = 32e6;
/** Trying every split costs two audits per receipt, so large sets skip it. */
const MOST_TO_SPLIT = 30;

const lockedAt = (n: number) => (n - 1) * LOCKED_BYTES;
const entryAt = (n: number) => (n - 1) * ENTRY_BYTES;
const lockedOf = (log: Log, n: number) => log.locked.subarray(lockedAt(n), lockedAt(n + 1));
/** Entry numbers without a known value. */
function gaps(has: Uint8Array): number[] {
  const out: number[] = [];
  has.forEach((known, i) => known || out.push(i + 1));
  return out;
}

function putOnShelf(books: Entry[], newest: number): Shelf {
  const shelf = { entries: new Map<number, Entry>(), bytes: new Uint8Array(newest * ENTRY_BYTES), has: new Uint8Array(newest) };
  for (const entry of books) {
    shelf.entries.set(entry.n, entry);
    if (!Number.isInteger(entry.n) || entry.n < 1 || entry.n > newest) continue;
    shelf.bytes.set(encodeEntry(entry), entryAt(entry.n));
    shelf.has[entry.n - 1] = 1;
  }
  return shelf;
}

/** What is left of a receipt's blocks once every known entry is taken out. */
function takeOut({ entry, blocks }: Receipt, rows: Uint8Array[], log: Log): Bytes {
  const left = blocks.slice() as Bytes;
  rows.forEach((row, b) => {
    for (let n = 1; n < entry.n; n++) {
      if (log.has[n - 1]) addScaled(left, b * LOCKED_BYTES, log.locked, lockedAt(n), LOCKED_BYTES, row[n - 1]);
    }
  });
  return left;
}

const isZero = (bytes: Uint8Array) => bytes.every((byte) => byte === 0);
const coefficientOf = (equation: Equation, n: number) =>
  n <= equation.coefficients.length ? equation.coefficients[n - 1] : 0;

/** Rows of [chosen coefficients | remainder | optional identity]. */
function buildRows(equations: Equation[], unknowns: number[], track = false): Uint8Array[] {
  const u = unknowns.length;
  return equations.map((equation, i) => {
    const row = new Uint8Array(u + LOCKED_BYTES + (track ? equations.length : 0));
    unknowns.forEach((n, k) => (row[k] = coefficientOf(equation, n)));
    row.set(equation.remainder, u);
    if (track) row[u + LOCKED_BYTES + i] = 1;
    return row;
  });
}

/** Solves for the unknown locked values. Entries without a unique value are left out. */
function solve(equations: Equation[], unknowns: number[]) {
  const u = unknowns.length;
  const rows = buildRows(equations, unknowns);
  const pivots = reduce(rows, u);
  const consistent = rows.slice(pivots.length).every((row) => isZero(row.subarray(u)));
  const isPivot = new Uint8Array(u);
  for (const column of pivots) isPivot[column] = 1;

  const values = new Map<number, Uint8Array>();
  pivots.forEach((column, r) => {
    for (let k = column + 1; k < u; k++) if (!isPivot[k] && rows[r][k] !== 0) return;
    values.set(unknowns[column], rows[r].slice(u));
  });
  return { consistent, values };
}

/**
 * Finds which known entries were edited, without knowing how many there are.
 * This is the Metzner-Kapturowski method (1990): the remainders share one small
 * space, and only an edited entry's coefficient column lies inside it. Missing
 * entries are eliminated first, so they do not hide the edits. Entries up to
 * `held` are vouched for by a copy, so they are not suspects.
 */
function locateEdits(equations: Equation[], missing: number[], held: number, newest: number): number[] | NeedMoreReason | null {
  const u = missing.length;
  const tracked = buildRows(equations, missing, true);
  const spare = tracked.slice(reduce(tracked, u).length).map((row) => row.slice(u));
  // Edits that touch only some bytes leave the other columns empty. Once the rank
  // reaches the number of used columns, further edits would no longer show.
  let usedColumns = 0;
  for (let c = 0; c < LOCKED_BYTES; c++) if (spare.some((row) => row[c] !== 0)) usedColumns++;
  const rank = reduce(spare, LOCKED_BYTES).length;
  if (rank >= Math.min(spare.length - 1, usedColumns)) return "TOO_MANY_CHANGES";

  const tests = spare.slice(rank).map((row) => row.subarray(LOCKED_BYTES));
  const skip = new Set(missing);
  const suspects: number[] = [];
  for (let n = held + 1; n < newest; n++) {
    if (skip.has(n)) continue;
    const column = equations.map((equation) => coefficientOf(equation, n));
    const fits = tests.every((test) => {
      let sum = 0;
      for (let i = 0; i < column.length; i++) sum ^= mul(test[i], column[i]);
      return sum === 0;
    });
    if (fits) suspects.push(n);
  }
  if (suspects.length < rank) return null;
  return suspects.length > rank ? "TOO_MANY_CHANGES" : suspects;
}

/**
 * Checks books against receipts and copies. Keeps lock keys, locked entries and
 * checked copies between calls, so adding one more receipt is quick.
 */
export function createAuditor(keys: AuditKeys): Auditor {
  const locker = createLocker(keys.firstKey);
  /** Promises, not values, so that overlapping audits share the work. */
  const receiptsBefore = new Map<string, ReturnType<typeof checkReceipt>>();
  const copiesBefore = new Map<string, ReturnType<typeof checkCopy>>();
  const rowsBefore = new Map<number, Promise<Bytes[]>>();
  let rowBytes = 0;
  const seed = coefficientSeed(keys.bookId);

  function openReceipt(id: string, payload: Uint8Array) {
    const result = receiptsBefore.get(id) ?? checkReceipt(payload, keys.bookId, keys.officePublic);
    receiptsBefore.set(id, result);
    return result;
  }

  function openCopy(id: string, bytes: Bytes, tick: Tick) {
    let result = copiesBefore.get(id);
    if (!result) {
      result = checkCopy(bytes, keys.bookId, keys.officePublic, locker, tick);
      copiesBefore.set(id, result);
      result.catch(() => copiesBefore.delete(id));
    }
    return result;
  }

  function rowsFor(n: number) {
    let rows = rowsBefore.get(n);
    if (!rows) {
      rows = seed.then((value) => coefficientRows(value, n));
      rowBytes += (n - 1) * (BLEND_BYTES / LOCKED_BYTES);
      if (rowBytes > MOST_ROW_BYTES) {
        rowsBefore.clear();
        rowBytes = (n - 1) * (BLEND_BYTES / LOCKED_BYTES);
      }
      rowsBefore.set(n, rows);
    }
    return rows;
  }

  /** Locks what the receipts need. Entries inside the copy are locked already. */
  async function layGround(shelf: Shelf, copy: CheckedCopy | null, tick: Tick): Promise<Ground> {
    const newest = shelf.has.length;
    const held = copy?.count ?? 0;
    const locked = new Uint8Array(newest * LOCKED_BYTES);
    const has = shelf.has.slice();
    if (copy) locked.set(copy.locked);
    has.fill(1, 0, held);
    for (let n = held + 1; n <= newest; n++) {
      if (has[n - 1]) locked.set(locker.lock(n, shelf.bytes.subarray(entryAt(n), entryAt(n + 1))), lockedAt(n));
      if ((n - held) % TICK_ENTRIES === 0) await tick(TICK_ENTRIES);
    }
    return { locked, has, remainders: new Map() };
  }

  /**
   * One equation per block. `changed` lists the entries whose value differs from
   * the ground, so that trying many splits does not start from nothing each time.
   */
  async function writeEquations(receipts: Receipt[], ground: Ground, log: Log, changed: number[]): Promise<Equation[]> {
    const equations: Equation[] = [];
    for (const receipt of receipts) {
      const rows = await rowsFor(receipt.entry.n);
      const before = ground.remainders.get(receipt) ?? takeOut(receipt, rows, ground);
      ground.remainders.set(receipt, before);
      rows.forEach((coefficients, b) => {
        const remainder = before.slice(b * LOCKED_BYTES, (b + 1) * LOCKED_BYTES);
        for (const n of changed) {
          if (n >= receipt.entry.n) continue;
          for (const { has, locked } of [ground, log]) {
            if (has[n - 1]) addScaled(remainder, 0, locked, lockedAt(n), LOCKED_BYTES, coefficients[n - 1]);
          }
        }
        equations.push({ coefficients, remainder });
      });
    }
    return equations;
  }

  /** Every entry this receipt covers is in the copy, so blocks and fingerprint must agree exactly. */
  async function fitsCopy(receipt: Receipt, copy: CheckedCopy): Promise<boolean> {
    const covered = receipt.entry.n - 1;
    const same = covered
      ? equalAt(copy.fingerprints, (covered - 1) * FINGERPRINT_BYTES, receipt.fingerprint, 0, FINGERPRINT_BYTES)
      : equalBytes(fingerprintOf(chainStart()), receipt.fingerprint);
    if (!same) return false;
    const all = { locked: copy.locked, has: new Uint8Array(covered).fill(1) };
    return isZero(takeOut(receipt, await rowsFor(receipt.entry.n), all));
  }

  /** A fingerprint is only checked when every entry it covers is known. */
  function fingerprintsMatch(receipts: Receipt[], log: Log, copy: CheckedCopy | null): boolean {
    let head = copy?.chainHead ?? chainStart();
    let done = copy?.count ?? 0;
    for (const { entry, fingerprint } of receipts) {
      for (; done < entry.n - 1; done++) {
        if (!log.has[done]) return true;
        head = chainNow(head, lockedOf(log, done + 1));
      }
      if (!equalBytes(fingerprintOf(head), fingerprint)) return false;
    }
    return true;
  }

  /** `receipts` and `copies` are sorted. `ground` is null when there are no receipts. */
  async function decide(shelf: Shelf, receipts: Receipt[], copies: CheckedCopy[], ground: Ground | null): Promise<Verdict> {
    const refused: Verdict = {
      code: "CONTRADICTION",
      receipts: receipts.map((receipt) => receipt.entry.n),
      copies: copies.map((copy) => copy.count),
    };
    const copy = copies.at(-1) ?? null;
    const held = copy?.count ?? 0;
    const newest = Math.max(held, receipts.at(-1)?.entry.n ?? 0);

    // Locked forms are equal exactly when the entries are, so shorter copies must be the start of the longest.
    for (const { locked } of copies) if (!equalAt(locked, 0, copy!.locked, 0, locked.length)) return refused;

    const findings = new Map<number, Finding>();
    const report = (n: number, original: Uint8Array) => {
      const current = shelf.entries.get(n) ?? null;
      findings.set(n, {
        n,
        kind: current ? "edited" : "missing",
        original: decodeEntry(original),
        current,
        receipts: receipts.filter((receipt) => receipt.entry.n >= n).length,
        copies: copies.filter(({ count }) => count >= n).length,
      });
    };
    const listed = () => [...findings.values()].sort((a, b) => a.n - b.n);
    const inBooks = (n: number, from: Uint8Array, at: number) =>
      shelf.has[n - 1] === 1 && equalAt(shelf.bytes, entryAt(n), from, at, ENTRY_BYTES);

    // A copy vouches for every entry it holds.
    for (let n = 1; n <= held; n++) {
      if (!inBooks(n, copy!.entries, entryAt(n))) report(n, copy!.entries.subarray(entryAt(n), entryAt(n + 1)));
    }

    // Each receipt vouches for its own entry in plain text.
    const own = new Map<number, Bytes>();
    for (const { entry, entryBytes } of receipts) {
      if (own.has(entry.n)) return refused;
      own.set(entry.n, entryBytes);
      if (entry.n <= held) {
        if (!equalAt(copy!.entries, entryAt(entry.n), entryBytes, 0, ENTRY_BYTES)) return refused;
      } else if (!inBooks(entry.n, entryBytes, 0)) report(entry.n, entryBytes);
    }
    const vouched = (n: number) => n <= held || own.has(n);

    const conclude = (stillMissing: number[] = []): Verdict => {
      if (shelf.entries.size === 0) {
        const recovered = newest - stillMissing.length;
        return { code: "REBUILT", covered: newest, findings: listed(), recovered, total: newest, stillMissing };
      }
      if (stillMissing.length) {
        return { code: "NEED_MORE_RECEIPTS", covered: newest, findings: listed(), reason: "ENTRIES_UNRESOLVED" };
      }
      return findings.size ? { code: "CHANGED", covered: newest, findings: listed() } : { code: "BALANCED", covered: newest };
    };
    if (!ground) return conclude();

    // Receipts that look no further than the copy are checked against it and are then used up.
    const beyond: Receipt[] = [];
    for (const receipt of receipts) {
      if (receipt.entry.n - 1 > held || !copy) beyond.push(receipt);
      else if (!(await fitsCopy(receipt, copy))) return refused;
    }

    const log: Log = { locked: ground.locked.slice(0, newest * LOCKED_BYTES), has: ground.has.slice(0, newest) };
    const put = (n: number, value: Uint8Array) => {
      log.locked.set(value, lockedAt(n));
      log.has[n - 1] = 1;
    };
    const changed: number[] = [];
    for (const [n, entry] of own) {
      if (n <= held || inBooks(n, entry, 0)) continue;
      put(n, locker.lock(n, entry));
      changed.push(n);
    }
    const equations = await writeEquations(beyond, ground, log, changed);
    const missing = gaps(log.has);

    /** Accepts solved values only if every one is a genuine entry that nothing disputes. */
    type Opened = { n: number; value: Uint8Array; entry: Bytes | null };
    const open = ([n, value]: [number, Uint8Array]): Opened => ({ n, value, entry: locker.open(n, value) });
    const acceptAll = (opened: Opened[]): boolean => {
      for (const { n, value, entry } of opened) {
        if (!entry || decodeEntry(entry).n !== n || n <= held) return false;
        const paper = own.get(n);
        if (paper && !equalBytes(paper, entry)) return false;
        put(n, value);
        report(n, entry);
      }
      return true;
    };
    const finish = () => (fingerprintsMatch(beyond, log, copy) ? conclude(gaps(log.has)) : refused);

    /**
     * Too many edits to single out: ignore the books and rebuild every entry from
     * the receipts and the copy alone. Works only when enough receipts are loaded.
     */
    const solveEverything = async (): Promise<Verdict | null> => {
      const unknown: number[] = [];
      for (let n = held + 1; n <= newest; n++) if (!vouched(n)) unknown.push(n);
      if (equations.length <= unknown.length) return null;
      const vouchedOnly = { locked: log.locked, has: log.has.map((_, i) => (vouched(i + 1) ? 1 : 0)) };
      const { consistent, values } = solve(
        await writeEquations(beyond, { ...vouchedOnly, remainders: new Map() }, vouchedOnly, []),
        unknown,
      );
      if (!consistent) return refused;
      if (values.size < unknown.length) return null;
      const different = [...values].filter(([n, value]) => !log.has[n - 1] || !equalBytes(lockedOf(log, n), value));
      return acceptAll(different.map(open)) ? finish() : refused;
    };

    if (missing.length === 0 && equations.every((equation) => isZero(equation.remainder))) {
      if (fingerprintsMatch(beyond, log, copy)) return conclude();
      return { code: "NEED_MORE_RECEIPTS", covered: newest, findings: listed(), reason: "FINGERPRINT_MISMATCH" };
    }

    if (missing.length) {
      const { consistent, values } = solve(equations, missing);
      if (consistent) {
        const opened = [...values].map(open);
        if (opened.every(({ entry }) => entry)) return acceptAll(opened) ? finish() : refused;
      }
    }

    const suspects = locateEdits(equations, missing, held, newest);
    if (suspects === null) return refused;
    if (typeof suspects === "string") {
      return (
        (await solveEverything()) ?? { code: "NEED_MORE_RECEIPTS", covered: newest, findings: listed(), reason: suspects }
      );
    }
    const { consistent, values } = solve(equations, [...missing, ...suspects]);
    if (!consistent) return refused;
    if (suspects.some((n) => !values.has(n))) {
      return { code: "NEED_MORE_RECEIPTS", covered: newest, findings: listed(), reason: "TOO_MANY_CHANGES" };
    }
    for (const [n, value] of values) {
      if (log.has[n - 1]) addScaled(value, 0, log.locked, lockedAt(n), LOCKED_BYTES, 1);
    }
    return acceptAll([...values].map(open)) ? finish() : refused;
  }

  /**
   * Tampered receipt software prints a second history. Each side then makes sense
   * alone. Reported only when exactly one split of the receipts explains everything.
   */
  async function findSplit(shelf: Shelf, receipts: Receipt[], ground: Ground): Promise<Verdict | null> {
    const alone = async (side: Receipt[]) => {
      const verdict = await decide(shelf, side, [], ground);
      const findings = verdict.code === "BALANCED" ? [] : verdict.code === "CHANGED" ? verdict.findings : null;
      return findings && new Map(findings.map((finding) => [finding.n, finding.original]));
    };
    const splits: Verdict[] = [];
    for (let cut = 1; cut < receipts.length; cut++) {
      const after = receipts[cut - 1].entry.n;
      const older = await alone(receipts.slice(0, cut));
      const newer = older && (await alone(receipts.slice(cut)));
      if (!older || !newer) continue;
      const told = (side: Map<number, Entry>, n: number) => side.get(n) ?? shelf.entries.get(n) ?? null;
      const versions = [...new Set([...older.keys(), ...newer.keys()])]
        .filter((n) => n <= after)
        .sort((a, b) => a - b)
        .map((n): Version => ({ n, older: told(older, n), newer: told(newer, n) }))
        .filter(({ older: a, newer: b }) => !a || !b || !equalBytes(encodeEntry(a), encodeEntry(b)));
      if (versions.length) {
        splits.push({ code: "TWO_VERSIONS", covered: receipts.at(-1)!.entry.n, after, before: receipts[cut].entry.n, versions });
      }
    }
    return splits.length === 1 ? splits[0] : null;
  }

  return {
    async audit(books, evidence, onProgress) {
      const accepted = { receipts: [] as Receipt[], copies: [] as CheckedCopy[] };
      const rejected: AuditResult["rejected"] = [];
      const seen = new Set<string>();
      const sort = <T>(kind: "receipt" | "copy", index: number, id: string, result: T | RejectReason, good: T[]) => {
        if (typeof result === "string") rejected.push({ kind, index, reason: result as RejectReason });
        else if (seen.has(id)) rejected.push({ kind, index, reason: "DUPLICATE" });
        else good.push(result);
        seen.add(id);
      };

      const { receipts, copies } = accepted;
      const counts = evidence.copies.map((bytes) => readCopyInfo(bytes)?.count ?? 0);
      const held = counts.reduce((most, count) => Math.max(most, count), 0);
      const newestReceipt = evidence.receipts.reduce((most, payload) => Math.max(most, readReceipt(payload)?.entry.n ?? 0), 0);
      const work = counts.reduce((sum, count) => sum + count, 0) + Math.max(0, newestReceipt - held);
      const tick = startTicking(work, onProgress);

      const ids = evidence.receipts.map(toBase64);
      const checked = await Promise.all(evidence.receipts.map((payload, i) => openReceipt(ids[i], payload)));
      checked.forEach((result, index) => sort("receipt", index, ids[index], result, receipts));
      const copyIds = new Set<string>();
      for (const [index, payload] of evidence.copies.entries()) {
        const bytes = new Uint8Array(payload); // the caller's array may change while we wait
        const id = toBase64(await sha256(bytes));
        copyIds.add(id);
        sort("copy", index, id, await openCopy(id, bytes, tick), copies);
      }
      // A checked copy of a large book takes 9 MB, so only those in use are kept.
      for (const id of copiesBefore.keys()) if (!copyIds.has(id)) copiesBefore.delete(id);

      receipts.sort((a, b) => a.entry.n - b.entry.n);
      copies.sort((a, b) => a.count - b.count);
      let verdict: Verdict | null = null;
      if (receipts.length || copies.length) {
        const newest = Math.max(copies.at(-1)?.count ?? 0, receipts.at(-1)?.entry.n ?? 0);
        const shelf = putOnShelf(books, newest);
        const ground = receipts.length ? await layGround(shelf, copies.at(-1) ?? null, tick) : null;
        verdict = await decide(shelf, receipts, copies, ground);
        if (verdict.code === "CONTRADICTION" && ground && copies.length === 0 && receipts.length <= MOST_TO_SPLIT) {
          verdict = (await findSplit(shelf, receipts, ground)) ?? verdict;
        }
      }
      if (work) onProgress?.(work, work);
      return {
        verdict,
        accepted: { receipts: receipts.map((receipt) => receipt.entry.n), copies: copies.map((copy) => copy.count) },
        rejected,
      };
    },
  };
}

/** Ten evenly spread receipt numbers that rebuild a book of up to 60 entries. */
export function chooseTen(entries: number): number[] {
  const picks = Array.from({ length: 10 }, (_, i) => Math.round(entries - (i * (entries - 1)) / 10));
  return [...new Set(picks)].filter((n) => n >= 1);
}
