import { test } from "vitest";
import { wipe } from "./wipe.ts";

test("E7b: full wipe, 20% of receipts, 75 runs", () => wipe("E7b", 0.2, 75));
