import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { useToast } from "@/hooks/use-toast";
import {
  fetchPublicNotices,
  fetchPublicNotifications,
  flushPendingEmailSync,
  recordLastSyncedAt,
} from "@/lib/public-rest";
import {
  getLastNotificationSyncTime,
  isPushPromptDismissed,
  requestAndRegisterNotifications,
  setLastNotificationSyncTime,
  showLocalOsNotification,
} from "@/lib/push-notifications";

export function CapacitorAppBridge() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const pathnameRef = useRef(location.pathname);
  const routeStackRef = useRef<string[]>([location.pathname + location.search]);
  const isPoppingBackRef = useRef(false);
  const lastExitBackTapRef = useRef(0);
  pathnameRef.current = location.pathname;

  // Maintain deterministic in-app back stack regardless of WebView history edge cases
  useEffect(() => {
    const fullPath = location.pathname + location.search;
    if (isPoppingBackRef.current) {
      isPoppingBackRef.current = false;
      return;
    }
    const stack = routeStackRef.current;
    if (stack[stack.length - 1] !== fullPath) {
      stack.push(fullPath);
      if (stack.length > 30) {
        stack.shift();
      }
    }
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let removeBackListener: (() => Promise<void>) | undefined;
    let removeNotifListener: (() => Promise<void>) | undefined;
    let removeStateListener: (() => Promise<void>) | undefined;
    let themeObserver: MutationObserver | undefined;

    const handleNativeNavigateEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{ url?: string }>).detail;
      if (detail?.url && detail.url.startsWith("/")) {
        navigate(detail.url);
      }
    };
    window.addEventListener("notescsbs:native-navigate", handleNativeNavigateEvent);

    // Consume any cold-start route passed when user tapped a closed-app WorkManager/FCM notification
    try {
      const nativeBridge = (
        window as unknown as {
          NotesCsbsNative?: { consumePendingRoute?: () => string | null };
        }
      ).NotesCsbsNative;
      const pendingRoute = nativeBridge?.consumePendingRoute?.();
      if (pendingRoute && pendingRoute.startsWith("/")) {
        navigate(pendingRoute);
      }
    } catch {
      // Ignore bridge route read errors
    }

    const syncMissedAlerts = async () => {
      try {
        const lastSync = getLastNotificationSyncTime();
        const now = Date.now();
        void flushPendingEmailSync();
        const [notifs] = await Promise.all([
          fetchPublicNotifications(10),
          queryClient.invalidateQueries({ queryKey: ["notices"] }),
          queryClient.invalidateQueries({ queryKey: ["public-notifications"] }),
        ]);

        if (lastSync > 0 && Array.isArray(notifs) && notifs.length > 0) {
          const unseen = notifs
            .filter((n) => new Date(n.created_at).getTime() > lastSync)
            .slice(0, 3);
          for (const item of unseen) {
            await showLocalOsNotification({
              title: item.title,
              body: item.message,
              url: item.target_url || "/",
            });
          }
        }
        setLastNotificationSyncTime(now);
        recordLastSyncedAt(now);
      } catch {
        // Ignore network errors during background resume sync
      }
    };

    const setup = async () => {
      try {
        const [{ App }, { SplashScreen }, { StatusBar, Style }, { LocalNotifications }] =
          await Promise.all([
            import("@capacitor/app"),
            import("@capacitor/splash-screen"),
            import("@capacitor/status-bar"),
            import("@capacitor/local-notifications"),
          ]);

        void SplashScreen.hide().catch(() => undefined);

        const applyStatusBarTheme = () => {
          const isDark = document.documentElement.classList.contains("dark");
          void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => undefined);
          void StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(
            () => undefined
          );
          void StatusBar.setBackgroundColor({ color: isDark ? "#050505" : "#ffffff" }).catch(
            () => undefined
          );
        };

        applyStatusBarTheme();
        themeObserver = new MutationObserver(applyStatusBarTheme);
        themeObserver.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ["class"],
        });

        // Request Android notification permission promptly when app opens if not yet allowed
        const permStatus = await LocalNotifications.checkPermissions();
        if (
          (permStatus.display === "prompt" || permStatus.display === "prompt-with-rationale") &&
          !isPushPromptDismissed()
        ) {
          await requestAndRegisterNotifications();
          window.dispatchEvent(new CustomEvent("notescsbs:notif-perm-changed"));
        }

        // Prime latest notifications & notice board on cold open
        void syncMissedAlerts();
        void fetchPublicNotices().catch(() => undefined);

        const backHandle = await App.addListener("backButton", () => {
          // Level 1: Close any active modal/viewer/dialog or custom overlay first
          const interceptEvent = new CustomEvent("notescsbs:native-back-intercept", {
            cancelable: true,
          });
          if (!window.dispatchEvent(interceptEvent)) {
            return;
          }

          const openDialog = document.querySelector('[role="dialog"][data-state="open"]');
          if (openDialog) {
            document.dispatchEvent(
              new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
            );
            return;
          }

          // Level 2: Pop explicit in-app navigation stack screen-by-screen
          const stack = routeStackRef.current;
          if (stack.length > 1) {
            stack.pop();
            const targetRoute = stack[stack.length - 1] || "/";
            isPoppingBackRef.current = true;
            navigate(targetRoute);
            return;
          }

          // Level 3: Parent fallback when launched directly on a deep-link route (e.g. from notification)
          if (pathnameRef.current !== "/") {
            routeStackRef.current = ["/"];
            isPoppingBackRef.current = true;
            navigate("/");
            return;
          }

          // Level 4: Home '/' double-back guard so accidental back gestures do not exit immediately
          const now = Date.now();
          if (now - lastExitBackTapRef.current < 2000) {
            void App.exitApp();
            return;
          }
          lastExitBackTapRef.current = now;
          toast({
            title: "Press back again to exit",
            description: "Tap Back once more to close NOTESCSBS.",
          });
        });
        removeBackListener = () => backHandle.remove();

        const stateHandle = await App.addListener("appStateChange", ({ isActive }) => {
          if (!isActive) return;
          applyStatusBarTheme();
          window.dispatchEvent(new CustomEvent("notescsbs:notif-perm-changed"));
          void syncMissedAlerts();
        });
        removeStateListener = () => stateHandle.remove();

        const notifHandle = await LocalNotifications.addListener(
          "localNotificationActionPerformed",
          (action) => {
            const url = action.notification?.extra?.url as string | undefined;
            if (url && url.startsWith("/")) {
              navigate(url);
            }
          }
        );
        removeNotifListener = () => notifHandle.remove();
      } catch {
        // Ignore bridge errors in unsupported runtimes
      }
    };

    void setup();

    return () => {
      window.removeEventListener("notescsbs:native-navigate", handleNativeNavigateEvent);
      themeObserver?.disconnect();
      void removeBackListener?.();
      void removeStateListener?.();
      void removeNotifListener?.();
    };
  }, [navigate, queryClient, toast]);

  return null;
}
