import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
import injectJsxMeta from "./babel-plugin-inject-jsx-meta";

export default defineConfig({
  base: './', // Use relative paths for assets (required for nested artifact URLs)
  envPrefix: ["NEXT_PUBLIC_", "VITE_"],
  server: {
    host: true, // Allow all hosts (local Docker, Azure Container Apps, etc.)
    port: 5173,
    strictPort: true,
    hmr: {
      host: process.env.HMR_HOST,                     // Container hostname (e.g., myapp.localhost or Azure FQDN)
      protocol: process.env.HMR_PROTOCOL || "ws",     // ws for local HTTP, wss for Azure HTTPS
      clientPort: Number(process.env.HMR_CLIENT_PORT || 80), // 80 for local Traefik, 443 for Azure
      port: 5173,
    },
    watch: { usePolling: true, interval: 100 },
  },
  plugins: [react({ babel: { plugins: [injectJsxMeta] } }), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "VanillaCalendarPro": "vanilla-calendar-pro",
    },
    dedupe: ["react", "react-dom", "react-router", "react-router-dom"],
  },
  optimizeDeps: {
    // Let Vite pre-bundle React & friends
    include: ["react", "react-dom", "react-router-dom", "vanilla-calendar-pro"],
    exclude: ["VanillaCalendarPro"],
  },
  build: {
    // 🔥 Memory optimizations for 512MB Render.com containers
    chunkSizeWarningLimit: 1000, // Increase limit to reduce warning spam
    rollupOptions: {
      output: {
        // Reduce chunk size to lower memory pressure during bundling
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
        }
      }
    },
    // Disable source maps in production to save memory
    sourcemap: false,
    // Use esbuild minifier (faster and less memory than terser)
    minify: 'esbuild',
  }
});
