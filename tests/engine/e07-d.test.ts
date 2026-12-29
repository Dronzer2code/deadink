import { test } from "vitest";
import { wipe } from "./wipe.ts";

test("E7d: full wipe, 20% of receipts, 75 runs", () => wipe("E7d", 0.2, 75));
