import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { openNativeNotificationSettings } from "@/lib/native-prefs";
import {
  EMAIL_SUBSCRIBED_EVENT,
  getSubscribedEmail,
  hasPendingEmailSync,
  isEmailAlreadySubscribed,
  submitInstitutionalEmail,
} from "@/lib/public-rest";
import {
  getNotificationPermissionState,
  refreshNativePermissionState,
  requestAndRegisterNotifications,
  type NotificationPermissionState,
} from "@/lib/push-notifications";
import { Bell, CheckCircle2, Mail } from "@/components/icons";

export function NotificationsEmailSection() {
  const { toast } = useToast();
  const isNative = Capacitor.isNativePlatform();
  const [perm, setPerm] = useState<NotificationPermissionState>(() =>
    getNotificationPermissionState()
  );
  const [subscribed, setSubscribed] = useState<boolean>(() => isEmailAlreadySubscribed());
  const [savedEmail, setSavedEmail] = useState<string>(() => getSubscribedEmail());
  const [pendingSync, setPendingSync] = useState<boolean>(() => hasPendingEmailSync());
  const [emailInput, setEmailInput] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);

  useEffect(() => {
    const syncPerm = () => {
      void refreshNativePermissionState().then(setPerm);
    };
    const syncEmail = () => {
      setSubscribed(isEmailAlreadySubscribed());
      setSavedEmail(getSubscribedEmail());
      setPendingSync(hasPendingEmailSync());
    };
    syncPerm();
    window.addEventListener("notescsbs:notif-perm-changed", syncPerm);
    window.addEventListener(EMAIL_SUBSCRIBED_EVENT, syncEmail);
    return () => {
      window.removeEventListener("notescsbs:notif-perm-changed", syncPerm);
      window.removeEventListener(EMAIL_SUBSCRIBED_EVENT, syncEmail);
    };
  }, []);

  const handleEnableNotifications = async () => {
    if (perm === "denied" && isNative && openNativeNotificationSettings()) {
      toast({
        title: "Opening Notification Settings",
        description: "Turn ON notifications for NOTESCSBS in Android settings.",
      });
      return;
    }

    const next = await requestAndRegisterNotifications();
    setPerm(next);
    window.dispatchEvent(new CustomEvent("notescsbs:notif-perm-changed"));
    if (next === "denied") {
      if (isNative) {
        openNativeNotificationSettings();
      }
      toast({
        title: "Notifications Blocked",
        description: isNative
          ? "Enable notifications in Android Settings > Apps > NOTESCSBS."
          : "Enable notifications from your browser site settings.",
      });
    }
  };

  const handleEmailSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = emailInput.trim();
    if (!clean) return;
    setSavingEmail(true);
    try {
      const status = await submitInstitutionalEmail(clean);
      if (status === "invalid") {
        toast({
          title: "Invalid Email",
          description: "Enter a valid email address (e.g. name@bmsce.ac.in).",
          variant: "destructive",
        });
        return;
      }
      toast({
        title:
          status === "duplicate"
            ? "Already Registered"
            : status === "queued_offline"
              ? "Saved Offline"
              : "Email Saved",
        description:
          status === "queued_offline"
            ? "Queued on this device and will sync automatically when online."
            : "Synced with the NOTESCSBS academic updates registry.",
      });
      setEmailInput("");
      setSubscribed(true);
      setSavedEmail(clean.toLowerCase());
      setPendingSync(status === "queued_offline");
    } finally {
      setSavingEmail(false);
    }
  };

  return (
    <section className="rounded-2xl bg-card border border-border/80 divide-y divide-border/70 overflow-hidden">
      {/* Notifications Row */}
      <div className="p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Bell className="h-[18px] w-[18px]" />
            </div>
            <div>
              <h2 className="font-semibold text-sm text-foreground">
                Alerts &amp; Notifications
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                {perm === "granted"
                  ? "Enabled — instant in-app alerts plus background checks when closed."
                  : "Get notified when new timetables, PYQs, or lecture notes are published."}
              </p>
            </div>
          </div>
          {perm === "granted" && (
            <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
          )}
        </div>

        {perm !== "granted" && (
          <Button
            type="button"
            size="sm"
            onClick={handleEnableNotifications}
            className="w-full h-10 rounded-xl text-xs font-semibold"
          >
            {perm === "denied" && isNative
              ? "Open Android Notification Settings"
              : perm === "denied"
                ? "Enable Notifications"
                : "Allow Notifications"}
          </Button>
        )}
      </div>

      {/* Email Registry Row */}
      <div className="p-5 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Mail className="h-[18px] w-[18px]" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-sm text-foreground">
              Email Updates
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {subscribed
                ? pendingSync
                  ? `Saved offline (${savedEmail || "queued"}) — syncs automatically when online.`
                  : savedEmail
                    ? `Registered: ${savedEmail}`
                    : "Already registered on this device."
                : "Optional — join the academic updates sheet once."}
            </p>
          </div>
          {subscribed && (
            <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
          )}
        </div>

        {!subscribed && (
          <form onSubmit={handleEmailSave} className="flex gap-2">
            <Input
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="yourname@bmsce.ac.in"
              className="h-10 rounded-xl bg-muted/30 border-border/70 text-sm"
            />
            <Button
              type="submit"
              size="sm"
              disabled={savingEmail}
              className="h-10 px-4 rounded-xl text-xs font-semibold shrink-0"
            >
              {savingEmail ? "..." : "Save"}
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}
