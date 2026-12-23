import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "in.tusharjain.notescsbs",
  appName: "NOTESCSBS",
  webDir: "dist",
  server: {
    url: "https://notescsbs.vercel.app",
    cleartext: false,
    errorPath: "offline.html",
    androidScheme: "https",
    allowNavigation: [
      "notescsbs.vercel.app",
      "*.supabase.co",
      "drive.google.com",
      "docs.google.com",
      "view.officeapps.live.com",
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
      launchShowDuration: 1500,
      launchAutoHide: true,
      backgroundColor: "#050505",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
    },
    LocalNotifications: {
      smallIcon: "ic_stat_notifications",
      iconColor: "#2563EB",
    },
  },
};

export default config;
