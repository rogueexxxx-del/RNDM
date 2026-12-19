import { defineConfig } from "vitest/config";
export default defineConfig({
  test: { include: ["tests/offline/*.test.ts"], environment: "node" },
});
