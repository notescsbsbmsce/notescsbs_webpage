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
      includeAssets: [
        "apple-touch-icon.png",
        "icon-192.png",
        "icon-512.png",
        "logo-sm.png",
        "logo-sm-dark.png",
        "logo-mark.png",
        "logo-mark-dark.png",
      ],
      manifest: {
        name: "Notes CSBS: Notes, PYQ & Lab",
        short_name: "Notes CSBS",
        description:
          "CSBS lecture notes, PYQs, lab manuals, syllabus, planner, and notices. Zero login required.",
        id: "/?app=1",
        start_url: "/?app=1&source=pwa",
        scope: "/",
        theme_color: "#F7F8FA",
        background_color: "#F7F8FA",
        display: "standalone",
        display_override: ["standalone", "minimal-ui"],
        orientation: "any",
        categories: ["education", "books", "productivity"],
        icons: [
          {
            src: "/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "maskable",
          },
          {
            src: "/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
        shortcuts: [
          {
            name: "Subjects",
            short_name: "Subjects",
            url: "/courses?app=1",
            icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
          },
          {
            name: "Planner",
            short_name: "Planner",
            url: "/planner?app=1",
            icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
          },
          {
            name: "Saved Library",
            short_name: "Saved",
            url: "/saved?app=1",
            icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
          },
          {
            name: "Notices",
            short_name: "Notices",
            url: "/notices?app=1",
            icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
          },
        ],
      },
      injectManifest: {
        globPatterns: [
          "**/*.{css,html,ico,svg}",
          "apple-touch-icon.png",
          "icon-192.png",
          "icon-512.png",
          "logo-sm.png",
          "logo-sm-dark.png",
          "logo-mark.png",
          "logo-mark-dark.png",
        ],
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
