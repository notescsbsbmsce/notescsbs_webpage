import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";

export function CapacitorAppBridge() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let removeBackListener: (() => Promise<void>) | undefined;
    let removeNotifListener: (() => Promise<void>) | undefined;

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

        const isDark = document.documentElement.classList.contains("dark");
        void StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => undefined);
        void StatusBar.setBackgroundColor({ color: isDark ? "#050505" : "#ffffff" }).catch(
          () => undefined
        );

        const backHandle = await App.addListener("backButton", ({ canGoBack }) => {
          if (canGoBack && location.pathname !== "/") {
            navigate(-1);
          } else {
            void App.exitApp();
          }
        });
        removeBackListener = () => backHandle.remove();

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
      void removeBackListener?.();
      void removeNotifListener?.();
    };
  }, [navigate, location.pathname]);

  return null;
}
