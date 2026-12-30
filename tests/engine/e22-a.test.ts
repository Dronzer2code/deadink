import { test } from "vitest";
import { rebuildFromCopy } from "./e22.ts";

test("E22: one copy rebuilds an empty book of 1 entry", () => rebuildFromCopy(1, 10));
test("E22: one copy rebuilds an empty book of 36 entries", () => rebuildFromCopy(36, 100));
test("E22: one copy rebuilds an empty book of 400 entries", () => rebuildFromCopy(400, 40));
test("E22: one copy rebuilds an empty book of 10,000 entries", () => rebuildFromCopy(10_000, 5));
