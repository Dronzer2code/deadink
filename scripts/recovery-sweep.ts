/**
 * Wipes made-up 400-entry books and rebuilds them with the shipped engine, for
 * different shares of receipts. Writes the data behind the landing page chart.
 *
 *   node scripts/recovery-sweep.ts            runs every share, in parallel
 *   node scripts/recovery-sweep.ts 30 100     one share, 100 runs (used internally)
 */
import { execFile } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { createAuditor } from "../src/engine/audit.ts";
import { firstLockKey, issueReceipt, openBook } from "../src/engine/office.ts";

const ENTRIES = 400;
const BOOKS = 5;
const RUNS_PER_JOB = 100;
const WORKERS = 8;
/** 30% is the figure quoted in public, so it gets the largest sample. */
const PLAN = [
  { share: 0, runs: 100 }, { share: 10, runs: 300 }, { share: 20, runs: 1000 }, { share: 30, runs: 3000 },
  { share: 40, runs: 300 }, { share: 50, runs: 300 }, { share: 60, runs: 300 },
];

async function makeBook() {
  let { office, kit } = await openBook();
  const receipts: Uint8Array[] = [];
  for (let i = 0; i < ENTRIES; i++) {
    const draft = { time: 1_798_000_000 + i, member: 1 + i, type: 1, paise: 100 * (1 + Math.floor(Math.random() * 10_000)), label: "" };
    const step = await issueReceipt(office, draft);
    office = step.office;
    receipts.push(step.payload);
  }
  return { receipts, auditor: createAuditor({ ...kit, firstKey: await firstLockKey(kit) }) };
}

async function measure(share: number, runs: number) {
  const restored: number[] = [];
  const books = await Promise.all(Array.from({ length: BOOKS }, makeBook));
  for (let run = 0; run < runs; run++) {
    const { receipts, auditor } = books[run % BOOKS];
    const chosen = receipts.map((payload) => ({ payload, order: Math.random() }))
      .sort((a, b) => a.order - b.order).slice(0, (ENTRIES * share) / 100).map(({ payload }) => payload);
    const { verdict } = await auditor.audit([], { receipts: chosen, copies: [] });
    if (verdict && verdict.code !== "REBUILT") throw new Error(`Unexpected verdict ${verdict.code}`);
    restored.push(verdict ? (100 * verdict.recovered) / ENTRIES : 0);
  }
  return restored;
}

const [share, runs] = process.argv.slice(2).map(Number);
if (share !== undefined && !Number.isNaN(share)) {
  console.log(JSON.stringify(await measure(share, runs || RUNS_PER_JOB)));
} else {
  const self = fileURLToPath(import.meta.url);
  const run = promisify(execFile);
  const results = new Map<number, number[]>(PLAN.map(({ share }) => [share, []]));
  const jobs = PLAN.flatMap(({ share, runs }) => Array.from({ length: runs / RUNS_PER_JOB }, () => share));
  await Promise.all(
    Array.from({ length: WORKERS }, async () => {
      for (let job = jobs.pop(); job !== undefined; job = jobs.pop()) {
        const { stdout } = await run(process.execPath, [self, String(job), String(RUNS_PER_JOB)]);
        results.get(job)!.push(...(JSON.parse(stdout) as number[]));
      }
    }),
  );
  const round = (value: number) => Math.round(value * 10) / 10;
  const points = PLAN.map(({ share }) => {
    const all = results.get(share)!;
    return { share, runs: all.length, mean: round(all.reduce((a, b) => a + b, 0) / all.length), worst: round(Math.min(...all)) };
  });
  const data = { note: "Simulated, made-up records. Written by scripts/recovery-sweep.ts.", entries: ENTRIES, points };
  writeFileSync(new URL("../src/data/recovery.json", import.meta.url), `${JSON.stringify(data, null, 2)}\n`);
  console.table(points);
}
