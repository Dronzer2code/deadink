import { equalBytes, toBase64, type Bytes } from "./bytes.ts";
import { chainNext, chainStart, coefficientRows, coefficientSeed, fingerprintOf } from "./blend.ts";
import { decodeEntry, encodeEntry, type Entry } from "./entry.ts";
import { addScaled, mul, reduce } from "./gf256.ts";
import { LOCKED_BYTES, lockEntry, nextKey, openEntry } from "./lock.ts";
import { checkReceipt, type Receipt, type RejectReason } from "./receipt.ts";

export type Finding = {
  n: number;
  kind: "edited" | "missing";
  original: Entry;
  current: Entry | null;
  /** Loaded receipts that cover this entry, its own receipt included. */
  witnesses: number;
};

export type NeedMoreReason = "FINGERPRINT_MISMATCH" | "TOO_MANY_CHANGES" | "ENTRIES_UNRESOLVED";

export type Verdict =
  | { code: "BALANCED"; covered: number }
  | { code: "CHANGED"; covered: number; findings: Finding[] }
  | { code: "REBUILT"; covered: number; findings: Finding[]; recovered: number; total: number; stillMissing: number[] }
  | { code: "NEED_MORE_RECEIPTS"; covered: number; findings: Finding[]; reason: NeedMoreReason }
  /** Receipts up to `after` tell one history, those from `before` on another. */
  | { code: "TWO_VERSIONS"; covered: number; after: number; before: number; versions: Version[] }
  | { code: "CONTRADICTION"; receipts: number[] };

/** One entry on which older and newer receipts disagree. Null: not in that history. */
export type Version = { n: number; older: Entry | null; newer: Entry | null };

export type AuditResult = {
  /** Null when no receipt was usable. */
  verdict: Verdict | null;
  accepted: number[];
  rejected: { index: number; reason: RejectReason }[];
};

export type AuditKeys = { bookId: Bytes; officePublic: Bytes; firstKey: Bytes };
export type Progress = (done: number, total: number) => void;
export type Auditor = {
  audit(books: Entry[], payloads: Uint8Array[], onProgress?: Progress): Promise<AuditResult>;
};

/** One blend equation: coefficients of entries 1 to n-1, and what is left over. */
type Equation = { coefficients: Bytes; remainder: Bytes };

const LOCK_BATCH = 50;
/** Trying every split costs two audits per receipt, so large sets skip it. */
const MOST_TO_SPLIT = 30;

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
 * entries are eliminated first, so they do not hide the edits.
 */
function locateEdits(equations: Equation[], missing: number[], newest: number): number[] | NeedMoreReason | null {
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
  for (let n = 1; n < newest; n++) {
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
 * Checks books against receipts. Keeps lock keys and locked entries between
 * calls, so adding one more receipt is quick.
 */
export function createAuditor(keys: AuditKeys): Auditor {
  /** Promises, not values, so that overlapping audits share one derivation. */
  const lockKeys: Promise<Bytes>[] = [];
  const lockedBefore = new Map<number, { entry: Bytes; locked: Bytes }>();
  const checkedBefore = new Map<string, ReturnType<typeof checkReceipt>>();
  const rowsBefore = new Map<number, Promise<Bytes[]>>();
  const seed = coefficientSeed(keys.bookId);

  function check(id: string, payload: Uint8Array) {
    const result = checkedBefore.get(id) ?? checkReceipt(payload, keys.bookId, keys.officePublic);
    checkedBefore.set(id, result);
    return result;
  }

  function rowsFor(n: number) {
    const rows = rowsBefore.get(n) ?? seed.then((value) => coefficientRows(value, n));
    rowsBefore.set(n, rows);
    return rows;
  }

  function lockKeyFor(n: number): Promise<Bytes> {
    while (lockKeys.length < n) {
      const previous = lockKeys.at(-1);
      lockKeys.push(previous ? previous.then(nextKey) : nextKey(keys.firstKey));
    }
    return lockKeys[n - 1];
  }

  async function lockKnown(n: number, entry: Bytes): Promise<Bytes> {
    const before = lockedBefore.get(n);
    if (before && equalBytes(before.entry, entry)) return before.locked;
    const locked = await lockEntry(await lockKeyFor(n), entry);
    lockedBefore.set(n, { entry, locked });
    return locked;
  }

  async function lockAll(entries: (Bytes | null)[], onProgress?: Progress): Promise<(Bytes | null)[]> {
    const out: (Bytes | null)[] = [];
    for (let at = 0; at < entries.length; at += LOCK_BATCH) {
      const batch = entries.slice(at, at + LOCK_BATCH);
      out.push(...(await Promise.all(batch.map((entry, i) => (entry ? lockKnown(at + i + 1, entry) : null)))));
      onProgress?.(out.length, entries.length);
    }
    return out;
  }

  async function writeEquations(receipts: Receipt[], locked: (Bytes | null)[]): Promise<Equation[]> {
    const perReceipt = await Promise.all(
      receipts.map(async ({ entry, blocks }) => {
        const rows = await rowsFor(entry.n);
        return rows.map((coefficients, b): Equation => {
          const remainder = blocks.slice(b * LOCKED_BYTES, (b + 1) * LOCKED_BYTES) as Bytes;
          for (let n = 1; n < entry.n; n++) {
            const value = locked[n - 1];
            if (value) addScaled(remainder, 0, value, 0, LOCKED_BYTES, coefficients[n - 1]);
          }
          return { coefficients, remainder };
        });
      }),
    );
    return perReceipt.flat();
  }

  /** A fingerprint is only checked when every entry it covers is known. */
  async function fingerprintsMatch(receipts: Receipt[], locked: (Bytes | null)[]): Promise<boolean> {
    let head = chainStart();
    let done = 0;
    for (const { entry, fingerprint } of receipts) {
      for (; done < entry.n - 1; done++) {
        const value = locked[done];
        if (!value) return true;
        head = await chainNext(head, value);
      }
      if (!equalBytes(fingerprintOf(head), fingerprint)) return false;
    }
    return true;
  }

  async function decide(books: Entry[], receipts: Receipt[], onProgress?: Progress): Promise<Verdict> {
    const refused: Verdict = { code: "CONTRADICTION", receipts: receipts.map((receipt) => receipt.entry.n) };
    const newest = receipts.at(-1)!.entry.n;

    const inBooks = new Map(books.map((entry) => [entry.n, entry]));
    const known: (Bytes | null)[] = Array.from({ length: newest }, (_, i) => {
      const entry = inBooks.get(i + 1);
      return entry ? encodeEntry(entry) : null;
    });

    const findings = new Map<number, Finding>();
    const report = (n: number, original: Uint8Array) => {
      const current = inBooks.get(n) ?? null;
      const witnesses = receipts.filter((receipt) => receipt.entry.n >= n).length;
      findings.set(n, { n, kind: current ? "edited" : "missing", original: decodeEntry(original), current, witnesses });
    };
    const listed = () => [...findings.values()].sort((a, b) => a.n - b.n);

    // Each receipt vouches for its own entry in plain text.
    const own = new Map<number, Bytes>();
    for (const { entry, entryBytes } of receipts) {
      if (own.has(entry.n)) return refused;
      own.set(entry.n, entryBytes);
      const inBook = known[entry.n - 1];
      if (!inBook || !equalBytes(inBook, entryBytes)) report(entry.n, entryBytes);
      known[entry.n - 1] = entryBytes;
    }

    const locked = await lockAll(known, onProgress);
    const equations = await writeEquations(receipts, locked);
    const missing = locked.flatMap((value, i) => (value ? [] : [i + 1]));

    const open = async ([n, value]: [number, Uint8Array]) => ({ n, value, entry: await openEntry(await lockKeyFor(n), value) });
    type Opened = Awaited<ReturnType<typeof open>>;

    /** Accepts solved values only if every one is a genuine entry that no receipt disputes. */
    const acceptAll = (opened: Opened[]): boolean => {
      for (const { n, value, entry } of opened) {
        if (!entry || decodeEntry(entry).n !== n) return false;
        const vouched = own.get(n);
        if (vouched && !equalBytes(vouched, entry)) return false;
        locked[n - 1] = value as Bytes;
        report(n, entry);
      }
      return true;
    };

    const conclude = async (): Promise<Verdict> => {
      if (!(await fingerprintsMatch(receipts, locked))) return refused;
      const stillMissing = locked.flatMap((value, i) => (value ? [] : [i + 1]));
      if (books.length === 0) {
        const recovered = newest - stillMissing.length;
        return { code: "REBUILT", covered: newest, findings: listed(), recovered, total: newest, stillMissing };
      }
      if (stillMissing.length) {
        return { code: "NEED_MORE_RECEIPTS", covered: newest, findings: listed(), reason: "ENTRIES_UNRESOLVED" };
      }
      return { code: "CHANGED", covered: newest, findings: listed() };
    };

    /**
     * Too many edits to single out: ignore the books and rebuild every entry from
     * the receipts alone. Works only when enough receipts are loaded.
     */
    const solveEverything = async (): Promise<Verdict | null> => {
      const unknown = locked.flatMap((_, i) => (own.has(i + 1) ? [] : [i + 1]));
      if (equations.length <= unknown.length) return null;
      const vouchedOnly = locked.map((value, i) => (own.has(i + 1) ? value : null));
      const { consistent, values } = solve(await writeEquations(receipts, vouchedOnly), unknown);
      if (!consistent) return refused;
      if (values.size < unknown.length) return null;
      const different = [...values].filter(([n, value]) => {
        const before = locked[n - 1];
        return !before || !equalBytes(before, value);
      });
      return acceptAll(await Promise.all(different.map(open))) ? conclude() : refused;
    };

    if (missing.length === 0 && equations.every((equation) => isZero(equation.remainder))) {
      if (!(await fingerprintsMatch(receipts, locked))) {
        return { code: "NEED_MORE_RECEIPTS", covered: newest, findings: listed(), reason: "FINGERPRINT_MISMATCH" };
      }
      return findings.size ? conclude() : { code: "BALANCED", covered: newest };
    }

    if (missing.length) {
      const { consistent, values } = solve(equations, missing);
      if (consistent) {
        const opened = await Promise.all([...values].map(open));
        if (opened.every(({ entry }) => entry)) return acceptAll(opened) ? conclude() : refused;
      }
    }

    const suspects = locateEdits(equations, missing, newest);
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
      const before = locked[n - 1];
      if (before) addScaled(value, 0, before, 0, LOCKED_BYTES, 1);
    }
    return acceptAll(await Promise.all([...values].map(open))) ? conclude() : refused;
  }

  /**
   * Tampered receipt software prints a second history. Each side then makes sense
   * alone. Reported only when exactly one split of the receipts explains everything.
   */
  async function findSplit(books: Entry[], receipts: Receipt[]): Promise<Verdict | null> {
    const alone = async (side: Receipt[]) => {
      const verdict = await decide(books, side);
      return verdict.code === "BALANCED" ? [] : verdict.code === "CHANGED" ? verdict.findings : null;
    };
    const inBooks = new Map(books.map((entry) => [entry.n, entry]));
    const splits: Verdict[] = [];
    for (let cut = 1; cut < receipts.length; cut++) {
      const after = receipts[cut - 1].entry.n;
      const [older, newer] = await Promise.all([alone(receipts.slice(0, cut)), alone(receipts.slice(cut))]);
      if (!older || !newer) continue;
      const told = (findings: Finding[], n: number) => findings.find((f) => f.n === n)?.original ?? inBooks.get(n) ?? null;
      const versions = [...new Set([...older, ...newer].map((f) => f.n))]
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
    async audit(books, payloads, onProgress) {
      const ids = payloads.map(toBase64);
      const checked = await Promise.all(payloads.map((payload, i) => check(ids[i], payload)));
      const seen = new Set<string>();
      const receipts: Receipt[] = [];
      const rejected: AuditResult["rejected"] = [];
      checked.forEach((result, index) => {
        const id = ids[index];
        if (typeof result === "string") rejected.push({ index, reason: result });
        else if (seen.has(id)) rejected.push({ index, reason: "DUPLICATE" });
        else receipts.push(result);
        seen.add(id);
      });
      receipts.sort((a, b) => a.entry.n - b.entry.n);
      let verdict = receipts.length ? await decide(books, receipts, onProgress) : null;
      if (verdict?.code === "CONTRADICTION" && receipts.length <= MOST_TO_SPLIT) {
        verdict = (await findSplit(books, receipts)) ?? verdict;
      }
      return { verdict, accepted: receipts.map((receipt) => receipt.entry.n), rejected };
    },
  };
}

/** Ten evenly spread receipt numbers that rebuild a book of up to 60 entries. */
export function chooseTen(entries: number): number[] {
  const picks = Array.from({ length: 10 }, (_, i) => Math.round(entries - (i * (entries - 1)) / 10));
  return [...new Set(picks)].filter((n) => n >= 1);
}
