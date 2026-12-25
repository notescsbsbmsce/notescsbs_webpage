import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.notescsbs",
  appName: "NOTESCSBS",
  webDir: "dist",
  // Production Android app bundles built assets locally inside the APK/AAB
  // (no server.url remote-only wrapper). Authorized academic data loads via HTTPS.
  server: {
    cleartext: false,
    androidScheme: "https",
    // Keep main-frame WebView navigation strictly scoped to our own origin.
    // Third-party embeds load inside sandboxed iframes, and external links open via @capacitor/browser.
    allowNavigation: [
      "notescsbs.vercel.app",
    ],
  },
  android: {
    path: "mobile notes csbs/android",
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: "#000000",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
    },
    LocalNotifications: {
      smallIcon: "ic_stat_notifications",
      iconColor: "#3B82F6",
    },
  },
};

export default config;
