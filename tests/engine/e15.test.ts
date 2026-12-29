import { expect, test } from "vitest";
import { chooseTen } from "@/engine/audit.ts";
import { random, repeat, TestBook } from "./helpers.ts";

test("E15: the live rebuild grows with each receipt and is never wrong", async () => {
  const r = random("E15");
  await repeat(100, async () => {
    const book = await TestBook.create(36, r);
    const loaded: Uint8Array[] = [];
    let last = 0;
    for (const n of chooseTen(36)) {
      loaded.push(await book.receipt(n));
      const { verdict } = await book.audit([], loaded);
      if (verdict?.code !== "REBUILT") throw new Error(`Got ${verdict?.code} after ${loaded.length}`);
      book.expectGenuine(verdict.findings);
      expect(verdict.recovered).toBeGreaterThanOrEqual(last);
      last = verdict.recovered;
    }
    expect(last).toBe(36);
  }, 4);
});
