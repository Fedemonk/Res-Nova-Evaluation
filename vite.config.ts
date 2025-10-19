import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { fileURLToPath } from "url";

// Risolve correttamente i percorsi anche in ambienti CI (es. Vercel)
const __dirname = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(async () => {
  const plugins = [react()];

  // Carica i plugin Replit solo quando in ambiente Replit
  if (process.env.NODE_ENV !== "production" && process.env.REPL_ID !== undefined) {
    try {
      const { default: runtimeErrorOverlay } = await import("@replit/vite-plugin-runtime-error-modal");
      const { default: cartographer } = await import("@replit/vite-plugin-cartographer");
      const { default: devBanner } = await import("@replit/vite-plugin-dev-banner");
      plugins.push(runtimeErrorOverlay(), cartographer(), devBanner());
    } catch (err) {
      console.warn("Replit plugins non disponibili:", err);
    }
  }

  return {
    plugins,
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "client", "src"),
        "@shared": path.resolve(__dirname, "shared"),
        "@assets": path.resolve(__dirname, "attached_assets"),
      },
    },
    root: path.resolve(__dirname, "client"),
    build: {
      outDir: path.resolve(__dirname, "dist", "public"),
      emptyOutDir: true,
    },
    server: {
      fs: {
        strict: true,
        deny: ["**/.*"],
      },
    },
  };
});
