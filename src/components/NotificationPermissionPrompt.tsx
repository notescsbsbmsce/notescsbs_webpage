import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { Bell, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { isAppCompanionMode } from "@/lib/app-mode";
import { openNativeNotificationSettings } from "@/lib/native-prefs";
import {
  dismissPushPrompt,
  isPushPromptDismissed,
  NOTIFICATION_ACTION_PROMPT_EVENT,
  refreshNativePermissionState,
  requestAndRegisterNotifications,
  type NotificationActionReason,
  type NotificationPermissionState,
} from "@/lib/push-notifications";

const ACTION_PROMPT_THROTTLE_MS = 10_000;

export function NotificationPermissionPrompt() {
  const location = useLocation();
  const { toast } = useToast();
  const [visible, setVisible] = useState(false);
  const [permState, setPermState] = useState<NotificationPermissionState>("default");
  const [actionReason, setActionReason] = useState<NotificationActionReason | null>(null);
  const [loading, setLoading] = useState(false);
  const visibleRef = useRef(false);
  const lastActionPromptRef = useRef(0);
  visibleRef.current = visible;

  const isPortalOrAuth =
    isAppCompanionMode() ||
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/super-admin") ||
    location.pathname.startsWith("/auth");

  useEffect(() => {
    if (isPortalOrAuth) return;

    let timer: number | undefined;
    const checkAndSchedule = () => {
      if (isPushPromptDismissed()) return;
      void refreshNativePermissionState().then((perm) => {
        setPermState(perm);
        if (perm === "default" || (perm === "denied" && Capacitor.isNativePlatform())) {
          const delay = Capacitor.isNativePlatform() ? 1500 : 3500;
          if (timer) window.clearTimeout(timer);
          timer = window.setTimeout(() => {
            setActionReason(null);
            setVisible(true);
          }, delay);
        } else if (perm === "granted") {
          setVisible(false);
        }
      });
    };

    const onActionPrompt = (ev: Event) => {
      const now = Date.now();
      // Prevent back-to-back double popups (e.g., previewing + immediately downloading within 10s)
      if (visibleRef.current || now - lastActionPromptRef.current < ACTION_PROMPT_THROTTLE_MS) {
        return;
      }
      const reason =
        (ev as CustomEvent<{ reason?: NotificationActionReason }>).detail?.reason || "resource";
      void refreshNativePermissionState().then((perm) => {
        if (perm === "granted" || perm === "unsupported") return;
        lastActionPromptRef.current = Date.now();
        setPermState(perm);
        setActionReason(reason);
        setVisible(true);
      });
    };

    const onNativeBack = (ev: Event) => {
      if (visibleRef.current) {
        ev.preventDefault();
        setVisible(false);
      }
    };

    checkAndSchedule();
    const onPermChanged = () => checkAndSchedule();
    window.addEventListener("notescsbs:notif-perm-changed", onPermChanged);
    window.addEventListener(NOTIFICATION_ACTION_PROMPT_EVENT, onActionPrompt);
    window.addEventListener("notescsbs:native-back-intercept", onNativeBack);

    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("notescsbs:notif-perm-changed", onPermChanged);
      window.removeEventListener(NOTIFICATION_ACTION_PROMPT_EVENT, onActionPrompt);
      window.removeEventListener("notescsbs:native-back-intercept", onNativeBack);
    };
  }, [isPortalOrAuth]);

  const handleAllow = async () => {
    setLoading(true);
    try {
      // On Android when previously denied, open real OS Notification Settings directly
      if (permState === "denied" && Capacitor.isNativePlatform()) {
        const opened = openNativeNotificationSettings();
        if (opened) {
          toast({
            title: "Opening Notification Settings",
            description: "Toggle 'Allow notifications' ON for NOTESCSBS to get real-time alerts.",
          });
          setVisible(false);
          return;
        }
      }

      const next = await requestAndRegisterNotifications();
      setPermState(next);
      window.dispatchEvent(new CustomEvent("notescsbs:notif-perm-changed"));

      if (next === "granted") {
        setVisible(false);
      } else if (Capacitor.isNativePlatform()) {
        const opened = openNativeNotificationSettings();
        toast({
          title: "Enable Notification Permission",
          description: opened
            ? "Switch Notifications ON in Android App Settings for NOTESCSBS."
            : "Please turn on notifications in Android Settings > Apps > NOTESCSBS > Notifications.",
        });
        setVisible(false);
      } else {
        toast({
          title: "Enable Notification Permission",
          description: "Allow notifications from your browser's site permission icon in the address bar.",
        });
        dismissPushPrompt();
        setVisible(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDismiss = () => {
    if (!actionReason) {
      dismissPushPrompt();
    }
    setVisible(false);
  };

  if (!visible || isPortalOrAuth) return null;

  const heading =
    permState === "denied"
      ? "Notifications Are Blocked"
      : actionReason === "download"
        ? "Get Alerts for Updated Files?"
        : actionReason === "resource"
          ? "Allow Alerts for New Notes?"
          : "Allow Resource & Notice Alerts?";

  const description =
    permState === "denied"
      ? "Turn on notifications in settings so you receive instant alerts for timetables, PYQs, and updated notes."
      : actionReason === "download"
        ? "Turn on real notifications so you're alerted immediately whenever this subject gets updated notes or papers."
        : "Get real-time alerts on your device when teachers post new notes, lab sheets, or exam timetables.";

  return (
    <div className="cs-alert-invite fixed bottom-24 left-4 right-4 sm:right-auto md:bottom-6 md:left-6 z-[120] sm:max-w-sm animate-in slide-in-from-bottom-5 fade-in duration-300">
      <div className="rounded-lg border border-border bg-card p-4 shadow-lg flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
          <Bell className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-bold text-foreground leading-tight">{heading}</h3>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss notification prompt"
              className="text-muted-foreground hover:text-foreground p-1 -m-1 rounded-lg min-h-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{description}</p>
          <div className="flex items-center gap-2 mt-3">
            <Button
              type="button"
              size="sm"
              onClick={handleAllow}
              disabled={loading}
              className="h-8 px-4 rounded-xl text-xs font-bold"
            >
              {loading
                ? "Opening..."
                : permState === "denied" && Capacitor.isNativePlatform()
                  ? "Open Settings"
                  : "Allow Alerts"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleDismiss}
              className="h-8 px-3 rounded-xl text-xs text-muted-foreground"
            >
              Not Now
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
