import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { fetchPublicNotices, fetchPublicNotifications } from "@/lib/public-rest";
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
  const pathnameRef = useRef(location.pathname);
  pathnameRef.current = location.pathname;

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let removeBackListener: (() => Promise<void>) | undefined;
    let removeNotifListener: (() => Promise<void>) | undefined;
    let removeStateListener: (() => Promise<void>) | undefined;
    let themeObserver: MutationObserver | undefined;

    const syncMissedAlerts = async () => {
      try {
        const lastSync = getLastNotificationSyncTime();
        const now = Date.now();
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

        const backHandle = await App.addListener("backButton", ({ canGoBack }) => {
          if (canGoBack && pathnameRef.current !== "/") {
            navigate(-1);
          } else {
            void App.exitApp();
          }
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
      themeObserver?.disconnect();
      void removeBackListener?.();
      void removeStateListener?.();
      void removeNotifListener?.();
    };
  }, [navigate, queryClient]);

  return null;
}
