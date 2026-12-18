import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    host: "0.0.0.0",
    port: 8080,
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "script-defer",
      includeAssets: ["logo-sm.png"],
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
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        // Let runtime NetworkFirst handle navigations so fresh deploys never load stale HTML
        navigateFallback: null,
        globPatterns: ["**/*.{css,html,ico,svg}", "logo-sm.png"],
        globIgnores: ["**/PptxViewer*", "**/newlogo.png"],
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === "navigate",
            handler: "NetworkFirst",
            options: {
              cacheName: "pages-shell",
              networkTimeoutSeconds: 3,
              expiration: {
                maxEntries: 25,
                maxAgeSeconds: 24 * 60 * 60,
              },
            },
          },
          {
            urlPattern: /\/assets\/.*\.(?:js|css)$/i,
            handler: "CacheFirst",
            options: {
              cacheName: "hashed-assets",
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 30 * 24 * 60 * 60,
              },
            },
          },
          {
            urlPattern: /\/api\/catalog/i,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "edge-catalog",
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 12 * 60 * 60,
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts",
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 365 * 24 * 60 * 60,
              },
            },
          },
        ],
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
