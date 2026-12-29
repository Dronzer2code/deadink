import { test } from "vitest";
import { wipe } from "./wipe.ts";

test("E7a: full wipe, 20% of receipts, 75 runs", () => wipe("E7a", 0.2, 75));
