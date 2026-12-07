import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist",
    chunkSizeWarningLimit: 800,
  },
  server: {
    allowedHosts: ["localhost", ".ngrok-free.dev"],
  },
});
