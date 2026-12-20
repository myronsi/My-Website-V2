import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import agentReady from "./scripts/agent-ready.mjs";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    // Prerendered pages, Markdown, JSON-LD, llms.txt, sitemap, MCP files
    agentReady(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
