import { test } from "vitest";
import { oneEdit } from "./e01.ts";

test("E1b: one entry edited, one later receipt restores it (300 of 300)", () => oneEdit("E1b", 300));
