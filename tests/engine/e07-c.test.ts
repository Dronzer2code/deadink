import { test } from "vitest";
import { wipe } from "./wipe.ts";

test("E7c: full wipe, 20% of receipts, 75 runs", () => wipe("E7c", 0.2, 75));
