import { Capacitor } from "@capacitor/core";

const APP_PREVIEW_KEY = "notescsbs_app_preview";

/**
 * Returns true inside the native Capacitor Android app OR when previewed with ?app=1.
 * Keeps desktop web SEO/Admin/SuperAdmin styling untouched while giving mobile app
 * users the dedicated Study Companion UI & 4-tab navigation flow.
 */
export function isAppCompanionMode(): boolean {
  if (typeof window === "undefined") return false;
  if (Capacitor.isNativePlatform()) return true;
  try {
    const qp = new URLSearchParams(window.location.search).get("app");
    if (qp === "1") {
      sessionStorage.setItem(APP_PREVIEW_KEY, "1");
      return true;
    }
    if (qp === "0") {
      sessionStorage.removeItem(APP_PREVIEW_KEY);
      return false;
    }
    return sessionStorage.getItem(APP_PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}

export function syncAppCompanionRootClass(): boolean {
  const active = isAppCompanionMode();
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("app-companion", active);
  }
  return active;
}

/**
 * Derives a compact 2-3 letter monogram directly from a real subject name/code
 * (e.g., "Computer Networks" -> "CN", "ERP with AI" -> "ERP").
 */
export function getSubjectMonogram(name: string, code?: string): string {
  const cleanName = (name || "").trim();
  const stopWords = new Set(["and", "of", "the", "with", "for", "in", "to", "&", "using", "on"]);
  const words = cleanName
    .split(/[\s\-_/]+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ""))
    .filter((w) => w.length > 0 && !stopWords.has(w.toLowerCase()));

  // Preserve well-known 3-letter acronyms at the start (ERP, DBMS, COA, OOP, DSA)
  if (words.length >= 1 && words[0].length <= 4 && words[0] === words[0].toUpperCase()) {
    return words[0].slice(0, 3);
  }
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return (code || "CS").replace(/[^a-zA-Z]/g, "").slice(0, 2).toUpperCase() || "CS";
}

export function getUserInitials(name?: string): string {
  const clean = (name || "").trim();
  if (!clean) return "CS";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

/**
 * Validates that a navigation target is a safe relative internal path.
 * Blocks protocol-relative URLs (//evil.com), backslash tricks (/\evil.com), and external schemes.
 */
export function isSafeInternalPath(url?: string | null): url is string {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith("/")) return false;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return false;
  return !/[\r\n]/.test(trimmed);
}

/**
 * Single source of truth for displayed app version (injected from package.json).
 */
export function getAppVersion(): string {
  return typeof __APP_VERSION__ === "string" && __APP_VERSION__ ? __APP_VERSION__ : "1.0.0";
}
