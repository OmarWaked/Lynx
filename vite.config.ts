import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { notices } from "./scripts/notices.ts";

const { LYNX_DEV_CERT: cert, LYNX_DEV_KEY: key, LYNX_DEV_HOST: host } = process.env;
if (Boolean(cert) !== Boolean(key) || (host && !cert))
  throw new Error("LAN access requires LYNX_DEV_CERT and LYNX_DEV_KEY.");
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    {
      name: "runtime-notices",
      async generateBundle() {
        this.emitFile({ type: "asset", fileName: "LICENSES.txt", source: await notices() });
      },
    },
  ],
  server: {
    host: host ?? "127.0.0.1",
    port: 5173,
    strictPort: true,
    cors: false,
    https: cert && key ? { cert: readFileSync(cert), key: readFileSync(key) } : undefined,
    proxy: { "/api": { target: "http://127.0.0.1:8787", changeOrigin: false } },
  },
  build: {
    target: ["es2022", "safari16"],
    ...(mode === "portable" && {
      outDir: "dist/demo",
      chunkSizeWarningLimit: 650,
      assetsInlineLimit: 1000000,
      rolldownOptions: { output: { codeSplitting: false } },
    }),
  },
}));
