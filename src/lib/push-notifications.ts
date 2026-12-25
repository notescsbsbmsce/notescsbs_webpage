import { Capacitor } from "@capacitor/core";
import { cleanUiDashes, upsertPublicPushSubscription } from "@/lib/public-rest";
import { isSafeInternalPath } from "@/lib/app-mode";

export type NotificationPermissionState = "unsupported" | "default" | "granted" | "denied";

const DEVICE_ID_KEY = "notescsbs_notif_device_id";
const PROMPT_DISMISSED_KEY = "notescsbs_push_prompt_dismissed";
const PROMPT_LAST_ASKED_KEY = "notescsbs_push_prompt_last_asked";
const PROMPT_SESSION_KEY = "notescsbs_push_prompt_session_dismissed";
const PROMPT_COOLDOWN_MS = 24 * 60 * 60 * 1000; // Re-ask at most once per day if ungranted
const NATIVE_PROMPT_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // Respect user dismissal on Android (7-day cooldown)
const LAST_READ_KEY = "notescsbs_notif_last_read";
const NATIVE_PERM_CACHE_KEY = "notescsbs_native_notif_perm";
const LAST_SYNC_KEY = "notescsbs_notif_last_sync_ms";

export function getNotificationPermissionState(): NotificationPermissionState {
  if (Capacitor.isNativePlatform()) {
    try {
      const cached = localStorage.getItem(NATIVE_PERM_CACHE_KEY);
      if (cached === "granted" || cached === "denied") return cached;
    } catch {
      // ignore storage errors
    }
    return "default";
  }
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export async function refreshNativePermissionState(): Promise<NotificationPermissionState> {
  if (!Capacitor.isNativePlatform()) {
    return getNotificationPermissionState();
  }
  try {
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    const status = await LocalNotifications.checkPermissions();
    const mapped: NotificationPermissionState =
      status.display === "granted"
        ? "granted"
        : status.display === "denied"
          ? "denied"
          : "default";
    try {
      localStorage.setItem(NATIVE_PERM_CACHE_KEY, mapped);
    } catch {
      // ignore
    }
    return mapped;
  } catch {
    return "default";
  }
}

export function detectClientPlatform(): "pwa" | "mobile-app" | "web" {
  if (Capacitor.isNativePlatform()) return "mobile-app";
  if (typeof window === "undefined") return "web";
  const isStandalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (isStandalone) return "pwa";
  const ua = navigator.userAgent || "";
  if (/wv\)|Android.*Version\/[\d.]+/i.test(ua)) return "mobile-app";
  return "web";
}

function getOrCreateDeviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return `${Date.now()}-anon`;
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function getSwRegistrationSafe(timeoutMs = 2000): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    const reg = await Promise.race<ServiceWorkerRegistration | null>([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), timeoutMs)),
    ]);
    return reg;
  } catch {
    return null;
  }
}

/**
 * Prompts the user for Notification permission across Android native app and web/PWA browsers,
 * registers Web Push when VAPID is configured, and stores the opt-in record.
 */
export async function requestAndRegisterNotifications(): Promise<NotificationPermissionState> {
  if (Capacitor.isNativePlatform()) {
    try {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      const res = await LocalNotifications.requestPermissions();
      const mapped: NotificationPermissionState =
        res.display === "granted"
          ? "granted"
          : res.display === "denied"
            ? "denied"
            : "default";
      try {
        localStorage.setItem(NATIVE_PERM_CACHE_KEY, mapped);
      } catch {
        // ignore
      }
      if (mapped === "granted") {
        const deviceId = getOrCreateDeviceId();
        await upsertPublicPushSubscription({
          endpoint: `android-app://${deviceId}`,
          platform: "mobile-app",
          userAgent: navigator.userAgent,
        }).catch(() => undefined);

        await showLocalOsNotification({
          title: "NOTESCSBS Alerts Enabled",
          body: "You will now receive alerts for new notes, lab manuals, PYQs, and notices.",
          url: "/",
        });
      }
      return mapped;
    } catch {
      return "unsupported";
    }
  }

  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }

  let permission: NotificationPermission;
  try {
    permission = await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }

  if (permission !== "granted") {
    return permission;
  }

  const platform = detectClientPlatform();
  const reg = await getSwRegistrationSafe();
  const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

  let subscribedWithPush = false;
  if (reg && "pushManager" in reg && vapidPublicKey) {
    try {
      let subscription = await reg.pushManager.getSubscription();
      if (!subscription) {
        const keyBytes = urlBase64ToUint8Array(vapidPublicKey);
        subscription = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes.buffer as ArrayBuffer,
        });
      }

      const json = subscription.toJSON();
      await upsertPublicPushSubscription({
        endpoint: subscription.endpoint,
        p256dh: json.keys?.p256dh ?? null,
        auth: json.keys?.auth ?? null,
        platform,
        userAgent: navigator.userAgent,
      });
      subscribedWithPush = true;
    } catch {
      // Fall back to opt-in registry below
    }
  }

  if (!subscribedWithPush) {
    const deviceId = getOrCreateDeviceId();
    await upsertPublicPushSubscription({
      endpoint: `browser-opt-in://${platform}/${deviceId}`,
      platform,
      userAgent: navigator.userAgent,
    }).catch(() => undefined);
  }

  await showLocalOsNotification({
    title: "NOTESCSBS Alerts Enabled",
    body: "You will now receive alerts for new notes, lab manuals, PYQs, and notices.",
    url: "/",
  });

  return "granted";
}

/**
 * Displays a native Android notification (via Capacitor) or browser/PWA OS notification when permitted.
 */
export async function showLocalOsNotification(opts: {
  title: string;
  body: string;
  url?: string;
}): Promise<void> {
  const safeTitle = cleanUiDashes(opts.title);
  const safeBody = cleanUiDashes(opts.body);

  if (Capacitor.isNativePlatform()) {
    try {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== "granted") return;

      await LocalNotifications.schedule({
        notifications: [
          {
            id: Math.floor(Date.now() % 2147483000),
            title: safeTitle,
            body: safeBody,
            extra: { url: opts.url || "/" },
            smallIcon: "ic_stat_notifications",
          },
        ],
      });
    } catch {
      // ignore native schedule errors
    }
    return;
  }

  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  const reg = await getSwRegistrationSafe(800);
  if (reg) {
    try {
      await reg.showNotification(safeTitle, {
        body: safeBody,
        icon: "/logo-sm.png",
        badge: "/logo-sm.png",
        data: { url: opts.url || "/" },
      });
      return;
    } catch {
      // Fall back to window.Notification
    }
  }

  try {
    const n = new Notification(safeTitle, {
      body: safeBody,
      icon: "/logo-sm.png",
    });
    n.onclick = () => {
      window.focus();
      if (isSafeInternalPath(opts.url)) {
        window.location.href = opts.url;
      }
      n.close();
    };
  } catch {
    // Some embedded WebViews disallow window.Notification constructor
  }
}

export function getLastReadNotificationTime(): number {
  try {
    const raw = localStorage.getItem(LAST_READ_KEY);
    return raw ? parseInt(raw, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

export function markAllNotificationsRead(timestamp = Date.now()): void {
  try {
    localStorage.setItem(LAST_READ_KEY, String(timestamp));
    window.dispatchEvent(new CustomEvent("notescsbs:notif-read-changed"));
  } catch {
    // ignore storage error
  }
}

export function isPushPromptDismissed(): boolean {
  try {
    // Clear legacy permanent suppression so ungranted users are asked again if not allowed
    localStorage.removeItem(PROMPT_DISMISSED_KEY);
    if (sessionStorage.getItem(PROMPT_SESSION_KEY) === "true") {
      return true;
    }
    const rawLastAsked = localStorage.getItem(PROMPT_LAST_ASKED_KEY);
    if (!rawLastAsked) return false;
    const elapsed = Date.now() - parseInt(rawLastAsked, 10);
    const cooldown = Capacitor.isNativePlatform() ? NATIVE_PROMPT_COOLDOWN_MS : PROMPT_COOLDOWN_MS;
    return Number.isFinite(elapsed) && elapsed < cooldown;
  } catch {
    return false;
  }
}

export function dismissPushPrompt(): void {
  try {
    localStorage.removeItem(PROMPT_DISMISSED_KEY);
    sessionStorage.setItem(PROMPT_SESSION_KEY, "true");
    localStorage.setItem(PROMPT_LAST_ASKED_KEY, String(Date.now()));
  } catch {
    // ignore storage error
  }
}

export function getLastNotificationSyncTime(): number {
  try {
    const raw = localStorage.getItem(LAST_SYNC_KEY);
    return raw ? parseInt(raw, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

export const NOTIFICATION_ACTION_PROMPT_EVENT = "notescsbs:request-notif-after-action";
export type NotificationActionReason = "download" | "resource";

/**
 * Checks real runtime notification permission after a download or resource open.
 * If the user has not allowed notifications yet, dispatches an immediate prompt event.
 */
export async function triggerNotificationPromptOnAction(
  reason: NotificationActionReason
): Promise<void> {
  const perm = await refreshNativePermissionState();
  if (perm === "granted" || perm === "unsupported") return;
  try {
    window.dispatchEvent(
      new CustomEvent(NOTIFICATION_ACTION_PROMPT_EVENT, { detail: { reason } })
    );
  } catch {
    // ignore event errors
  }
}

export function setLastNotificationSyncTime(timestamp = Date.now()): void {
  try {
    localStorage.setItem(LAST_SYNC_KEY, String(timestamp));
  } catch {
    // ignore storage error
  }
}
