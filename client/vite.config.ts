import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:4000",
        changeOrigin: true,
      },
      "/p/": {
        target: "http://localhost:4000",
        changeOrigin: true,
        bypass(req) {
          // Only proxy /p/:token to Node when it's a social crawler, otherwise let React Router render!
          const ua = (req.headers["user-agent"] || "").toLowerCase();
          if (
            ua.includes("whatsapp") ||
            ua.includes("facebookexternalhit") ||
            ua.includes("twitterbot") ||
            ua.includes("linkedinbot") ||
            ua.includes("slackbot") ||
            ua.includes("telegrambot")
          ) {
            return undefined;
          }
          return req.url;
        },
      },
    },
  },
});
