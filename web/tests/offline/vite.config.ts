import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { offlineShell } from "../../apps/web/offline-shell.ts";
export default defineConfig({
  root: fileURLToPath(new URL("../../apps/web/", import.meta.url)),
  plugins: [
    react(),
    {
      name: "offline-test-registration",
      transform(code, id) {
        if (id.endsWith("/src/main.tsx") && !code.includes("registerOffline"))
          return `${code}\nimport { registerOffline } from './offline'; registerOffline();`;
      },
    },
    offlineShell(),
  ],
  build: { outDir: "dist-offline", emptyOutDir: true },
  preview: { host: "127.0.0.1", port: 4174, strictPort: true },
});
