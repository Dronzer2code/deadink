import { expect } from "vitest";
import { books, pick, random, repeat } from "./helpers.ts";

/** Erases a 400-entry book and rebuilds it from a random share of its receipts. */
export async function wipe(name: string, share: number, runs: number, meanAtLeast = 0) {
  const r = random(name);
  const set = await books(10, 400, r);
  const restored: number[] = [];
  await repeat(runs, async (i) => {
    const book = set[i % set.length];
    const { verdict } = await book.audit([], await book.receipts(pick(r, 1, 400, Math.round(400 * share))));
    if (verdict?.code !== "REBUILT") throw new Error(`Got ${verdict?.code}`);
    book.expectGenuine(verdict.findings);
    expect(verdict.findings).toHaveLength(verdict.recovered);
    restored.push(verdict.recovered / 400);
  }, 2);
  const mean = restored.reduce((a, b) => a + b, 0) / runs;
  console.info(`${name}: mean ${(mean * 100).toFixed(1)}%, worst ${(Math.min(...restored) * 100).toFixed(1)}%`);
  expect(mean).toBeGreaterThanOrEqual(meanAtLeast);
}
