import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  server: {
    port: 5173,
    host: true,
    // Proxying keeps the browser on a single origin in dev: no CORS preflight,
    // and the httpOnly session cookie is a plain host-only cookie. This also
    // mirrors the intended production topology (one origin behind a reverse proxy).
    proxy: {
      "/api": {
        target: process.env.VITE_API_PROXY_TARGET ?? "http://localhost:3000",
        changeOrigin: false,
      },
    },
  },
});
