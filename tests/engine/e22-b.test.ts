import { test } from "vitest";
import { rebuildFromCopy } from "./e22.ts";

test("E22: one copy rebuilds an empty book of 100,000 entries", () => rebuildFromCopy(100_000, 1));
