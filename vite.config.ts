import { localMcp } from "./service/local";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";
import pkg from "./package.json";

// https://vitejs.dev/config/
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  server: {
    host: "0.0.0.0",
    port: 8080,
  },
  plugins: [
    react(),
    localMcp(),
    VitePWA({
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.ts",
      registerType: "autoUpdate",
      injectRegister: "script-defer",
      includeAssets: ["logo-sm.png", "logo-sm-dark.png", "logo-mark.png", "logo-mark-dark.png"],
      manifest: {
        name: "Notes CSBS - BMSCE Academic Repository",
        short_name: "Notes CSBS",
        description:
          "Lecture notes, PYQs, and study materials for CSBS students at BMS College of Engineering.",
        theme_color: "#3b82f6",
        background_color: "#050505",
        display: "standalone",
        start_url: "/",
        icons: [
          {
            src: "/logo-sm.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/newlogo.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },
      injectManifest: {
        globPatterns: ["**/*.{css,html,ico,svg}", "logo-sm.png", "logo-sm-dark.png", "logo-mark.png", "logo-mark-dark.png"],
        globIgnores: ["**/PptxViewer*", "**/newlogo.png"],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    target: "es2020",
    minify: "terser",
    cssMinify: true,
    cssCodeSplit: true,
    sourcemap: false,
    chunkSizeWarningLimit: 500,
    rollupOptions: {
      output: {
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router-dom"],
          "vendor-utils": ["@tanstack/react-query", "clsx", "tailwind-merge"],
          "vendor-supabase": ["@supabase/supabase-js"],
        },
      },
    },
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
  },
});
