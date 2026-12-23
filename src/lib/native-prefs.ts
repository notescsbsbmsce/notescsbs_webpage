/**
 * Dual-layer persistence helper: mirrors key-value preferences to both
 * browser localStorage and Android native SharedPreferences (`NotesCsbsNative`)
 * so user profile, onboarding state, and registered email survive app updates
 * and WebView origin/cache resets.
 */
interface NotesCsbsNativeBridge {
  consumePendingRoute?: () => string | null;
  getPref?: (key: string) => string | null;
  savePref?: (key: string, value: string | null) => void;
  removePref?: (key: string) => void;
  openNotificationSettings?: () => void;
}

function getNativeBridge(): NotesCsbsNativeBridge | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { NotesCsbsNative?: NotesCsbsNativeBridge }).NotesCsbsNative;
}

export function getPersistentItem(key: string): string | null {
  try {
    const localVal = localStorage.getItem(key);
    if (localVal !== null) return localVal;
  } catch {
    // ignore storage errors
  }

  try {
    const nativeVal = getNativeBridge()?.getPref?.(key);
    if (nativeVal !== null && nativeVal !== undefined) {
      try {
        localStorage.setItem(key, nativeVal);
      } catch {
        // ignore storage errors
      }
      return nativeVal;
    }
  } catch {
    // ignore native bridge errors
  }

  return null;
}

export function setPersistentItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore storage errors
  }
  try {
    getNativeBridge()?.savePref?.(key, value);
  } catch {
    // ignore native bridge errors
  }
}

export function removePersistentItem(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
  try {
    getNativeBridge()?.removePref?.(key);
  } catch {
    // ignore native bridge errors
  }
}

export function openNativeNotificationSettings(): boolean {
  try {
    const fn = getNativeBridge()?.openNotificationSettings;
    if (typeof fn === "function") {
      fn();
      return true;
    }
  } catch {
    // ignore bridge errors
  }
  return false;
}
