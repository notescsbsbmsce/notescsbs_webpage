import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Bell, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  dismissPushPrompt,
  isPushPromptDismissed,
  refreshNativePermissionState,
  requestAndRegisterNotifications,
} from "@/lib/push-notifications";

export function NotificationPermissionPrompt() {
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  const isPortalOrAuth =
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/super-admin") ||
    location.pathname.startsWith("/auth");

  useEffect(() => {
    if (isPortalOrAuth) return;
    if (isPushPromptDismissed()) return;

    let timer: number | undefined;
    void refreshNativePermissionState().then((perm) => {
      if (perm !== "default") return;
      timer = window.setTimeout(() => {
        setVisible(true);
      }, 4500);
    });

    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [isPortalOrAuth]);

  const handleAllow = async () => {
    setLoading(true);
    try {
      await requestAndRegisterNotifications();
    } finally {
      setLoading(false);
      dismissPushPrompt();
      setVisible(false);
    }
  };

  const handleDismiss = () => {
    dismissPushPrompt();
    setVisible(false);
  };

  if (!visible || isPortalOrAuth) return null;

  return (
    <div className="fixed bottom-24 left-4 md:bottom-6 md:left-6 z-[95] max-w-sm w-[calc(100vw-32px)] animate-in slide-in-from-bottom-5 fade-in duration-500">
      <div className="rounded-2xl border border-border bg-background/95 backdrop-blur-xl p-4 shadow-2xl flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
          <Bell className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-bold text-foreground leading-tight">
              Allow Resource &amp; Notice Alerts?
            </h3>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss notification prompt"
              className="text-muted-foreground hover:text-foreground p-1 -m-1 rounded-lg min-h-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
            Get notified automatically in your browser &amp; app when teachers upload new notes, PYQs, or circulars.
          </p>
          <div className="flex items-center gap-2 mt-3">
            <Button
              type="button"
              size="sm"
              onClick={handleAllow}
              disabled={loading}
              className="h-8 px-4 rounded-xl text-xs font-bold"
            >
              {loading ? "Enabling..." : "Allow Notifications"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleDismiss}
              className="h-8 px-3 rounded-xl text-xs text-muted-foreground"
            >
              Later
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
