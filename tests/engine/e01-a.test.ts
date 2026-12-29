import { test } from "vitest";
import { oneEdit } from "./e01.ts";

test("E1a: one entry edited, one later receipt restores it (300 of 300)", () => oneEdit("E1a", 300));
