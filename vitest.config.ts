import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["tests/engine/**/*.test.ts", "tests/transfer/**/*.test.ts"], testTimeout: 120_000, maxWorkers: 6, silent: false },
});
