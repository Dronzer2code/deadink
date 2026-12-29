import { test } from "vitest";
import { wipe } from "./wipe.ts";

test("E6b: full wipe, 30% of receipts, 50 runs", () => wipe("E6b", 0.3, 50, 0.98));
