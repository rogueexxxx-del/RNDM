import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
export default defineConfig({
  ...base,
  outputDir: "test-results-matrix",
  reporter: [["list"]],
  testMatch: [
    "**/accessibility-engine.spec.ts",
    "**/desktop.spec.ts",
    "**/storage.spec.ts",
    "**/shell-hardening.spec.ts",
    "**/project-ui.spec.ts",
    "**/creative.spec.ts",
    "**/creative-shell.spec.ts",
    "**/generation-variation.spec.ts",
    "**/brief-export.spec.ts",
    "**/brief-context.spec.ts",
    "**/generator-versions.spec.ts",
    "**/named-seed.spec.ts",
    "**/color.spec.ts",
    "**/color-shell.spec.ts",
    "**/grid.spec.ts",
    "**/grid-layouts.spec.ts",
  ],
  projects: [
    {
      name: "firefox",
      use: { browserName: "firefox", viewport: { width: 1280, height: 900 } },
    },
    {
      name: "webkit",
      use: { browserName: "webkit", viewport: { width: 1280, height: 900 } },
    },
  ],
});
